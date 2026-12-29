import { listProducts } from '#lib/server/repo.ts';

export const load = () => ({ products: listProducts() });
