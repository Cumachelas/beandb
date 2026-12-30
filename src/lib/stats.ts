import type { MethodId } from './methods.ts';

export interface StatBrew {
	method: MethodId; dose: number | null; water: number | null; yield: number | null; rating: number | null; brewedAt: number;
	productId: number; product: string; roaster: string; countries: string[]; pricePerGram: number | null;
}
export interface Ranked { name: string; count: number }


const startOfDay = (ms: number) => new Date(ms).setHours(0, 0, 0, 0);
/** Nächster Kalendertag, auch über die Zeitumstellung */
const plusDays = (ms: number, n: number) => new Date(ms).setDate(new Date(ms).getDate() + n);
const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : null);

function rank(names: string[], top: number): Ranked[] {
	const n = new Map<string, number>();
	for (const x of names) n.set(x, (n.get(x) ?? 0) + 1);
	return [...n].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count || a.name.localeCompare(b.name)).slice(0, top);
}

export interface Bucket { from: number; label: string; count: number; grams: number }

/** Wochen (bis 3 Monate) oder Monate, lückenlos bis heute */
export function buckets(list: StatBrew[], days: number | null, now = Date.now()): { unit: 'Tag' | 'Woche' | 'Monat'; rows: Bucket[] } {
	const unit = days != null && days <= 31 ? 'Tag' : days != null && days <= 100 ? 'Woche' : 'Monat';
	const today = startOfDay(now);
	const floor = (ms: number) => {
		const d = startOfDay(ms);
		if (unit === 'Tag') return d;
		if (unit === 'Monat') return new Date(d).setDate(1);
		return plusDays(d, -((new Date(d).getDay() + 6) % 7));
	};
	const next = (ms: number) => (unit === 'Tag' ? plusDays(ms, 1) : unit === 'Woche' ? plusDays(ms, 7) : new Date(ms).setMonth(new Date(ms).getMonth() + 1));
	const first = days != null ? plusDays(today, 1 - days) : Math.min(today, ...list.map((b) => b.brewedAt));
	const rows: Bucket[] = [];
	for (let t = floor(first); t <= today && rows.length < 240; t = next(t)) {
		const d = new Date(t);
		const label = unit === 'Monat'
			? d.toLocaleDateString('de-CH', { month: 'short', year: '2-digit' })
			: `${d.getDate()}.${d.getMonth() + 1}.`;
		rows.push({ from: t, label, count: 0, grams: 0 });
	}
	const index = new Map(rows.map((r) => [r.from, r]));
	for (const b of list) {
		const row = index.get(floor(b.brewedAt));
		if (row) { row.count++; row.grams += b.dose ?? 0; }
	}
	return { unit, rows };
}

export function summarize(list: StatBrew[], days: number | null, now = Date.now()) {
	const from = days == null ? -Infinity : plusDays(startOfDay(now), 1 - days);
	const inRange = list.filter((b) => b.brewedAt >= from);
	const priced = inRange.filter((b) => b.pricePerGram != null && b.dose);
	const byMethod = new Map<MethodId, StatBrew[]>();
	for (const b of inRange) byMethod.set(b.method, [...(byMethod.get(b.method) ?? []), b]);

	const products = new Map<number, StatBrew[]>();
	for (const b of inRange) products.set(b.productId, [...(products.get(b.productId) ?? []), b]);
	const best = [...products.values()].flatMap((bs) => {
		const rating = mean(bs.flatMap((b) => b.rating ?? []));
		return rating == null ? [] : [{ id: bs[0]!.productId, name: bs[0]!.product, roaster: bs[0]!.roaster, rating, count: bs.length }];
	}).sort((a, b) => b.rating - a.rating || b.count - a.count).slice(0, 5);

	const spent = priced.reduce((sum, b) => sum + b.dose! * b.pricePerGram!, 0);
	const activeDays = new Set(inRange.map((b) => startOfDay(b.brewedAt))).size;
	return {
		count: inRange.length,
		grams: inRange.reduce((sum, b) => sum + (b.dose ?? 0), 0),
		activeDays,
		products: products.size,
		rating: mean(inRange.flatMap((b) => b.rating ?? [])),
		perCup: priced.length ? spent / priced.length : null,
		pricedCount: priced.length,
		methods: [...byMethod].map(([method, bs]) => ({ method, count: bs.length, rating: mean(bs.flatMap((b) => b.rating ?? [])) })).sort((a, b) => b.count - a.count),
		best,
		countries: rank(inRange.flatMap((b) => b.countries), 6),
		roasters: rank(inRange.map((b) => b.roaster), 6),
		ratings: [1, 2, 3, 4, 5].map((n) => inRange.filter((b) => b.rating === n).length),
		time: buckets(inRange, days, now)
	};
}
export type Summary = ReturnType<typeof summarize>;

/** Tage in Folge mit mindestens einer Brühung. Heute zählt erst, wenn schon gebrüht wurde. */
export function streak(times: number[], now = Date.now()): number {
	const days = new Set(times.map(startOfDay));
	let d = startOfDay(now);
	if (!days.has(d)) d = plusDays(d, -1);
	let n = 0;
	for (; days.has(d); d = plusDays(d, -1)) n++;
	return n;
}

/** Die letzten sieben Tage, ältester zuerst */
export function week(times: number[], now = Date.now()): { label: string; count: number; today: boolean }[] {
	const today = startOfDay(now);
	return Array.from({ length: 7 }, (_, i) => {
		const d = plusDays(today, i - 6);
		return {
			label: new Date(d).toLocaleDateString('de-CH', { weekday: 'short' }).replace('.', ''),
			count: times.filter((t) => t >= d && t < plusDays(d, 1)).length,
			today: d === today
		};
	});
}


/** Ein Jahr auf einen Blick */
export function yearRecap(all: StatBrew[], year: number) {
	const from = new Date(year, 0, 1).getTime();
	const to = new Date(year + 1, 0, 1).getTime();
	const list = all.filter((b) => b.brewedAt >= from && b.brewedAt < to);
	if (!list.length) return null;
	const before = new Set(all.filter((b) => b.brewedAt < from).map((b) => b.productId));
	const s = summarize(list, null, Math.min(Date.now(), to - 1));
	const top = <T>(values: T[]): { value: T; count: number } => {
		const n = new Map<T, number>();
		for (const v of values) n.set(v, (n.get(v) ?? 0) + 1);
		const [value, count] = [...n].sort((a, b) => b[1] - a[1])[0]!;
		return { value, count };
	};
	const months = Array.from({ length: 12 }, (_, m) => list.filter((b) => new Date(b.brewedAt).getMonth() === m).length);
	const priced = list.filter((b) => b.pricePerGram != null && b.dose);
	const product = top(list.map((b) => b.productId));
	// Längste Serie im Jahr
	const days = [...new Set(list.map((b) => startOfDay(b.brewedAt)))].sort((a, b) => a - b);
	let run = 0, longest = 0;
	for (let i = 0; i < days.length; i++) {
		run = i && plusDays(days[i - 1]!, 1) === days[i] ? run + 1 : 1;
		longest = Math.max(longest, run);
	}
	return {
		year, count: list.length, grams: s.grams, activeDays: days.length, longest, months, products: s.products,
		discovered: new Set(list.map((b) => b.productId).filter((id) => !before.has(id))).size,
		spent: priced.length ? priced.reduce((sum, b) => sum + b.dose! * b.pricePerGram!, 0) : null, pricedCount: priced.length,
		product: { ...list.find((b) => b.productId === product.value)!, count: product.count },
		best: s.best.find((p) => p.count >= 2) ?? s.best[0] ?? null,
		method: s.methods[0]!, roaster: s.roasters[0]!, country: s.countries[0] ?? null,
		weekday: top(list.map((b) => new Date(b.brewedAt).getDay())).value, hour: top(list.map((b) => new Date(b.brewedAt).getHours())).value
	};
}
export type Recap = NonNullable<ReturnType<typeof yearRecap>>;
