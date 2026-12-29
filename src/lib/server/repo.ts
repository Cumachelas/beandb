import { and, count, desc, eq, getTableColumns, sql } from 'drizzle-orm';
import { emptyValues, METHODS, type BrewValues, type MethodId } from '../methods.ts';
import { db } from './db.ts';
import { photoIds, setPhotos, type Owner } from './photos.ts';
import { brews, grinders, photos, products, recipes, roasters } from './schema.ts';
import { brewValues, InputError, isoDay, number, photoList, required, rowId, text, website } from './validate.ts';

type Obj = Record<string, unknown>;

// ---------- Listen ----------

export function listProducts() {
	return db.select({
		id: products.id, name: products.name, origin: products.origin, process: products.process, aromas: products.aromas,
		roasterId: products.roasterId, roaster: roasters.name,
		photo: sql<string | null>`(SELECT id FROM photos WHERE photos.productId = ${products.id} ORDER BY photos.createdAt LIMIT 1)`
	}).from(products).innerJoin(roasters, eq(roasters.id, products.roasterId))
		.orderBy(desc(products.createdAt)).all();
}
export type ProductItem = ReturnType<typeof listProducts>[number];

export function listRoasters() {
	return db.select({
		id: roasters.id, name: roasters.name, location: roasters.location,
		products: sql<number>`(SELECT count(*) FROM products WHERE products.roasterId = ${roasters.id})`,
		photo: sql<string | null>`(SELECT id FROM photos WHERE photos.roasterId = ${roasters.id} LIMIT 1)`
	}).from(roasters).orderBy(sql`${roasters.name} COLLATE NOCASE`).all();
}

export const listGrinders = () =>
	db.select({ id: grinders.id, name: grinders.name }).from(grinders).orderBy(sql`${grinders.name} COLLATE NOCASE`).all();

const brewItem = {
	id: brews.id, method: brews.method, dose: brews.dose, yield: brews.yield, time: brews.time, params: brews.params,
	rating: brews.rating, notes: brews.notes, brewedAt: brews.brewedAt, roastDate: brews.roastDate, grind: brews.grind,
	productId: brews.productId, product: products.name, roaster: roasters.name,
	photo: sql<string | null>`(SELECT id FROM photos WHERE photos.productId = ${brews.productId} ORDER BY photos.createdAt LIMIT 1)`
};
export function listBrews(userId: number, opts: { productId?: number; limit?: number } = {}) {
	return db.select(brewItem).from(brews)
		.innerJoin(products, eq(products.id, brews.productId)).innerJoin(roasters, eq(roasters.id, products.roasterId))
		.where(and(eq(brews.userId, userId), opts.productId ? eq(brews.productId, opts.productId) : undefined))
		.orderBy(desc(brews.brewedAt), desc(brews.id)).limit(opts.limit ?? 500).all();
}
export type BrewItem = ReturnType<typeof listBrews>[number];

export function listRecipes() {
	return db.select({
		id: recipes.id, name: recipes.name, method: recipes.method, dose: recipes.dose, yield: recipes.yield,
		time: recipes.time, params: recipes.params, productId: recipes.productId, product: products.name
	}).from(recipes).leftJoin(products, eq(products.id, recipes.productId))
		.orderBy(sql`${recipes.name} COLLATE NOCASE`).all();
}
export type RecipeItem = ReturnType<typeof listRecipes>[number];

// ---------- Einzelne Einträge ----------

export function getProduct(id: number) {
	const row = db.select({ ...getTableColumns(products), roaster: roasters.name }).from(products)
		.innerJoin(roasters, eq(roasters.id, products.roasterId)).where(eq(products.id, id)).get();
	return row && { ...row, photoIds: photoIds({ productId: id }) };
}
export type Product = NonNullable<ReturnType<typeof getProduct>>;

export function getRoaster(id: number) {
	const row = db.select().from(roasters).where(eq(roasters.id, id)).get();
	return row && { ...row, photoIds: photoIds({ roasterId: id }) };
}
export type Roaster = NonNullable<ReturnType<typeof getRoaster>>;

export function getRecipe(id: number) {
	return db.select({ ...getTableColumns(recipes), product: products.name, grinder: grinders.name }).from(recipes)
		.leftJoin(products, eq(products.id, recipes.productId)).leftJoin(grinders, eq(grinders.id, recipes.grinderId))
		.where(eq(recipes.id, id)).get();
}

/** Brühungen sind persönlich, deshalb immer mit Nutzer */
export function getBrew(id: number, userId: number) {
	const row = db.select({
		...getTableColumns(brews), product: products.name, roaster: roasters.name, grinder: grinders.name, recipe: recipes.name
	}).from(brews).innerJoin(products, eq(products.id, brews.productId)).innerJoin(roasters, eq(roasters.id, products.roasterId))
		.leftJoin(grinders, eq(grinders.id, brews.grinderId)).leftJoin(recipes, eq(recipes.id, brews.recipeId))
		.where(and(eq(brews.id, id), eq(brews.userId, userId))).get();
	return row && { ...row, photoIds: photoIds({ brewId: id }) };
}

export function pickValues(row: BrewValues): BrewValues {
	return {
		dose: row.dose, yield: row.yield, time: row.time, grinderId: row.grinderId, grind: row.grind,
		params: { ...row.params }, steps: row.steps.map((s) => ({ ...s }))
	};
}

// ---------- Vorausfüllen ----------

export interface Prefill {
	values: BrewValues;
	roastDate: string | null;
	source: 'rezept' | 'letzte' | null;
	/** Gemessene Zeiten vom letzten Mal bzw. Zielzeiten: nur Hinweis, nie als Messwert übernommen */
	target: { time: number | null; laps: Record<string, number> };
	last: { rating: number | null; notes: string | null; brewedAt: number } | null;
}

export function prefill(userId: number, productId: number, method: MethodId, recipeId?: number | null, fromId?: number | null): Prefill {
	const mine = eq(brews.userId, userId);
	const latest = (extra: Parameters<typeof and>[0]) =>
		db.select().from(brews).where(and(mine, extra)).orderBy(desc(brews.brewedAt), desc(brews.id)).limit(1).get();

	const same = latest(and(eq(brews.productId, productId), eq(brews.method, method)));
	const from = fromId ? latest(and(eq(brews.id, fromId), eq(brews.method, method))) : undefined;
	const recipe = recipeId ? db.select().from(recipes).where(and(eq(recipes.id, recipeId), eq(recipes.method, method))).get() : undefined;
	const base = recipe ?? from ?? same;

	const values = base ? pickValues(base) : emptyValues();
	const target: Prefill['target'] = { time: values.time, laps: {} };
	values.time = null;
	for (const f of METHODS[method].fields) {
		if (f.type !== 'time' || !f.lap) continue;
		const v = values.params[f.key];
		if (typeof v === 'number') target.laps[f.key] = v;
		delete values.params[f.key];
	}

	// Ausrüstung bleibt meist gleich, auch bei einem anderen Produkt
	const gear = latest(eq(brews.method, method));
	if (gear) {
		values.grinderId ??= gear.grinderId;
		for (const f of METHODS[method].fields) {
			if (f.equipment && values.params[f.key] === undefined && gear.params[f.key] !== undefined) values.params[f.key] = gear.params[f.key];
		}
	}

	return {
		values,
		target,
		roastDate: latest(eq(brews.productId, productId))?.roastDate ?? null,
		source: recipe ? 'rezept' : base ? 'letzte' : null,
		last: same ? { rating: same.rating, notes: same.notes, brewedAt: same.brewedAt } : null
	};
}

// ---------- Speichern ----------

function findOrCreate(table: typeof roasters | typeof grinders, name: string): number {
	const hit = db.select({ id: table.id }).from(table).where(sql`${table.name} = ${name} COLLATE NOCASE`).get();
	return hit?.id ?? db.insert(table).values({ name }).returning({ id: table.id }).get().id;
}

function resolveGrinder(v: BrewValues, newGrinder: unknown) {
	const name = text(newGrinder, 'Mühle', 80);
	if (name) v.grinderId = findOrCreate(grinders, name);
	else if (v.grinderId && !db.select({ id: grinders.id }).from(grinders).where(eq(grinders.id, v.grinderId)).get()) v.grinderId = null;
}

export async function saveProduct(userId: number, p: Obj, id?: number): Promise<number> {
	const name = required(p.name, 'Name', 120);
	const roaster = required(p.roaster, 'Hersteller', 120);
	const pics = photoList(p.photoIds);
	const row = {
		name, origin: text(p.origin, 'Herkunft'), variety: text(p.variety, 'Varietät'), process: text(p.process, 'Aufbereitung'),
		roastLevel: text(p.roastLevel, 'Röstgrad', 40), aromas: text(p.aromas, 'Aromen'), notes: text(p.notes, 'Notiz', 2000)
	};
	const saved = db.transaction(() => {
		const data = { ...row, roasterId: findOrCreate(roasters, roaster) };
		if (!id) return db.insert(products).values(data).returning({ id: products.id }).get().id;
		db.update(products).set(data).where(eq(products.id, id)).run();
		return id;
	});
	await setPhotos({ productId: saved }, userId, pics);
	return saved;
}

export async function saveRoaster(userId: number, p: Obj, id?: number): Promise<number> {
	const data = {
		name: required(p.name, 'Name', 120), location: text(p.location, 'Ort'), website: website(p.website), notes: text(p.notes, 'Notiz', 2000)
	};
	const pics = photoList(p.photoIds, 1);
	const twin = db.select({ id: roasters.id }).from(roasters).where(sql`${roasters.name} = ${data.name} COLLATE NOCASE`).get();
	if (twin && twin.id !== id) throw new InputError(`„${data.name}“ gibt es schon.`);
	if (id) db.update(roasters).set(data).where(eq(roasters.id, id)).run();
	const saved = id ?? db.insert(roasters).values(data).returning({ id: roasters.id }).get().id;
	await setPhotos({ roasterId: saved }, userId, pics);
	return saved;
}

export function saveGrinder(rawName: unknown, id?: number) {
	const name = required(rawName, 'Name', 80);
	const twin = db.select({ id: grinders.id }).from(grinders).where(sql`${grinders.name} = ${name} COLLATE NOCASE`).get();
	if (twin && twin.id !== id) throw new InputError(`„${name}“ gibt es schon.`);
	if (id) db.update(grinders).set({ name }).where(eq(grinders.id, id)).run();
	else db.insert(grinders).values({ name }).run();
}

const productExists = (id: number | null) =>
	id != null && !!db.select({ id: products.id }).from(products).where(eq(products.id, id)).get();

export function saveRecipe(method: MethodId, p: Obj, id?: number): number {
	const values = brewValues(method, p.values);
	const productId = rowId(p.productId);
	const data = {
		name: required(p.name, 'Name', 120), productId: productExists(productId) ? productId : null, notes: text(p.notes, 'Notiz', 2000)
	};
	return db.transaction(() => {
		resolveGrinder(values, p.newGrinder);
		if (!id) return db.insert(recipes).values({ ...data, ...values, method }).returning({ id: recipes.id }).get().id;
		db.update(recipes).set({ ...data, ...values }).where(eq(recipes.id, id)).run();
		return id;
	});
}

export async function saveBrew(userId: number, method: MethodId, p: Obj, id?: number): Promise<number> {
	const values = brewValues(method, p.values);
	const productId = rowId(p.productId);
	if (!productId || !productExists(productId)) throw new InputError('Das Produkt gibt es nicht mehr.');
	const pics = photoList(p.photoIds);
	const recipeId = rowId(p.recipeId);
	const clientKey = text(p.clientKey, 'Schlüssel', 64);
	const data = {
		rating: number(p.rating, 'Bewertung', 1, 5), notes: text(p.notes, 'Notiz', 2000), roastDate: isoDay(p.roastDate, 'Röstdatum')
	};
	const brewedAt = number(p.brewedAt, 'Zeitpunkt', 0, Date.now() + 86_400_000);

	const saved = db.transaction(() => {
		if (id) {
			resolveGrinder(values, p.newGrinder);
			db.update(brews).set({ ...data, ...values, ...(brewedAt ? { brewedAt } : {}) }).where(and(eq(brews.id, id), eq(brews.userId, userId))).run();
			return id;
		}
		// Kam die erste Antwort nicht an, wird derselbe Eintrag nochmal gesendet
		const twin = clientKey && db.select({ id: brews.id }).from(brews).where(and(eq(brews.userId, userId), eq(brews.clientKey, clientKey))).get();
		if (twin) return twin.id;
		resolveGrinder(values, p.newGrinder);
		const recipe = recipeId ? db.select({ id: recipes.id }).from(recipes).where(eq(recipes.id, recipeId)).get() : undefined;
		return db.insert(brews).values({
			...data, ...values, userId, productId, method, clientKey, recipeId: recipe?.id ?? null, brewedAt: brewedAt || Date.now()
		}).returning({ id: brews.id }).get().id;
	});
	await setPhotos({ brewId: saved }, userId, pics);
	return saved;
}

// ---------- Löschen ----------

async function dropPhotos(owner: Owner, userId: number) {
	await setPhotos(owner, userId, []);
}

export async function deleteProduct(userId: number, id: number) {
	const n = db.select({ n: count() }).from(brews).where(eq(brews.productId, id)).get()!.n;
	if (n) throw new InputError(`Zu diesem Produkt gibt es noch ${n === 1 ? 'eine Brühung' : `${n} Brühungen`} (auch von anderen Nutzern).`);
	await dropPhotos({ productId: id }, userId);
	db.delete(products).where(eq(products.id, id)).run();
}

export async function deleteRoaster(userId: number, id: number) {
	const n = db.select({ n: count() }).from(products).where(eq(products.roasterId, id)).get()!.n;
	if (n) throw new InputError(`Von diesem Hersteller gibt es noch ${n === 1 ? 'ein Produkt' : `${n} Produkte`}.`);
	await dropPhotos({ roasterId: id }, userId);
	db.delete(roasters).where(eq(roasters.id, id)).run();
}

export function deleteGrinder(id: number) {
	const used = db.select({ id: brews.id }).from(brews).where(eq(brews.grinderId, id)).limit(1).get()
		?? db.select({ id: recipes.id }).from(recipes).where(eq(recipes.grinderId, id)).limit(1).get();
	if (used) throw new InputError('Diese Mühle steckt noch in Brühungen oder Rezepten.');
	db.delete(grinders).where(eq(grinders.id, id)).run();
}

export const deleteRecipe = (id: number) => db.delete(recipes).where(eq(recipes.id, id)).run();

export async function deleteBrew(userId: number, id: number) {
	if (!getBrew(id, userId)) return;
	await dropPhotos({ brewId: id }, userId);
	db.delete(brews).where(eq(brews.id, id)).run();
}

export function canSeePhoto(id: string, userId: number): boolean {
	const p = db.select({ userId: photos.userId, roasterId: photos.roasterId, productId: photos.productId }).from(photos).where(eq(photos.id, id)).get();
	return !!p && (p.userId === userId || p.roasterId != null || p.productId != null);
}
