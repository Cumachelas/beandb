import { advice } from '#lib/advice.ts';
import { listBrews, listGrinders, listProducts, listRecipes, listRoasters } from '#lib/server/repo.ts';
import { statBrews } from '#lib/server/stats.ts';
import { streak, week } from '#lib/stats.ts';

export const load = ({ locals }) => {
	const userId = locals.user!.id;
	const products = listProducts(userId);
	const brews = listBrews(userId, { limit: 60 });
	const times = statBrews(userId).map((b) => b.brewedAt);

	// Das letzte Paar aus Kaffee und Methode, dann weitere zum schnellen Wechseln
	const seen = new Set<string>();
	const again = brews.filter((b) => {
		const key = `${b.productId}-${b.method}`;
		return !seen.has(key) && seen.add(key);
	}).slice(0, 5);
	const last = again[0];

	const open = products.filter((p) => p.bag).sort((a, b) => (b.lastBrewed ?? b.bag!.createdAt) - (a.lastBrewed ?? a.bag!.createdAt));
	return {
		last: last ? { ...last, tip: advice(last.method, last)[0] ?? null } : null,
		again: again.slice(1),
		open,
		wishes: products.filter((p) => p.wish).slice(0, 10),
		recent: brews.slice(0, 4),
		week: week(times),
		streak: streak(times),
		total: times.length,
		setup: { product: products[0]?.id ?? null, gear: listGrinders().length > 0, recipe: listRecipes().length > 0, roasters: listRoasters().length }
	};
};
