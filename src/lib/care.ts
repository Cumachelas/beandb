/** Pflege von Mühlen und Geräten: Vorschläge und Fälligkeit */
import { METHODS, type MethodId } from './methods.ts';

export interface CareTemplate { name: string; everyDays: number; hint: string }

/** Übliche Abstände für zuhause. Was im Handbuch steht, geht vor. */
export const ESPRESSO_CARE: CareTemplate[] = [
	{ name: 'Rückspülen mit Wasser', everyDays: 7, hint: 'nur mit Magnetventil, siehe Handbuch' },
	{ name: 'Rückspülen mit Reiniger', everyDays: 21, hint: 'nur mit Magnetventil, danach gut spülen' },
	{ name: 'Siebträger und Duschsieb einweichen', everyDays: 30, hint: '15 bis 20 Minuten in Reiniger' },
	{ name: 'Entkalken', everyDays: 120, hint: 'nur wenn das Handbuch es erlaubt, bei hartem Wasser öfter' },
	{ name: 'Dichtung prüfen', everyDays: 120, hint: 'hart, flach oder rissig: ersetzen' },
	{ name: 'Dichtung und Duschsieb ersetzen', everyDays: 365, hint: 'auch wenn sie noch dicht ist' }
];
export const GRINDER_CARE: CareTemplate[] = [
	{ name: 'Mahlwerk ausbürsten', everyDays: 30, hint: 'bei dunklen, öligen Bohnen öfter' },
	{ name: 'Mahlwerk gründlich reinigen', everyDays: 90, hint: 'zerlegen, bürsten, wieder einstellen' }
];
export const templates = (method: MethodId | null) => (method === null ? GRINDER_CARE : method === 'espresso' ? ESPRESSO_CARE : []);

export interface CareState { due: boolean; /** 0 = gerade erledigt, 1 = fällig */ progress: number; label: string }

const DAY = 86_400_000;
const plural = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;

/** `since` ist das letzte Mal oder der Tag, an dem die Aufgabe angelegt wurde */
export function careState(c: { everyDays: number | null; everyBrews: number | null }, since: number, brews: number, now = Date.now()): CareState {
	const start = (t: number) => new Date(t).setHours(0, 0, 0, 0);
	const days = Math.max(0, Math.round((start(now) - start(since)) / DAY));
	const left = c.everyDays == null ? null : c.everyDays - days;
	const leftBrews = c.everyBrews == null ? null : c.everyBrews - brews;
	const progress = Math.min(1, Math.max(c.everyDays ? days / c.everyDays : 0, c.everyBrews ? brews / c.everyBrews : 0));
	const due = (left != null && left <= 0) || (leftBrews != null && leftBrews <= 0);
	if (due) {
		const over = left != null && left < 0 ? -left : 0;
		return { due, progress: 1, label: over ? `Seit ${plural(over, 'Tag', 'Tagen')} fällig` : leftBrews != null && leftBrews < 0 && left == null ? `Seit ${plural(-leftBrews, 'Brühung', 'Brühungen')} fällig` : 'Heute fällig' };
	}
	const parts = [left != null ? plural(left, 'Tag', 'Tagen') : '', leftBrews != null ? plural(leftBrews, 'Brühung', 'Brühungen') : ''].filter(Boolean);
	return { due, progress, label: `In ${parts.join(' oder ')}` };
}

export const everyText = (c: { everyDays: number | null; everyBrews: number | null }) =>
	[c.everyDays ? `alle ${plural(c.everyDays, 'Tag', 'Tage')}` : '', c.everyBrews ? `alle ${plural(c.everyBrews, 'Brühung', 'Brühungen')}` : ''].filter(Boolean).join(' oder ');

export const gearKind = (method: MethodId | null) => (method ? METHODS[method].name : 'Mühle');
