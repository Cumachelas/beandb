// Backup zurückspielen, nur bei gestoppter App: npm run restore [-- name]. Mit systemd erledigt „beandb restore“ das Stoppen.
import Database from 'better-sqlite3';
import { copyFileSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync } from 'node:fs';
import { basename, join, resolve } from 'node:path';
import { listBackups, runBackup, verify } from './backup-run.js';
import { BACKUP_DIR, DATA_DIR, PHOTO_DIR } from './open-db.js';

const wanted = process.argv[2];
if (!wanted) {
	const list = listBackups();
	console.log(list.length ? 'Vorhandene Backups, neuestes zuerst:' : `Keine Backups in ${BACKUP_DIR}.`);
	for (const b of list) console.log(`  ${b.name}  ${new Date(b.at).toLocaleString('de-CH')}  ${Math.ceil(b.size / 1024)} KB`);
	if (list.length) console.log('\nZurückspielen: denselben Befehl mit dem Namen aufrufen.');
	process.exit(0);
}

const source = join(BACKUP_DIR, basename(wanted));
const live = join(DATA_DIR, 'beandb.sqlite');
const fresh = `${live}.neu`;
try {
	if (!existsSync(source)) throw new Error(`${basename(wanted)} gibt es nicht. Ohne Namen aufgerufen, zeigt der Befehl alle Backups.`);
	mkdirSync(PHOTO_DIR, { recursive: true });
	// Erst die Kopie prüfen, dann tauschen
	rmSync(fresh, { force: true });
	copyFileSync(source, fresh);
	const known = JSON.parse(readFileSync(resolve('drizzle/meta/_journal.json'), 'utf8')).entries.length;
	if (verify(fresh) > known) throw new Error('Das Backup stammt von einer neueren Version. Installiere zuerst diese.');

	if (existsSync(live)) {
		try {
			const db = new Database(live, { fileMustExist: true });
			try {
				console.log(`Bisheriger Stand gesichert: ${(await runBackup(db, 'vor-restore')).target}`);
			} finally {
				db.close();
			}
		} catch (e) {
			// Eine kaputte Datenbank ist oft der Grund fürs Zurückspielen, sie bleibt trotzdem erhalten
			const broken = join(DATA_DIR, `beandb-defekt-${Date.now()}.sqlite`);
			for (const end of ['', '-wal', '-shm']) if (existsSync(live + end)) copyFileSync(live + end, broken + end);
			console.warn(`Bisheriger Stand ist nicht lesbar (${/** @type {Error} */ (e).message}), Kopie: ${broken}`);
		}
	}
	for (const end of ['-wal', '-shm']) rmSync(live + end, { force: true });
	renameSync(fresh, live);

	const photos = join(BACKUP_DIR, 'photos');
	let copied = 0;
	for (const file of existsSync(photos) ? readdirSync(photos) : []) {
		if (!file.endsWith('.webp') || existsSync(join(PHOTO_DIR, file))) continue;
		copyFileSync(join(photos, file), join(PHOTO_DIR, file));
		copied++;
	}
	console.log(`Zurückgespielt: ${basename(source)} (${copied} fehlende Bilddateien ergänzt)`);
} catch (e) {
	rmSync(fresh, { force: true });
	console.error(/** @type {Error} */ (e).message);
	process.exit(1);
}
