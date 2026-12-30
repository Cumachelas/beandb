/** Eine Tasse der Blindverkostung. `code` steht unter der Tasse, der Kaffee bleibt bis zum Auflösen verborgen. */
export interface Cup {
	code: string;
	productId: number;
	/** Name zum Zeitpunkt der Verkostung, falls der Kaffee später gelöscht wird */
	name: string;
	/** 1 bis 9 wie auf der affektiven Skala der SCA, 5 ist neutral */
	score: number | null;
	flavors: string[];
	notes: string | null;
}
export const SCORES = ['Ausgesprochen schlecht', 'Schlecht', 'Eher schlecht', 'Knapp unter neutral', 'Neutral', 'Knapp über neutral', 'Gut', 'Sehr gut', 'Hervorragend'];

/** Dreistellige Codes, damit weder A noch 1 nach „Favorit“ aussieht */
export function newCups(coffees: { id: number; name: string }[], random: () => number = Math.random): Cup[] {
	const codes = new Set<string>();
	while (codes.size < coffees.length) codes.add(String(100 + Math.floor(random() * 900)));
	const order = [...coffees];
	for (let i = order.length - 1; i > 0; i--) {
		const j = Math.floor(random() * (i + 1));
		[order[i], order[j]] = [order[j]!, order[i]!];
	}
	return [...codes].map((code, i) => ({ code, productId: order[i]!.id, name: order[i]!.name, score: null, flavors: [], notes: null }));
}
