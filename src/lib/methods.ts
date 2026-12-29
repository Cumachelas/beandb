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
export type ParamField = NumberParam | TimeParam | SelectParam | BoolParam;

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

export const METHOD_IDS = ['espresso', 'v60', 'switch', 'moka'] as const;
export type MethodId = (typeof METHOD_IDS)[number];

const temp = (start: number): NumberParam => ({
	key: 'temp', label: 'Temperatur', type: 'number', unit: '°C', step: 1, start, min: 1, max: 100
});
const water = (start: number): NumberParam => ({
	key: 'water', label: 'Wasser', type: 'number', unit: 'g', step: 5, start, min: 1, max: 5000
});
const pourOver = (sizes: string[]): ParamField[] => [
	water(250),
	temp(94),
	{ key: 'bloomWater', label: 'Bloom', type: 'number', unit: 'g', step: 5, start: 45, min: 0, max: 1000 },
	{ key: 'bloomTime', label: 'Bloom-Zeit', type: 'time', start: 45 },
	{ key: 'dripper', label: 'Dripper', type: 'select', options: sizes, equipment: true },
	{ key: 'filter', label: 'Filter', type: 'select', options: ['Hario gebleicht', 'Hario ungebleicht', 'Cafec', 'Sibarist', 'Anderer'], equipment: true }
];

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
			{ key: 'pressure', label: 'Druck', type: 'number', unit: 'bar', step: 0.5, start: 9, min: 0, max: 20 },
			{ key: 'basket', label: 'Sieb', type: 'number', unit: 'g', step: 1, start: 18, min: 1, max: 60, equipment: true }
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
		fields: pourOver(['01', '02', '03']),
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
		fields: pourOver(['02', '03']),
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
			{ ...temp(90), label: 'Wassertemperatur' },
			{ key: 'firstFlow', label: 'Erster Kaffeefluss', type: 'time', start: 150, lap: 'Kaffee läuft' }
		],
		steps: false,
		valve: false
	}
};

export const METHOD_LIST = METHOD_IDS.map((id) => METHODS[id]);

export function isMethod(v: unknown): v is MethodId {
	return typeof v === 'string' && (METHOD_IDS as readonly string[]).includes(v);
}

export function emptyValues(): BrewValues {
	return { dose: null, yield: null, time: null, grinderId: null, grind: null, params: {}, steps: [] };
}

/** Verhältnis Kaffee zu Getränk (Espresso) bzw. Kaffee zu Wasser, z. B. 2 für 1:2 */
export function ratio(method: MethodId, v: Pick<BrewValues, 'dose' | 'yield' | 'params'>): number | null {
	const out = METHODS[method].ratioBy === 'yield' ? v.yield : v.params.water;
	if (!v.dose || typeof out !== 'number' || !out) return null;
	return out / v.dose;
}
