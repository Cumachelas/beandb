import { error, redirect } from '@sveltejs/kit';
import { guard } from '#lib/server/action.ts';
import { getOwnBrew, getProduct, listBrewers, listCups, listGrinders, pickValues, saveBrew } from '#lib/server/repo.ts';
import { listWaters } from '#lib/server/water.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const load = ({ params, locals }) => {
	const userId = locals.user!.id;
	const brew = getOwnBrew(params.id, userId);
	if (!brew) error(404, 'Brühung nicht gefunden');
	const product = getProduct(brew.productId, userId)!;
	return { brew, values: pickValues(brew), grinders: listGrinders(), brewers: listBrewers(brew.method), waters: listWaters().map((w) => w.name), bags: product.bags, cups: listCups(), flavors: product.flavors };
};

export const actions = {
	default: async ({ params, request, locals }) => {
		const brew = getOwnBrew(params.id, locals.user!.id);
		if (!brew) error(404, 'Brühung nicht gefunden');
		const form = await request.formData();
		const r = await guard(() => saveBrew(locals.user!.id, brew.method, { ...parsePayload(form), productId: brew.productId }, brew.id));
		if (!r.ok) return r.failure;
		redirect(303, `/bruehungen/${brew.id}`);
	}
};
