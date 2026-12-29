import { redirect } from '@sveltejs/kit';
import { emptyValues, isMethod } from '#lib/methods.ts';
import { guard } from '#lib/server/action.ts';
import { getBrew, listGrinders, listProducts, pickValues, saveRecipe } from '#lib/server/repo.ts';
import { InputError, parsePayload } from '#lib/server/validate.ts';

export const load = ({ url, locals }) => {
	const brewId = Number(url.searchParams.get('bruehung'));
	const brew = brewId ? getBrew(brewId, locals.user!.id) : undefined;
	const method = brew?.method ?? url.searchParams.get('methode');
	if (!isMethod(method)) return { method: null };
	return {
		method,
		initial: brew
			? { name: '', productId: brew.productId as number | null, notes: null, values: pickValues(brew) }
			: { name: '', productId: null, notes: null, values: emptyValues() },
		back: brew ? `/bruehungen/${brew.id}` : '/rezepte/neu',
		products: listProducts(),
		grinders: listGrinders()
	};
};

export const actions = {
	default: async ({ request }) => {
		const form = await request.formData();
		const r = await guard(() => {
			const p = parsePayload(form);
			if (!isMethod(p.method)) throw new InputError('Die Methode fehlt.');
			return saveRecipe(p.method, p);
		});
		if (!r.ok) return r.failure;
		redirect(303, `/rezepte/${r.value}`);
	}
};
