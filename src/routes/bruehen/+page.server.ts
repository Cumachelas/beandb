import { redirect } from '@sveltejs/kit';
import { advice } from '#lib/advice.ts';
import { CLASSICS } from '#lib/classics.ts';
import { isMethod, METHODS, scale } from '#lib/methods.ts';
import { guard } from '#lib/server/action.ts';
import {
	getOwnBrew, getProduct, getRecipe, listBrewers, listBrews, listGrinders, listProducts, listRecipes, pickValues, prefill, saveBrew, type Prefill
} from '#lib/server/repo.ts';
import { listWaters } from '#lib/server/water.ts';
import { InputError, parsePayload } from '#lib/server/validate.ts';

const idParam = (url: URL, key: string) => {
	const n = Number(url.searchParams.get(key));
	return Number.isSafeInteger(n) && n > 0 ? n : null;
};

/** Rezeptwerte über das legen, was vom letzten Mal bekannt ist */
function withClassic(p: Prefill, classic: (typeof CLASSICS)[number]): Prefill {
	const v = pickValues(classic.values);
	const target = { time: v.time, laps: p.target.laps };
	return {
		...p, target, source: 'rezept',
		values: { ...v, time: null, grinderId: p.values.grinderId, brewerId: p.values.brewerId, grind: p.values.grind, params: { ...gearOnly(p, classic), ...v.params } }
	};
}
const gearOnly = (p: Prefill, c: (typeof CLASSICS)[number]) =>
	Object.fromEntries(METHODS[c.method].fields.filter((f) => f.equipment && p.values.params[f.key] !== undefined).map((f) => [f.key, p.values.params[f.key]!]));

export const load = ({ url, locals }) => {
	const userId = locals.user!.id;
	const recipeId = idParam(url, 'rezept');
	const recipe = recipeId ? getRecipe(recipeId) : undefined;
	const classic = recipe ? undefined : CLASSICS.find((c) => c.slug === url.searchParams.get('klassiker'));
	const productId = idParam(url, 'produkt') ?? recipe?.productId;
	const product = productId ? getProduct(productId, userId) : undefined;
	const named = recipe ?? classic;

	if (!product) {
		// Was offen ist, steht oben, dann nach letzter Brühung
		const products = listProducts(userId).sort((a, b) => Number(!!b.bag) - Number(!!a.bag) || (b.lastBrewed ?? 0) - (a.lastBrewed ?? 0));
		return { step: 'produkt' as const, recipe: named && { name: named.name }, products };
	}

	const wanted = named?.method ?? url.searchParams.get('methode');
	const slim = { id: product.id, name: product.name, roaster: product.roaster, roastFor: product.roastFor, roast: product.roast, photo: product.photoIds[0] ?? null };
	if (!isMethod(wanted)) {
		const mine = listBrews(userId, { productId: product.id });
		const used = [...new Set(mine.map((b) => b.method))];
		return { step: 'methode' as const, product: slim, used };
	}

	const fromId = idParam(url, 'von');
	const from = fromId ? getOwnBrew(fromId, userId) : undefined;
	const base = prefill(userId, product.id, wanted, recipe?.id, from?.id);
	const filled = classic ? withClassic(base, classic) : base;
	// Umgerechnetes Rezept: ?gramm=20
	const grams = Number(url.searchParams.get('gramm'));
	if (named && grams >= 1 && grams <= 500) filled.values = scale(filled.values, grams);
	return {
		step: 'werte' as const,
		product: slim,
		method: wanted,
		recipeId: recipe?.id ?? null,
		recipeName: named?.name ?? null,
		recipes: listRecipes({ method: wanted }).filter((r) => r.productId == null || r.productId === product.id)
			.map((r) => ({ id: r.id, name: r.name, method: r.method, dose: r.dose, yield: r.yield, time: r.time, params: r.params })),
		classics: CLASSICS.filter((c) => c.method === wanted).map((c) => ({ slug: c.slug, name: c.name, by: c.by, method: c.method, dose: c.values.dose, yield: c.values.yield, time: c.values.time, params: c.values.params })),
		grinders: listGrinders(),
		brewers: listBrewers(wanted),
		waters: listWaters().map((w) => w.name),
		bags: product.bags,
		flavors: product.flavors,
		prefill: filled,
		tips: filled.last ? advice(wanted, filled.last) : [],
		key: [product.id, wanted, recipe?.id ?? classic?.slug ?? '', fromId ?? '', named && grams ? grams : ''].join('-')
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
