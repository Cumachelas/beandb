import { error, redirect } from '@sveltejs/kit';
import { guard } from '#lib/server/action.ts';
import { getRecipe, listBrewers, listGrinders, pickValues, productOptions, saveRecipe } from '#lib/server/repo.ts';
import { parsePayload } from '#lib/server/validate.ts';

export const load = ({ params }) => {
	const recipe = getRecipe(params.id);
	if (!recipe) error(404, 'Rezept nicht gefunden');
	return { recipe, values: pickValues(recipe), products: productOptions(), grinders: listGrinders(), brewers: listBrewers(recipe.method) };
};

export const actions = {
	default: async ({ params, request, locals }) => {
		const recipe = getRecipe(params.id);
		if (!recipe) error(404, 'Rezept nicht gefunden');
		const form = await request.formData();
		const r = await guard(() => saveRecipe(locals.user!.id, recipe.method, parsePayload(form), recipe.id));
		if (!r.ok) return r.failure;
		redirect(303, `/rezepte/${recipe.id}`);
	}
};
