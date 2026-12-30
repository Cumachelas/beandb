/** Liest aus einer Shop-Seite, was über den Kaffee dasteht. Ohne Netz und Datenbank, damit es sich testen lässt. */
import { ALL_FLAVORS, CERTS, COUNTRIES, VARIETIES, type Kind, type Origin, type RoastFor } from './coffee.ts';

export interface ShopCoffee {
	name: string | null; roaster: string | null; image: string | null; origins: Origin[]; kind: Kind | null; roastFor: RoastFor | null; roast: number | null;
	flavors: string[]; arabica: number | null; decaf: boolean; certs: string[]; score: number | null; weight: number | null; price: number | null;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', eacute: 'é', egrave: 'è', ndash: '–', mdash: '—', rsquo: '’', deg: '°' };
export const decode = (s: string) => s.replace(/&(#x[\da-f]{1,6}|#\d{1,7}|\w{2,8});/gi, (all, e: string) => {
	if (e[0] !== '#') return ENTITIES[e] ?? all;
	const n = /^#x/i.test(e) ? parseInt(e.slice(2), 16) : Number(e.slice(1));
	return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : '';
});
/*
 * Die Seite kommt von irgendwem. Alles hier läuft deshalb in einem Durchgang: Muster wie „<x …</x>“
 * suchen bei tausend offenen Tags tausendmal bis zum Ende und würden den Server blockieren.
 */
interface Block { tag: string; inner: string; from: number; to: number }
function blocks(html: string, names: string, max = Infinity): Block[] {
	const open = new RegExp(`<(${names})\\b[^<>]*>`, 'gi');
	const unclosed = new Set<string>();
	const out: Block[] = [];
	for (let m = open.exec(html); m && out.length < max; m = open.exec(html)) {
		const name = m[1]!.toLowerCase();
		if (unclosed.has(name)) continue;
		const close = new RegExp(`</${name}\\s{0,20}>`, 'gi');
		close.lastIndex = open.lastIndex;
		const end = close.exec(html);
		if (!end) {
			unclosed.add(name);
			continue;
		}
		out.push({ tag: m[0], inner: html.slice(open.lastIndex, end.index), from: m.index, to: close.lastIndex });
		open.lastIndex = close.lastIndex;
	}
	return out;
}
function without(html: string, names: string): string {
	let out = '';
	let at = 0;
	for (const b of blocks(html, names)) {
		out += `${html.slice(at, b.from)} `;
		at = b.to;
	}
	return out + html.slice(at);
}
const plain = (html: string) => decode(without(html, 'script|style|noscript|svg|template').replace(/<(br|\/p|\/li|\/div|\/tr|\/h\d|\/dd|\/dt|\/td|\/th)[^<>]*>/gi, '\n').replace(/<[^<>]*>/g, ' ')).replace(/[^\S\n]+/g, ' ').replace(/ ?\n\s*/g, '\n').trim();
const attr = (tag: string, name: string) => {
	const m = new RegExp(`\\s${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, 'i').exec(tag);
	return m ? decode(m[1] ?? m[2] ?? m[3] ?? '').trim() : null;
};

/** Schreibweisen auf Englisch und Varianten, die Schweizer Shops benutzen */
const ALIASES: Record<string, string> = {
	ethiopia: 'Äthiopien', aethiopien: 'Äthiopien', kenya: 'Kenia', rwanda: 'Ruanda', tanzania: 'Tansania', zambia: 'Sambia', cameroon: 'Kamerun', colombia: 'Kolumbien', brazil: 'Brasilien', brasil: 'Brasilien',
	bolivia: 'Bolivien', mexico: 'Mexiko', jamaica: 'Jamaika', cuba: 'Kuba', indonesia: 'Indonesien', sumatra: 'Indonesien', india: 'Indien', yemen: 'Jemen', philippines: 'Philippinen', 'papua new guinea': 'Papua-Neuguinea', congo: 'DR Kongo', kongo: 'DR Kongo', hawaii: 'Hawaii'
};
const FLAVOR_ALIASES: Record<string, string> = {
	chocolate: 'Schokolade', 'dark chocolate': 'Dunkle Schokolade', 'milk chocolate': 'Milchschokolade', cocoa: 'Kakao', cacao: 'Kakao', hazelnut: 'Haselnuss', hazelnuts: 'Haselnuss', almond: 'Mandel', almonds: 'Mandel', peanut: 'Erdnuss', caramel: 'Karamell',
	honey: 'Honig', vanilla: 'Vanille', 'brown sugar': 'Brauner Zucker', molasses: 'Melasse', lemon: 'Zitrone', lime: 'Limette', mandarin: 'Mandarine', tangerine: 'Mandarine', bergamot: 'Bergamotte', raspberry: 'Himbeere', strawberry: 'Erdbeere', blueberry: 'Heidelbeere',
	blackberry: 'Brombeere', currant: 'Johannisbeere', blackcurrant: 'Cassis', peach: 'Pfirsich', apricot: 'Aprikose', cherry: 'Kirsche', plum: 'Pflaume', zwetschge: 'Pflaume', apple: 'Apfel', pear: 'Birne', grape: 'Traube', pineapple: 'Ananas', 'passion fruit': 'Maracuja', lychee: 'Litschi',
	coconut: 'Kokos', jasmine: 'Jasmin', 'black tea': 'Schwarztee', cinnamon: 'Zimt', clove: 'Nelke', cardamom: 'Kardamom', 'red wine': 'Rotwein', nüsse: 'Haselnuss'
};
const PROCESS_WORDS: [RegExp, string][] = [
	[/anaerob\w*[\s-]+(natural|naturell|trocken)|(natural|naturell)[\s-]+anaerob/i, 'Anaerob natural'], [/anaerob\w*[\s-]+(washed|gewaschen)|(washed|gewaschen)\w*[\s-]+anaerob/i, 'Anaerob gewaschen'],
	[/carbonic\s+maceration/i, 'Carbonic Maceration'], [/co[\s-]?ferment/i, 'Co-fermentiert'], [/thermal\s+shock/i, 'Thermal Shock'], [/wet[\s-]?hulled|giling\s+basah/i, 'Wet-hulled'], [/monsoon/i, 'Monsooned'],
	[/\b(pulped natural|(?:red|yellow|black|white) honey|honey\s+(?:process|proze|aufbereit)|semi[\s-]?washed|halbgewaschen)/i, 'Honey'], [/\b(washed|gewaschen|nass aufbereitet|nassaufbereit\w*|fully washed)/i, 'Gewaschen'],
	[/\b(natural|naturell|sun[\s-]?dried|sonnengetrocknet|trocken aufbereitet|trockenaufbereit\w*)\b/i, 'Natural']
];

const esc = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
/** Ganzes Wort, auch neben Umlauten, wo \b versagt */
const word = (s: string) => new RegExp(`(?<![\\p{L}\\d])${esc(s)}(?![\\p{L}\\d])`, 'iu');
/** Fundstellen in der Reihenfolge im Text. Längere Begriffe zuerst, damit „Dunkle Schokolade“ nicht auch als „Schokolade“ zählt */
function find(text: string, list: string[], aliases: Record<string, string> = {}): string[] {
	const hits = new Map<string, number>();
	const needles = [...list.map((x) => [x, x] as const), ...Object.entries(aliases)].sort((a, b) => b[0].length - a[0].length);
	let rest = text;
	for (const [needle, name] of needles) {
		rest = rest.replace(new RegExp(word(needle), 'giu'), (hit, at: number) => {
			hits.set(name, Math.min(at, hits.get(name) ?? Infinity));
			return ' '.repeat(hit.length);
		});
	}
	return [...hits].sort((a, b) => a[1] - b[1]).map(([n]) => n);
}

type Json = Record<string, unknown>;
const isObj = (v: unknown): v is Json => typeof v === 'object' && v !== null && !Array.isArray(v);
function* walk(v: unknown, depth = 0): Generator<Json> {
	if (depth > 8) return;
	if (Array.isArray(v)) for (const x of v) yield* walk(x, depth + 1);
	else if (isObj(v)) {
		yield v;
		for (const x of Object.values(v)) if (typeof x === 'object') yield* walk(x, depth + 1);
	}
}
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? plain(v) : isObj(v) ? str(v.name ?? v.url ?? v['@id']) : Array.isArray(v) ? str(v[0]) : null);
const link = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? decode(v.trim()) : Array.isArray(v) ? link(v[0]) : isObj(v) ? link(v.url ?? v.contentUrl) : null);
const isType = (o: Json, t: RegExp) => (Array.isArray(o['@type']) ? o['@type'] : [o['@type']]).some((x) => typeof x === 'string' && t.test(x));

function grams(text: string): number | null {
	const m = /(?<![\d.,])(\d{1,4}(?:[.,]\d{1,2})?)\s*(kg|g|gr|gramm|gram)(?![\p{L}\d])/iu.exec(text);
	if (!m) return null;
	const v = Number(m[1]!.replace(',', '.')) * (m[2]!.toLowerCase() === 'kg' ? 1000 : 1);
	return v >= 50 && v <= 5000 ? v : null;
}

/** Name ohne Shop-Zusätze wie „ | Rösterei“ oder „250 g“ */
function cleanName(raw: string, roaster: string | null): string {
	let s = raw.split(/\s+[|•·–—]\s+/)[0]!;
	if (roaster) s = s.replace(new RegExp(`^${esc(roaster)}[\\s:,-]+|[\\s:,-]+${esc(roaster)}$`, 'i'), '');
	s = s.replace(/[\s,(-]*\d+(?:[.,]\d+)?\s*(?:kg|g|gr|gramm)\)?\s*$/i, '').trim().slice(0, 120) || raw.slice(0, 120);
	// „ÄTHIOPIEN GUJI“ → „Äthiopien Guji“, Kürzel wie „SL28“ bleiben
	return s.length > 4 && s === s.toUpperCase() ? s.replace(/\p{L}{3,}/gu, (w) => w[0] + w.slice(1).toLowerCase()) : s;
}

/** null, wenn die Seite kein einzelnes Produkt zeigt, z. B. nach einer Umleitung auf die Startseite */
export function readShop(source: string, url: string): ShopCoffee | null {
	const html = source.slice(0, 3_000_000);
	const meta = new Map<string, string>();
	for (const [tag] of html.matchAll(/<meta\b[^<>]*>/gi)) {
		const key = (attr(tag, 'property') ?? attr(tag, 'name') ?? '').toLowerCase();
		const value = attr(tag, 'content');
		if (key && value && !meta.has(key)) meta.set(key, value);
	}
	let product: Json | undefined;
	for (const { tag, inner } of blocks(html, 'script')) {
		if (!/application\/ld\+json/i.test(tag)) continue;
		try {
			for (const o of walk(JSON.parse(inner.trim().replace(/^<!\[CDATA\[|\]\]>$/g, '')))) if (!product && isType(o, /^(https?:\/\/schema\.org\/)?Product(Group)?$/)) product = o;
		} catch { /* kaputtes JSON überspringen */ }
	}
	const depth = new URL(url).pathname.split('/').filter(Boolean).length;
	if (!product && !/product/i.test(meta.get('og:type') ?? '') && depth < 2) return null;
	const h1 = blocks(html, 'h1', 1)[0]?.inner;
	const site = meta.get('og:site_name') ?? null;
	const roaster = (str(product?.brand) ?? str(product?.manufacturer) ?? site)?.slice(0, 120) || null;
	const rawName = (str(product?.name) ?? (h1 && plain(h1)) ?? meta.get('og:title') ?? '').slice(0, 300) || null;
	const name = rawName ? cleanName(rawName.replace(/\s+/g, ' '), roaster) : null;

	// Nur Produkttext auswerten: Menü und „Das könnte dir auch gefallen“ nennen andere Kaffees
	const main = blocks(html, 'main', 1)[0]?.inner ?? '';
	const after = main.search(/<h1\b/i);
	const body = plain(without((after >= 0 ? main.slice(after) : main).slice(0, 400_000), 'nav|footer|aside|form')).slice(0, 40_000);
	const cut = body.search(/(?:das könnte|könnte (?:dir|ihnen)|ähnliche|related|you may also|auch interessant|kunden kauften|weitere (?:kaffees|produkte)|bewertungen|reviews)/i);
	const about = (str(product?.description) ?? meta.get('og:description') ?? meta.get('description') ?? '').slice(0, 8000);
	const story = [rawName, about, (cut > 0 ? body.slice(0, cut) : body).slice(0, 8000)].filter(Boolean).join('\n');
	/** Der sichere Teil: Name und Beschreibung ohne den Rest der Seite */
	const core = [rawName, about].filter(Boolean).join('\n');

	const countriesIn = (t: string) => find(t, COUNTRIES, ALIASES);
	const countries = (countriesIn(core).length ? countriesIn(core) : countriesIn(story)).slice(0, 4);
	const processes = PROCESS_WORDS.filter(([re]) => re.test(story)).map(([, p]) => p);
	const alt = /(\d{1,2}['’.\s]?\d{3})(?:\s*(?:m|müm|masl)?\s*(?:-|–|bis|to)\s*(\d{1,2}['’.\s]?\d{3}))?\s*(?:m\b|meter|müm|m ?ü\.? ?m|masl)/iu.exec(story);
	const metres = [alt?.[1], alt?.[2]].flatMap((x) => (x ? [Number(x.replace(/\D/g, ''))] : [])).filter((n) => n >= 400 && n <= 3000);
	const share = /(\d{1,3})\s*%\s*(arabica|robusta)/i.exec(story);
	const isBlend = /\bblend\b|mischung|\d{1,2}\s*%\s*robusta/i.test(core) || countries.length > 1;
	const single = /single[\s-]?(origin|estate|farm)|sortenrein/i.test(story);
	const kind: Kind | null = single && countries.length < 2 ? 'single' : isBlend ? 'blend' : countries.length === 1 ? 'single' : null;
	const varieties = find(story, VARIETIES.filter((v) => !['Colombia', 'Java', 'Robusta', 'Kent', 'Jackson', 'Obata'].includes(v)), { geisha: 'Gesha' }).slice(0, 6);
	const origins: Origin[] = countries.length ? countries.map((country) => ({ country })) : [{}];
	if (origins.length === 1) {
		if (processes[0]) origins[0]!.process = processes[0];
		if (varieties.length) origins[0]!.varieties = varieties;
		if (metres.length) origins[0]!.altitude = metres.join('–');
	}

	const omni = /omni[\s-]?(roast|röst)/i.test(story);
	const filter = /filter[\s-]?(röst|roast|kaffee|coffee)|(?:röstung|roast|geröstet)[^.\n]{0,20}\bfilter/i.test(core);
	const espresso = /espresso/i.test(core);
	const roast = /(?:mittel[\s-]?dunkel|medium[\s-]?dark)/i.test(story) ? 4 : /(?:mittel[\s-]?hell|medium[\s-]?light)/i.test(story) ? 2 : /(?:helle?\w*\s+(?:röst|geröstet)|light\s+roast)/i.test(story) ? 1
		: /(?:dunkle?\w*\s+(?:röst|geröstet)|dark\s+roast)/i.test(story) ? 5 : /(?:mittlere?\w*\s+röst|medium\s+roast)/i.test(story) ? 3 : null;
	const score = /(?:(?:SCA|cupping|score|punkte)[^\d\n]{0,20})(8\d(?:[.,]\d{1,2})?|9\d(?:[.,]\d{1,2})?)|(8\d(?:[.,]\d{1,2})?|9\d(?:[.,]\d{1,2})?)\s*(?:SCA|punkte|points|pts)/i.exec(story);

	let price: number | null = null;
	for (const o of product ? walk(product.offers ?? product.hasVariant) : []) {
		const p = Number(o.price ?? o.lowPrice);
		if (price == null && p > 0 && p < 10_000 && (o.priceCurrency ?? 'CHF') === 'CHF') price = Math.round(p * 100) / 100;
	}
	if (price == null && (meta.get('product:price:currency') ?? meta.get('og:price:currency')) === 'CHF') price = Number(meta.get('product:price:amount') ?? meta.get('og:price:amount')) || null;

	let image = link(product?.image) ?? meta.get('og:image:secure_url') ?? meta.get('og:image') ?? null;
	try {
		image = image && new URL(image, url).href;
	} catch {
		image = null;
	}
	return {
		name, roaster, image, origins, kind, roastFor: omni || (filter && espresso) ? 'omni' : filter ? 'filter' : espresso ? 'espresso' : null, roast,
		flavors: find(core, ALL_FLAVORS, FLAVOR_ALIASES).slice(0, 6), arabica: share ? (/arabica/i.test(share[2]!) ? Math.min(100, Number(share[1])) : Math.max(0, 100 - Number(share[1]))) : null,
		decaf: /entkoffeiniert|koffeinfrei|\bdecaf/i.test(core), certs: find(story, CERTS, { organic: 'Bio', 'fair trade': 'Fairtrade' }).slice(0, 5),
		score: score ? Number((score[1] ?? score[2])!.replace(',', '.')) : null, weight: grams(rawName ?? '') ?? grams(core), price
	};
}
