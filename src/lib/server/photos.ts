import { and, eq, inArray, isNull, lt } from 'drizzle-orm';
import { randomUUID } from 'node:crypto';
import { rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import sharp from 'sharp';
import { PHOTO_DIR } from '../../../scripts/open-db.js';
import { db } from './db.ts';
import { photos } from './schema.ts';

export type Owner = { roasterId: number } | { productId: number } | { brewId: number };

export const photoPath = (id: string, thumb: boolean) => join(PHOTO_DIR, `${id}${thumb ? '_t' : ''}.webp`);

const removeFiles = (ids: string[]) =>
	Promise.all(ids.flatMap((id) => [rm(photoPath(id, false), { force: true }), rm(photoPath(id, true), { force: true })]));

function whereOwner(o: Owner) {
	if ('roasterId' in o) return eq(photos.roasterId, o.roasterId);
	if ('productId' in o) return eq(photos.productId, o.productId);
	return eq(photos.brewId, o.brewId);
}

const unowned = and(isNull(photos.roasterId), isNull(photos.productId), isNull(photos.brewId));

/** Speichert grosse und kleine Version. Metadaten wie GPS-Koordinaten fallen dabei weg. */
export async function savePhoto(userId: number, data: Buffer): Promise<string> {
	const id = randomUUID();
	const image = sharp(data).rotate();
	const [large, small] = await Promise.all([
		image.clone().resize(1600, 1600, { fit: 'inside', withoutEnlargement: true }).webp({ quality: 80 }).toBuffer(),
		image.clone().resize(400, 400, { fit: 'cover' }).webp({ quality: 72 }).toBuffer()
	]);
	await Promise.all([writeFile(photoPath(id, false), large), writeFile(photoPath(id, true), small)]);
	db.insert(photos).values({ id, userId }).run();
	return id;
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

/** Verwirft hochgeladene Fotos, deren Formular nie gespeichert wurde */
export async function cleanupPhotos(maxAge = 7 * 86_400_000) {
	const old = db.delete(photos).where(and(unowned, lt(photos.createdAt, Date.now() - maxAge))).returning({ id: photos.id }).all();
	await removeFiles(old.map((p) => p.id));
}
