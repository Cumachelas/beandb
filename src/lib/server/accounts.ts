import { and, count, eq, isNotNull, or, sql } from 'drizzle-orm';
import { hashPassword, MIN_PASSWORD } from '../../../scripts/password.js';
import { AVATAR_COLORS, readSettings } from '../settings.ts';
import { setPassword } from './auth.ts';
import { db, outer } from './db.ts';
import { setPhotos } from './photos.ts';
import { saveGrinder } from './repo.ts';
import { brews, grinders, photos, users } from './schema.ts';
import { InputError, oneOf, text } from './validate.ts';

/** Namen sind immer klein, damit die Anmeldung nicht an der Handytastatur scheitert */
function userName(raw: unknown): string {
	const name = String(raw ?? '').trim().toLowerCase();
	if (!/^[\p{L}\p{N}][\p{L}\p{N} ._-]{0,39}$/u.test(name)) throw new InputError('Der Name braucht 1 bis 40 Buchstaben oder Ziffern.');
	return name;
}
export function newPassword(raw: unknown): string {
	const pw = String(raw ?? '');
	if (pw.length < MIN_PASSWORD) throw new InputError(`Das Passwort braucht mindestens ${MIN_PASSWORD} Zeichen.`);
	if (pw.length > 200) throw new InputError('Das Passwort ist zu lang.');
	return pw;
}

export const hasUsers = () => !!db.select({ id: users.id }).from(users).limit(1).get();

export function listUsers() {
	return db.select({
		id: users.id, name: users.name, isAdmin: users.isAdmin, color: users.color, createdAt: users.createdAt,
		brews: sql<number>`(SELECT count(*) FROM brews WHERE brews.userId = ${outer(users.id)})`,
		lastSeen: sql<number | null>`(SELECT max(lastSeen) FROM sessions WHERE sessions.userId = ${outer(users.id)})`
	}).from(users).orderBy(users.name).all();
}

const nextColor = () => AVATAR_COLORS[db.select({ n: count() }).from(users).get()!.n % AVATAR_COLORS.length]!;

export async function createUser(rawName: unknown, rawPassword: unknown, isAdmin = false): Promise<number> {
	const name = userName(rawName);
	const passwordHash = await hashPassword(newPassword(rawPassword));
	if (db.select({ id: users.id }).from(users).where(eq(users.name, name)).get()) throw new InputError(`„${name}“ gibt es schon.`);
	return db.insert(users).values({ name, passwordHash, isAdmin, color: nextColor() }).returning({ id: users.id }).get().id;
}

/** Nur solange es noch niemanden gibt. Der erste Nutzer verwaltet die anderen. */
export async function createFirstUser(rawName: unknown, rawPassword: unknown): Promise<number> {
	const name = userName(rawName);
	const passwordHash = await hashPassword(newPassword(rawPassword));
	return db.transaction(() => {
		if (hasUsers()) throw new InputError('Es gibt schon einen Nutzer. Bitte anmelden.');
		return db.insert(users).values({ name, passwordHash, isAdmin: true, color: nextColor() }).returning({ id: users.id }).get().id;
	});
}

export function saveProfile(userId: number, rawName: unknown, color: unknown) {
	const name = userName(rawName);
	const twin = db.select({ id: users.id }).from(users).where(eq(users.name, name)).get();
	if (twin && twin.id !== userId) throw new InputError(`„${name}“ gibt es schon.`);
	db.update(users).set({ name, color: oneOf(color, AVATAR_COLORS) }).where(eq(users.id, userId)).run();
}

export function saveSettings(userId: number, raw: unknown) {
	db.update(users).set({ settings: readSettings(raw) }).where(eq(users.id, userId)).run();
}

/** Schliesst die Einrichtung ab. Die Mühle ist freiwillig, eine vorhandene mit demselben Namen genügt. */
export function finishSetup(userId: number, p: { settings?: unknown; grinder?: unknown }) {
	const name = text(p.grinder, 'Mühle', 80);
	db.transaction(() => {
		if (name && !db.select({ name: grinders.name }).from(grinders).all().some((g) => g.name.toLowerCase() === name.toLowerCase())) saveGrinder({ name });
		saveSettings(userId, p.settings);
	});
}

const adminsBesides = (id: number) => db.select({ n: count() }).from(users).where(and(eq(users.isAdmin, true), sql`${users.id} <> ${id}`)).get()!.n;

export function setAdmin(id: number, isAdmin: boolean) {
	if (!isAdmin && !adminsBesides(id)) throw new InputError('Mindestens eine Person muss Nutzer verwalten können.');
	db.update(users).set({ isAdmin }).where(eq(users.id, id)).run();
}

export async function resetPassword(id: number, raw: unknown) {
	await setPassword(id, newPassword(raw));
}

/** Löscht Konto und Brühungen. Fotos an gemeinsamen Kaffees bleiben und gehören danach `heir`. */
export async function deleteUser(id: number, heir: number) {
	if (id === heir) throw new InputError('Dein eigenes Konto kannst du hier nicht löschen.');
	if (!adminsBesides(id)) throw new InputError('Mindestens eine Person muss Nutzer verwalten können.');
	db.update(photos).set({ userId: heir }).where(and(eq(photos.userId, id), or(isNotNull(photos.productId), isNotNull(photos.roasterId), isNotNull(photos.cupId)))).run();
	for (const b of db.select({ brewId: photos.brewId }).from(photos).where(and(eq(photos.userId, id), isNotNull(photos.brewId))).groupBy(photos.brewId).all()) {
		await setPhotos({ brewId: b.brewId! }, id, []);
	}
	db.transaction(() => {
		db.delete(brews).where(eq(brews.userId, id)).run();
		db.delete(users).where(eq(users.id, id)).run();
	});
}
