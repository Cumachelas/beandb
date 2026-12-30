import { error, redirect } from '@sveltejs/kit';
import { guard } from '#lib/server/action.ts';
import {
	closeBag, correctBag, deleteBag, deleteProduct, finishBag, freezeBag, getProduct, listBrews, listRecipes, listSharedBrews, openBag, saveBag, toggleMark
} from '#lib/server/repo.ts';
import { InputError, parsePayload } from '#lib/server/validate.ts';

export const load = ({ params, locals }) => {
	const product = getProduct(params.id, locals.user!.id);
	if (!product) error(404, 'Kaffee nicht gefunden');
	return {
		product,
		brews: listBrews(locals.user!.id, { productId: product.id }),
		shared: listSharedBrews(locals.user!.id, { productId: product.id, limit: 20 }),
		recipes: listRecipes({ productId: product.id })
	};
};

/** Die Packung muss zu diesem Kaffee gehören */
function ownBag(form: FormData, productId: number, userId: number) {
	const id = Number(form.get('id'));
	if (!getProduct(productId, userId)?.bags.some((b) => b.id === id)) throw new InputError('Die Packung gibt es nicht mehr.');
	return id;
}

export const actions = {
	merken: async ({ params, request, locals }) => {
		const kind = (await request.formData()).get('art') === 'wunsch' ? 'wunsch' : 'favorit';
		const r = await guard(() => toggleMark(locals.user!.id, params.id, kind));
		return r.ok ? { on: r.value } : r.failure;
	},
	packung: async ({ params, request, locals }) => {
		const form = await request.formData();
		const r = await guard(() => saveBag(params.id, parsePayload(form), form.get('id') ? ownBag(form, params.id, locals.user!.id) : undefined));
		return r.ok ? { saved: true } : r.failure;
	},
	gefrieren: async ({ params, request, locals }) => {
		const form = await request.formData();
		const r = await guard(() => freezeBag(ownBag(form, params.id, locals.user!.id), form.get('rein') === '1'));
		return r.ok ? { saved: true } : r.failure;
	},
	leer: async ({ params, request, locals }) => {
		const form = await request.formData();
		const r = await guard(() => finishBag(ownBag(form, params.id, locals.user!.id), form.get('leer') === '1'));
		return r.ok ? { saved: true } : r.failure;
	},
	oeffnen: async ({ params, request, locals }) => {
		const form = await request.formData();
		const r = await guard(() => {
			const id = ownBag(form, params.id, locals.user!.id);
			if (form.get('auf') === '1') openBag(id);
			else closeBag(id);
		});
		return r.ok ? { saved: true } : r.failure;
	},
	rest: async ({ params, request, locals }) => {
		const form = await request.formData();
		const r = await guard(() => correctBag(ownBag(form, params.id, locals.user!.id), parsePayload(form).rest));
		return r.ok ? { saved: true } : r.failure;
	},
	packungLoeschen: async ({ params, request, locals }) => {
		const form = await request.formData();
		const r = await guard(() => deleteBag(ownBag(form, params.id, locals.user!.id)));
		return r.ok ? { saved: true } : r.failure;
	},
	loeschen: async ({ params, locals }) => {
		const r = await guard(() => deleteProduct(locals.user!.id, params.id));
		if (!r.ok) return r.failure;
		redirect(303, '/produkte');
	}
};
