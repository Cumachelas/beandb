#!/bin/bash
# Installiert oder aktualisiert beandb im LXC, als root. Aufruf siehe README.
set -Eeuo pipefail
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

ARCHIVE=${1:-/root/beandb.tar.gz}
APP=/opt/beandb
STATE=/var/lib/beandb
DB=$STATE/data/beandb.sqlite
SNAPSHOT=

service_files() {
	install -m 644 "$1/deploy/beandb.service" /etc/systemd/system/beandb.service
	install -m 755 "$1/deploy/beandb" /usr/local/bin/beandb
	systemctl daemon-reload
}

healthy() {
	curl -fsS -o /dev/null --retry 20 --retry-delay 1 --retry-connrefused http://127.0.0.1:3000/healthz
}

# Alte Version und alten Datenstand zurückholen
rollback() {
	trap - ERR
	set +e
	echo "Das Update ist gescheitert." >&2
	journalctl -u beandb -n 30 --no-pager >&2
	systemctl stop beandb
	if [ ! -d "$APP.alt" ]; then
		echo "Es gibt keine alte Version, zu der ich zurück könnte." >&2
		exit 1
	fi
	# Scheitert schon das Backup, steht unter $APP noch die alte Version
	rm -rf "$APP.defekt"
	if [ -d "$APP.neu" ]; then mv "$APP.neu" "$APP.defekt"; rm -rf "$APP"; elif [ -d "$APP" ]; then mv "$APP" "$APP.defekt"; fi
	mv "$APP.alt" "$APP"
	service_files "$APP"
	if [ -n "$SNAPSHOT" ]; then
		rm -f "$DB-wal" "$DB-shm"
		install -o beandb -g beandb -m 640 "$SNAPSHOT" "$DB"
	fi
	systemctl start beandb
	if healthy; then
		echo "Die alte Version läuft wieder, mit dem Stand von vor dem Update. Die neue liegt in $APP.defekt." >&2
	else
		echo "Auch die alte Version antwortet nicht. Siehe journalctl -u beandb, Backup: $SNAPSHOT" >&2
	fi
	exit 1
}

main() {
	[ "$(id -u)" = 0 ] || { echo "Bitte als root ausführen." >&2; exit 1; }
	[ -f "$ARCHIVE" ] || { echo "Archiv $ARCHIVE fehlt." >&2; exit 1; }
	command -v npm >/dev/null || { echo "Node fehlt, siehe README." >&2; exit 1; }
	[ "$(df -Pm /opt | awk 'NR == 2 { print $4 }')" -ge 1500 ] || { echo "Weniger als 1,5 GB frei, das reicht nicht für den Build." >&2; exit 1; }

	# Neben der laufenden Version bauen: Scheitert der Build, läuft die alte weiter
	rm -rf "$APP.neu"
	mkdir -p "$APP.neu"
	tar -xzf "$ARCHIVE" --no-same-owner -C "$APP.neu"
	cd "$APP.neu"
	npm ci --ignore-scripts --no-audit --no-fund
	npm run build
	npm prune --omit=dev --ignore-scripts --no-audit --no-fund

	id beandb >/dev/null 2>&1 ||
		useradd --system --home-dir "$STATE" --shell /usr/sbin/nologin beandb
	install -d -o beandb -g beandb -m 750 "$STATE" "$STATE/data" "$STATE/backups"

	rm -rf "$APP.alt"
	if [ -d "$APP" ]; then cp -a "$APP" "$APP.alt"; fi
	trap rollback ERR
	if [ -d "$APP" ]; then systemctl stop beandb; fi
	# Bei gestoppter App und noch ohne Anpassung an die neue Version
	if [ -f "$DB" ]; then
		# Ohne eigenes „trap - ERR“ liefe der Rückfall doppelt, einmal in $( ) und einmal hier
		SNAPSHOT=$(trap - ERR; runuser -u beandb -- env TZ=Europe/Zurich DATA_DIR="$STATE/data" BACKUP_DIR="$STATE/backups" node scripts/backup.js --vor-update)
		echo "Backup: $SNAPSHOT"
	fi
	rm -rf "$APP"
	mv "$APP.neu" "$APP"
	cd "$APP"
	service_files "$APP"
	systemctl enable beandb
	systemctl start beandb
	healthy
	trap - ERR
	rm -rf "$APP.defekt"
	echo "beandb läuft."
}

# Das Skript kommt per Pipe, deshalb darf kein Befehl darin von stdin lesen
main </dev/null
