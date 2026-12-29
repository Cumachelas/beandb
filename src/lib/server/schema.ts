import { index, integer, real, sqliteTable, text, uniqueIndex } from 'drizzle-orm/sqlite-core';
import type { MethodId, Params, Step } from '../methods.ts';

const id = () => integer().primaryKey({ autoIncrement: true });
const createdAt = () => integer().notNull().$defaultFn(() => Date.now());

export const users = sqliteTable('users', {
	id: id(),
	name: text().notNull().unique(),
	passwordHash: text().notNull(),
	createdAt: createdAt()
});

export const sessions = sqliteTable('sessions', {
	/** SHA-256 des Cookie-Tokens */
	id: text().primaryKey(),
	userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
	expiresAt: integer().notNull()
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
	origin: text(),
	variety: text(),
	process: text(),
	roastLevel: text(),
	aromas: text(),
	notes: text(),
	createdAt: createdAt()
}, (t) => [index('products_roaster').on(t.roasterId)]);

export const grinders = sqliteTable('grinders', {
	id: id(),
	name: text().notNull(),
	createdAt: createdAt()
});

/** Werte, die Rezept und Brühung gemeinsam haben */
const values = () => ({
	method: text().$type<MethodId>().notNull(),
	dose: real(),
	yield: real(),
	time: integer(),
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
	...values(),
	createdAt: createdAt()
});

export const brews = sqliteTable('brews', {
	id: id(),
	userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
	productId: integer().notNull().references(() => products.id, { onDelete: 'restrict' }),
	recipeId: integer().references(() => recipes.id, { onDelete: 'set null' }),
	...values(),
	roastDate: text(),
	rating: integer(),
	brewedAt: integer().notNull(),
	/** vom Client erzeugt: verhindert Doppeleinträge bei erneutem Senden */
	clientKey: text()
}, (t) => [
	index('brews_user_time').on(t.userId, t.brewedAt),
	index('brews_product').on(t.productId),
	uniqueIndex('brews_client_key').on(t.userId, t.clientKey)
]);

/** Genau ein Besitzer, oder keiner solange das Formular noch offen ist */
export const photos = sqliteTable('photos', {
	id: text().primaryKey(),
	userId: integer().notNull().references(() => users.id, { onDelete: 'cascade' }),
	roasterId: integer().references(() => roasters.id, { onDelete: 'cascade' }),
	productId: integer().references(() => products.id, { onDelete: 'cascade' }),
	brewId: integer().references(() => brews.id, { onDelete: 'cascade' }),
	createdAt: createdAt()
}, (t) => [
	index('photos_roaster').on(t.roasterId),
	index('photos_product').on(t.productId),
	index('photos_brew').on(t.brewId)
]);
