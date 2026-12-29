# beandb

Private Webapp für Kaffees, Rezepte und Brühungen. Gebaut fürs Handy, läuft als systemd-Dienst in einem LXC.

SvelteKit, SQLite (Drizzle), Tailwind, Bedienelemente von [NeoBr UI](https://www.npmjs.com/package/@neobr/svelte). Fotos liegen als Dateien neben der Datenbank.

| Im Container | Inhalt |
|---|---|
| `/opt/beandb` | App, `/opt/beandb.alt` ist die vorherige Version |
| `/var/lib/beandb/data` | Datenbank und Fotos |
| `/var/lib/beandb/backups` | tägliche Backups |
| `/etc/systemd/system/beandb.service` | Dienst, Vorlage ist `deploy/beandb.service` |

## Einrichten

Proxmox-LXC: Debian 13, unprivileged, Nesting an, 2 Kerne, 2 GB RAM, 10 GB Disk, feste IP, „Start at boot“.
Im Betrieb reichen 512 MB RAM, der Build braucht etwa 2 GB.

Einmalig im Container Node installieren:

```sh
apt update && apt install -y curl ca-certificates
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs
```

Adresse der App (`ORIGIN`) in `deploy/beandb.service` eintragen, dann weiter wie bei „Update“.
Danach die App öffnen und dein Konto anlegen. Der erste Nutzer verwaltet die anderen. Mach das gleich nach der Installation:
Bis dahin kann das jeder, der die Seite erreicht.

## Update

Auf dem PC packen und auf den Proxmox-Host kopieren (`PROXMOX-IP` ersetzen):

```powershell
tar -czf "$HOME\Desktop\beandb.tar.gz" --exclude=./node_modules --exclude=./build --exclude=./.svelte-kit --exclude=./data --exclude=./backups --exclude=./.git --exclude=./.env -C "$HOME\Desktop\beandb" .
scp "$HOME\Desktop\beandb.tar.gz" root@PROXMOX-IP:/root/
```

Auf dem Proxmox-Host (303 ist die ID des Containers):

```sh
pct push 303 /root/beandb.tar.gz /root/beandb.tar.gz
pct exec 303 -- bash -c 'set -o pipefail; tar -xzOf /root/beandb.tar.gz ./deploy/install.sh | bash'
```

Das Skript baut neben der laufenden Version, macht ein Backup und tauscht erst dann aus. Scheitert der Build, läuft die alte Version weiter.
Es überschreibt den Dienst mit `deploy/beandb.service`, Änderungen also dort machen und nicht im Container.
Die Datenbank wird beim Start automatisch angepasst.

Zurück zur vorherigen Version, im Container:

```sh
systemctl stop beandb
rm -rf /opt/beandb && mv /opt/beandb.alt /opt/beandb
systemctl start beandb
```

Hat das Update die Datenbank verändert, zusätzlich das Backup zurückspielen. Das gilt für den Sprung von Version 1 auf 2:
Die Felder Herkunft, Aromen, Röstgrad und Röstdatum werden umgezogen, Version 1 kann die neue Datenbank nicht lesen.

## HTTPS über den Edge-Node

Handy → Tailscale → Edge-Node (Caddy, HTTPS) → Container Port 3000 (HTTP im Heimnetz).
Installation als App, Service Worker und „Display bleibt an“ funktionieren nur über HTTPS.

Im Block `*.skabarin.com` der Caddyfile, vor dem `abort`:

```caddyfile
@beandb host beandb.skabarin.com
handle @beandb {
	encode zstd gzip
	reverse_proxy 192.168.0.64:3000
}
```

DNS braucht zwei A-Einträge für `beandb.skabarin.com`: im Pi-hole auf die Heimnetz-IP des Edge-Nodes, öffentlich auf seine Tailscale-IP.

**Port 3000 absichern:** Zwischen Edge-Node und Container läuft unverschlüsseltes HTTP, auch das Passwort. Erlaube Port 3000 deshalb
in der Proxmox-Firewall des Containers nur für die IP des Edge-Nodes.

Stimmt `ORIGIN` nicht mit der Adresse im Browser überein, scheitern Anmelden und Speichern mit „Cross-site POST form submissions are forbidden“.

### Aufs Handy

Adresse in Chrome öffnen, Menü, „App installieren“.

## Nutzer

Es gibt keine Registrierung. Wer verwalten darf, legt Nutzer unter „Mehr“ → „Nutzer verwalten“ an.
Hersteller, Kaffees, Packungen, Rezepte und Geräte sind gemeinsam. Brühungen, Bewertungen, Favoriten und Wunschliste sind persönlich.
Brühungen sehen andere nur, wenn man sie unter „Einstellungen“ teilt.

Alles geht auch im Container, als root (nützlich, wenn niemand mehr reinkommt):

```sh
beandb user add name
beandb user passwort name
beandb user liste
beandb user entfernen name
```

## Backup

Täglich ab 3 Uhr landet ein Datenbank-Snapshot in `/var/lib/beandb/backups` (die letzten 14 bleiben), dazu alle Fotos.
Sofort: `beandb backup`

Die Backups liegen im selben Container. Er gehört deshalb zusätzlich in den Proxmox-Backup-Job.

Zurückspielen, im Container:

```sh
systemctl stop beandb
cd /var/lib/beandb
rm -f data/beandb.sqlite-wal data/beandb.sqlite-shm
cp backups/beandb-JJJJ-MM-TT.sqlite data/beandb.sqlite
cp -r backups/photos/. data/photos/
chown -R beandb:beandb data
systemctl start beandb
```

## Fehlersuche

```sh
systemctl status beandb
journalctl -u beandb -n 50
curl http://127.0.0.1:3000/healthz
```

## Entwicklung

```sh
npm install
npm run user -- add test
npm run dev
npm test && npm run check
```

Neue Zubereitungsart: Eintrag in `src/lib/methods.ts` und eine Farbe `--m-…` in `src/app.css`, eine Migration ist nicht nötig.
Vorschläge für Länder, Varietäten, Aufbereitungen und Aromen stehen in `src/lib/coffee.ts`, die mitgelieferten Rezepte in `src/lib/classics.ts`.
Farben für hell und dunkel stehen als Variablen oben in `src/app.css`.
Schemaänderung: `src/lib/server/schema.ts` anpassen, dann `npm run db:generate`.
