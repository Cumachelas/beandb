#!/bin/bash
# Installiert oder aktualisiert beandb als systemd-Dienst, als root.
# Aufruf im ausgepackten oder geklonten Projekt: ./deploy/install.sh
# Oder mit Archiv: install.sh beandb.tar.gz
# Erste Installation mit eigener Adresse: ORIGIN=https://kaffee.example.ch ./deploy/install.sh
set -Eeuo pipefail
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

HERE=$(dirname "${BASH_SOURCE[0]:-.}")/..
if [ -n "${1:-}" ] || [ ! -f "$HERE/package.json" ]; then SOURCE=${1:-/root/beandb.tar.gz}; else SOURCE=$(cd "$HERE" && pwd); fi
APP=/opt/beandb
STATE=/var/lib/beandb
DB=$STATE/data/beandb.sqlite
CONF=/etc/beandb.env
UNIT=/etc/systemd/system/beandb.service
SNAPSHOT=

fail() { echo "$1" >&2; exit 1; }
# Letzter Wert aus einer Datei, leer wenn Datei oder Eintrag fehlen
value() { if [ -f "$1" ]; then sed -n "s/^$2=//p" "$1" | tail -n 1; fi; }

# Nur beim ersten Mal. Bis 2.2.0 standen die Einstellungen im Dienst selbst, sie ziehen um.
write_config() {
	if [ -f "$CONF" ]; then return; fi
	local origin port tz limit
	port=$(value "$UNIT" Environment=PORT)
	port=${port:-${PORT:-3000}}
	origin=$(value "$UNIT" Environment=ORIGIN)
	origin=${ORIGIN:-${origin:-http://$(hostname -I | awk '{ print $1 }'):$port}}
	tz=$(value "$UNIT" Environment=TZ)
	tz=${tz:-$(timedatectl show -p Timezone --value 2>/dev/null || true)}
	limit=$(value "$UNIT" Environment=PHOTO_LIMIT_MB)
	cat >"$CONF" <<-CONFIG
		# Einstellungen von beandb. Nach einer Änderung: systemctl restart beandb
		# Genau die Adresse, unter der du beandb im Browser öffnest, ohne / am Ende
		ORIGIN=${origin%/}
		PORT=$port
		TZ=${tz:-UTC}
		# Höchstens so viel Platz für Fotos. Im Backup liegen sie nochmal.
		PHOTO_LIMIT_MB=${limit:-2000}
	CONFIG
	chmod 644 "$CONF"
}

service_files() {
	sed "s|@NODE@|$(command -v node)|" "$1/deploy/beandb.service" >"$UNIT"
	chmod 644 "$UNIT"
	install -m 755 "$1/deploy/beandb" /usr/local/bin/beandb
	systemctl daemon-reload
}

healthy() {
	local port
	port=$(value "$CONF" PORT)
	curl -fsS -o /dev/null --retry 20 --retry-delay 1 --retry-connrefused "http://127.0.0.1:${port:-3000}/healthz"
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
	[ "$(id -u)" = 0 ] || fail "Bitte als root ausführen."
	command -v systemctl >/dev/null || fail "Hier läuft kein systemd. Nimm Docker, siehe docs/installieren.md."
	[ -e "$SOURCE" ] || fail "$SOURCE fehlt."
	case "$SOURCE" in "$APP" | "$APP".*) fail "Leg das Projekt in einen anderen Ordner, $APP gehört der Installation." ;; esac
	for tool in node npm curl; do command -v $tool >/dev/null || fail "$tool fehlt, siehe docs/installieren.md."; done
	node -e 'process.exit(parseInt(process.versions.node) < 24 ? 1 : 0)' || fail "Node $(node -v) ist zu alt, nötig ist 24 oder neuer."
	[ "$(df -Pm /opt | awk 'NR == 2 { print $4 }')" -ge 1500 ] || fail "Weniger als 1,5 GB frei, das reicht nicht für den Build."

	# Neben der laufenden Version bauen: Scheitert der Build, läuft die alte weiter
	rm -rf "$APP.neu"
	mkdir -p "$APP.neu"
	if [ -d "$SOURCE" ]; then
		tar -C "$SOURCE" -cf - --exclude=./node_modules --exclude=./build --exclude=./.svelte-kit --exclude=./.git \
			--exclude=./data --exclude=./backups --exclude=./.env . | tar -xf - --no-same-owner -C "$APP.neu"
	else
		tar -xzf "$SOURCE" --no-same-owner -C "$APP.neu"
	fi
	cd "$APP.neu"
	npm ci --ignore-scripts --no-audit --no-fund
	npm run build
	npm prune --omit=dev --ignore-scripts --no-audit --no-fund

	id beandb >/dev/null 2>&1 ||
		useradd --system --home-dir "$STATE" --shell /usr/sbin/nologin beandb
	install -d -o beandb -g beandb -m 750 "$STATE" "$STATE/data" "$STATE/backups"

	write_config

	rm -rf "$APP.alt"
	if [ -d "$APP" ]; then cp -a "$APP" "$APP.alt"; fi
	trap rollback ERR
	if [ -d "$APP" ]; then systemctl stop beandb; fi
	# Bei gestoppter App und noch ohne Anpassung an die neue Version
	if [ -f "$DB" ]; then
		# Ohne eigenes „trap - ERR“ liefe der Rückfall doppelt, einmal in $( ) und einmal hier
		SNAPSHOT=$(trap - ERR; runuser -u beandb -- env TZ="$(value "$CONF" TZ)" DATA_DIR="$STATE/data" BACKUP_DIR="$STATE/backups" node scripts/backup.js --vor-update)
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
	echo "beandb läuft: $(value "$CONF" ORIGIN)"
	echo "Stimmt die Adresse nicht, ändere ORIGIN in $CONF und starte neu: systemctl restart beandb"
}

# Das Skript kommt per Pipe, deshalb darf kein Befehl darin von stdin lesen
main </dev/null
