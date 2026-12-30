import { and, desc, eq, inArray } from 'drizzle-orm';
import { newCups, type Cup } from '../tasting.ts';
import { db } from './db.ts';
import { products, tastings } from './schema.ts';
import { InputError, rowId, scale, tags, text } from './validate.ts';

const own = (userId: number, id: number) => and(eq(tastings.id, id), eq(tastings.userId, userId));
const open = (userId: number, id: number) => {
	const t = db.select().from(tastings).where(own(userId, id)).get();
	if (!t) throw new InputError('Die Verkostung gibt es nicht mehr.');
	if (t.revealedAt) throw new InputError('Die Verkostung ist schon aufgelöst.');
	return t;
};

export const listTastings = (userId: number) =>
	db.select().from(tastings).where(eq(tastings.userId, userId)).orderBy(desc(tastings.createdAt), desc(tastings.id)).all().map((t) => ({
		id: t.id, name: t.name, createdAt: t.createdAt, revealed: t.revealedAt != null, cups: t.cups.length,
		winner: t.revealedAt ? ranking(t.cups)[0]?.name ?? null : null
	}));

const ranking = (cups: Cup[]) => [...cups].sort((a, b) => (b.score ?? 0) - (a.score ?? 0));

/** Bis zum Auflösen verlassen die Namen den Server nur auf der Seite zum Einschenken */
export function getTasting(userId: number, id: number, prepare = false) {
	const t = db.select().from(tastings).where(own(userId, id)).get();
	if (!t) return;
	const revealed = t.revealedAt != null;
	const show = revealed || prepare;
	const alive = new Set(show ? db.select({ id: products.id }).from(products).where(inArray(products.id, t.cups.map((c) => c.productId))).all().map((p) => p.id) : []);
	const cups = (revealed ? ranking(t.cups) : [...t.cups].sort((a, b) => a.code.localeCompare(b.code)));
	return {
		id: t.id, name: t.name, createdAt: t.createdAt, revealed,
		cups: cups.map(({ code, score, flavors, notes, productId, name }) => ({ code, score, flavors, notes, coffee: show ? { id: alive.has(productId) ? productId : null, name } : null }))
	};
}
export type Tasting = NonNullable<ReturnType<typeof getTasting>>;

export function createTasting(userId: number, p: Record<string, unknown>): number {
	const ids = [...new Set((Array.isArray(p.products) ? p.products : []).map(rowId).filter((x) => x != null))];
	if (ids.length < 2) throw new InputError('Wähle mindestens zwei Kaffees.');
	if (ids.length > 8) throw new InputError('Höchstens acht Kaffees auf einmal.');
	const rows = db.select({ id: products.id, name: products.name }).from(products).where(inArray(products.id, ids)).all();
	if (rows.length !== ids.length) throw new InputError('Einen der Kaffees gibt es nicht mehr.');
	return db.insert(tastings).values({ userId, name: text(p.name, 'Name', 80), cups: newCups(rows) }).returning({ id: tastings.id }).get().id;
}

function scored(cups: Cup[], raw: unknown): Cup[] {
	const by = new Map((Array.isArray(raw) ? raw : []).map((c) => [String(c?.code), c as Record<string, unknown>]));
	return cups.map((c) => {
		const v = by.get(c.code);
		return v ? { ...c, score: scale(v.score, 1, 9), flavors: tags(v.flavors, 'Aromen'), notes: text(v.notes, 'Notiz', 500) } : c;
	});
}

/** Noten speichern und auflösen, danach lässt sich nichts mehr ändern */
export function revealTasting(userId: number, id: number, p: Record<string, unknown>) {
	const cups = scored(open(userId, id).cups, p.cups);
	if (cups.some((c) => c.score == null)) throw new InputError('Gib zuerst jeder Tasse eine Note.');
	db.update(tastings).set({ cups, revealedAt: Date.now() }).where(own(userId, id)).run();
}
export const deleteTasting = (userId: number, id: number) => db.delete(tastings).where(own(userId, id)).run();
