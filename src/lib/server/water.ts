import { eq, sql } from 'drizzle-orm';
import { db } from './db.ts';
import { waters } from './schema.ts';
import { InputError, number, required, text } from './validate.ts';

export const listWaters = () => db.select().from(waters).orderBy(sql`${waters.name} COLLATE NOCASE`).all();
export type Water = ReturnType<typeof listWaters>[number];

export function saveWater(p: Record<string, unknown>, id?: number) {
	const data = { name: required(p.name, 'Name', 60), gh: number(p.gh, 'Gesamthärte', 0, 1000), kh: number(p.kh, 'Karbonathärte', 0, 1000), notes: text(p.notes, 'Notiz', 500) };
	const twin = db.select({ id: waters.id }).from(waters).where(sql`${waters.name} = ${data.name} COLLATE NOCASE`).get();
	if (twin && twin.id !== id) throw new InputError(`„${data.name}“ gibt es schon.`);
	if (id) db.update(waters).set(data).where(eq(waters.id, id)).run();
	else db.insert(waters).values(data).run();
}
export const deleteWater = (id: number) => db.delete(waters).where(eq(waters.id, id)).run();
