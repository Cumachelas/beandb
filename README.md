# beandb

Private Webapp für Kaffees, Rezepte und Brühungen. Gebaut fürs Handy, läuft auf deinem eigenen Server.

- **Brühen** mit Timer, Aufgüssen und Signalton. Mahlgrad und Werte vom letzten Mal sind schon eingetragen.
- **Kaffees** per Shop-Link übernehmen, mit Packungen, Röstdatum und Restmenge
- **Rezepte** für Espresso, V60, Switch, Moka, AeroPress, French Press und Chemex, umrechenbar auf jede Menge
- **Auswerten**: Bewertung, Aromen, Statistik, Jahresrückblick, Blindverkostung
- **Drumherum**: Mühlen, Tassen, Pflegeplan, Wassermischungen
- **Für mehrere Leute**, mit täglichem Backup und Export als CSV und JSON

<p>
  <img src="docs/bilder/start.webp" width="240" alt="Startseite mit offenen Packungen">
  <img src="docs/bilder/timer.webp" width="240" alt="Timer mit Aufgüssen">
  <img src="docs/bilder/einrichten.webp" width="240" alt="Einrichtung: Zubereitungsarten wählen">
</p>

## Schnellstart

Mit Docker:

```sh
git clone https://github.com/Cumachelas/beandb.git
cd beandb
docker compose up -d --build
```

Dann <http://localhost:3000> öffnen. Für den Zugriff von anderen Geräten braucht es noch [die richtige Adresse](docs/installieren.md#die-adresse).

Ohne Docker geht es mit [systemd](docs/installieren.md#linux-mit-systemd), auch im Proxmox-LXC, oder [nur mit Node](docs/installieren.md#nur-node).

## Ersteinrichtung

Beim ersten Öffnen führt dich beandb durch vier kurze Schritte:

1. **Konto** anlegen. Es darf später auch Nutzer verwalten.
2. **Aussehen** wählen: dunkel, hell oder wie das Gerät
3. **Zubereitungsarten** antippen und, wenn du magst, deine Mühle eintragen
4. **Mitnutzer** anlegen, oder überspringen

Wer eingeladen ist, sieht beim ersten Anmelden nur die Schritte 2 und 3.

> Mach das gleich nach der Installation. Bis das erste Konto steht, kann es jeder anlegen, der die Seite erreicht.

### Aufs Handy

Läuft beandb über [HTTPS](docs/installieren.md#https), lässt es sich als App installieren: auf Android über den Knopf unter „Einstellungen“, auf dem iPhone in Safari über „Teilen“ → „Zum Home-Bildschirm“.

## Anleitungen

- [Installieren und aktualisieren](docs/installieren.md)
- [Betrieb](docs/betrieb.md): Backup, Nutzer, Einstellungen, Fehlersuche
- [Entwicklung](docs/entwicklung.md)
