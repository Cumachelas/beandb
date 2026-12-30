import { error } from '@sveltejs/kit';
import { getBrew, listBrews } from '#lib/server/repo.ts';

export const load = ({ url, locals }) => {
	const userId = locals.user!.id;
	const a = getBrew(Number(url.searchParams.get('a')), userId);
	if (!a) error(404, 'Brühung nicht gefunden');
	const same = listBrews(userId, { productId: a.productId, method: a.method }).filter((b) => b.id !== a.id);
	const others = listBrews(userId, { method: a.method, limit: 60 }).filter((b) => b.productId !== a.productId);
	const wanted = Number(url.searchParams.get('b'));
	// Ohne Wahl: die beste andere vom selben Kaffee, sonst die letzte mit derselben Methode
	const pick = wanted && wanted !== a.id ? wanted : ([...same].sort((x, y) => (y.rating ?? 0) - (x.rating ?? 0) || y.brewedAt - x.brewedAt)[0] ?? others[0])?.id;
	const b = pick ? getBrew(pick, userId) : undefined;
	const slim = (x: (typeof same)[number]) => ({ id: x.id, product: x.product, brewedAt: x.brewedAt, rating: x.rating, grind: x.grind });
	return { a, b: b && b.method === a.method ? b : null, same: same.slice(0, 40).map(slim), others: others.slice(0, 40).map(slim) };
};
