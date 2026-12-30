import Database from 'better-sqlite3';
import { copyFileSync, existsSync, mkdirSync, readdirSync, renameSync, rmSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { BACKUP_DIR, PHOTO_DIR } from './open-db.js';

const KEEP_DAYS = 14;
/** Von Hand, vor Updates und vor dem Zurückspielen: eigener Name, damit das Tagesbackup sie nie überschreibt */
const KEEP_EXTRA = 5;
const DAILY = /^beandb-\d{4}-\d{2}-\d{2}\.sqlite$/;
const ANY = /^beandb-(?:(?:hand|vor-update|vor-restore)-)?\d{4}-\d{2}-\d{2}(?:-\d{6})?\.sqlite$/;

/** @typedef {'tag' | 'hand' | 'vor-update' | 'vor-restore'} Kind */

const pad = (/** @type {number} */ n) => String(n).padStart(2, '0');
const day = (/** @type {Date} */ d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const nameFor = (/** @type {Date} */ d, /** @type {Kind} */ kind) =>
	kind === 'tag' ? `beandb-${day(d)}.sqlite` : `beandb-${kind}-${day(d)}-${pad(d.getHours())}${pad(d.getMinutes())}${pad(d.getSeconds())}.sqlite`;

/** Wirft, wenn die Datei keine heile beandb-Datenbank ist. Danach ist sie eine einzelne Datei ohne WAL. */
export function verify(/** @type {string} */ file) {
	const db = new Database(file, { fileMustExist: true });
	try {
		db.pragma('journal_mode = DELETE');
		const result = db.pragma('quick_check', { simple: true });
		if (result !== 'ok') throw new Error(`Datenbank beschädigt: ${result}`);
		if (!db.prepare("SELECT 1 FROM sqlite_master WHERE type = 'table' AND name = 'users'").get()) throw new Error('Das ist keine beandb-Datenbank.');
		return /** @type {number} */ (db.prepare('SELECT count(*) FROM __drizzle_migrations').pluck().get());
	} finally {
		db.close();
	}
}

/**
 * Geprüfter DB-Snapshot plus alle neuen Fotos. Fotos im Backup werden nie gelöscht.
 * @param {import('better-sqlite3').Database} sqlite
 * @param {Kind} [kind]
 */
export async function runBackup(sqlite, kind = 'tag') {
	const photos = join(BACKUP_DIR, 'photos');
	mkdirSync(photos, { recursive: true });

	const target = join(BACKUP_DIR, nameFor(new Date(), kind));
	const tmp = `${target}.tmp`;
	try {
		await sqlite.backup(tmp);
		verify(tmp);
		renameSync(tmp, target);
	} finally {
		rmSync(tmp, { force: true });
	}

	let copied = 0;
	for (const file of existsSync(PHOTO_DIR) ? readdirSync(PHOTO_DIR) : []) {
		const to = join(photos, file);
		if (!file.endsWith('.webp') || existsSync(to)) continue;
		copyFileSync(join(PHOTO_DIR, file), `${to}.tmp`);
		renameSync(`${to}.tmp`, to);
		copied++;
	}

	const mine = kind === 'tag' ? DAILY : new RegExp(`^beandb-${kind}-`);
	const old = readdirSync(BACKUP_DIR).filter((f) => ANY.test(f) && mine.test(f)).sort().slice(0, kind === 'tag' ? -KEEP_DAYS : -KEEP_EXTRA);
	for (const file of old) rmSync(join(BACKUP_DIR, file));
	return { target, copied };
}

/** Alle Snapshots, neuester zuerst */
export function listBackups() {
	if (!existsSync(BACKUP_DIR)) return [];
	return readdirSync(BACKUP_DIR).filter((f) => ANY.test(f)).map((name) => {
		const { mtimeMs, size } = statSync(join(BACKUP_DIR, name));
		return { name, at: mtimeMs, size };
	}).sort((a, b) => b.at - a.at);
}

/** Ab 3 Uhr einmal pro Tag, verpasste Backups werden nach dem Start nachgeholt. */
export function backupDue(now = new Date()) {
	return now.getHours() >= 3 && !existsSync(join(BACKUP_DIR, nameFor(now, 'tag')));
}
