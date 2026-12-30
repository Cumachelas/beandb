import { eq } from 'drizzle-orm';
import type { StatBrew } from '../stats.ts';
import type { RatedCoffee } from '../profile.ts';
import { db } from './db.ts';
import { bags, brews, products, roasters } from './schema.ts';

/** Alle Brühungen eines Nutzers in der Form, die die Statistik braucht */
export function statBrews(userId: number): (StatBrew & RatedCoffee)[] {
	return db.select({
		method: brews.method, dose: brews.dose, yield: brews.yield, params: brews.params, rating: brews.rating, brewedAt: brews.brewedAt,
		productId: brews.productId, product: products.name, roaster: roasters.name, origins: products.origins, roast: products.roast, roastFor: products.roastFor, tasted: brews.flavors, label: products.flavors, price: bags.price, weight: bags.weight
	}).from(brews).innerJoin(products, eq(products.id, brews.productId)).innerJoin(roasters, eq(roasters.id, products.roasterId))
		.leftJoin(bags, eq(bags.id, brews.bagId)).where(eq(brews.userId, userId)).all()
		.map(({ params, origins, price, weight, tasted, label, ...b }) => ({
			...b,
			flavors: tasted.length ? tasted : label,
			processes: [...new Set(origins.flatMap((o) => o.process ?? []))],
			water: typeof params.water === 'number' ? params.water : null,
			countries: [...new Set(origins.flatMap((o) => o.country ?? []))],
			pricePerGram: price != null && weight ? price / weight : null
		}));
}
