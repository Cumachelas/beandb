import { error, redirect } from '@sveltejs/kit';
import { guard } from '#lib/server/action.ts';
import { getProduct, listRoasters, saveProduct } from '#lib/server/repo.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const load = ({ params, locals }) => {
	const product = getProduct(params.id, locals.user!.id);
	if (!product) error(404, 'Kaffee nicht gefunden');
	return { product, roasters: listRoasters().map((r) => r.name) };
};

export const actions = {
	default: async ({ params, request, locals }) => {
		if (!getProduct(params.id, locals.user!.id)) error(404, 'Kaffee nicht gefunden');
		const form = await request.formData();
		const r = await guard(() => saveProduct(locals.user!.id, parsePayload(form), params.id));
		if (!r.ok) return r.failure;
		redirect(303, `/produkte/${params.id}`);
	}
};
