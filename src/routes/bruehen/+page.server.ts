import { redirect } from '@sveltejs/kit';
import { isMethod } from '#lib/methods.ts';
import { guard } from '#lib/server/action.ts';
import { getProduct, getRecipe, listBrews, listGrinders, listProducts, listRecipes, prefill, saveBrew } from '#lib/server/repo.ts';
import { InputError, parsePayload } from '#lib/server/validate.ts';

const idParam = (url: URL, key: string) => {
	const n = Number(url.searchParams.get(key));
	return Number.isSafeInteger(n) && n > 0 ? n : null;
};

export const load = ({ url, locals }) => {
	const userId = locals.user!.id;
	const recipeId = idParam(url, 'rezept');
	const recipe = recipeId ? getRecipe(recipeId) : undefined;
	const productId = idParam(url, 'produkt') ?? recipe?.productId;
	const product = productId ? getProduct(productId) : undefined;

	if (!product) {
		const order = [...new Set(listBrews(userId, { limit: 150 }).map((b) => b.productId))];
		const rank = (id: number) => (order.includes(id) ? order.indexOf(id) : order.length);
		return { step: 'produkt' as const, recipe: recipe && { id: recipe.id, name: recipe.name }, products: listProducts().sort((a, b) => rank(a.id) - rank(b.id)) };
	}

	const wanted = recipe?.method ?? url.searchParams.get('methode');
	const slim = { id: product.id, name: product.name, roaster: product.roaster };
	if (!isMethod(wanted)) {
		const used = [...new Set(listBrews(userId, { productId: product.id }).map((b) => b.method))];
		return { step: 'methode' as const, product: slim, used };
	}

	const fromId = idParam(url, 'von');
	return {
		step: 'werte' as const,
		product: slim,
		method: wanted,
		recipeId: recipe?.id ?? null,
		recipes: listRecipes().filter((r) => r.method === wanted && (r.productId == null || r.productId === product.id)).map((r) => ({ id: r.id, name: r.name })),
		grinders: listGrinders(),
		prefill: prefill(userId, product.id, wanted, recipe?.id, fromId),
		key: [product.id, wanted, recipe?.id ?? '', fromId ?? ''].join('-')
	};
};

export const actions = {
	default: async ({ request, locals }) => {
		const form = await request.formData();
		const r = await guard(() => {
			const p = parsePayload(form);
			if (!isMethod(p.method)) throw new InputError('Die Methode fehlt.');
			return saveBrew(locals.user!.id, p.method, p);
		});
		if (!r.ok) return r.failure;
		redirect(303, `/bruehungen/${r.value}`);
	}
};
