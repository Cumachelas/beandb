// Backup sofort: npm run backup. Öffnet die Datenbank bewusst ohne Migration:
// Vor einem Update muss der Stand der alten Version gesichert werden.
import Database from 'better-sqlite3';
import { join } from 'node:path';
import { runBackup } from './backup-run.js';
import { DATA_DIR } from './open-db.js';

const update = process.argv.includes('--vor-update');
const sqlite = new Database(join(DATA_DIR, 'beandb.sqlite'), { fileMustExist: true, timeout: 10_000 });
const { target, copied } = await runBackup(sqlite, update ? 'vor-update' : 'hand');
sqlite.close();
// Das Installationsskript liest nur den Pfad
console.log(update ? target : `Backup geschrieben und geprüft: ${target} (${copied} neue Bilddateien)`);
