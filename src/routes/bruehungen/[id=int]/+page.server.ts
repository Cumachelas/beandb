import { error, redirect } from '@sveltejs/kit';
import { advice } from '#lib/advice.ts';
import { deleteBrew, getBrew, getProduct, listBrews, rateBrew } from '#lib/server/repo.ts';

export const load = ({ params, locals }) => {
	const userId = locals.user!.id;
	const brew = getBrew(params.id, userId);
	if (!brew) error(404, 'Brühung nicht gefunden');
	const product = getProduct(brew.productId, userId)!;
	// Die Brühung davor mit derselben Methode, zum Vergleichen
	const before = brew.mine ? listBrews(userId, { productId: brew.productId, method: brew.method }).find((b) => b.brewedAt < brew.brewedAt && b.id !== brew.id) : undefined;
	return { brew, before: before ?? null, tips: brew.mine ? advice(brew.method, brew) : [], product: { roastFor: product.roastFor, roast: product.roast, photo: product.photoIds[0] ?? null } };
};

export const actions = {
	bewerten: async ({ params, request, locals }) => {
		rateBrew(locals.user!.id, params.id, Number((await request.formData()).get('sterne')) || null);
		return { saved: true };
	},
	loeschen: async ({ params, locals }) => {
		await deleteBrew(locals.user!.id, params.id);
		redirect(303, '/bruehungen');
	}
};
