const nf = new Intl.NumberFormat('de-CH', { maximumFractionDigits: 2, useGrouping: false });

/** Zahl mit Dezimalkomma */
export function num(n: number | null | undefined): string {
	return n == null ? '' : nf.format(n).replace('.', ',');
}

/** Akzeptiert Komma und Punkt. Leer → null, ungültig → undefined */
export function parseNum(s: string): number | null | undefined {
	const t = s.trim().replace(',', '.');
	if (!t) return null;
	return /^\d+(\.\d*)?$|^\.\d+$/.test(t) ? Number(t) : undefined;
}

/** 165 → 2:45 */
export function time(s: number | null | undefined): string {
	if (s == null) return '';
	const r = Math.round(s);
	return `${Math.floor(r / 60)}:${String(r % 60).padStart(2, '0')}`;
}

/** Akzeptiert „2:45“ und „165“. Leer → null, ungültig → undefined */
export function parseTime(s: string): number | null | undefined {
	const t = s.trim();
	if (!t) return null;
	const m = /^(\d{1,3}):([0-5]?\d)$/.exec(t);
	if (m) return Number(m[1]) * 60 + Number(m[2]);
	return /^\d{1,5}$/.test(t) ? Number(t) : undefined;
}

export function ratioText(r: number | null): string {
	return r == null ? '' : `1:${num(Math.round(r * 10) / 10)}`;
}

const DAY = 86_400_000;

export function date(ms: number): string {
	return new Date(ms).toLocaleDateString('de-CH', { day: 'numeric', month: 'short', year: 'numeric' });
}

export function dateTime(ms: number): string {
	return `${date(ms)}, ${clock(ms)}`;
}
export const clock = (ms: number) => new Date(ms).toLocaleTimeString('de-CH', { hour: '2-digit', minute: '2-digit' });

/** „heute“, „gestern“, „vor 3 Tagen“, sonst Datum */
export function ago(ms: number, now = Date.now()): string {
	const start = (t: number) => new Date(t).setHours(0, 0, 0, 0);
	const d = Math.round((start(now) - start(ms)) / DAY);
	if (d <= 0) return 'heute';
	if (d === 1) return 'gestern';
	return d < 14 ? `vor ${d} Tagen` : date(ms);
}

/** Bohnenalter in Tagen am Brühtag. roastDate ist JJJJ-MM-TT */
export function beanAge(roastDate: string | null, brewedAt: number): number | null {
	if (!roastDate) return null;
	const b = new Date(brewedAt);
	const d = Math.round((Date.UTC(b.getFullYear(), b.getMonth(), b.getDate()) - Date.parse(roastDate)) / DAY);
	return Number.isFinite(d) && d >= 0 ? d : null;
}

export function isoDate(iso: string): string {
	const [y, m, d] = iso.split('-');
	return `${Number(d)}.${Number(m)}.${y}`;
}

/** crypto.randomUUID gibt es nur über HTTPS, getRandomValues immer */
export function randomId(): string {
	return Array.from(crypto.getRandomValues(new Uint8Array(16)), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** Überschrift für Tagesgruppen: „Heute“, „Gestern“, „Montag, 3. März“ */
export function day(ms: number, now = Date.now()): string {
	const text = ago(ms, now);
	if (text === 'heute' || text === 'gestern') return text[0]!.toUpperCase() + text.slice(1);
	const d = new Date(ms);
	return d.toLocaleDateString('de-CH', { weekday: 'long', day: 'numeric', month: 'long', ...(d.getFullYear() !== new Date(now).getFullYear() ? { year: 'numeric' } : {}) });
}

/** „heute“ oder „24.12.“ für enge Tabellen */
export function shortDate(ms: number): string {
	const d = new Date(ms);
	return ago(ms) === 'heute' ? 'heute' : `${d.getDate()}.${d.getMonth() + 1}.`;
}
