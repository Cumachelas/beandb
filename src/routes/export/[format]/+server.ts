import { error } from '@sveltejs/kit';
import { balanceText, strengthText, TASTE } from '#lib/advice.ts';
import { ratioText, time } from '#lib/format.ts';
import { extraction, METHODS, ratio } from '#lib/methods.ts';
import { exportBrews, exportShared } from '#lib/server/repo.ts';

/** Zellen, die Excel als Formel lesen würde, bekommen ein Hochkomma */
function cell(v: unknown): string {
	if (v == null) return '';
	if (typeof v === 'number') return String(v);
	const s = String(v);
	return `"${(/^[=+\-@\t\r]/.test(s) ? `'${s}` : s).replaceAll('"', '""')}"`;
}
const stamp = (ms: number) => {
	const d = new Date(ms);
	const p = (n: number) => String(n).padStart(2, '0');
	return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())} ${p(d.getHours())}:${p(d.getMinutes())}`;
};

export const GET = ({ params, locals }) => {
	const brews = exportBrews(locals.user!.id);
	const name = `beandb-${stamp(Date.now()).slice(0, 10)}`;
	const headers = (type: string, ext: string) => ({ 'content-type': type, 'content-disposition': `attachment; filename="${name}.${ext}"`, 'cache-control': 'no-store' });

	if (params.format === 'json') {
		const body = { exportiert: new Date().toISOString(), nutzer: locals.user!.name, brews: brews.map(({ clientKey: _, userId: __, ...b }) => b), ...exportShared() };
		return new Response(JSON.stringify(body, null, 2), { headers: headers('application/json; charset=utf-8', 'json') });
	}
	if (params.format !== 'csv') error(404, 'Dieses Format gibt es nicht');

	const extra = [...new Map(Object.values(METHODS).flatMap((m) => m.fields).map((f) => [f.key, f])).values()];
	const head = ['Datum', 'Kaffee', 'Hersteller', 'Methode', 'Kaffee g', 'Yield g', 'Zeit', 'Ratio', 'Mühle', 'Mahlgrad', 'Gerät', 'Rezept', 'Röstdatum', 'Sterne', 'Balance', 'Stärke', 'Extraktion %',
		...TASTE.map((t) => t.label), 'Aromen', ...extra.map((f) => ('unit' in f ? `${f.label} ${f.unit}` : f.label)), 'Aufgüsse', 'Notiz'];
	const rows = brews.map((b) => [
		stamp(b.brewedAt), b.product, b.roaster, METHODS[b.method].name, b.dose, b.yield, time(b.time), ratioText(ratio(b.method, b)), b.grinder, b.grind, b.brewer, b.recipe, b.roastDate, b.rating,
		b.uneven ? 'Sauer und bitter' : balanceText(b.balance), strengthText(b.strength), extraction(b)?.toFixed(1), ...TASTE.map((t) => b.taste[t.key]), b.flavors.join(', '),
		...extra.map((f) => { const v = b.params[f.key]; return f.type === 'time' && typeof v === 'number' ? time(v) : typeof v === 'boolean' ? (v ? 'ja' : 'nein') : v; }),
		b.steps.map((s) => [time(s.at), s.water != null ? `${s.water} g` : '', s.valve ?? '', s.note ?? ''].filter(Boolean).join(' ')).join(' | '), b.notes
	]);
	// Strichpunkt und BOM, damit Excel mit Schweizer Einstellung die Datei direkt richtig öffnet
	return new Response(`\uFEFF${[head, ...rows].map((r) => r.map(cell).join(';')).join('\r\n')}\r\n`, { headers: headers('text/csv; charset=utf-8', 'csv') });
};
