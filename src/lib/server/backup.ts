import { backupBytes, backupDue, listBackups, prunePhotos, runBackup } from '../../../scripts/backup-run.js';
import { sqlite } from './db.ts';
import { cleanupPhotos, freeBytes, photoBytes, photoLimit } from './photos.ts';

let failed: { at: number; message: string } | null = null;

async function run(kind: 'tag' | 'hand') {
	try {
		const { target } = await runBackup(sqlite, kind);
		failed = null;
		console.log(`Backup geschrieben: ${target}`);
	} catch (e) {
		failed = { at: Date.now(), message: (e as Error).message };
		console.error('Backup fehlgeschlagen:', e);
	}
	return !failed;
}

export async function nightly() {
	if (!backupDue()) return;
	if (await run('tag')) await cleanupPhotos().catch((e) => console.error('Fotos nicht aufgeräumt:', e));
}
export const backupNow = () => run('hand');

/** Sofort aufräumen. Ein Tag Abstand, damit niemandem beim Ausfüllen ein Foto verschwindet. */
export async function tidy() {
	const day = 86_400_000;
	return (await cleanupPhotos(day)) + prunePhotos(sqlite, day);
}
export async function storage() {
	const free = await freeBytes();
	return { photos: photoBytes(), limit: photoLimit(), backups: backupBytes(), free: Number.isFinite(free) ? free : null };
}

/** Älter als anderthalb Tage heisst: Ein Tagesbackup ist ausgefallen */
export function backupStatus(now = Date.now()) {
	const list = listBackups();
	const last = list[0] ?? null;
	return { list: list.slice(0, 20), last, failed, late: !last || now - last.at > 36 * 3_600_000 };
}
