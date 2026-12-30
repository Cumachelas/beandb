import { and, eq, isNotNull, or, sql, desc } from 'drizzle-orm';
import { careState } from '../care.ts';
import { db, outer } from './db.ts';
import { brewers, careLog, cares, grinders } from './schema.ts';
import { InputError, required, rowId, scale } from './validate.ts';

/** Alle Aufgaben mit Fälligkeit, das Dringendste zuerst */
export function listCares(now = Date.now()) {
	const last = sql<number | null>`(SELECT max(doneAt) FROM care_log WHERE care_log.careId = ${outer(cares.id)})`;
	return db.select({
		id: cares.id, name: cares.name, grinderId: cares.grinderId, brewerId: cares.brewerId, everyDays: cares.everyDays, everyBrews: cares.everyBrews,
		createdAt: cares.createdAt, last, grinder: grinders.name, brewer: brewers.name, method: brewers.method,
		// Seit dem letzten Mal, über alle Nutzer
		brews: sql<number>`(SELECT count(*) FROM brews WHERE (brews.grinderId = ${outer(cares.grinderId)} OR brews.brewerId = ${outer(cares.brewerId)})
			AND brews.brewedAt > coalesce((SELECT max(doneAt) FROM care_log WHERE care_log.careId = ${outer(cares.id)}), ${outer(cares.createdAt)}))`,
		by: sql<string | null>`(SELECT u.name FROM care_log l JOIN users u ON u.id = l.userId WHERE l.careId = ${outer(cares.id)} ORDER BY l.doneAt DESC LIMIT 1)`
	}).from(cares).leftJoin(grinders, eq(grinders.id, cares.grinderId)).leftJoin(brewers, eq(brewers.id, cares.brewerId)).all()
		.map(({ grinder, brewer, ...c }) => ({ ...c, gear: grinder ?? brewer ?? '', state: careState(c, c.last ?? c.createdAt, c.brews, now) }))
		.sort((a, b) => Number(b.state.due) - Number(a.state.due) || b.state.progress - a.state.progress || a.name.localeCompare(b.name));
}
export type CareItem = ReturnType<typeof listCares>[number];

export function saveCare(p: Record<string, unknown>, id?: number) {
	const data = { name: required(p.name, 'Aufgabe', 80), everyDays: scale(p.everyDays, 1, 3650), everyBrews: scale(p.everyBrews, 1, 100_000) };
	if (!data.everyDays && !data.everyBrews) throw new InputError('Wie oft? Gib Tage oder Brühungen an.');
	if (id) {
		db.update(cares).set(data).where(eq(cares.id, id)).run();
		return;
	}
	const grinderId = rowId(p.grinderId);
	const brewerId = grinderId ? null : rowId(p.brewerId);
	const gear = grinderId ? db.select({ id: grinders.id }).from(grinders).where(eq(grinders.id, grinderId)).get()
		: brewerId ? db.select({ id: brewers.id }).from(brewers).where(eq(brewers.id, brewerId)).get() : undefined;
	if (!gear) throw new InputError('Wähle zuerst Mühle oder Gerät.');
	const twin = db.select({ id: cares.id }).from(cares).where(and(
		sql`${cares.name} = ${data.name} COLLATE NOCASE`, or(and(isNotNull(cares.grinderId), eq(cares.grinderId, grinderId ?? 0)), and(isNotNull(cares.brewerId), eq(cares.brewerId, brewerId ?? 0)))
	)).get();
	if (twin) throw new InputError(`„${data.name}“ steht dafür schon auf der Liste.`);
	db.insert(cares).values({ ...data, grinderId, brewerId }).run();
}

export function doneCare(userId: number, id: number) {
	if (!db.select({ id: cares.id }).from(cares).where(eq(cares.id, id)).get()) throw new InputError('Die Aufgabe gibt es nicht mehr.');
	db.insert(careLog).values({ careId: id, userId, doneAt: Date.now() }).run();
}
/** Versehentlich abgehakt: den letzten Eintrag zurücknehmen */
export function undoCare(id: number) {
	const last = db.select({ id: careLog.id }).from(careLog).where(eq(careLog.careId, id)).orderBy(desc(careLog.doneAt), desc(careLog.id)).limit(1).get();
	if (last) db.delete(careLog).where(eq(careLog.id, last.id)).run();
}
export const deleteCare = (id: number) => db.delete(cares).where(eq(cares.id, id)).run();
