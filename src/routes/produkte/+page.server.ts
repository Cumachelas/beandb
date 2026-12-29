import { listProducts } from '#lib/server/repo.ts';

export const load = ({ locals }) => ({ products: listProducts(locals.user!.id) });
