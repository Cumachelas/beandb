import { listBrews } from '#lib/server/repo.ts';

export const load = ({ locals }) => {
	const brews = listBrews(locals.user!.id, { limit: 150 });
	const seen = new Set<number>();
	const recent = brews.filter((b) => !seen.has(b.productId) && seen.add(b.productId)).slice(0, 6);
	return { recent, brews: brews.slice(0, 5) };
};
