import { CLASSICS } from '#lib/classics.ts';
import { listRecipes } from '#lib/server/repo.ts';

export const load = () => ({
	recipes: listRecipes(),
	classics: CLASSICS.map((c) => ({ slug: c.slug, name: c.name, by: c.by, method: c.method, dose: c.values.dose, yield: c.values.yield, time: c.values.time, params: c.values.params }))
});
