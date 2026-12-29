import { error, redirect } from '@sveltejs/kit';
import { guard } from '#lib/server/action.ts';
import { deleteProduct, getProduct, listBrews, listRecipes } from '#lib/server/repo.ts';

export const load = ({ params, locals }) => {
	const product = getProduct(params.id);
	if (!product) error(404, 'Produkt nicht gefunden');
	return {
		product,
		brews: listBrews(locals.user!.id, { productId: product.id }),
		recipes: listRecipes().filter((r) => r.productId === product.id)
	};
};

export const actions = {
	loeschen: async ({ params, locals }) => {
		const r = await guard(() => deleteProduct(locals.user!.id, params.id));
		if (!r.ok) return r.failure;
		redirect(303, '/produkte');
	}
};
