import { index, integer, primaryKey, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import type { TasteScores } from '../advice.ts';
import type { Kind, Origin, RoastFor } from '../coffee.ts';
import type { MethodId, Params, Step } from '../methods.ts';
import type { Settings } from '../settings.ts';
import type { Cup } from '../tasting.ts';

const id = () => integer().primaryKey({ autoIncrement: true });
const createdAt = () => integer().notNull().$defaultFn(() => Date.now());

export const users = sqliteTable('users', {
	id: id(),
	name: text().notNull().unique(),
	passwordHash: text().notNull(),
	isAdmin: integer({ mode: 'boolean' }).notNull().default(false),
	color: text(),
	/** leer heisst: Die Einrichtung steht noch aus */
	settings: text({ mode: 'json' }).$type<Partial<Settings>>(),
	createdAt: createdAt()
});

export const sessions = sqliteTable('sessions', {
	/** SHA-256 des Cookie-Tokens */
	id: text().primaryKey(),
	userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
	expiresAt: integer().notNull(),
	createdAt: integer(),
	lastSeen: integer(),
	/** z. B. „Chrome auf Android“ */
	device: text()
});

export const roasters = sqliteTable('roasters', {
	id: id(),
	name: text().notNull(),
	location: text(),
	website: text(),
	notes: text(),
	createdAt: createdAt()
});

export const products = sqliteTable('products', {
	id: id(),
	roasterId: integer().notNull().references(() => roasters.id, { onDelete: 'restrict' }),
	name: text().notNull(),
	/** ein Eintrag bei Single Origin, mehrere beim Blend */
	origins: text({ mode: 'json' }).$type<Origin[]>().notNull().default([]),
	kind: text().$type<Kind>(),
	/** wofür geröstet wurde: Filter, Espresso oder beides */
	roastFor: text().$type<RoastFor>(),
	/** Röststufe 1 (hell) bis 5 (dunkel) */
	roast: integer(),
	flavors: text({ mode: 'json' }).$type<string[]>().notNull().default([]),
	decaf: integer({ mode: 'boolean' }).notNull().default(false),
	/** Arabica-Anteil, Zertifikate und SCA-Punkte gibt es im Formular nicht mehr. Früher Erfasstes bleibt für den Export. */
	arabica: integer(),
	certs: text({ mode: 'json' }).$type<string[]>().notNull().default([]),
	score: real(),
	url: text(),
	notes: text(),
	createdAt: createdAt()
}, (t) => [index('products_roaster').on(t.roasterId)]);

/** Eine gekaufte Packung. Freiwillig: Ohne sie fehlen nur Alter, Vorrat und Kosten. */
export const bags = sqliteTable('bags', {
	id: id(),
	productId: integer().notNull().references(() => products.id, { onDelete: 'cascade' }),
	roastDate: text(),
	/** Inhalt in g */
	weight: real(),
	price: real(),
	/** Was neben den erfassten Brühungen noch fehlt oder zu viel ist, in g. Entsteht, wenn jemand die Restmenge korrigiert. */
	loss: real().notNull().default(0),
	/** leer heisst: noch zu. Die erste Brühung öffnet sie von selbst. */
	openedAt: integer(),
	/** Tag des Einfrierens und Auftauens. Dazwischen altert der Kaffee nicht. */
	frozenAt: text(),
	thawedAt: text(),
	notes: text(),
	finishedAt: integer(),
	createdAt: createdAt()
}, (t) => [index('bags_product').on(t.productId)]);

/** Persönliche Merker */
export const marks = sqliteTable('marks', {
	userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
	productId: integer().notNull().references(() => products.id, { onDelete: 'cascade' }),
	kind: text().$type<'favorit' | 'wunsch'>().notNull()
}, (t) => [primaryKey({ columns: [t.userId, t.productId, t.kind] })]);

export const grinders = sqliteTable('grinders', {
	id: id(),
	name: text().notNull(),
	/** Rasten zwischen zwei Zahlen der Skala: 3 heisst Schritte von 1/3 */
	parts: integer(),
	/** Bereich der Skala */
	min: real(),
	max: real(),
	notes: text(),
	createdAt: createdAt()
});

/** Espressomaschinen, Dripper, Kannen */
export const brewers = sqliteTable('brewers', {
	id: id(),
	name: text().notNull(),
	method: text().$type<MethodId>().notNull(),
	notes: text(),
	createdAt: createdAt()
});

/** Trinkgefässe */
export const cups = sqliteTable('cups', {
	id: id(),
	name: text().notNull(),
	/** Woher sie kommt: Töpferei, Laden, Reise, Geschenk */
	origin: text(),
	notes: text(),
	createdAt: createdAt()
});

/** Wiederkehrende Pflege einer Mühle oder eines Geräts */
export const cares = sqliteTable('cares', {
	id: id(),
	name: text().notNull(),
	grinderId: integer().references(() => grinders.id, { onDelete: 'cascade' }),
	brewerId: integer().references(() => brewers.id, { onDelete: 'cascade' }),
	/** Fällig nach so vielen Tagen oder Brühungen, je nachdem was zuerst kommt */
	everyDays: integer(),
	everyBrews: integer(),
	createdAt: createdAt()
}, (t) => [index('cares_grinder').on(t.grinderId), index('cares_brewer').on(t.brewerId)]);

export const careLog = sqliteTable('care_log', {
	id: id(),
	careId: integer().notNull().references(() => cares.id, { onDelete: 'cascade' }),
	userId: integer().references(() => users.id, { onDelete: 'set null' }),
	doneAt: integer().notNull()
}, (t) => [index('care_log_care').on(t.careId, t.doneAt)]);

/** Eigene Wassermischungen. Härten in mg/l als CaCO₃. */
export const waters = sqliteTable('waters', {
	id: id(),
	name: text().notNull(),
	gh: real(),
	kh: real(),
	notes: text(),
	createdAt: createdAt()
});

/** Blindverkostung: Welche Tasse welcher Kaffee ist, zeigt erst das Auflösen */
export const tastings = sqliteTable('tastings', {
	id: id(),
	userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
	name: text(),
	cups: text({ mode: 'json' }).$type<Cup[]>().notNull(),
	revealedAt: integer(),
	createdAt: createdAt()
}, (t) => [index('tastings_user').on(t.userId, t.createdAt)]);

/** Werte, die Rezept und Brühung gemeinsam haben */
const values = () => ({
	method: text().$type<MethodId>().notNull(),
	dose: real(),
	yield: real(),
	time: integer(),
	brewerId: integer().references(() => brewers.id, { onDelete: 'set null' }),
	grinderId: integer().references(() => grinders.id, { onDelete: 'restrict' }),
	grind: text(),
	params: text({ mode: 'json' }).$type<Params>().notNull(),
	steps: text({ mode: 'json' }).$type<Step[]>().notNull(),
	notes: text()
});

export const recipes = sqliteTable('recipes', {
	id: id(),
	name: text().notNull(),
	productId: integer().references(() => products.id, { onDelete: 'set null' }),
	userId: integer().references(() => users.id, { onDelete: 'set null' }),
	/** Urheber oder Link, wenn das Rezept nicht von uns ist */
	source: text(),
	...values(),
	createdAt: createdAt()
});

export const brews = sqliteTable('brews', {
	id: id(),
	userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
	productId: integer().notNull().references(() => products.id, { onDelete: 'restrict' }),
	recipeId: integer().references(() => recipes.id, { onDelete: 'set null' }),
	...values(),
	bagId: integer().references(() => bags.id, { onDelete: 'set null' }),
	cupId: integer().references(() => cups.id, { onDelete: 'set null' }),
	rating: integer(),
	taste: text({ mode: 'json' }).$type<TasteScores>().notNull().default({}),
	flavors: text({ mode: 'json' }).$type<string[]>().notNull().default([]),
	/** nur für den eigenen Nutzer sichtbar */
	private: integer({ mode: 'boolean' }).notNull().default(false),
	brewedAt: integer().notNull(),
	/** vom Client erzeugt: verhindert Doppeleinträge bei erneutem Senden */
	clientKey: text()
}, (t) => [
	index('brews_user_time').on(t.userId, t.brewedAt),
	index('brews_product').on(t.productId),
	index('brews_bag').on(t.bagId),
	index('brews_cup').on(t.cupId),
	uniqueIndex('brews_client_key').on(t.userId, t.clientKey)
]);

/** Genau ein Besitzer, oder keiner solange das Formular noch offen ist */
export const photos = sqliteTable('photos', {
	id: text().primaryKey(),
	userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
	roasterId: integer().references(() => roasters.id, { onDelete: 'cascade' }),
	productId: integer().references(() => products.id, { onDelete: 'cascade' }),
	brewId: integer().references(() => brews.id, { onDelete: 'cascade' }),
	cupId: integer().references(() => cups.id, { onDelete: 'cascade' }),
	/** Platz auf der Platte, beide Grössen zusammen */
	bytes: integer(),
	createdAt: createdAt()
}, (t) => [
	index('photos_roaster').on(t.roasterId),
	index('photos_product').on(t.productId),
	index('photos_brew').on(t.brewId),
	index('photos_cup').on(t.cupId)
]);
