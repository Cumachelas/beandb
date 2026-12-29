import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync } from 'node:fs';
import { join } from 'node:path';
import { BACKUP_DIR, PHOTO_DIR } from './open-db.js';

const KEEP = 14;
const SNAPSHOT = /^beandb-\d{4}-\d{2}-\d{2}\.sqlite$/;

const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
const nameFor = (/** @type {Date} */ d) =>
	`beandb-${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}.sqlite`;

/**
 * DB-Snapshot des Tages plus alle neuen Fotos. Behält die letzten 14 Snapshots,
 * Fotos im Backup werden nie gelöscht.
 * @param {import('better-sqlite3').Database} sqlite
 */
export async function runBackup(sqlite) {
	const photos = join(BACKUP_DIR, 'photos');
	mkdirSync(photos, { recursive: true });

	const target = join(BACKUP_DIR, nameFor(new Date()));
	await sqlite.backup(`${target}.tmp`);
	renameSync(`${target}.tmp`, target);

	let copied = 0;
	for (const file of readdirSync(PHOTO_DIR)) {
		const to = join(photos, file);
		if (!file.endsWith('.webp') || existsSync(to)) continue;
		copyFileSync(join(PHOTO_DIR, file), `${to}.tmp`);
		renameSync(`${to}.tmp`, to);
		copied++;
	}

	const old = readdirSync(BACKUP_DIR).filter((f) => SNAPSHOT.test(f)).sort().slice(0, -KEEP);
	for (const file of old) rmSync(join(BACKUP_DIR, file));
	return { target, copied };
}

/** Ab 3 Uhr einmal pro Tag, verpasste Backups werden nach dem Start nachgeholt. */
export function backupDue(now = new Date()) {
	return now.getHours() >= 3 && !existsSync(join(BACKUP_DIR, nameFor(now)));
}
