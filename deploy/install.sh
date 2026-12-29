#!/bin/bash
# Installiert oder aktualisiert beandb im LXC, als root. Aufruf siehe README.
set -euo pipefail
export PATH=/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin

ARCHIVE=${1:-/root/beandb.tar.gz}
APP=/opt/beandb
STATE=/var/lib/beandb

main() {
	[ "$(id -u)" = 0 ] || { echo "Bitte als root ausführen." >&2; exit 1; }
	[ -f "$ARCHIVE" ] || { echo "Archiv $ARCHIVE fehlt." >&2; exit 1; }
	command -v npm >/dev/null || { echo "Node fehlt, siehe README." >&2; exit 1; }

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
	install -m 644 deploy/beandb.service /etc/systemd/system/beandb.service
	install -m 755 deploy/beandb /usr/local/bin/beandb
	systemctl daemon-reload

	# Snapshot mit der alten Version, bevor die neue die Datenbank anpasst
	if [ -d "$APP" ] && [ -f "$STATE/data/beandb.sqlite" ]; then beandb backup; fi

	systemctl stop beandb
	rm -rf "$APP.alt"
	if [ -d "$APP" ]; then mv "$APP" "$APP.alt"; fi
	mv "$APP.neu" "$APP"
	systemctl enable beandb
	systemctl start beandb

	if curl -fsS -o /dev/null --retry 15 --retry-delay 1 --retry-connrefused http://127.0.0.1:3000/healthz; then
		echo "beandb läuft."
	else
		journalctl -u beandb -n 30 --no-pager
		echo "beandb antwortet nicht. Zurück zur alten Version: siehe README." >&2
		exit 1
	fi
}

# Das Skript kommt per Pipe, deshalb darf kein Befehl darin von stdin lesen
main </dev/null
