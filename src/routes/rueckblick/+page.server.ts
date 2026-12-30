import { statBrews } from '#lib/server/stats.ts';
import { yearRecap } from '#lib/stats.ts';

export const load = ({ url, locals }) => {
	const all = statBrews(locals.user!.id);
	const years = [...new Set(all.map((b) => new Date(b.brewedAt).getFullYear()))].sort((a, b) => b - a);
	const wanted = Number(url.searchParams.get('jahr'));
	const year = years.includes(wanted) ? wanted : years[0];
	return { years, recap: year ? yearRecap(all, year) : null };
};
