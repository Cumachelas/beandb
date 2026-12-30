# Betrieb

## Befehle

| Aufgabe | systemd | Docker | nur Node |
|---|---|---|---|
| Läuft es? | `beandb status` | `docker compose ps` | |
| Protokoll | `journalctl -u beandb -n 50` | `docker compose logs --tail 50` | |
| Backup | `beandb backup` | `docker compose exec beandb npm run backup` | `npm run backup` |
| Nutzer | `beandb user …` | `docker compose exec beandb npm run user -- …` | `npm run user -- …` |

`beandb` läuft als root. Für `user` gibt es `liste`, `add NAME`, `passwort NAME` und `entfernen NAME`. Das hilft vor allem, wenn niemand mehr reinkommt.

## Einstellungen

Sie stehen bei systemd in `/etc/beandb.env`, sonst in `.env` im Projektordner. Nach einer Änderung neu starten: `systemctl restart beandb` oder `docker compose up -d`.

| Name | Bedeutung | Standard |
|---|---|---|
| `ORIGIN` | Adresse im Browser, siehe [Installieren](installieren.md#die-adresse) | |
| `PORT` | Port auf dem Server | `3000` |
| `TZ` | Zeitzone, z. B. für das nächtliche Backup | |
| `PHOTO_LIMIT_MB` | Platz für alle Fotos zusammen | `2000` |

## Nutzer

Es gibt keine offene Registrierung. Das erste Konto entsteht bei der Einrichtung und darf Nutzer verwalten, weitere kommen unter „Menü“ → „Nutzer“ dazu.

- **Gemeinsam** sind Hersteller, Kaffees, Packungen, Rezepte, Geräte, Tassen, Pflege und Wasser.
- **Brühungen** können alle sehen, bewerten und bearbeiten. Löschen oder auf „Privat“ stellen kann sie nur, wer sie erfasst hat. Private sieht sonst niemand.
- **Persönlich** sind Verkostungen, Favoriten und Wunschliste.

## Backup

Täglich ab 3 Uhr entsteht ein geprüfter Snapshot der Datenbank, dazu eine Kopie aller Fotos. Die letzten 14 bleiben.
Von Hand, vor Updates mit `install.sh` und vor jedem Zurückspielen entsteht ein eigenes, davon bleiben je 5.
Ob alles läuft, steht unter „Menü“ → „System“.

**Die Backups liegen auf demselben Server.** Kopiere sie zusätzlich an einen anderen Ort.

Fotos liegen im Backup nur einmal. Gelöscht wird eine Kopie erst, wenn kein vorhandener Snapshot sie mehr kennt.

### Zurückspielen

Der bisherige Stand wird vorher gesichert, fehlende Fotos werden ergänzt. Ohne Namen zeigt der Befehl alle Backups.

Mit systemd, die App wird dabei selbst gestoppt und gestartet:

```sh
beandb restore
beandb restore beandb-JJJJ-MM-TT.sqlite
```

Mit Docker:

```sh
docker compose exec beandb npm run restore
docker compose stop
docker compose run --rm beandb npm run restore -- beandb-JJJJ-MM-TT.sqlite
docker compose up -d
```

Nur mit Node: App stoppen, dann `npm run restore -- NAME`.

### Zurück zur vorherigen Version

Nur mit systemd. Was seit dem Update erfasst wurde, fehlt danach und bleibt nur im Backup `beandb-hand-…` erhalten:

```sh
beandb backup
beandb restore                              # den Namen von beandb-vor-update-… heraussuchen
systemctl stop beandb
rm -rf /opt/beandb && mv /opt/beandb.alt /opt/beandb
sed "s|@NODE@|$(command -v node)|" /opt/beandb/deploy/beandb.service > /etc/systemd/system/beandb.service
systemctl daemon-reload
rm -f /var/lib/beandb/data/beandb.sqlite-wal /var/lib/beandb/data/beandb.sqlite-shm
install -o beandb -g beandb -m 640 /var/lib/beandb/backups/NAME /var/lib/beandb/data/beandb.sqlite
systemctl start beandb
```

## Fotos

Ein Foto darf 15 MB und 64 Megapixel haben, gespeichert werden zwei verkleinerte Fassungen ohne Standortdaten.
Ist `PHOTO_LIMIT_MB` erreicht oder sind weniger als 500 MB frei, nimmt die App keine neuen Fotos an. Alles andere läuft weiter.

## Kaffee aus dem Shop

Für den Import ruft der Server die Produktseite selbst ab und braucht dafür Zugriff aufs Internet. Adressen im Heimnetz sind gesperrt.
Je nach Shop fehlt etwas, deshalb vor dem Speichern durchsehen.

## Fehlersuche

| Problem | Lösung |
|---|---|
| „Cross-site POST form submissions are forbidden“, Speichern klappt nicht | `ORIGIN` passt nicht zur Adresse im Browser |
| Kein Knopf zum Installieren als App | geht nur über HTTPS, siehe [Installieren](installieren.md#https) |
| Niemand kennt mehr ein Passwort | `beandb user passwort NAME` |
| Port ist belegt | `PORT` ändern und in `ORIGIN` anpassen |
