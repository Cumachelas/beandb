import { and, asc, count, desc, eq, getTableColumns, isNull, or, sql, type SQL } from 'drizzle-orm';
import { ROAST_FOR } from '../coffee.ts';
import { isoDay as localDay } from '../format.ts';
import { emptyValues, METHODS, type BrewValues, type MethodId } from '../methods.ts';
import { db, outer } from './db.ts';
import { photoIds, setPhotos } from './photos.ts';
import { bags, brewers, brews, careLog, cares, grinders, marks, photos, products, recipes, roasters, users, waters } from './schema.ts';
import {
	brewValues, InputError, isoDay, number, oneOf, originList, photoList, required, rowId, scale, tags, tasteScores, text, website
} from './validate.ts';

type Obj = Record<string, unknown>;
export type MarkKind = 'favorit' | 'wunsch';

const productPhoto = (id: typeof products.id | typeof brews.productId) =>
	sql<string | null>`(SELECT id FROM photos WHERE photos.productId = ${outer(id)} ORDER BY photos.createdAt LIMIT 1)`;

// ---------- Packungen ----------

function selectBags(where?: SQL) {
	return db.select({
		...getTableColumns(bags),
		/** Verbrauch über alle Nutzer, die Packung steht ja in derselben Küche */
		used: sql<number>`(SELECT coalesce(sum(dose), 0) FROM brews WHERE brews.bagId = ${outer(bags.id)})`,
		brewCount: sql<number>`(SELECT count(*) FROM brews WHERE brews.bagId = ${outer(bags.id)})`
	}).from(bags).where(where).orderBy(desc(sql`coalesce(${bags.roastDate}, date(${bags.createdAt} / 1000, 'unixepoch'))`), desc(bags.id));
}
export const listBags = (productId: number) => selectBags(eq(bags.productId, productId)).all();
export type Bag = ReturnType<typeof listBags>[number];

// ---------- Kaffees und Hersteller ----------

export function listProducts(userId: number) {
	const mine = (what: SQL) => sql`(SELECT ${what} FROM brews WHERE brews.productId = ${outer(products.id)} AND brews.userId = ${userId})`;
	const mark = (kind: MarkKind) =>
		sql<boolean>`EXISTS (SELECT 1 FROM marks WHERE marks.productId = ${outer(products.id)} AND marks.userId = ${userId} AND marks.kind = ${kind})`.mapWith(Boolean);
	const rows = db.select({
		id: products.id, name: products.name, origins: products.origins, roastFor: products.roastFor, roast: products.roast, flavors: products.flavors,
		decaf: products.decaf, roasterId: products.roasterId, roaster: roasters.name, createdAt: products.createdAt,
		photo: productPhoto(products.id), favorite: mark('favorit'), wish: mark('wunsch'),
		brews: mine(sql`count(*)`) as SQL<number>, lastBrewed: mine(sql`max(brewedAt)`) as SQL<number | null>, rating: mine(sql`avg(rating)`) as SQL<number | null>
	}).from(products).innerJoin(roasters, eq(roasters.id, products.roasterId)).orderBy(desc(products.createdAt), desc(products.id)).all();

	const open = new Map<number, Bag>();
	for (const b of selectBags(isNull(bags.finishedAt)).all()) if (!open.has(b.productId)) open.set(b.productId, b);
	return rows.map((r) => ({ ...r, bag: open.get(r.id) ?? null }));
}
export type ProductItem = ReturnType<typeof listProducts>[number];

/** Kurze Liste für Auswahlfelder */
export const productOptions = () =>
	db.select({ id: products.id, name: products.name, roaster: roasters.name }).from(products)
		.innerJoin(roasters, eq(roasters.id, products.roasterId)).orderBy(sql`${products.name} COLLATE NOCASE`).all();

export function listRoasters() {
	return db.select({
		id: roasters.id, name: roasters.name, location: roasters.location,
		products: sql<number>`(SELECT count(*) FROM products WHERE products.roasterId = ${outer(roasters.id)})`,
		photo: sql<string | null>`(SELECT id FROM photos WHERE photos.roasterId = ${outer(roasters.id)} LIMIT 1)`
	}).from(roasters).orderBy(sql`${roasters.name} COLLATE NOCASE`).all();
}
export type RoasterItem = ReturnType<typeof listRoasters>[number];

export function getProduct(id: number, userId: number) {
	const row = db.select({ ...getTableColumns(products), roaster: roasters.name }).from(products)
		.innerJoin(roasters, eq(roasters.id, products.roasterId)).where(eq(products.id, id)).get();
	if (!row) return;
	const set = new Set(db.select({ kind: marks.kind }).from(marks).where(and(eq(marks.productId, id), eq(marks.userId, userId))).all().map((m) => m.kind));
	return { ...row, photoIds: photoIds({ productId: id }), bags: listBags(id), favorite: set.has('favorit'), wish: set.has('wunsch') };
}
export const getProductUrl = (id: number) => db.select({ url: products.url }).from(products).where(eq(products.id, id)).get()?.url ?? null;
export type Product = NonNullable<ReturnType<typeof getProduct>>;

export function getRoaster(id: number) {
	const row = db.select().from(roasters).where(eq(roasters.id, id)).get();
	return row && { ...row, photoIds: photoIds({ roasterId: id }) };
}
export type Roaster = NonNullable<ReturnType<typeof getRoaster>>;

// ---------- Geräte ----------

export const listGrinders = () =>
	db.select({
		id: grinders.id, name: grinders.name, step: grinders.step, notes: grinders.notes,
		used: sql<number>`(SELECT count(*) FROM brews WHERE brews.grinderId = ${outer(grinders.id)})`
	}).from(grinders).orderBy(sql`${grinders.name} COLLATE NOCASE`).all();
export type Grinder = ReturnType<typeof listGrinders>[number];

export const listBrewers = (method?: MethodId) =>
	db.select({
		id: brewers.id, name: brewers.name, method: brewers.method, notes: brewers.notes,
		used: sql<number>`(SELECT count(*) FROM brews WHERE brews.brewerId = ${outer(brewers.id)})`
	}).from(brewers).where(method ? eq(brewers.method, method) : undefined).orderBy(sql`${brewers.name} COLLATE NOCASE`).all();
export type Brewer = ReturnType<typeof listBrewers>[number];

// ---------- Brühungen ----------

const shares = sql`json_extract(${users.settings}, '$.share') = 1`;
const brewItem = {
	id: brews.id, method: brews.method, dose: brews.dose, yield: brews.yield, time: brews.time, params: brews.params, grind: brews.grind,
	grinderId: brews.grinderId, rating: brews.rating, balance: brews.balance, strength: brews.strength, notes: brews.notes, brewedAt: brews.brewedAt,
	uneven: brews.uneven, roastDate: bags.roastDate, frozenAt: bags.frozenAt, thawedAt: bags.thawedAt, productId: brews.productId, product: products.name, roaster: roasters.name, userId: brews.userId, by: users.name,
	photo: productPhoto(brews.productId)
};
export interface BrewFilter { productId?: number; method?: MethodId; rating?: number; q?: string; limit?: number; offset?: number }

function brewQuery(where: SQL | undefined, f: BrewFilter) {
	const like = f.q ? `%${f.q.replace(/[\\%_]/g, '\\$&')}%` : null;
	return db.select(brewItem).from(brews)
		.innerJoin(products, eq(products.id, brews.productId)).innerJoin(roasters, eq(roasters.id, products.roasterId))
		.innerJoin(users, eq(users.id, brews.userId)).leftJoin(bags, eq(bags.id, brews.bagId))
		.where(and(
			where,
			f.productId ? eq(brews.productId, f.productId) : undefined,
			f.method ? eq(brews.method, f.method) : undefined,
			f.rating ? sql`${brews.rating} >= ${f.rating}` : undefined,
			like ? sql`(${products.name} LIKE ${like} ESCAPE '\\' OR ${roasters.name} LIKE ${like} ESCAPE '\\' OR ${brews.notes} LIKE ${like} ESCAPE '\\')` : undefined
		))
		.orderBy(desc(brews.brewedAt), desc(brews.id)).limit(f.limit ?? 500).offset(f.offset ?? 0).all();
}
export const listBrews = (userId: number, f: BrewFilter = {}) => brewQuery(eq(brews.userId, userId), f);
export type BrewItem = ReturnType<typeof listBrews>[number];

/** Brühungen anderer Nutzer, die das Teilen eingeschaltet haben */
export const listSharedBrews = (userId: number, f: BrewFilter = {}) => brewQuery(and(sql`${brews.userId} <> ${userId}`, shares), f);

/** Eigene Brühung, oder eine geteilte zum Ansehen (`mine` = false) */
export function getBrew(id: number, userId: number) {
	const row = db.select({
		...getTableColumns(brews), product: products.name, roaster: roasters.name, roasterId: products.roasterId, grinder: grinders.name, brewer: brewers.name,
		recipe: recipes.name, by: users.name, roastDate: bags.roastDate, frozenAt: bags.frozenAt, thawedAt: bags.thawedAt, bagPrice: bags.price, bagWeight: bags.weight
	}).from(brews).innerJoin(products, eq(products.id, brews.productId)).innerJoin(roasters, eq(roasters.id, products.roasterId))
		.innerJoin(users, eq(users.id, brews.userId)).leftJoin(bags, eq(bags.id, brews.bagId)).leftJoin(brewers, eq(brewers.id, brews.brewerId))
		.leftJoin(grinders, eq(grinders.id, brews.grinderId)).leftJoin(recipes, eq(recipes.id, brews.recipeId))
		.where(and(eq(brews.id, id), or(eq(brews.userId, userId), shares))).get();
	return row && { ...row, mine: row.userId === userId, photoIds: photoIds({ brewId: id }) };
}
export function getOwnBrew(id: number, userId: number) {
	const brew = getBrew(id, userId);
	return brew?.mine ? brew : undefined;
}

// ---------- Rezepte ----------

export function listRecipes(f: { method?: MethodId; productId?: number } = {}) {
	return db.select({
		id: recipes.id, name: recipes.name, method: recipes.method, dose: recipes.dose, yield: recipes.yield, time: recipes.time, params: recipes.params,
		source: recipes.source, productId: recipes.productId, product: products.name, by: users.name,
		used: sql<number>`(SELECT count(*) FROM brews WHERE brews.recipeId = ${outer(recipes.id)})`,
		rating: sql<number | null>`(SELECT avg(rating) FROM brews WHERE brews.recipeId = ${outer(recipes.id)})`
	}).from(recipes).leftJoin(products, eq(products.id, recipes.productId)).leftJoin(users, eq(users.id, recipes.userId))
		.where(and(f.method ? eq(recipes.method, f.method) : undefined, f.productId ? eq(recipes.productId, f.productId) : undefined))
		.orderBy(sql`${recipes.name} COLLATE NOCASE`).all();
}
export type RecipeItem = ReturnType<typeof listRecipes>[number];

export function getRecipe(id: number) {
	return db.select({ ...getTableColumns(recipes), product: products.name, grinder: grinders.name, brewer: brewers.name, by: users.name }).from(recipes)
		.leftJoin(products, eq(products.id, recipes.productId)).leftJoin(grinders, eq(grinders.id, recipes.grinderId))
		.leftJoin(brewers, eq(brewers.id, recipes.brewerId)).leftJoin(users, eq(users.id, recipes.userId))
		.where(eq(recipes.id, id)).get();
}

export function pickValues(row: BrewValues): BrewValues {
	return {
		dose: row.dose, yield: row.yield, time: row.time, brewerId: row.brewerId, grinderId: row.grinderId, grind: row.grind,
		params: { ...row.params }, steps: row.steps.map((s) => ({ ...s }))
	};
}

// ---------- Vorausfüllen ----------

export interface Prefill {
	values: BrewValues;
	bagId: number | null;
	source: 'rezept' | 'letzte' | null;
	/** Gemessene Zeiten vom letzten Mal bzw. Zielzeiten: nur Hinweis, nie als Messwert übernommen */
	target: { time: number | null; laps: Record<string, number> };
	last: {
		id: number; rating: number | null; notes: string | null; brewedAt: number; balance: number | null; strength: number | null; uneven: boolean;
		dose: number | null; yield: number | null; time: number | null; grind: string | null; params: BrewValues['params'];
	} | null;
}

/** Messungen im Glas gelten nur für die eine Brühung */
const MEASURED = ['tds'];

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
		const v = values.params[f.key];
		if (f.type === 'time' && f.lap) {
			if (typeof v === 'number') target.laps[f.key] = v;
		} else if (!MEASURED.includes(f.key)) continue;
		delete values.params[f.key];
	}

	// Ausrüstung bleibt meist gleich, auch bei einem anderen Kaffee
	const gear = latest(eq(brews.method, method));
	if (gear) {
		values.grinderId ??= gear.grinderId;
		values.brewerId ??= gear.brewerId;
		for (const f of METHODS[method].fields) {
			if (f.equipment && values.params[f.key] === undefined && gear.params[f.key] !== undefined) values.params[f.key] = gear.params[f.key];
		}
	}
	// Rezepte kennen den Mahlgrad oft nicht, die letzte Brühung mit derselben Mühle schon
	if (!values.grind && same?.grind && same.grinderId === values.grinderId) values.grind = same.grind;

	const open = listBags(productId).filter((b) => !b.finishedAt);
	const lastBag = latest(eq(brews.productId, productId))?.bagId;
	return {
		values,
		target,
		bagId: (open.find((b) => b.id === lastBag) ?? open[0])?.id ?? null,
		source: recipe ? 'rezept' : base ? 'letzte' : null,
		last: same ? {
			id: same.id, rating: same.rating, notes: same.notes, brewedAt: same.brewedAt, balance: same.balance, strength: same.strength, uneven: same.uneven,
			dose: same.dose, yield: same.yield, time: same.time, grind: same.grind, params: same.params
		} : null
	};
}

// ---------- Speichern ----------

const exists = (table: typeof products | typeof brewers | typeof recipes | typeof users, id: number | null) =>
	id != null && !!db.select({ id: table.id }).from(table).where(eq(table.id, id)).get();

const byName = (table: typeof roasters | typeof grinders, name: string) =>
	db.select({ id: table.id }).from(table).where(sql`${table.name} = ${name} COLLATE NOCASE`).get();

function findOrCreate(table: typeof roasters | typeof grinders, name: string): number {
	return byName(table, name)?.id ?? db.insert(table).values({ name }).returning({ id: table.id }).get().id;
}

/** Neue Geräte aus dem Formular anlegen, gelöschte vergessen */
function resolveGear(method: MethodId, v: BrewValues, p: Obj) {
	const grinder = text(p.newGrinder, 'Mühle', 80);
	if (grinder) v.grinderId = findOrCreate(grinders, grinder);
	else if (v.grinderId && !db.select({ id: grinders.id }).from(grinders).where(eq(grinders.id, v.grinderId)).get()) v.grinderId = null;
	const brewer = text(p.newBrewer, 'Gerät', 80);
	if (brewer) v.brewerId = saveBrewer({ name: brewer, method }, undefined, true);
	else if (!exists(brewers, v.brewerId)) v.brewerId = null;
}

function bagData(raw: unknown) {
	const b = (typeof raw === 'object' && raw !== null ? raw : {}) as Obj;
	const roastDate = isoDay(b.roastDate, 'Röstdatum');
	const frozenAt = isoDay(b.frozenAt, 'Eingefroren am');
	const thawedAt = frozenAt ? isoDay(b.thawedAt, 'Aufgetaut am') : null;
	if (roastDate && frozenAt && frozenAt < roastDate) throw new InputError('Eingefroren vor dem Rösten? Prüfe die Daten.');
	if (frozenAt && thawedAt && thawedAt < frozenAt) throw new InputError('Aufgetaut vor dem Einfrieren? Prüfe die Daten.');
	return {
		roastDate, frozenAt, thawedAt, weight: number(b.weight, 'Inhalt', 1, 50_000), price: number(b.price, 'Preis', 0, 10_000),
		notes: text(b.notes, 'Notiz', 500)
	};
}
const hasBag = (b: ReturnType<typeof bagData>) => b.roastDate != null || b.weight != null || b.price != null;

export async function saveProduct(userId: number, p: Obj, id?: number): Promise<number> {
	const roaster = required(p.roaster, 'Hersteller', 120);
	const origins = originList(p.origins);
	const row = {
		name: required(p.name, 'Name', 120), origins, kind: oneOf(p.kind, ['single', 'blend'] as const),
		roastFor: oneOf(p.roastFor, ROAST_FOR.map((r) => r.id)), roast: scale(p.roast, 1, 5), flavors: tags(p.flavors, 'Aromen'),
		arabica: scale(p.arabica, 0, 100), decaf: p.decaf === true, certs: tags(p.certs, 'Zertifikate', 10), score: number(p.score, 'SCA-Punkte', 0, 100),
		url: website(p.url, 'Link'), notes: text(p.notes, 'Notiz', 2000)
	};
	const pics = photoList(p.photoIds);
	const bag = bagData(p.bag);
	const saved = db.transaction(() => {
		const data = { ...row, roasterId: findOrCreate(roasters, roaster) };
		if (id) {
			db.update(products).set(data).where(eq(products.id, id)).run();
			return id;
		}
		const created = db.insert(products).values(data).returning({ id: products.id }).get().id;
		if (hasBag(bag)) db.insert(bags).values({ ...bag, productId: created }).run();
		if (p.wish === true) db.insert(marks).values({ userId, productId: created, kind: 'wunsch' }).run();
		return created;
	});
	await setPhotos({ productId: saved }, userId, pics);
	return saved;
}

/** Schaltet einen Merker um und liefert den neuen Zustand */
export function toggleMark(userId: number, productId: number, kind: MarkKind): boolean {
	if (!exists(products, productId)) throw new InputError('Den Kaffee gibt es nicht mehr.');
	const gone = db.delete(marks).where(and(eq(marks.userId, userId), eq(marks.productId, productId), eq(marks.kind, kind))).run().changes;
	if (gone) return false;
	db.insert(marks).values({ userId, productId, kind }).run();
	return true;
}

export function saveBag(productId: number, p: Obj, id?: number) {
	const data = bagData(p);
	if (!exists(products, productId)) throw new InputError('Den Kaffee gibt es nicht mehr.');
	if (id) db.update(bags).set(data).where(and(eq(bags.id, id), eq(bags.productId, productId))).run();
	else {
		db.insert(bags).values({ ...data, productId }).run();
		// Gekauft, also kein Wunsch mehr
		db.delete(marks).where(and(eq(marks.productId, productId), eq(marks.kind, 'wunsch'))).run();
	}
}
/** Heute ein- oder auftauen */
export function freezeBag(id: number, on: boolean) {
	const b = db.select().from(bags).where(eq(bags.id, id)).get();
	if (!b) return;
	const today = localDay(Date.now());
	// Am selben Tag wieder rausgenommen: war nie richtig drin
	if (!on) db.update(bags).set(b.frozenAt === today ? { frozenAt: null, thawedAt: null } : { thawedAt: today }).where(eq(bags.id, id)).run();
	else if (b.thawedAt) throw new InputError('Schon einmal aufgetaut. Nochmal einfrieren schadet dem Kaffee.');
	else db.update(bags).set({ frozenAt: today, thawedAt: null }).where(eq(bags.id, id)).run();
}
export const finishBag = (id: number, done: boolean) =>
	db.update(bags).set({ finishedAt: done ? Date.now() : null }).where(eq(bags.id, id)).run();
export const deleteBag = (id: number) => db.delete(bags).where(eq(bags.id, id)).run();

export async function saveRoaster(userId: number, p: Obj, id?: number): Promise<number> {
	const data = {
		name: required(p.name, 'Name', 120), location: text(p.location, 'Ort'), website: website(p.website), notes: text(p.notes, 'Notiz', 2000)
	};
	const pics = photoList(p.photoIds, 1);
	const twin = byName(roasters, data.name);
	if (twin && twin.id !== id) throw new InputError(`„${data.name}“ gibt es schon.`);
	if (id) db.update(roasters).set(data).where(eq(roasters.id, id)).run();
	const saved = id ?? db.insert(roasters).values(data).returning({ id: roasters.id }).get().id;
	await setPhotos({ roasterId: saved }, userId, pics);
	return saved;
}

export function saveGrinder(p: Obj, id?: number) {
	const data = { name: required(p.name, 'Name', 80), step: number(p.step, 'Schrittweite', 0.01, 100), notes: text(p.notes, 'Notiz', 500) };
	const twin = byName(grinders, data.name);
	if (twin && twin.id !== id) throw new InputError(`„${data.name}“ gibt es schon.`);
	if (id) db.update(grinders).set(data).where(eq(grinders.id, id)).run();
	else db.insert(grinders).values(data).run();
}

export function saveBrewer(p: Obj, id?: number, reuse = false): number {
	const method = oneOf(p.method, Object.keys(METHODS) as MethodId[]);
	if (!method) throw new InputError('Die Zubereitungsart fehlt.');
	const data = { name: required(p.name, 'Name', 80), method, notes: text(p.notes, 'Notiz', 500) };
	const twin = db.select({ id: brewers.id }).from(brewers).where(and(eq(brewers.method, method), sql`${brewers.name} = ${data.name} COLLATE NOCASE`)).get();
	if (twin && twin.id !== id) {
		if (reuse) return twin.id;
		throw new InputError(`„${data.name}“ gibt es schon.`);
	}
	if (!id) return db.insert(brewers).values(data).returning({ id: brewers.id }).get().id;
	db.update(brewers).set(data).where(eq(brewers.id, id)).run();
	return id;
}

export function saveRecipe(userId: number, method: MethodId, p: Obj, id?: number): number {
	const values = brewValues(method, p.values);
	const productId = rowId(p.productId);
	const data = {
		name: required(p.name, 'Name', 120), productId: exists(products, productId) ? productId : null, source: text(p.source, 'Quelle', 300),
		notes: text(p.notes, 'Notiz', 2000)
	};
	return db.transaction(() => {
		resolveGear(method, values, p);
		if (!id) return db.insert(recipes).values({ ...data, ...values, method, userId }).returning({ id: recipes.id }).get().id;
		db.update(recipes).set({ ...data, ...values }).where(eq(recipes.id, id)).run();
		return id;
	});
}

export async function saveBrew(userId: number, method: MethodId, p: Obj, id?: number): Promise<number> {
	const values = brewValues(method, p.values);
	const productId = rowId(p.productId);
	if (!productId || !exists(products, productId)) throw new InputError('Den Kaffee gibt es nicht mehr.');
	const pics = photoList(p.photoIds);
	const recipeId = rowId(p.recipeId);
	const clientKey = text(p.clientKey, 'Schlüssel', 64);
	const uneven = p.uneven === true;
	const data = {
		rating: scale(p.rating, 1, 5), uneven, balance: uneven ? null : scale(p.balance, -2, 2), strength: scale(p.strength, -2, 2), taste: tasteScores(p.taste),
		flavors: tags(p.flavors, 'Aromen'), notes: text(p.notes, 'Notiz', 2000)
	};
	const newBag = p.newBag ? bagData(p.newBag) : null;
	const brewedAt = number(p.brewedAt, 'Zeitpunkt', 0, Date.now() + 86_400_000);

	const saved = db.transaction(() => {
		// Kam die erste Antwort nicht an, wird derselbe Eintrag nochmal gesendet
		const twin = !id && clientKey && db.select({ id: brews.id }).from(brews).where(and(eq(brews.userId, userId), eq(brews.clientKey, clientKey))).get();
		if (twin) return twin.id;

		resolveGear(method, values, p);
		const wantedBag = rowId(p.bagId);
		const bagId = newBag && hasBag(newBag)
			? db.insert(bags).values({ ...newBag, productId }).returning({ id: bags.id }).get().id
			: wantedBag ? db.select({ id: bags.id }).from(bags).where(and(eq(bags.id, wantedBag), eq(bags.productId, productId))).get()?.id ?? null : null;
		if (id) {
			db.update(brews).set({ ...data, ...values, bagId, ...(brewedAt ? { brewedAt } : {}) }).where(and(eq(brews.id, id), eq(brews.userId, userId))).run();
			return id;
		}
		return db.insert(brews).values({
			...data, ...values, bagId, userId, productId, method, clientKey, recipeId: exists(recipes, recipeId) ? recipeId : null, brewedAt: brewedAt || Date.now()
		}).returning({ id: brews.id }).get().id;
	});
	await setPhotos({ brewId: saved }, userId, pics);
	return saved;
}

/** Bewertung nachtragen, ohne das ganze Formular zu öffnen */
export function rateBrew(userId: number, id: number, rating: unknown) {
	db.update(brews).set({ rating: scale(rating, 1, 5) }).where(and(eq(brews.id, id), eq(brews.userId, userId))).run();
}

// ---------- Löschen ----------

export async function deleteProduct(userId: number, id: number) {
	const n = db.select({ n: count() }).from(brews).where(eq(brews.productId, id)).get()!.n;
	if (n) throw new InputError(`Zu diesem Kaffee gibt es noch ${n === 1 ? 'eine Brühung' : `${n} Brühungen`} (auch von anderen Nutzern).`);
	await setPhotos({ productId: id }, userId, []);
	db.delete(products).where(eq(products.id, id)).run();
}

export async function deleteRoaster(userId: number, id: number) {
	const n = db.select({ n: count() }).from(products).where(eq(products.roasterId, id)).get()!.n;
	if (n) throw new InputError(`Von diesem Hersteller gibt es noch ${n === 1 ? 'einen Kaffee' : `${n} Kaffees`}.`);
	await setPhotos({ roasterId: id }, userId, []);
	db.delete(roasters).where(eq(roasters.id, id)).run();
}

export function deleteGrinder(id: number) {
	const used = db.select({ id: brews.id }).from(brews).where(eq(brews.grinderId, id)).limit(1).get()
		?? db.select({ id: recipes.id }).from(recipes).where(eq(recipes.grinderId, id)).limit(1).get();
	if (used) throw new InputError('Diese Mühle steckt noch in Brühungen oder Rezepten.');
	db.delete(grinders).where(eq(grinders.id, id)).run();
}

export const deleteBrewer = (id: number) => db.delete(brewers).where(eq(brewers.id, id)).run();
export const deleteRecipe = (id: number) => db.delete(recipes).where(eq(recipes.id, id)).run();

export async function deleteBrew(userId: number, id: number) {
	if (!getOwnBrew(id, userId)) return;
	await setPhotos({ brewId: id }, userId, []);
	db.delete(brews).where(eq(brews.id, id)).run();
}

export function canSeePhoto(id: string, userId: number): boolean {
	const p = db.select({ userId: photos.userId, roasterId: photos.roasterId, productId: photos.productId, brewId: photos.brewId }).from(photos).where(eq(photos.id, id)).get();
	return !!p && (p.userId === userId || p.roasterId != null || p.productId != null || (p.brewId != null && !!getBrew(p.brewId, userId)));
}

// ---------- Suche ----------

export function search(userId: number, raw: string) {
	const q = raw.trim().slice(0, 80);
	const words = q.toLowerCase().split(/\s+/).filter(Boolean);
	const hit = (...parts: (string | null | undefined)[]) => {
		const hay = parts.filter(Boolean).join(' ').toLowerCase();
		return words.every((w) => hay.includes(w));
	};
	if (!words.length) return null;
	return {
		products: listProducts(userId).filter((p) => hit(p.name, p.roaster, ...p.flavors, ...p.origins.flatMap((o) => [o.country, o.region, o.farm, o.process, ...(o.varieties ?? [])]))).slice(0, 20),
		roasters: listRoasters().filter((r) => hit(r.name, r.location)).slice(0, 10),
		recipes: listRecipes().filter((r) => hit(r.name, r.product, r.source, METHODS[r.method].name)).slice(0, 10),
		brews: brewQuery(eq(brews.userId, userId), { q, limit: 10 })
	};
}

/** Alle eigenen Brühungen mit Namen statt Nummern, für den Export */
export function exportBrews(userId: number) {
	return db.select({
		...getTableColumns(brews), product: products.name, roaster: roasters.name, roastDate: bags.roastDate, grinder: grinders.name, brewer: brewers.name, recipe: recipes.name
	}).from(brews).innerJoin(products, eq(products.id, brews.productId)).innerJoin(roasters, eq(roasters.id, products.roasterId))
		.leftJoin(bags, eq(bags.id, brews.bagId)).leftJoin(grinders, eq(grinders.id, brews.grinderId)).leftJoin(brewers, eq(brewers.id, brews.brewerId))
		.leftJoin(recipes, eq(recipes.id, brews.recipeId)).where(eq(brews.userId, userId)).orderBy(asc(brews.brewedAt)).all();
}
export const exportShared = () => ({
	roasters: db.select().from(roasters).all(), products: db.select().from(products).all(), bags: db.select().from(bags).all(),
	recipes: db.select().from(recipes).all(), grinders: db.select().from(grinders).all(), brewers: db.select().from(brewers).all(), waters: db.select().from(waters).all(),
	cares: db.select().from(cares).all(), careLog: db.select().from(careLog).all()
});
