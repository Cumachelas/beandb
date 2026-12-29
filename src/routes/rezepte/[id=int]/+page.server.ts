import { error, redirect } from '@sveltejs/kit';
import { deleteRecipe, getRecipe } from '#lib/server/repo.ts';

export const load = ({ params }) => {
	const recipe = getRecipe(params.id);
	if (!recipe) error(404, 'Rezept nicht gefunden');
	return { recipe };
};

export const actions = {
	loeschen: ({ params }) => {
		deleteRecipe(params.id);
		redirect(303, '/rezepte');
	}
};
