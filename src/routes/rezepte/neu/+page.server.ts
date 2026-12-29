import { redirect } from '@sveltejs/kit';
import { emptyValues, isMethod } from '#lib/methods.ts';
import { guard } from '#lib/server/action.ts';
import { getOwnBrew, listBrewers, listGrinders, pickValues, productOptions, saveRecipe } from '#lib/server/repo.ts';
import { InputError, parsePayload } from '#lib/server/validate.ts';

export const load = ({ url, locals }) => {
	const brewId = Number(url.searchParams.get('bruehung'));
	const brew = brewId ? getOwnBrew(brewId, locals.user!.id) : undefined;
	const method = brew?.method ?? url.searchParams.get('methode');
	if (!isMethod(method)) return { method: null };
	const values = brew ? pickValues(brew) : emptyValues();
	// Messung und Getränk gehören zur Brühung, nicht zum Rezept
	delete values.params.tds;
	return {
		method,
		initial: { name: '', productId: brew ? (brew.productId as number | null) : null, source: null, notes: null, values },
		back: brew ? `/bruehungen/${brew.id}` : '/rezepte/neu',
		products: productOptions(),
		grinders: listGrinders(),
		brewers: listBrewers(method)
	};
};

export const actions = {
	default: async ({ request, locals }) => {
		const form = await request.formData();
		const r = await guard(() => {
			const p = parsePayload(form);
			if (!isMethod(p.method)) throw new InputError('Die Methode fehlt.');
			return saveRecipe(locals.user!.id, p.method, p);
		});
		if (!r.ok) return r.failure;
		redirect(303, `/rezepte/${r.value}`);
	}
};
