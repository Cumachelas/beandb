import { and, asc, eq, inArray, isNull, lt, sum } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { readdir, rm, stat, statfs, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { PHOTO_DIR } from '../../../scripts/open-db.js';
import { db } from './db.ts';
import { photos } from './schema.ts';
import { InputError } from './validate.ts';

export type Owner = { roasterId: number } | { productId: number } | { brewId: number } | { cupId: number };

/** Grösste Datei, die angenommen wird. Die App verkleinert Fotos schon vor dem Senden auf etwa 1 MB. */
const MAX_BYTES = 15_000_000;
/** Kleine Dateien können riesige Bilder enthalten und beim Auspacken den Speicher füllen */
const MAX_PIXELS = 64_000_000;
/** Hochgeladen, aber nie mit einem Eintrag gespeichert */
const MAX_LOOSE = 30;
/** So viel bleibt für Datenbank, Backups und Updates frei */
const KEEP_FREE = 500_000_000;
export const photoLimit = () => (Number(process.env.PHOTO_LIMIT_MB) || 2000) * 1_000_000;

// Der Zwischenspeicher von sharp lohnt sich nur, wenn dasselbe Bild mehrmals kommt
sharp.cache(false);

export const photoPath = (id: string, thumb: boolean) => join(PHOTO_DIR, `${id}${thumb ? '_t' : ''}.webp`);

const removeFiles = (ids: string[]) =>
	Promise.all(ids.flatMap((id) => [rm(photoPath(id, false), { force: true }), rm(photoPath(id, true), { force: true })]));

function whereOwner(o: Owner) {
	if ('roasterId' in o) return eq(photos.roasterId, o.roasterId);
	if ('productId' in o) return eq(photos.productId, o.productId);
	if ('cupId' in o) return eq(photos.cupId, o.cupId);
	return eq(photos.brewId, o.brewId);
}

const unowned = and(isNull(photos.roasterId), isNull(photos.productId), isNull(photos.brewId), isNull(photos.cupId));

export const photoBytes = () => Number(db.select({ n: sum(photos.bytes) }).from(photos).get()?.n ?? 0);
/** Freier Platz auf der Platte. Unbekannt gilt als genug. */
export const freeBytes = () => statfs(PHOTO_DIR).then((s) => s.bavail * s.bsize, () => Infinity);

/** Bilder rechnen braucht viel Speicher, deshalb höchstens zwei gleichzeitig. Weitere warten, eine lange Schlange wird abgewiesen. */
let running = 0;
const waiting: (() => void)[] = [];
async function inTurn<T>(work: () => Promise<T>): Promise<T> {
	if (running >= 2) {
		if (waiting.length >= 20) throw new InputError('Gerade kommen sehr viele Fotos an. Versuche es gleich nochmal.');
		await new Promise<void>((go) => waiting.push(go));
	} else running++;
	try {
		return await work();
	} finally {
		// Der Platz geht direkt an den Nächsten
		const next = waiting.shift();
		if (next) next();
		else running--;
	}
}

/** Speichert grosse und kleine Version. Metadaten wie GPS-Koordinaten fallen dabei weg. */
export async function savePhoto(userId: number, data: Buffer): Promise<string> {
	if (data.length > MAX_BYTES) throw new InputError(`Das Foto ist zu gross. Bis ${MAX_BYTES / 1e6} MB gehen.`);
	return inTurn(async () => {
		if (photoBytes() >= photoLimit()) throw new InputError('Der Speicher für Fotos ist voll. Lösche alte Fotos, oder jemand mit Verwalterrechten räumt unter „System“ auf.');
		if ((await freeBytes()) < KEEP_FREE) throw new InputError('Auf dem Server ist zu wenig Platz für weitere Fotos.');
		let large: Buffer, small: Buffer;
		try {
			const image = sharp(data, { limitInputPixels: MAX_PIXELS }).rotate();
			large = await image.clone().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer();
			small = await image.clone().resize(400, 400, { fit: 'cover' }).webp({ quality: 72 }).toBuffer();
		} catch (e) {
			// sharp meldet unlesbare Bilder als „Input …“, alles andere ist ein Serverproblem
			const { message } = e as Error;
			if (/pixel limit/i.test(message)) throw new InputError(`Das Bild hat zu viele Bildpunkte. Bis ${MAX_PIXELS / 1e6} Megapixel gehen.`);
			if (/^Input|unsupported|corrupt|heif/i.test(message)) throw new InputError('Dieses Bildformat geht nicht.');
			throw e;
		}
		const id = randomUUID();
		try {
			await Promise.all([writeFile(photoPath(id, false), large), writeFile(photoPath(id, true), small)]);
			db.insert(photos).values({ id, userId, bytes: large.length + small.length }).run();
		} catch (e) {
			// Volle Platte: keine halben Dateien liegen lassen
			await removeFiles([id]);
			throw e;
		}
		await dropLoose(userId);
		return id;
	});
}

/** Lädt jemand endlos hoch, ohne zu speichern, fallen die ältesten weg */
async function dropLoose(userId: number) {
	const mine = db.select({ id: photos.id }).from(photos).where(and(eq(photos.userId, userId), unowned)).orderBy(asc(photos.createdAt)).all().map((p) => p.id);
	const old = mine.slice(0, -MAX_LOOSE);
	if (!old.length) return;
	db.delete(photos).where(inArray(photos.id, old)).run();
	await removeFiles(old);
}

export function photoIds(owner: Owner): string[] {
	return db.select({ id: photos.id }).from(photos).where(whereOwner(owner)).orderBy(photos.createdAt).all().map((p) => p.id);
}

/** Gleicht die Fotos eines Eintrags mit der Liste aus dem Formular ab */
export async function setPhotos(owner: Owner, userId: number, ids: string[]) {
	const gone = photoIds(owner).filter((id) => !ids.includes(id));
	if (gone.length) db.delete(photos).where(inArray(photos.id, gone)).run();
	if (ids.length) db.update(photos).set(owner).where(and(inArray(photos.id, ids), eq(photos.userId, userId), unowned)).run();
	await removeFiles(gone);
}

/** Grösse nachtragen, wo sie noch fehlt (Fotos von vor 2.1.1) */
async function measure() {
	for (const { id } of db.select({ id: photos.id }).from(photos).where(isNull(photos.bytes)).all()) {
		const sizes = await Promise.all([false, true].map((t) => stat(photoPath(id, t)).then((s) => s.size, () => 0)));
		db.update(photos).set({ bytes: sizes[0]! + sizes[1]! }).where(eq(photos.id, id)).run();
	}
}

/** Verwirft Fotos, deren Formular nie gespeichert wurde, und Dateien, die zu keinem Eintrag mehr gehören */
export async function cleanupPhotos(maxAge = 7 * 86_400_000) {
	const old = db.delete(photos).where(and(unowned, lt(photos.createdAt, Date.now() - maxAge))).returning({ id: photos.id }).all().map((p) => p.id);
	await removeFiles(old);
	const known = new Set(db.select({ id: photos.id }).from(photos).all().map((p) => p.id));
	let files = 0;
	for (const name of await readdir(PHOTO_DIR)) {
		const id = /^([\da-f-]{36})(?:_t)?\.webp$/.exec(name)?.[1];
		if (!id || known.has(id)) continue;
		const path = join(PHOTO_DIR, name);
		// Abstand auch hier: Nach dem Zurückspielen eines Backups kann ein neueres Foto kurz ohne Eintrag dastehen
		if (Date.now() - (await stat(path).then((s) => s.mtimeMs, () => Date.now())) < maxAge) continue;
		await rm(path, { force: true });
		files++;
	}
	await measure();
	return old.length + files;
}
