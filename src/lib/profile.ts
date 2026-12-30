/** Was schmeckt dir? Vergleicht die Noten je Merkmal mit deinem Durchschnitt. */
import { roastForName, roastName, type RoastFor } from './coffee.ts';

export interface RatedCoffee {
	productId: number; rating: number | null; roast: number | null; roastFor: RoastFor | null; processes: string[]; countries: string[]; roaster: string;
	/** geschmeckte Aromen, sonst die laut Packung */
	flavors: string[];
}
export interface Trait { name: string; rating: number; brews: number; coffees: number; diff: number }

/** Unter dieser Zahl wäre es Zufall */
export const MIN_BREWS = 3;
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length;

function traits(list: RatedCoffee[], avg: number, keys: (b: RatedCoffee) => (string | null)[]): Trait[] {
	const map = new Map<string, RatedCoffee[]>();
	for (const b of list) for (const k of new Set(keys(b))) if (k) map.set(k, [...(map.get(k) ?? []), b]);
	return [...map].filter(([, bs]) => bs.length >= MIN_BREWS).map(([name, bs]) => {
		const rating = mean(bs.map((b) => b.rating!));
		return { name, rating, brews: bs.length, coffees: new Set(bs.map((b) => b.productId)).size, diff: rating - avg };
	}).sort((a, b) => b.rating - a.rating || b.brews - a.brews);
}

export function tasteProfile(all: RatedCoffee[]) {
	const list = all.filter((b) => b.rating != null);
	const coffees = new Set(list.map((b) => b.productId)).size;
	// Mit einem oder zwei Kaffees sagt der Vergleich nichts über den Geschmack
	if (list.length < 8 || coffees < 3) return { ready: false as const, rated: list.length, coffees };
	const avg = mean(list.map((b) => b.rating!));
	return {
		ready: true as const, rated: list.length, coffees, avg,
		groups: [
			{ label: 'Röststufe', rows: traits(list, avg, (b) => [roastName(b.roast)]) },
			{ label: 'Geröstet für', rows: traits(list, avg, (b) => [roastForName(b.roastFor)]) },
			{ label: 'Aufbereitung', rows: traits(list, avg, (b) => b.processes) },
			{ label: 'Herkunft', rows: traits(list, avg, (b) => b.countries) },
			{ label: 'Hersteller', rows: traits(list, avg, (b) => [b.roaster]) }
		].filter((g) => g.rows.length > 1).map((g) => ({ ...g, rows: g.rows.slice(0, 5) })),
		flavors: traits(list, avg, (b) => b.flavors).filter((t) => t.diff > 0).slice(0, 6)
	};
}
export type TasteProfile = ReturnType<typeof tasteProfile>;
