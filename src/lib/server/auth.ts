import type { Cookies } from '@sveltejs/kit';
import { and, desc, eq, lt, ne } from 'drizzle-orm';
import { createHash, randomBytes } from 'node:crypto';
import { hashPassword, verifyPassword } from '../../../scripts/password.js';
import { readSettings } from '../settings.ts';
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

/** „Chrome auf Android“, nur zum Wiedererkennen in der Geräteliste */
export function deviceName(ua: string | null): string {
	const s = ua ?? '';
	const os = /iPhone/.test(s) ? 'iPhone' : /iPad/.test(s) ? 'iPad' : /Android/.test(s) ? 'Android' : /Windows/.test(s) ? 'Windows' : /Mac OS/.test(s) ? 'Mac' : /Linux/.test(s) ? 'Linux' : '';
	const app = /Edg/.test(s) ? 'Edge' : /SamsungBrowser/.test(s) ? 'Samsung Internet' : /Firefox|FxiOS/.test(s) ? 'Firefox' : /Chrome|CriOS/.test(s) ? 'Chrome' : /Safari/.test(s) ? 'Safari' : '';
	return [app, os].filter(Boolean).join(' auf ') || 'Unbekanntes Gerät';
}

export function createSession(cookies: Cookies, url: URL, userId: number, userAgent: string | null) {
	const token = randomBytes(32).toString('base64url');
	const now = Date.now();
	db.delete(sessions).where(lt(sessions.expiresAt, now)).run();
	db.insert(sessions).values({ id: hashToken(token), userId, expiresAt: now + LIFETIME, createdAt: now, lastSeen: now, device: deviceName(userAgent) }).run();
	setCookie(cookies, url, token);
}

export function readSession(cookies: Cookies, url: URL, userAgent: string | null): App.Locals['user'] {
	const token = cookies.get(COOKIE);
	if (!token) return null;
	const id = hashToken(token);
	const row = db.select({
		id: users.id, name: users.name, isAdmin: users.isAdmin, color: users.color, settings: users.settings,
		expiresAt: sessions.expiresAt, lastSeen: sessions.lastSeen, device: sessions.device
	}).from(sessions).innerJoin(users, eq(users.id, sessions.userId)).where(eq(sessions.id, id)).get();
	const now = Date.now();
	if (!row || row.expiresAt < now) return null;
	// Wer die App nutzt, bleibt angemeldet
	if (row.expiresAt - now < LIFETIME - 7 * 86_400_000) {
		db.update(sessions).set({ expiresAt: now + LIFETIME }).where(eq(sessions.id, id)).run();
		setCookie(cookies, url, token);
	}
	if (now - (row.lastSeen ?? 0) > 3_600_000) {
		db.update(sessions).set({ lastSeen: now, device: row.device ?? deviceName(userAgent) }).where(eq(sessions.id, id)).run();
	}
	return { id: row.id, name: row.name, isAdmin: row.isAdmin, color: row.color, settings: readSettings(row.settings), isNew: row.settings == null };
}

export function endSession(cookies: Cookies) {
	const token = cookies.get(COOKIE);
	if (token) db.delete(sessions).where(eq(sessions.id, hashToken(token))).run();
	cookies.delete(COOKIE, { path: '/' });
}

/** Angemeldete Geräte. `key` ist nur der Anfang des Hashs, genug zum Abmelden. */
export function listSessions(userId: number, cookies: Cookies) {
	const current = hashToken(cookies.get(COOKIE) ?? '');
	return db.select().from(sessions).where(eq(sessions.userId, userId)).orderBy(desc(sessions.lastSeen)).all()
		.filter((s) => s.expiresAt > Date.now())
		.map((s) => ({ key: s.id.slice(0, 16), device: s.device ?? 'Unbekanntes Gerät', lastSeen: s.lastSeen, current: s.id === current }));
}
export function revokeSession(userId: number, key: string) {
	const hit = db.select({ id: sessions.id }).from(sessions).where(eq(sessions.userId, userId)).all().find((s) => s.id.slice(0, 16) === key);
	if (hit) db.delete(sessions).where(eq(sessions.id, hit.id)).run();
}
export function revokeOthers(userId: number, cookies: Cookies) {
	db.delete(sessions).where(and(eq(sessions.userId, userId), ne(sessions.id, hashToken(cookies.get(COOKIE) ?? '')))).run();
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
	await setPassword(userId, next);
	return true;
}

/** Setzt ein neues Passwort und meldet alle Geräte ab */
export async function setPassword(userId: number, next: string) {
	db.update(users).set({ passwordHash: await hashPassword(next) }).where(eq(users.id, userId)).run();
	db.delete(sessions).where(eq(sessions.userId, userId)).run();
}
