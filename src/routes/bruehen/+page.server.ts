import { redirect } from '@sveltejs/kit';
import { advice } from '#lib/advice.ts';
import { isMethod, scale } from '#lib/methods.ts';
import { guard } from '#lib/server/action.ts';
import {
	getOwnBrew, getProduct, getRecipe, listBrewers, listBrews, listCups, listGrinders, listProducts, listRecipes, prefill, saveBrew
} from '#lib/server/repo.ts';
import { listWaters } from '#lib/server/water.ts';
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
	const product = productId ? getProduct(productId, userId) : undefined;

	if (!product) {
		// Was offen ist, steht oben, dann nach letzter Brühung
		const products = listProducts(userId).sort((a, b) => Number(!!b.bag?.openedAt) - Number(!!a.bag?.openedAt) || Number(!!b.bag) - Number(!!a.bag) || (b.lastBrewed ?? 0) - (a.lastBrewed ?? 0));
		return { step: 'produkt' as const, recipe: recipe && { name: recipe.name }, products };
	}

	const wanted = recipe?.method ?? url.searchParams.get('methode');
	const slim = { id: product.id, name: product.name, roaster: product.roaster, roastFor: product.roastFor, roast: product.roast, photo: product.photoIds[0] ?? null };
	if (!isMethod(wanted)) {
		const mine = listBrews(userId, { productId: product.id });
		const used = [...new Set(mine.map((b) => b.method))];
		return { step: 'methode' as const, product: slim, used };
	}

	const fromId = idParam(url, 'von');
	const from = fromId ? getOwnBrew(fromId, userId) : undefined;
	const filled = prefill(userId, product.id, wanted, recipe?.id, from?.id);
	// Umgerechnetes Rezept: ?gramm=20
	const grams = Number(url.searchParams.get('gramm'));
	if (recipe && grams >= 1 && grams <= 500) filled.values = scale(filled.values, grams);
	return {
		step: 'werte' as const,
		product: slim,
		method: wanted,
		recipeId: recipe?.id ?? null,
		recipeName: recipe?.name ?? null,
		recipes: listRecipes({ method: wanted }).filter((r) => r.productId == null || r.productId === product.id)
			.map((r) => ({ id: r.id, name: r.name, source: r.source, method: r.method, dose: r.dose, yield: r.yield, time: r.time, params: r.params })),
		grinders: listGrinders(),
		brewers: listBrewers(wanted),
		waters: listWaters().map((w) => w.name),
		bags: product.bags,
		cups: listCups(),
		flavors: product.flavors,
		prefill: filled,
		tips: filled.last ? advice(wanted, filled.last) : [],
		key: [product.id, wanted, recipe?.id ?? '', fromId ?? '', recipe && grams ? grams : ''].join('-')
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
