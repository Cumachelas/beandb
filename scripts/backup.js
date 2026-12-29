// Backup sofort ausführen: npm run backup
import { openDb } from './open-db.js';
import { runBackup } from './backup-run.js';

const sqlite = openDb();
const { target, copied } = await runBackup(sqlite);
sqlite.close();
console.log(`Backup geschrieben: ${target} (${copied} neue Bilddateien)`);
