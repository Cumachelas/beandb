import { statBrews } from '#lib/server/stats.ts';
import { tasteProfile } from '#lib/profile.ts';
import { streak, summarize } from '#lib/stats.ts';

const RANGES: Record<string, number | null> = { '30': 30, '90': 90, '365': 365, alle: null };

export const load = ({ url, locals }) => {
	const wanted = url.searchParams.get('zeit') ?? '30';
	const range = wanted in RANGES ? wanted : '30';
	const all = statBrews(locals.user!.id);
	return { profile: tasteProfile(all), range, any: all.length > 0, streak: streak(all.map((b) => b.brewedAt)), stats: summarize(all, RANGES[range]!) };
};
