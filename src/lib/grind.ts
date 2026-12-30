/** Mahlgrad als Zahl auf der Skala der Mühle, z. B. „24 1/3“. Text wie „M4“ geht auch, nur nicht mit den Knöpfen. */
import { num } from './format.ts';

export interface Scale { parts: number | null; min: number | null; max: number | null }
/** Rasten zwischen zwei Zahlen */
export const PARTS = [1, 2, 3, 4];
export const partText = (parts: number) => (parts === 1 ? '1' : `1/${parts}`);

const GLYPHS: Record<string, string> = { '½': ' 1/2', '⅓': ' 1/3', '⅔': ' 2/3', '¼': ' 1/4', '¾': ' 3/4' };

/** Leer → null, keine Zahl → undefined */
export function parseGrind(text: string | null): number | null | undefined {
	const s = (text ?? '').replace(/[½⅓⅔¼¾]/g, (g) => GLYPHS[g]!).replace(',', '.').trim();
	if (!s) return null;
	const m = /^(\d+(?:\.\d+)?)?(?:(?:^|\s+)(\d{1,2})\/([1-9]))?$/.exec(s);
	return m ? Number(m[1] ?? 0) + (m[2] ? Number(m[2]) / Number(m[3]) : 0) : undefined;
}

/** 24,33 bei Dritteln → „24 1/3“ */
export function grindText(n: number, parts: number | null): string {
	if (!parts || parts === 1) return num(Math.round(n * 100) / 100);
	const all = Math.round(n * parts);
	const whole = Math.floor(all / parts);
	const rest = all % parts;
	if (!rest) return String(whole);
	const [a, b] = rest * 2 === parts ? [1, 2] : [rest, parts];
	return whole ? `${whole} ${a}/${b}` : `${a}/${b}`;
}

/** Eine Raste feiner oder gröber, innerhalb der Skala. Leer beginnt in der Mitte. */
export function bumpGrind(text: string | null, dir: 1 | -1, g: Scale): string | null {
	const n = parseGrind(text);
	if (n === undefined) return text;
	const { min, max } = g;
	// Ohne Angabe zur Mühle richtet sich die Schrittweite nach dem, was dasteht
	const parts = g.parts ?? (/[.,]/.test(text ?? '') ? 10 : 1);
	const start = min != null && max != null ? (min + max) / 2 : (min ?? 0);
	const next = n == null ? Math.round(start * parts) : dir > 0 ? Math.floor(n * parts + 1e-6) + 1 : Math.ceil(n * parts - 1e-6) - 1;
	const value = Math.min(max ?? Infinity, Math.max(min ?? 0, next / parts));
	return grindText(value, g.parts);
}

export function scaleText({ parts, min, max }: Scale): string {
	const range = min != null && max != null ? `${num(min)} bis ${num(max)}` : max != null ? `bis ${num(max)}` : min != null ? `ab ${num(min)}` : '';
	return [range && `Skala ${range}`, parts && `Schritte von ${partText(parts)}`].filter(Boolean).join(', ');
}
export function offScale(text: string | null, { min, max }: Scale): boolean {
	const n = parseGrind(text);
	return n != null && ((min != null && n < min) || (max != null && n > max));
}
