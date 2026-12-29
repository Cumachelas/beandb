import { emptyValues, METHODS, type BrewValues, type MethodId, type Step } from '../methods.ts';

/** Fehler, dessen Text direkt im Formular angezeigt wird */
export class InputError extends Error {}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null && !Array.isArray(v);

export function parsePayload(form: FormData): Obj {
	try {
		const v = JSON.parse(String(form.get('payload')));
		if (isObj(v)) return v;
	} catch { /* unten */ }
	throw new InputError('Das Formular konnte nicht gelesen werden.');
}

export function text(v: unknown, label: string, max = 200): string | null {
	if (v == null) return null;
	const s = typeof v === 'string' ? v.trim() : '';
	if (s.length > max) throw new InputError(`${label}: höchstens ${max} Zeichen.`);
	return s || null;
}

export function required(v: unknown, label: string, max = 200): string {
	const s = text(v, label, max);
	if (!s) throw new InputError(`${label} fehlt.`);
	return s;
}

export function number(v: unknown, label: string, min: number, max: number): number | null {
	if (v == null || v === '') return null;
	if (typeof v !== 'number' || !Number.isFinite(v) || v < min || v > max) {
		throw new InputError(`${label} muss zwischen ${min} und ${max} liegen.`);
	}
	return Math.round(v * 100) / 100;
}

export function rowId(v: unknown): number | null {
	return typeof v === 'number' && Number.isSafeInteger(v) && v > 0 ? v : null;
}

export function isoDay(v: unknown, label: string): string | null {
	const s = text(v, label);
	if (s && (!/^\d{4}-\d{2}-\d{2}$/.test(s) || Number.isNaN(Date.parse(s)))) throw new InputError(`${label} ist kein gültiges Datum.`);
	return s;
}

export function website(v: unknown): string | null {
	const s = text(v, 'Website', 300);
	if (!s) return null;
	try {
		const url = new URL(/^[a-z]+:\/\//i.test(s) ? s : `https://${s}`);
		if (url.protocol === 'https:' || url.protocol === 'http:') return url.href;
	} catch { /* unten */ }
	throw new InputError('Die Website ist keine gültige Adresse.');
}

export function photoList(v: unknown, max = 12): string[] {
	const ids = Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string' && /^[\da-f-]{36}$/.test(x)) : [];
	if (ids.length > max) throw new InputError(`Höchstens ${max} ${max === 1 ? 'Bild' : 'Bilder'}.`);
	return ids;
}

const MAX_TIME = 7200;

/** Übernimmt nur Felder, die es bei der Methode gibt */
export function brewValues(method: MethodId, raw: unknown): BrewValues {
	const v = isObj(raw) ? raw : {};
	const m = METHODS[method];
	const out = emptyValues();
	out.dose = number(v.dose, 'In', 0.1, 1000);
	out.yield = number(v.yield, 'Yield', 0.1, 5000);
	const t = number(v.time, m.timeLabel, 0, MAX_TIME);
	out.time = t == null ? null : Math.round(t);
	out.grinderId = rowId(v.grinderId);
	out.grind = text(v.grind, 'Mahlgrad', 40);

	const params = isObj(v.params) ? v.params : {};
	for (const f of m.fields) {
		const p = params[f.key];
		if (p == null || p === '') continue;
		if (f.type === 'number') out.params[f.key] = number(p, f.label, f.min, f.max)!;
		else if (f.type === 'time') out.params[f.key] = Math.round(number(p, f.label, 0, MAX_TIME)!);
		else if (f.type === 'bool') out.params[f.key] = p === true;
		else if (typeof p === 'string' && f.options.includes(p)) out.params[f.key] = p;
	}

	if (m.steps && Array.isArray(v.steps)) {
		if (v.steps.length > 30) throw new InputError('Höchstens 30 Schritte.');
		out.steps = v.steps.filter(isObj).map((s) => {
			const step: Step = { at: Math.round(number(s.at, 'Schritt-Zeit', 0, MAX_TIME) ?? 0) };
			const w = number(s.water, 'Schritt-Wasser', 0, 5000);
			if (w != null) step.water = w;
			const c = number(s.temp, 'Schritt-Temperatur', 1, 100);
			if (c != null) step.temp = c;
			if (m.valve && (s.valve === 'offen' || s.valve === 'zu')) step.valve = s.valve;
			const note = text(s.note, 'Schritt-Notiz', 120);
			if (note) step.note = note;
			return step;
		}).sort((a, b) => a.at - b.at);
	}
	return out;
}
