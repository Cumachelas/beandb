/** Brühwerte als lesbare Zeilen, für Ansicht, Vergleich und Teilen */
import { num, ratioText, time } from './format.ts';
import { extraction, METHODS, ratio, type BrewValues, type MethodId, type Step } from './methods.ts';

/** Urheber und Link stehen beim Rezept in einem Feld, z. B. „James Hoffmann, https://…“ */
export function credit(source: string | null): { by: string; link: string | null } {
	const found = /https?:\/\/[^\s<>"]+/i.exec(source ?? '')?.[0] ?? null;
	const link = found && URL.canParse(found) ? found : null;
	return { by: (source ?? '').replace(link ?? '', '').replace(/^[\s,;:]+|[\s,;:]+$/g, ''), link };
}

export type Row = [label: string, value: string];
const unit = (v: unknown, u: string) => (typeof v === 'number' ? `${num(v)} ${u}` : '');

/** Die vier wichtigsten Angaben, leer wenn unbekannt */
export function mainRows(method: MethodId, v: BrewValues): Row[] {
	return [
		['Kaffee', unit(v.dose, 'g')],
		METHODS[method].ratioBy === 'yield' ? ['Yield', unit(v.yield, 'g')] : ['Wasser', unit(v.params.water, 'g')],
		['Zeit', time(v.time)],
		['Ratio', ratioText(ratio(method, v))]
	];
}

/** Alles andere, nur was ausgefüllt ist */
export function detailRows(method: MethodId, v: BrewValues, grinder: string | null, brewer: string | null): Row[] {
	const m = METHODS[method];
	const ey = extraction(v);
	const rows: Row[] = [
		['Mahlgrad', v.grind ?? ''], ['Mühle', grinder ?? ''], [m.ratioBy === 'yield' ? 'Maschine' : 'Gerät', brewer ?? ''],
		['Yield', m.ratioBy === 'water' ? unit(v.yield, 'g') : ''],
		...m.fields.filter((f) => f.key !== 'water' && v.params[f.key] !== undefined).map((f): Row => {
			const p = v.params[f.key];
			return [f.label, f.type === 'number' ? unit(p, f.unit) : f.type === 'time' ? time(p as number) : f.type === 'bool' ? (p ? 'Ja' : 'Nein') : String(p)];
		}),
		['Extraktion', ey ? `${num(Math.round(ey * 10) / 10)} %` : '']
	];
	return rows.filter(([, value]) => value);
}

export const stepText = (s: Step) => [s.water != null ? `bis ${num(s.water)} g` : '', s.temp ? `${num(s.temp)} °C` : '', s.note ?? ''].filter(Boolean).join(', ');

interface Shared { title: string; method: MethodId; values: BrewValues; grinder: string | null; brewer: string | null; notes: string | null; verdict?: string[] }

/** Text zum Verschicken, ohne Link: Wer ihn bekommt, hat hier kein Konto */
export function shareText({ title, method, values, grinder, brewer, notes, verdict = [] }: Shared): string {
	const rows = [...mainRows(method, values).filter(([, v]) => v), ...detailRows(method, values, grinder, brewer)];
	const steps = values.steps.map((s) => `${time(s.at)}  ${[stepText(s), s.valve ? `Ventil ${s.valve}` : ''].filter(Boolean).join(', ')}`.trim());
	return [
		`${title} (${METHODS[method].name})`, ...verdict, rows.map(([l, v]) => `${l}: ${v}`).join('\n'),
		steps.length ? `Aufgüsse:\n${steps.join('\n')}` : '', notes ?? ''
	].filter(Boolean).join('\n\n');
}
