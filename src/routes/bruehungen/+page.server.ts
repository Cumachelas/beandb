import { isMethod } from '#lib/methods.ts';
import { getProduct, listAllBrews, listBrews, listSharedBrews } from '#lib/server/repo.ts';

const PAGE = 40;

export const load = ({ url, locals }) => {
	const userId = locals.user!.id;
	const q = (url.searchParams.get('q') ?? '').trim().slice(0, 80);
	const method = url.searchParams.get('methode');
	const rating = Number(url.searchParams.get('sterne')) || 0;
	const productId = Number(url.searchParams.get('produkt')) || undefined;
	const pages = Math.min(50, Math.max(1, Math.floor(Number(url.searchParams.get('seiten')) || 1)));
	// Gibt es öffentliche Brühungen von anderen, kann man umschalten
	const others = listSharedBrews(userId, { limit: 1 }).length > 0;
	const mine = !others || url.searchParams.get('wer') === 'meine';
	const list = (mine ? listBrews : listAllBrews)(userId, { q: q || undefined, method: isMethod(method) ? method : undefined, rating: rating || undefined, productId, limit: pages * PAGE + 1 });
	return {
		brews: list.slice(0, pages * PAGE), more: list.length > pages * PAGE, pages, others, userId,
		filter: { q, method: isMethod(method) ? method : '', rating, mine: others && mine },
		product: productId ? (getProduct(productId, userId)?.name ?? null) : null
	};
};
