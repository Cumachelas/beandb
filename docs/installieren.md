# Installieren

Drei Wege, such dir einen aus:

| Weg | Passt für |
|---|---|
| [Docker](#docker) | Server, NAS, Raspberry Pi, zum Ausprobieren |
| [systemd](#linux-mit-systemd) | Debian- oder Ubuntu-Server, VM, Proxmox-LXC |
| [Nur Node](#nur-node) | alles andere, auch Windows und macOS |

Der Build braucht etwa 2 GB Arbeitsspeicher, im Betrieb reichen 512 MB. Es läuft auf x64 und ARM64, also auch auf einem Raspberry Pi mit 64-Bit-System.

## Die Adresse

`ORIGIN` ist die wichtigste Einstellung: **genau die Adresse, unter der du beandb im Browser öffnest**, ohne `/` am Ende.
Stimmt sie nicht, lehnt der Server jedes Speichern ab. Anmeldung und Einrichtung zeigen dann, was einzutragen ist.

| Du öffnest | `ORIGIN` |
|---|---|
| auf demselben Rechner | `http://localhost:3000` |
| im Heimnetz über die IP | `http://192.168.1.50:3000` |
| über einen Reverse Proxy | `https://kaffee.example.ch` |

## Docker

```sh
git clone https://github.com/Cumachelas/beandb.git
cd beandb
cp .env.example .env      # ORIGIN anpassen
docker compose up -d --build
```

Datenbank, Fotos und Backups liegen im Volume `beandb`.

Update:

```sh
docker compose exec beandb npm run backup
git pull
docker compose up -d --build
```

## Linux mit systemd

Einmalig Node ab Version 22 und `curl` installieren, zum Beispiel auf Debian oder Ubuntu:

```sh
apt update && apt install -y curl ca-certificates git
curl -fsSL https://deb.nodesource.com/setup_24.x | bash -
apt install -y nodejs
```

Dann als root:

```sh
git clone https://github.com/Cumachelas/beandb.git
cd beandb
ORIGIN=https://kaffee.example.ch ./deploy/install.sh
```

Ohne `ORIGIN` nimmt das Skript die IP des Servers. Ändern lässt sie sich später in `/etc/beandb.env`, danach `systemctl restart beandb`.

Update:

```sh
cd beandb && git pull && ./deploy/install.sh
```

Das Skript baut neben der laufenden Version, macht ein Backup und tauscht erst dann aus. Scheitert der Build, läuft die alte Version weiter.
Antwortet die neue nach dem Start nicht, kommt die alte samt Datenstand zurück. Die gescheiterte liegt dann zum Nachsehen in `/opt/beandb.defekt`.

| Ort | Inhalt |
|---|---|
| `/etc/beandb.env` | Einstellungen, Updates lassen sie in Ruhe |
| `/opt/beandb` | App, `/opt/beandb.alt` ist die vorherige Version |
| `/var/lib/beandb/data` | Datenbank und Fotos |
| `/var/lib/beandb/backups` | Backups |

### Proxmox-LXC

Debian 13, unprivileged, 2 Kerne, 2 GB RAM, 10 GB Disk, feste IP, „Start at boot“. Darin weiter wie oben.
Vor einem Update einen Snapshot des Containers machen, dann ist auch der schlimmste Fall ein Klick.

### Ohne Git auf dem Server

Auf dem PC ein Archiv packen und auf den Server kopieren:

```sh
git archive --format=tar.gz -o beandb.tar.gz HEAD
scp beandb.tar.gz root@SERVER:/root/
```

Auf dem Server auspacken und installieren, auch für Updates:

```sh
rm -rf /root/beandb && mkdir /root/beandb
tar -xzf /root/beandb.tar.gz -C /root/beandb
/root/beandb/deploy/install.sh
```

## Nur Node

Braucht Node ab Version 22.17.

```sh
git clone https://github.com/Cumachelas/beandb.git
cd beandb
npm ci
npm run build
cp .env.example .env      # ORIGIN anpassen
npm start
```

Daten und Backups liegen in `data` und `backups` im Projektordner. Damit beandb nach einem Neustart wieder läuft, braucht es einen Dienst oder Prozessmanager.

Update: App stoppen, `npm run backup`, `git pull`, `npm ci`, `npm run build`, `npm start`.

## HTTPS

Im Browser läuft alles auch ohne HTTPS. Mit HTTPS kommen die Installation als App und „Display bleibt an“ beim Brühen dazu.

Am einfachsten geht es mit einem Reverse Proxy wie Caddy:

```caddyfile
kaffee.example.ch {
	encode zstd gzip
	reverse_proxy 127.0.0.1:3000
}
```

Danach `ORIGIN=https://kaffee.example.ch` setzen und beandb neu starten.
Läuft der Proxy auf einem anderen Rechner, geht der Verkehr dazwischen unverschlüsselt durchs Netz, auch das Passwort. Erlaube Port 3000 dann in der Firewall nur für den Proxy.

Weiter mit der [Ersteinrichtung](../README.md#ersteinrichtung) oder dem [Betrieb](betrieb.md).
