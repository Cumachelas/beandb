# Entwicklung

SvelteKit, SQLite mit Drizzle, Tailwind und Bedienelemente von [NeoBr UI](https://www.npmjs.com/package/@neobr/svelte).

```sh
npm install
npm run dev                   # http://localhost:5173
npm test && npm run check
```

Beim ersten Öffnen kommt die Einrichtung. Daten landen in `data`: Ordner löschen heisst neu anfangen.

## Aufbau

| Ordner | Inhalt |
|---|---|
| `src/routes` | Seiten, die Namen entsprechen der Adresse |
| `src/lib/components` | Bausteine der Oberfläche |
| `src/lib/server` | Datenbank, Anmeldung, Fotos, Backup |
| `src/lib` | Fachliches ohne Server: Methoden, Mahlgrad, Wasser, Statistik |
| `scripts` | Befehle für Nutzer und Backup, teils auch von der App benutzt |
| `drizzle` | Migrationen, laufen beim Start von selbst |
| `deploy` | Dienst und Installationsskript für systemd |

## Wo steht was

| Ich will … | Datei |
|---|---|
| eine Zubereitungsart ergänzen | `src/lib/methods.ts`, dazu Farbe `--m-…` in `src/app.css` und Symbol in `MethodIcon.svelte` |
| Länder, Varietäten, Aromen vorschlagen | `src/lib/coffee.ts` |
| Schrittweiten der Mühlen ändern | `src/lib/grind.ts` |
| Pflege oder Wasserwerte ändern | `src/lib/care.ts`, `src/lib/water.ts` |
| Farben, Rundungen, Schriften ändern | oben in `src/app.css` |
| die Einrichtung ändern | `src/routes/einrichten` |

## Datenbank

Schema in `src/lib/server/schema.ts` anpassen, dann `npm run db:generate`. Bestehende Migrationen nie ändern, sie sind schon gelaufen.

In `users.settings` heisst leer: Die Einrichtung steht noch aus.

## Neue Version

1. `version` in `package.json` erhöhen und `npm install --package-lock-only` ausführen
2. `npm test && npm run check && npm run build`
3. Commit auf `main`, Tag `vX.Y.Z`

GitHub prüft bei jedem Push Tests, Docker-Image, Neuinstallation und Update mit systemd.
