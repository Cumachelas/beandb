/** Kaffeewissen: Auswahllisten, Röstung und Frische. Alles ohne Datenbank, damit es auch im Browser läuft. */

export type RoastFor = 'filter' | 'espresso' | 'omni';
export type Kind = 'single' | 'blend';

/** Wofür der Hersteller geröstet hat. Unabhängig davon, wie dunkel die Bohne ist. */
export const ROAST_FOR: { id: RoastFor; name: string; hint: string }[] = [
	{ id: 'filter', name: 'Filter', hint: 'für V60, Chemex, AeroPress' },
	{ id: 'omni', name: 'Omni', hint: 'für Filter und Espresso' },
	{ id: 'espresso', name: 'Espresso', hint: 'für Siebträger und Moka' }
];
export const roastForName = (v: RoastFor | null) => ROAST_FOR.find((r) => r.id === v)?.name ?? null;

/** Röststufe 1 bis 5 */
export const ROAST_LEVELS = ['Hell', 'Mittelhell', 'Mittel', 'Mitteldunkel', 'Dunkel'] as const;
export const roastName = (level: number | null) => (level ? (ROAST_LEVELS[level - 1] ?? null) : null);

export interface Origin {
	country?: string;
	region?: string;
	/** Farm, Kooperative oder Waschstation */
	farm?: string;
	/** m ü. M., auch als Spanne wie „1700–1900“ */
	altitude?: string;
	varieties?: string[];
	process?: string;
	/** wird nicht mehr abgefragt, bleibt aber beim Bearbeiten erhalten */
	harvest?: string;
	/** Anteil in einem Blend, in % */
	percent?: number;
}

export const COUNTRIES = [
	'Äthiopien', 'Kenia', 'Ruanda', 'Burundi', 'Uganda', 'Tansania', 'DR Kongo', 'Malawi', 'Sambia', 'Kamerun',
	'Kolumbien', 'Brasilien', 'Peru', 'Ecuador', 'Bolivien', 'Venezuela',
	'Costa Rica', 'Guatemala', 'Honduras', 'El Salvador', 'Nicaragua', 'Panama', 'Mexiko', 'Jamaika', 'Dominikanische Republik', 'Kuba',
	'Indonesien', 'Papua-Neuguinea', 'Indien', 'Vietnam', 'China', 'Thailand', 'Laos', 'Myanmar', 'Philippinen', 'Timor-Leste', 'Jemen', 'Hawaii'
];

export const PROCESSES: { name: string; hint: string }[] = [
	{ name: 'Gewaschen', hint: 'klar, betonte Säure' },
	{ name: 'Natural', hint: 'in der Kirsche getrocknet, fruchtig, voll' },
	{ name: 'Honey', hint: 'mit Fruchtschleim getrocknet, süss' },
	{ name: 'Anaerob gewaschen', hint: 'ohne Sauerstoff fermentiert' },
	{ name: 'Anaerob natural', hint: 'ohne Sauerstoff fermentiert, intensiv' },
	{ name: 'Carbonic Maceration', hint: 'ganze Kirschen unter CO₂' },
	{ name: 'Co-fermentiert', hint: 'mit Früchten oder Hefe fermentiert' },
	{ name: 'Thermal Shock', hint: 'heiss und kalt gewaschen' },
	{ name: 'Wet-hulled', hint: 'typisch Sumatra, erdig, schwer' },
	{ name: 'Monsooned', hint: 'typisch Indien, wenig Säure' }
];

export const VARIETIES = [
	'Heirloom', 'Bourbon', 'Red Bourbon', 'Yellow Bourbon', 'Pink Bourbon', 'Typica', 'Gesha', 'Caturra', 'Catuai', 'Red Catuai', 'Yellow Catuai',
	'SL28', 'SL34', 'Ruiru 11', 'Batian', 'Castillo', 'Colombia', 'Mundo Novo', 'Catimor', 'Sarchimor', 'Marsellesa', 'Pacamara', 'Maragogype', 'Pacas',
	'Villa Sarchi', 'Sidra', 'Wush Wush', 'Java', 'Laurina', 'Sudan Rume', 'Tabi', 'Chiroso', 'Obata', 'Icatu', 'Parainema', 'Lempira',
	'74110', '74112', 'Jackson', 'Kent', 'S795', 'Robusta'
];

/** Aromen nach den Gruppen des SCA-Aromarads */
export const FLAVORS: { group: string; items: string[] }[] = [
	{ group: 'Schokolade & Nuss', items: ['Schokolade', 'Dunkle Schokolade', 'Milchschokolade', 'Kakao', 'Haselnuss', 'Mandel', 'Erdnuss', 'Nuss', 'Marzipan', 'Nougat'] },
	{ group: 'Süsse', items: ['Karamell', 'Honig', 'Vanille', 'Brauner Zucker', 'Ahornsirup', 'Melasse', 'Toffee'] },
	{ group: 'Zitrus', items: ['Zitrone', 'Limette', 'Orange', 'Mandarine', 'Grapefruit', 'Bergamotte'] },
	{ group: 'Beeren', items: ['Himbeere', 'Erdbeere', 'Heidelbeere', 'Brombeere', 'Johannisbeere', 'Cassis', 'Cranberry'] },
	{ group: 'Steinobst & Kernobst', items: ['Pfirsich', 'Aprikose', 'Kirsche', 'Pflaume', 'Apfel', 'Birne', 'Traube', 'Rhabarber', 'Steinobst'] },
	{ group: 'Tropisch', items: ['Mango', 'Ananas', 'Maracuja', 'Papaya', 'Litschi', 'Kokos', 'Banane'] },
	{ group: 'Trockenfrucht', items: ['Rosine', 'Dattel', 'Feige', 'Dörrpflaume'] },
	{ group: 'Blüten & Tee', items: ['Blumig', 'Jasmin', 'Rose', 'Orangenblüte', 'Holunder', 'Hibiskus', 'Schwarztee', 'Kamille'] },
	{ group: 'Gewürze', items: ['Zimt', 'Nelke', 'Kardamom', 'Muskat', 'Pfeffer', 'Anis'] },
	{ group: 'Fermentiert', items: ['Rotwein', 'Rum', 'Whisky', 'Joghurt', 'Kombucha'] },
	{ group: 'Röstung & Erde', items: ['Toast', 'Getreide', 'Malz', 'Rauch', 'Tabak', 'Holz', 'Erde', 'Kräuter'] }
];
export const ALL_FLAVORS = FLAVORS.flatMap((g) => g.items);

export const originText = (o: Origin) => [o.country, o.region].filter(Boolean).join(', ');
/** Kurzform für Listen, z. B. „Äthiopien“ oder „Brasilien + Indien“ */
export const originsText = (list: Origin[]) => [...new Set(list.map((o) => o.country || o.region).filter(Boolean))].join(' + ');
export const processText = (list: Origin[]) => [...new Set(list.map((o) => o.process).filter(Boolean))].join(', ');

interface Stock { weight: number | null; used: number; loss: number }
/** Was noch drin ist, in g. Unbekannt, solange der Inhalt fehlt. */
export const bagLeft = (b: Stock) => (b.weight ? Math.max(0, b.weight - b.used - b.loss) : null);

/** Reicht nur noch für etwa zwei Brühungen. Ohne Erfahrungswert gelten 15 % des Inhalts. */
export function runsLow(b: Stock & { brewCount: number }): boolean {
	const left = bagLeft(b);
	if (left == null || !b.weight || left === b.weight) return false;
	return left < (b.brewCount >= 2 ? (b.used / b.brewCount) * 3 : b.weight * 0.15);
}

// ---------- Frische ----------

export type FreshState = 'ruht' | 'top' | 'spaet' | 'alt';
export interface Freshness { state: FreshState; age: number; label: string; ready: number }

/** Tage bis zum Trinkfenster. Heller und für Espresso braucht länger. Richtwerte, die Röstereien streuen stark. */
export function restDays(roastFor: RoastFor | null, level: number | null): number {
	const step = !level ? 1 : level <= 2 ? 0 : level === 3 ? 1 : 2;
	if (roastFor === 'espresso') return [14, 10, 7][step]!;
	if (roastFor === 'filter') return [7, 5, 4][step]!;
	return [10, 7, 5][step]!;
}

export function freshness(age: number | null, roastFor: RoastFor | null, level: number | null): Freshness | null {
	if (age == null) return null;
	const ready = restDays(roastFor, level);
	const days = (n: number) => (n === 1 ? '1 Tag' : `${n} Tage`);
	if (age < ready) return { state: 'ruht', age, ready, label: `Ruht noch ${days(ready - age)}` };
	if (age <= 45) return { state: 'top', age, ready, label: 'Im Trinkfenster' };
	if (age <= 75) return { state: 'spaet', age, ready, label: 'Bald aufbrauchen' };
	return { state: 'alt', age, ready, label: 'Über dem Zenit' };
}
