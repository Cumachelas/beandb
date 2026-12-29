import { listRecipes } from '#lib/server/repo.ts';

export const load = () => ({ recipes: listRecipes() });
