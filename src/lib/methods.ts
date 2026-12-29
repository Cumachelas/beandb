/**
 * Zubereitungsarten. Eine neue Methode ist nur ein weiterer Eintrag in METHODS,
 * ihre Felder landen im JSON-Feld `params` und brauchen keine Migration.
 */
export type ParamValue = number | string | boolean;
export type Params = Record<string, ParamValue>;

export interface Step {
	/** Startzeit in Sekunden */
	at: number;
	/** Wassermenge gesamt bis zu diesem Schritt, in g */
	water?: number;
	/** nur V60 Switch */
	valve?: 'offen' | 'zu';
	/** abweichende Wassertemperatur in °C */
	temp?: number;
	note?: string;
}

export interface BrewValues {
	dose: number | null;
	yield: number | null;
	time: number | null;
	brewerId: number | null;
	grinderId: number | null;
	grind: string | null;
	params: Params;
	steps: Step[];
}

interface BaseField {
	key: string;
	label: string;
	/** Gehört zur Ausrüstung und wird auch bei einem neuen Produkt übernommen */
	equipment?: boolean;
	/** Selten gebraucht, steckt im Formular hinter „Mehr Details“ */
	more?: boolean;
	/** Steht erst nach dem Brühen fest */
	after?: boolean;
}
export interface NumberParam extends BaseField {
	type: 'number';
	unit: string;
	step: number;
	/** Startwert beim ersten Tippen auf + oder −, wird nie ungefragt gespeichert */
	start: number;
	min: number;
	max: number;
}
export interface TimeParam extends BaseField {
	type: 'time';
	start: number;
	/** Messwert: nicht vorausfüllen, während des Timers per Knopf setzbar */
	lap?: string;
}
export interface SelectParam extends BaseField {
	type: 'select';
	options: string[];
}
export interface BoolParam extends BaseField {
	type: 'bool';
}
/** Freitext mit Vorschlägen */
export interface TextParam extends BaseField {
	type: 'text';
	options: string[];
}
export type ParamField = NumberParam | TimeParam | SelectParam | BoolParam | TextParam;

export interface Method {
	id: MethodId;
	name: string;
	ratioBy: 'yield' | 'water';
	timeLabel: string;
	timeHint: string;
	start: { dose: number; yield: number; time: number };
	fields: ParamField[];
	steps: boolean;
	valve: boolean;
}

export const METHOD_IDS = ['espresso', 'v60', 'switch', 'moka', 'aeropress', 'frenchpress', 'chemex'] as const;
export type MethodId = (typeof METHOD_IDS)[number];

const temp = (start: number): NumberParam => ({
	key: 'temp', label: 'Temperatur', type: 'number', unit: '°C', step: 1, start, min: 1, max: 100
});
const water = (start: number): NumberParam => ({
	key: 'water', label: 'Wasser', type: 'number', unit: 'g', step: 5, start, min: 1, max: 5000
});
/** Bei jeder Methode möglich, aber nur für Tüftler */
const nerdy: ParamField[] = [
	{ key: 'waterType', label: 'Wasserart', type: 'text', options: ['Leitung', 'Gefiltert', 'Volvic', 'Eigene Mischung'], equipment: true, more: true },
	{ key: 'tds', label: 'TDS', type: 'number', unit: '%', step: 0.05, start: 1.35, min: 0.1, max: 20, more: true, after: true }
];
const pourOver = (sizes: string[], filters: string[], waterStart = 250, bloom = 45): ParamField[] => [
	water(waterStart),
	temp(94),
	{ key: 'bloomWater', label: 'Bloom', type: 'number', unit: 'g', step: 5, start: bloom, min: 0, max: 1000 },
	{ key: 'bloomTime', label: 'Bloom-Zeit', type: 'time', start: 45 },
	{ key: 'dripper', label: 'Grösse', type: 'select', options: sizes, equipment: true, more: true },
	{ key: 'filter', label: 'Filter', type: 'select', options: filters, equipment: true, more: true },
	...nerdy
];
const HARIO = ['Hario gebleicht', 'Hario ungebleicht', 'Cafec', 'Sibarist', 'Anderer'];

export const METHODS: Record<MethodId, Method> = {
	espresso: {
		id: 'espresso',
		name: 'Espresso',
		ratioBy: 'yield',
		timeLabel: 'Bezugszeit',
		timeHint: 'ab Pumpenstart',
		start: { dose: 18, yield: 36, time: 28 },
		fields: [
			temp(93),
			{ key: 'preinfusion', label: 'Preinfusion', type: 'time', start: 5 },
			{ key: 'drink', label: 'Getränk', type: 'select', options: ['Pur', 'Cappuccino', 'Flat White', 'Cortado', 'Macchiato', 'Latte', 'Americano', 'Tonic'], after: true },
			{ key: 'pressure', label: 'Druck', type: 'number', unit: 'bar', step: 0.5, start: 9, min: 0, max: 20, more: true },
			{ key: 'basket', label: 'Sieb', type: 'number', unit: 'g', step: 1, start: 18, min: 1, max: 60, equipment: true, more: true },
			{ key: 'firstDrip', label: 'Erster Tropfen', type: 'time', start: 7, lap: 'Erster Tropfen', more: true, after: true },
			nerdy[0]!,
			{ ...(nerdy[1] as NumberParam), start: 9 }
		],
		steps: false,
		valve: false
	},
	v60: {
		id: 'v60',
		name: 'V60',
		ratioBy: 'water',
		timeLabel: 'Brühzeit',
		timeHint: 'erster Aufguss bis Ende Durchlauf',
		start: { dose: 15, yield: 220, time: 180 },
		fields: pourOver(['01', '02', '03'], HARIO),
		steps: true,
		valve: false
	},
	switch: {
		id: 'switch',
		name: 'V60 Switch',
		ratioBy: 'water',
		timeLabel: 'Brühzeit',
		timeHint: 'erster Aufguss bis Ende Durchlauf',
		start: { dose: 15, yield: 220, time: 180 },
		fields: pourOver(['02', '03'], HARIO),
		steps: true,
		valve: true
	},
	moka: {
		id: 'moka',
		name: 'Moka Pot',
		ratioBy: 'water',
		timeLabel: 'Kochzeit',
		timeHint: 'Herd an bis Kanne vom Herd',
		start: { dose: 15, yield: 100, time: 240 },
		fields: [
			water(150),
			{ key: 'potSize', label: 'Kanne', type: 'select', options: ['1 Tasse', '2 Tassen', '3 Tassen', '4 Tassen', '6 Tassen', '9 Tassen', '12 Tassen'], equipment: true },
			{ key: 'heat', label: 'Hitze', type: 'select', options: ['niedrig', 'mittel-niedrig', 'mittel', 'mittel-hoch', 'hoch'] },
			{ key: 'preheated', label: 'Wasser vorgeheizt', type: 'bool' },
			{ ...temp(90), label: 'Wassertemperatur', more: true },
			{ key: 'firstFlow', label: 'Erster Kaffeefluss', type: 'time', start: 150, lap: 'Kaffee läuft', more: true, after: true },
			...nerdy
		],
		steps: false,
		valve: false
	},
	aeropress: {
		id: 'aeropress',
		name: 'AeroPress',
		ratioBy: 'water',
		timeLabel: 'Brühzeit',
		timeHint: 'erster Aufguss bis Ende Pressen',
		start: { dose: 11, yield: 180, time: 180 },
		fields: [
			water(200),
			temp(95),
			{ key: 'position', label: 'Position', type: 'select', options: ['Normal', 'Invertiert'] },
			{ key: 'pressTime', label: 'Presszeit', type: 'time', start: 30 },
			{ key: 'filter', label: 'Filter', type: 'select', options: ['Papier', '2× Papier', 'Metall', 'Metall + Papier'], equipment: true, more: true },
			...nerdy
		],
		steps: true,
		valve: false
	},
	frenchpress: {
		id: 'frenchpress',
		name: 'French Press',
		ratioBy: 'water',
		timeLabel: 'Ziehzeit',
		timeHint: 'Aufguss bis Ausschenken',
		start: { dose: 30, yield: 430, time: 540 },
		fields: [water(500), temp(95), ...nerdy],
		steps: true,
		valve: false
	},
	chemex: {
		id: 'chemex',
		name: 'Chemex',
		ratioBy: 'water',
		timeLabel: 'Brühzeit',
		timeHint: 'erster Aufguss bis Ende Durchlauf',
		start: { dose: 30, yield: 440, time: 255 },
		fields: pourOver(['3 Tassen', '6 Tassen', '8 Tassen', '10 Tassen'], ['Chemex gebleicht', 'Chemex ungebleicht', 'Metall', 'Anderer'], 500, 60),
		steps: true,
		valve: false
	}
};

export const METHOD_LIST = METHOD_IDS.map((id) => METHODS[id]);

export function isMethod(v: unknown): v is MethodId {
	return typeof v === 'string' && (METHOD_IDS as readonly string[]).includes(v);
}

export function emptyValues(): BrewValues {
	return { dose: null, yield: null, time: null, brewerId: null, grinderId: null, grind: null, params: {}, steps: [] };
}

/** Verhältnis Kaffee zu Getränk (Espresso) bzw. Kaffee zu Wasser, z. B. 2 für 1:2 */
export function ratio(method: MethodId, v: Pick<BrewValues, 'dose' | 'yield' | 'params'>): number | null {
	const out = METHODS[method].ratioBy === 'yield' ? v.yield : v.params.water;
	if (!v.dose || typeof out !== 'number' || !out) return null;
	return out / v.dose;
}

/** Extraktion in %, wenn TDS gemessen wurde */
export function extraction(v: Pick<BrewValues, 'dose' | 'yield' | 'params'>): number | null {
	const tds = v.params.tds;
	return typeof tds === 'number' && v.dose && v.yield ? (tds * v.yield) / v.dose : null;
}

const to = (step: number) => (n: number) => Math.round(Math.round(n / step) * step * 100) / 100;

/** Rechnet Wasser, Yield und Aufgüsse auf eine andere Kaffeemenge um. Zeiten bleiben. */
export function scale(v: BrewValues, dose: number): BrewValues {
	if (!v.dose || !dose) return { ...v, dose };
	const f = dose / v.dose;
	const g = to(1);
	const params = { ...v.params };
	for (const k of ['water', 'bloomWater']) if (typeof params[k] === 'number') params[k] = g((params[k] as number) * f);
	return {
		...v, dose, params,
		yield: v.yield == null ? null : g(v.yield * f),
		steps: v.steps.map((s) => ({ ...s, ...(s.water != null ? { water: g(s.water * f) } : {}) }))
	};
}
