import { error, redirect } from '@sveltejs/kit';
import { CLASSICS } from '#lib/classics.ts';
import { guard } from '#lib/server/action.ts';
import { saveRecipe } from '#lib/server/repo.ts';

const find = (slug: string) => CLASSICS.find((c) => c.slug === slug) ?? error(404, 'Rezept nicht gefunden');

export const load = ({ params }) => ({ classic: find(params.slug) });

export const actions = {
	default: async ({ params, locals }) => {
		const c = find(params.slug);
		const r = await guard(() => saveRecipe(locals.user!.id, c.method, { name: c.name, notes: c.notes, source: c.source ?? (c.by === 'Standard' ? null : c.by), values: c.values }));
		if (!r.ok) return r.failure;
		redirect(303, `/rezepte/${r.value}`);
	}
};
