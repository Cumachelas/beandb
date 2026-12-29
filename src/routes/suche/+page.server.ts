import { search } from '#lib/server/repo.ts';

export const load = ({ url, locals }) => {
	const q = url.searchParams.get('q') ?? '';
	return { q, hits: search(locals.user!.id, q) };
};
