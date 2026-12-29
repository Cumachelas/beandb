import type { Cookies } from '@sveltejs/kit';
import { eq, lt } from 'drizzle-orm';
import { createHash, randomBytes } from 'node:crypto';
import { hashPassword, verifyPassword } from '../../../scripts/password.js';
import { db } from './db.ts';
import { sessions, users } from './schema.ts';

const COOKIE = 'beandb_session';
const LIFETIME = 180 * 86_400_000;
const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

function setCookie(cookies: Cookies, url: URL, token: string) {
	cookies.set(COOKIE, token, {
		httpOnly: true, sameSite: 'lax', secure: url.protocol === 'https:', path: '/', maxAge: LIFETIME / 1000
	});
}

export function createSession(cookies: Cookies, url: URL, userId: number) {
	const token = randomBytes(32).toString('base64url');
	db.delete(sessions).where(lt(sessions.expiresAt, Date.now())).run();
	db.insert(sessions).values({ id: hashToken(token), userId, expiresAt: Date.now() + LIFETIME }).run();
	setCookie(cookies, url, token);
}

export function readSession(cookies: Cookies, url: URL): App.Locals['user'] {
	const token = cookies.get(COOKIE);
	if (!token) return null;
	const id = hashToken(token);
	const row = db.select({ id: users.id, name: users.name, expiresAt: sessions.expiresAt })
		.from(sessions).innerJoin(users, eq(users.id, sessions.userId)).where(eq(sessions.id, id)).get();
	if (!row || row.expiresAt < Date.now()) return null;
	// Wer die App nutzt, bleibt angemeldet
	if (row.expiresAt - Date.now() < LIFETIME - 7 * 86_400_000) {
		db.update(sessions).set({ expiresAt: Date.now() + LIFETIME }).where(eq(sessions.id, id)).run();
		setCookie(cookies, url, token);
	}
	return { id: row.id, name: row.name };
}

export function endSession(cookies: Cookies) {
	const token = cookies.get(COOKIE);
	if (token) db.delete(sessions).where(eq(sessions.id, hashToken(token))).run();
	cookies.delete(COOKIE, { path: '/' });
}

const failures = new Map<string, { count: number; until: number }>();
const decoy = hashPassword('beandb');

/** Liefert die Nutzer-ID, `null` bei falschen Daten oder `'gesperrt'` nach 5 Fehlversuchen */
export async function checkLogin(rawName: string, password: string): Promise<number | null | 'gesperrt'> {
	const name = rawName.trim().toLowerCase();
	const f = failures.get(name);
	if (f && f.count >= 5 && f.until > Date.now()) return 'gesperrt';
	const user = db.select().from(users).where(eq(users.name, name)).get();
	// Auch bei unbekanntem Namen rechnen, damit die Antwortzeit nichts verrät
	const ok = await verifyPassword(password, user?.passwordHash ?? (await decoy));
	if (user && ok) {
		failures.delete(name);
		return user.id;
	}
	if (failures.size > 1000) failures.clear();
	const now = failures.get(name);
	failures.set(name, { count: now && now.until > Date.now() ? now.count + 1 : 1, until: Date.now() + 60_000 });
	return null;
}

export async function changePassword(userId: number, current: string, next: string): Promise<boolean> {
	const user = db.select().from(users).where(eq(users.id, userId)).get();
	if (!user || !(await verifyPassword(current, user.passwordHash))) return false;
	db.update(users).set({ passwordHash: await hashPassword(next) }).where(eq(users.id, userId)).run();
	db.delete(sessions).where(eq(sessions.userId, userId)).run();
	return true;
}
