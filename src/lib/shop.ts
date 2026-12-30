/** Liest aus einer Shop-Seite, was über den Kaffee dasteht. Ohne Netz und Datenbank, damit es sich testen lässt. */
import { ALL_FLAVORS, COUNTRIES, VARIETIES, type Kind, type Origin, type RoastFor } from './coffee.ts';

export interface ShopCoffee {
	name: string | null; roaster: string | null; image: string | null; origins: Origin[]; kind: Kind | null; roastFor: RoastFor | null; roast: number | null;
	flavors: string[]; decaf: boolean; weight: number | null; price: number | null;
	/** Beschreibung in eigenen Worten der Rösterei, gekürzt */
	about: string | null;
}

const ENTITIES: Record<string, string> = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', auml: 'ä', ouml: 'ö', uuml: 'ü', Auml: 'Ä', Ouml: 'Ö', Uuml: 'Ü', szlig: 'ß', eacute: 'é', egrave: 'è', ndash: '–', mdash: '—', rsquo: '’', deg: '°', bull: '•', bullet: '•', middot: '·', euro: '€', aacute: 'á', iacute: 'í', oacute: 'ó', ntilde: 'ñ' };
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
	coconut: 'Kokos', jasmine: 'Jasmin', 'black tea': 'Schwarztee', cinnamon: 'Zimt', clove: 'Nelke', cardamom: 'Kardamom', 'red wine': 'Rotwein', nüsse: 'Nuss', nuts: 'Nuss', nutty: 'Nuss', nussig: 'Nuss',
	rhubarb: 'Rhabarber', cranberries: 'Cranberry', 'stone fruit': 'Steinobst', 'stone fruits': 'Steinobst', steinfrucht: 'Steinobst', 'tropical fruit': 'Tropenfrucht', 'tropical fruits': 'Tropenfrucht', floral: 'Blumig', florals: 'Blumig',
	cherries: 'Kirsche', berries: 'Beeren', 'red berries': 'Rote Beeren', 'black fruits': 'Dunkle Beeren', 'cocoa nibs': 'Kakao', 'orange blossom': 'Orangenblüte', praline: 'Nougat', fig: 'Feige', figs: 'Feige', dates: 'Dattel', raisin: 'Rosine', raisins: 'Rosine',
	'cane sugar': 'Rohrzucker', 'white sugar': 'Zucker', panela: 'Rohrzucker', rose: 'Rose', hibiscus: 'Hibiskus', elderflower: 'Holunder', papaya: 'Papaya', melon: 'Melone', watermelon: 'Wassermelone', 'green apple': 'Grüner Apfel', 'red apple': 'Roter Apfel', 'black cherry': 'Schwarzkirsche',
	schokolade: 'Schokolade', schokoladig: 'Schokolade', karamellig: 'Karamell', erdbeeren: 'Erdbeere', himbeeren: 'Himbeere', heidelbeeren: 'Heidelbeere', brombeeren: 'Brombeere', kirschen: 'Kirsche', mandeln: 'Mandel', haselnüsse: 'Haselnuss', zitrus: 'Zitrus', citrus: 'Zitrus'
};
const PROCESS_WORDS: [RegExp, string][] = [
	[/anaerob\w*[\s-]+(natural|naturell|trocken)|(natural|naturell)[\s-]+anaerob/i, 'Anaerob natural'], [/anaerob\w*[\s-]+(washed|gewaschen)|(washed|gewaschen)\w*[\s-]+anaerob/i, 'Anaerob gewaschen'],
	[/carbonic\s+maceration/i, 'Carbonic Maceration'], [/co[\s-]?ferment/i, 'Co-fermentiert'], [/thermal\s+shock/i, 'Thermal Shock'], [/wet[\s-]?hulled|giling\s+basah/i, 'Wet-hulled'], [/monsoon/i, 'Monsooned'],
	[/\b(pulped natural|(?:red|yellow|black|white) honey|honey[\s-]+(?:process|proze|aufbereit)|semi[\s-]?washed|halbgewaschen)/i, 'Honey'], [/\b(washed|gewaschen|nass aufbereitet|nassaufbereit\w*|fully washed)/i, 'Gewaschen'],
	[/\banaerob/i, 'Anaerob'], [/\b(natural|naturell|sun[\s-]?dried|sonnengetrocknet|trocken aufbereitet|trockenaufbereit\w*)\b/i, 'Natural']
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

/** Bekannte Anbaugebiete, der Name verrät auch das Land */
const REGIONS: Record<string, string[]> = {
	Äthiopien: ['Yirgacheffe', 'Yirgachefe', 'Sidamo', 'Sidama', 'Guji', 'Gedeb', 'Gedeo', 'Limu', 'Harrar', 'Kaffa', 'Jimma', 'Bench Maji', 'Bensa', 'West Arsi'], Kenia: ['Nyeri', 'Kirinyaga', 'Embu', 'Murang’a', 'Kiambu', 'Machakos'],
	Kolumbien: ['Huila', 'Nariño', 'Cauca', 'Tolima', 'Antioquia', 'Quindio', 'Quindío', 'Risaralda', 'Santander', 'Sierra Nevada'], Brasilien: ['Cerrado Mineiro', 'Cerrado', 'Sul de Minas', 'Minas Gerais', 'Mogiana', 'Mantiqueira', 'Bahia', 'Espírito Santo'],
	Guatemala: ['Huehuetenango', 'Antigua', 'Cobán', 'Atitlán', 'Chimaltenango', 'Acatenango'], 'Costa Rica': ['Tarrazú', 'Tarrazu', 'West Valley', 'Central Valley', 'Chirripó'], Honduras: ['Marcala', 'Copán', 'Santa Bárbara', 'Comayagua'], 'El Salvador': ['Apaneca', 'Santa Ana', 'Chalatenango'],
	Nicaragua: ['Jinotega', 'Matagalpa', 'Nueva Segovia'], Panama: ['Boquete', 'Chiriquí'], Mexiko: ['Chiapas', 'Oaxaca', 'Veracruz'], Peru: ['Cajamarca', 'Jaén', 'Cusco', 'Cuzco', 'San Martín', 'Amazonas'], Bolivien: ['Caranavi'], Ecuador: ['Loja', 'Pichincha'],
	Ruanda: ['Nyamasheke', 'Huye', 'Lake Kivu', 'Kivusee'], Burundi: ['Kayanza', 'Ngozi'], Uganda: ['Mount Elgon', 'Rwenzori'], Tansania: ['Mbeya', 'Kilimanjaro'], Indien: ['Karnataka', 'Chikmagalur', 'Wayanad', 'Coorg'], Indonesien: ['Sumatra', 'Sulawesi', 'Aceh', 'Gayo', 'Flores', 'Bali']
};
const REGION_LIST = Object.values(REGIONS).flat();

/** Beschriftungen in Tabellen und Listen der Shops */
type Field = 'country' | 'region' | 'farm' | 'producer' | 'altitude' | 'varieties' | 'process' | 'flavors' | 'roast' | 'for' | 'weight';
const LABELS = new Map<string, Field>(Object.entries({
	country: 'country|land|herkunftsland|anbauland|ursprungsland|origin|herkunft|ursprung|pays|origine|country of origin',
	region: 'region|anbaugebiet|anbauregion|gebiet|région|location', farm: 'farm|finca|station|washing station|waschstation|kooperative|cooperative|anbaukooperative|estate|plantage|farm/station|farm / station|ferme|mill',
	producer: 'producer|producers|produzent|produzentin|produzenten|producteur|farmer|kaffeebauer|grower', altitude: 'altitude|anbauhöhe|höhe|höhenlage|elevation|growing altitude|anbauhöhe (müm)',
	varieties: 'variety|varieties|varietal|varietals|varietät|varietäten|sorte|sorten|bohnensorte|bohnensorten|kaffeesorte|cultivar|cultivars|variété|variétés|botanical variety',
	process: 'process|processing|processing method|aufbereitung|aufbereitungsart|aufbereitungsmethode|verarbeitung|prozess|traitement|procédé',
	flavors: 'flavours|flavors|flavour|flavour notes|flavor notes|flavour profile|tasting notes|taste notes|tastes like|tastes of|cup notes|aromen|aroma|geschmack|geschmacksprofil|geschmacksnoten|aromaprofil|degustationsnotiz|degustationsnotizen|sensorik|notes|noten|arômes',
	roast: 'röstgrad|röstung|röststufe|röstintensität|röstprofil|roast|roast level|roast profile|roast degree|torréfaction', for: 'geeignet für|roasted for|geröstet für|empfehlung|zubereitung|zubereitungsart|ideal für|recommended for|best for',
	weight: 'inhalt|gewicht|nettogewicht|füllmenge|weight|net weight|packungsgrösse|bag size|size|grösse|größe|menge'
} satisfies Record<Field, string>).flatMap(([field, names]) => names.split('|').map((n) => [n, field as Field] as const)));
const labelOf = (s: string) => (s.length > 32 ? undefined : LABELS.get(s.toLowerCase().replace(/^[^\p{L}]+|[\s:*•]+$/gu, '')));
/** Ohne Doppelpunkt nur, wo das Wort im Fliesstext kaum am Zeilenanfang steht */
const INLINE = /^(country|region|farm|producer|altitude|elevation|variety|varietal|varieties|process|processing|flavour notes|tasting notes|anbauhöhe|varietät|aufbereitung|produzent|anbaugebiet)\s+(?=[\p{Lu}\d])(.{2,60})$/iu;

/** Beschriftete Angaben: „Region: Guji“, „Region Guji“, Beschriftung und Wert in zwei Zeilen oder erst alle Beschriftungen, dann alle Werte */
function labelled(text: string, out = new Map<Field, string>()): Map<Field, string> {
	const lines = text.split('\n').slice(0, 1500);
	const put = (field: Field | undefined, value: string | undefined) => {
		const v = value?.replace(/^[\s:–-]+/, '').trim();
		if (field && v && v.length <= 140 && !out.has(field) && !/^(n\/?a|-|–|unbekannt|unknown)$/i.test(v)) out.set(field, v);
	};
	for (let i = 0; i < lines.length; i++) {
		const line = lines[i]!;
		const colon = line.indexOf(':');
		if (colon > 1 && colon < 32 && colon < line.length - 1) {
			put(labelOf(line.slice(0, colon)), line.slice(colon + 1));
			continue;
		}
		if (labelOf(line)) {
			let end = i + 1;
			while (end < lines.length && labelOf(lines[end]!)) end++;
			const count = end - i;
			const values = lines.slice(end, end + count);
			if (count > 1 && values.length === count && values.every((v) => !labelOf(v))) for (let k = 0; k < count; k++) put(labelOf(lines[i + k]!), values[k]);
			else {
				const field = labelOf(lines[end - 1]!);
				// Mehrere Varietäten stehen oft untereinander
				const more = field === 'varieties' && lines[end + 1] && !labelOf(lines[end + 1]!) && find(lines[end + 1]!, VARIETIES).length ? `, ${lines[end + 1]}` : '';
				put(field, lines[end] && lines[end] + more);
			}
			i = end - 1;
			continue;
		}
		const inline = line.length < 90 ? INLINE.exec(line) : null;
		if (inline) put(labelOf(inline[1]!), inline[2]);
	}
	return out;
}

/** Eindrücke, keine Aromen */
const NO_FLAVOR = /^(smooth|balanced|sweet|clean|juicy|bright|süss|süß|ausgewogen|fruchtig|kräftig|fruity|round|complex|komplex|mild|cremig|creamy|espresso|filter|kaffee|coffee|omni|bio|organic|arabica|robusta|neu|new|sale)$/i;
const splitList = (s: string) => s.split(/\s*(?:[,;•|·/&+\n]|\s(?:and|und|with|mit|et)\s)\s*/i).map((x) => x.replace(/^(?:and|und|a hint of|einem hauch|hauch von)\s+/i, '').replace(/[.!\s]+$/, '').trim()).filter(Boolean);
/** Aufzählung von Aromen. Unbekannte bleiben, wie sie dastehen: „Goji Berry“ */
function flavorList(text: string): string[] {
	const out = splitList(text).flatMap((x) => {
		if (NO_FLAVOR.test(x) || x.length < 3 || /süsse?$|süße?$|sweetness|körper|\bbody\b|acidity|säure/i.test(x)) return [];
		const known = find(x, ALL_FLAVORS, FLAVOR_ALIASES);
		const whole = FLAVOR_ALIASES[x.toLowerCase()] ?? ALL_FLAVORS.find((f) => f.toLowerCase() === x.toLowerCase());
		if (whole) return [whole];
		if (x.length <= 28 && x.split(' ').length <= 3 && /^[\p{L}\s’'-]+$/u.test(x)) return [x[0]!.toUpperCase() + (x === x.toUpperCase() ? x.slice(1).toLowerCase() : x.slice(1))];
		return known;
	});
	return [...new Set(out)];
}
/** Untertitel wie „Black Tea, Orange, and Goji Berry“: kurze Aufzählung mit mindestens einem bekannten Aroma */
function flavorLine(lines: string[]): string[] {
	for (const [i, line] of lines.entries()) {
		if (line.length > 110 || line.length < 7 || /[\d€£$:]/.test(line) || !/[,•|·/]/.test(line)) continue;
		const items = splitList(line);
		if (items.length < 2 || items.length > 7 || items.some((x) => x.length > 30) || !find(line, ALL_FLAVORS, FLAVOR_ALIASES).length) continue;
		const next = lines[i + 1] ?? '';
		return flavorList(FLAVOR_ALIASES[next.toLowerCase()] ? `${line}, ${next}` : line);
	}
	return [];
}

const processOf = (text: string) => PROCESS_WORDS.find(([re]) => re.test(text))?.[1];
const LEVELS: [RegExp, number][] = [
	[/mittel[\s-]?dunkel|medium[\s-]?dark|mittel bis dunkel/i, 4], [/mittel[\s-]?hell|medium[\s-]?light|light[\s-]medium|hell bis mittel/i, 2], [/\bhell|\blight/i, 1], [/\bdunkel|\bdunkle|\bdark/i, 5], [/\bmittel|\bmittler|\bmedium/i, 3]
];
/** „4/6“, „3 von 5“, „mittelhell“ */
function roastOf(text: string): number | null {
	const m = /(?<!\d)(\d{1,2})\s*(?:\/|von|of|out of)\s*(\d{1,2})(?!\d)/i.exec(text);
	if (m) {
		const [n, max] = [Number(m[1]), Number(m[2])];
		return max >= 3 && max <= 10 && n >= 1 && n <= max ? Math.round(1 + ((n - 1) / (max - 1)) * 4) : null;
	}
	return LEVELS.find(([re]) => re.test(text))?.[1] ?? null;
}
function metresIn(text: string, unit: boolean): string | undefined {
	const n = "(\\d{1,2}['’.,\\s]?\\d{3}|[4-9]\\d{2})";
	const m = new RegExp(`(?<![\\d.,])${n}(?:\\s*(?:m|müm|masl|meter)?\\.?\\s*(?:-|–|—|bis|to|und)\\s*${n})?${unit ? '\\s*(?:m\\b|meter|müm|masl|m\\.a\\.s\\.l)' : ''}`, 'iu').exec(text);
	const list = [m?.[1], m?.[2]].flatMap((x) => (x ? [Number(x.replace(/\D/g, ''))] : [])).filter((v) => v >= 400 && v <= 3000);
	return list.length ? list.join('–') : undefined;
}
/** Eigennamen im Text: „Finca El Paraíso“, „Kochere Washing Station“ */
function farmIn(text: string): string | undefined {
	const name = "\\p{Lu}[\\p{L}’'-]{1,20}";
	return new RegExp(`(?<!\\p{L})(?:Finca|Hacienda|Fazenda)(?: (?:de|del|la|el|los|las|do|da|dos|${name})){1,4}`, 'u').exec(text)?.[0].replace(/ (?:de|del|la|el|los|las|do|da|dos)$/, '')
		?? new RegExp(`(?<!\\p{L})${name}(?: ${name})? (?:Washing Station|Waschstation|Estate)(?!\\p{L})`, 'u').exec(text)?.[0];
}

interface Offer { title: string; grams: number | null; price: number | null }
const money = (v: unknown) => {
	const n = Number(typeof v === 'string' ? v.replace(',', '.') : v);
	return n > 0 && n < 10_000 ? Math.round(n * 100) / 100 : null;
};
/** Varianten mit Gewicht und Preis: aus den Produktdaten, aus Shopify und aus WooCommerce */
function offersIn(html: string, product: Json | undefined): Offer[] {
	const out: Offer[] = [];
	for (const o of product ? walk([product.hasVariant, product.offers]) : []) {
		const inner = isObj(o.offers) ? o.offers : o;
		const price = (inner.priceCurrency ?? 'CHF') === 'CHF' ? money(inner.price ?? inner.lowPrice) : null;
		const title = [o.name, o.size, o.sku, inner.sku].filter((x) => typeof x === 'string').join(' ');
		if (price != null || grams(title)) out.push({ title, grams: grams(title), price });
	}
	const at = html.search(/"variants":\s*\[\{"id":"\d+"[^\]]{0,600}"price":\{"amount"/);
	if (at >= 0) {
		try {
			const from = html.indexOf('[', at);
			for (const v of JSON.parse(html.slice(from, html.indexOf(']', from) + 1)) as Json[]) {
				const p = isObj(v.price) ? v.price : {};
				const title = String(v.title ?? '');
				out.push({ title, grams: grams(title), price: p.currencyCode === 'CHF' ? money(p.amount) : null });
			}
		} catch { /* anderes Theme */ }
	}
	const woo = /<form\b[^<>]*\sdata-product_variations=(?:"([^"]*)"|'([^']*)')/i.exec(html);
	if (woo) {
		try {
			const chf = /"priceCurrency":\s*"CHF"|currency["']?\s*[:=]\s*["']CHF|&#67;&#72;&#70;|>CHF</i.test(html);
			for (const v of JSON.parse(decode(woo[1] ?? woo[2] ?? '')) as Json[]) {
				const title = Object.values(isObj(v.attributes) ? v.attributes : {}).join(' ').replace(/(\d)-(k?g)\b/gi, '$1$2');
				out.push({ title, grams: grams(title), price: chf ? money(v.display_price) : null });
			}
		} catch { /* zu viele Varianten, dann steht hier nichts */ }
	}
	return out;
}
/** Die übliche Packung: ganze Bohnen, möglichst nahe an 250 g */
function pickOffer(list: Offer[]): Offer | undefined {
	const rank = (o: Offer) => (o.grams ? Math.abs(o.grams - 250) : 5000) + (/bohne|bean/i.test(o.title) ? 0 : 1) + (o.price == null ? 100 : 0);
	return list.toSorted((a, b) => rank(a) - rank(b))[0];
}

/** Name ohne Shop-Zusätze wie „ | Rösterei“ oder „250 g“ */
function cleanName(raw: string, roaster: string | null): string {
	const parts = raw.split(/\s+[|•·–—]\s+/);
	let s = parts[0]!;
	// „Äthiopien – Lalesa“: Das Land allein ist kein Name
	if (parts[1] && find(s, COUNTRIES, ALIASES).length && s.split(' ').length === 1) s = `${s} ${parts[1]}`;
	if (roaster) s = s.replace(new RegExp(`^${esc(roaster)}[\\s:,-]+|[\\s:,-]+${esc(roaster)}$`, 'i'), '');
	s = s.replace(/[\s,(-]*\d+(?:[.,]\d+)?\s*(?:kg|g|gr|gramm)\)?\s*$/i, '').replace(/[\s,-]+(?:röstkaffee|kaffee\s?bohnen|ganze bohnen?|whole beans?)$/i, '').trim().slice(0, 120) || raw.slice(0, 120);
	// „ÄTHIOPIEN GUJI“ → „Äthiopien Guji“, Kürzel wie „SL28“ bleiben
	return s.length > 4 && s === s.toUpperCase() ? s.replace(/\p{L}{3,}/gu, (w) => w[0] + w.slice(1).toLowerCase()) : s;
}

/** Ganze Sätze, bis der Platz reicht */
function shorten(text: string, max = 400): string | null {
	const s = text.replace(/\s+/g, ' ').trim();
	if (s.length < 40) return null;
	if (s.length <= max) return s;
	const end = s.slice(0, max).search(/[.!?](?=[^.!?]*$)/);
	return end > 80 ? s.slice(0, end + 1) : `${s.slice(0, max - 1).replace(/\s\S*$/, '')}…`;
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
	const roaster = (str(product?.brand) ?? str(product?.manufacturer) ?? site)?.replace(/\s+(?:AG|GmbH|Sàrl|Ltd\.?|Inc\.?|LLC)$/, '').slice(0, 120) || null;
	const rawName = (str(product?.name) ?? (h1 && plain(h1)) ?? meta.get('og:title') ?? '').slice(0, 300) || null;
	const name = rawName ? cleanName(rawName.replace(/\s+/g, ' '), roaster) : null;

	// Nur Produkttext auswerten: Menü und „Das könnte dir auch gefallen“ nennen andere Kaffees
	// Warenkorb und Menü stecken bei manchen Shops auch in einem <main>, das grösste ist der Inhalt
	const main = blocks(html, 'main', 20).reduce((a, b) => (b.inner.length > a.length ? b.inner : a), '') || html;
	const after = main.search(/<h1\b/i);
	const whole = plain(without((after >= 0 ? main.slice(after) : main).slice(0, 400_000), 'nav|header|footer|aside|form')).replace(/\s*\n([•|/·,])\n/g, ' $1 ').replace(/([•|·,])\n/g, '$1 ');
	// Ohne Überschrift beginnt der Produkttext dort, wo der Name allein auf einer Zeile steht
	const start = after >= 0 || !rawName ? 0 : `\n${whole}\n`.indexOf(`\n${rawName}\n`);
	const body = start < 0 ? '' : whole.slice(start, start + 40_000);
	const cut = body.search(/^(?:.{0,20}das könnte|.{0,20}könnte (?:dir|ihnen)|ähnliche|related|recommended products|you may also|you might|auch interessant|(?:andere )?kunden|weitere (?:kaffees|produkte)|(?:kunden)?bewertungen|(?:customer )?reviews)/im);
	const text = cut > 0 ? body.slice(0, cut) : body;
	// Die Kurzbeschreibung für Suchmaschinen ist oft kopiert und gehört dann zu einem anderen Kaffee
	const teaser = meta.get('og:description') ?? meta.get('description') ?? '';
	const fits = (name ?? '').split(/[^\p{L}\d]+/u).some((w) => w.length > 3 && word(w).test(teaser));
	const about = (str(product?.description) ?? (fits ? teaser : '')).replace(/^\s*DE-ÖKO-\d+\s*/, '').slice(0, 8000);
	const story = [rawName, about, text.slice(0, 8000)].filter(Boolean).join('\n');
	/** Der sichere Teil: Name und Beschreibung ohne den Rest der Seite */
	const core = [rawName, about].filter(Boolean).join('\n');
	/** Kurze Zeilen gleich unter dem Titel */
	const head = text.split('\n').slice(0, 40).filter((l) => l.length <= 110);
	/** Vom Genauen zum Ungefähren, die erste Fundstelle zählt */
	const layers = [rawName ?? '', about, head.join('\n'), story];

	const facts = new Map<Field, string>();
	const extra = Array.isArray(product?.additionalProperty) ? product.additionalProperty : [];
	for (const p of extra) if (isObj(p) && typeof p.name === 'string') labelled(`${p.name}: ${str(p.value) ?? ''}`, facts);
	labelled(text, facts);
	labelled(about, facts);

	// ---- Herkunft
	const countriesIn = (t: string) => find(t, COUNTRIES, ALIASES);
	const regionsIn = (t: string) => find(t, REGION_LIST);
	const told = [facts.get('country'), facts.get('region')].filter(Boolean).join('\n');
	const homeOf = (region: string) => Object.keys(REGIONS).find((c) => REGIONS[c]!.includes(region));
	const byRegion = [...new Set(layers.slice(0, 3).flatMap(regionsIn).map(homeOf).filter((c) => c !== undefined))].slice(0, 1);
	/** Zeile, die nur aus Ländern besteht: „Brazil / Peru“ */
	const mix = head.find((l) => l.length <= 70 && countriesIn(l).length > 1 && splitList(l).every((x) => countriesIn(x).length === 1)) ?? '';
	/** Im Fliesstext zählen mehrere Länder nur bei einem Blend oder als Aufzählung. „Gesha, bekannt aus Panama“ ist keine Herkunft. */
	const names = [...COUNTRIES, ...Object.keys(ALIASES)].map(esc).join('|');
	const listed = new RegExp(`(?<!\\p{L})(?:${names})\\s?(?:,|/|&|\\+|und|and)\\s?(?:${names})(?!\\p{L})`, 'iu');
	const inText = (t: string) => { const l = countriesIn(t); return l.length > 1 && !listed.test(t) && !/\bblend\b|mischung/i.test(core) ? l.slice(0, 1) : l; };
	const countries = ([countriesIn(mix), countriesIn(told), ...layers.map(inText)].find((l) => l.length) ?? byRegion).slice(0, 4);
	const origins: Origin[] = countries.length ? countries.map((country) => ({ country })) : [{}];
	/** Anteile wie „60 % Brasilien“ oder „Brasilien 60 %“ */
	for (const o of origins.length > 1 ? origins : []) {
		const names = [o.country!, ...Object.keys(ALIASES).filter((k) => ALIASES[k] === o.country)].map(esc).join('|');
		const m = new RegExp(`(\\d{1,2})\\s?%\\s(?:[\\p{L}]{1,20}\\s){0,2}(?:${names})(?!\\p{L})|(?<!\\p{L})(?:${names})[\\s:(]{1,3}(\\d{1,2})\\s?%`, 'iu').exec(story);
		if (m) o.percent = Number(m[1] ?? m[2]);
	}
	const processText = facts.get('process');
	const process = processText ? (processOf(processText) ?? (processText.length <= 40 ? processText : undefined)) : layers.map(processOf).find(Boolean);
	if (origins.length > 1) {
		// „natural/washed“ in derselben Reihenfolge wie die Länder
		const each = processText?.split(/\s*[/,]\s*/) ?? [];
		if (each.length === origins.length) for (const [k, o] of origins.entries()) { const p = processOf(each[k]!); if (p) o.process = p; }
	} else {
		const o = origins[0]!;
		const place = facts.get('region') ?? facts.get('country');
		// „Quindio, Colombia“ → „Quindio“
		const region = place?.replace(/^(?:Regionen?|Provinz)\s/, '').split(/\s*[,/|–]\s*/).filter((x) => x && !countriesIn(x).length).join(', ');
		const known = layers.slice(0, 3).map(regionsIn).find((l) => l.length)?.filter((r) => homeOf(r) === o.country);
		if (region && region.length <= 60) o.region = region;
		else if (known?.length) o.region = known.slice(0, 2).join(', ');
		const farm = [...new Set([facts.get('farm'), facts.get('producer')].filter((x) => x && x.length <= 70 && !/^blend$/i.test(x)))].join(', ');
		const guess = farm || farmIn(core) || farmIn(story);
		if (guess) o.farm = guess.slice(0, 120);
		const altitude = (facts.get('altitude') && metresIn(facts.get('altitude')!, false)) ?? metresIn(story, true);
		if (altitude) o.altitude = altitude;
		if (process) o.process = process;
		const safe = VARIETIES.filter((v) => !['Colombia', 'Java', 'Robusta', 'Kent', 'Jackson', 'Obata'].includes(v));
		const alias = { geisha: 'Gesha', 'sl-28': 'SL28', 'sl 28': 'SL28', 'sl-34': 'SL34', 'sl 34': 'SL34', 'ruiru-11': 'Ruiru 11' };
		const line = facts.get('varieties');
		const own = line ? find(line, VARIETIES, alias) : [];
		const varieties = own.length ? own : line && !/%|arabica|blend/i.test(line) ? splitList(line).filter((x) => x.length <= 30) : layers.map((l) => find(l, safe, alias)).find((l) => l.length) ?? [];
		if (varieties.length) o.varieties = varieties.slice(0, 6);
	}
	const single = /single[\s-]?(origin|estate|farm)|sortenrein/i.test(core);
	const isBlend = /\bblend\b|mischung|\d{1,2}\s*%\s*robusta/i.test(`${rawName}\n${facts.get('farm') ?? ''}`) || (!single && /\bblend\b|mischung/i.test(about)) || countries.length > 1;
	const kind: Kind | null = isBlend && !(single && countries.length < 2) ? 'blend' : countries.length === 1 ? 'single' : null;

	// ---- Röstung
	const forWhat = (t: string): RoastFor | null => {
		if (/\bomni/i.test(t)) return 'omni';
		const filter = /\bfilter|\bv60\b|pour[\s-]?over|chemex|french\s?press/i.test(t);
		const espresso = /espresso|siebträger|vollautomat|herdkocher|\bmoka\b/i.test(t);
		return filter && espresso ? 'omni' : filter ? 'filter' : espresso ? 'espresso' : null;
	};
	const both = /(?:filter\s*(?:and|und|&|\/|as well as|sowie)\s*espresso|espresso\s*(?:and|und|&|\/|as well as|sowie)\s*filter|omni[\s-]?(?:roast|röst))/i;
	const choice = head.some((l) => /^(?:ganze )?bohnen?$|^bialetti$|^whole beans?$|^aeropress$|^french press$|^chemex$/i.test(l));
	const only = choice ? [] : head.filter((l) => /^(?:espresso|filter)(?:[\s-]?(?:roast|röstung|kaffee))?$/i.test(l));
	const roastFor = forWhat(rawName ?? '') ?? (both.test(story) ? 'omni' : null) ?? forWhat(facts.get('for') ?? '') ?? forWhat(about) ?? (only.length ? forWhat(only.join(' ')) : null);
	const levels = new Set([...story.matchAll(/(?:(?:röstung|röstgrad|roast(?: level)?):?\s{1,3}([\p{L}-]{4,14}(?: bis [\p{L}]{4,8})?))|([\p{L}-]{4,14}(?:[\s-](?:dark|light))?)\s(?:röstung|geröstet|roast(?:ed)?)(?!\p{L})/giu)].map((m) => roastOf(m[1] ?? m[2]!)).filter((x) => x != null));
	const degree = facts.get('roast') ?? '';
	const roast = (degree.length <= 40 ? roastOf(degree) : null) ?? (levels.size === 1 ? [...levels][0]! : null);

	// ---- Aromen
	const noHoney = (t: string) => t.replace(/\b(?:white|red|yellow|black)\s+honey\b|\bhoney\s+(?:process\w*|lot|aufbereit\w*|proze\w*)/gi, ' ');
	const tastes = noHoney(story).split(/[.!?\n]+/).filter((x) => /\b(?:notes?|noten|note|nuancen|aromen|aromatik|flavou?rs?|geschmack|schmeckt|schmecken|tasting|tastes?|hauch|hints?|erinnert)\b/i.test(x));
	const noted = [...flavorLine(head), ...flavorList(facts.get('flavors') ?? '')];
	const inCore = find(noHoney(core), ALL_FLAVORS, FLAVOR_ALIASES);
	const flavors = [...new Set(noted.length > 1 ? noted : [...noted, ...(inCore.length ? inCore : find(tastes.join('\n'), ALL_FLAVORS, FLAVOR_ALIASES))])];

	// ---- Packung
	const offers = offersIn(html, product);
	const offer = pickOffer(offers);
	const sizes = [facts.get('weight') ?? '', ...text.split('\n').slice(0, 60).filter((l) => /^\d+(?:[.,]\d+)?\s*k?g\b/i.test(l) && l.length < 60)].flatMap((l) => grams(l) ?? []).filter((g) => g >= 100);
	const weight = offer?.grams ?? grams(rawName ?? '') ?? sizes.toSorted((a, b) => Math.abs(a - 250) - Math.abs(b - 250))[0] ?? grams(about);
	const currency = meta.get('product:price:currency') ?? meta.get('og:price:currency');
	const seen = /(?:CHF|SFr\.|Fr\.)\s{0,3}(\d{1,3}(?:[.,]\d{2})?)(?!\d)/.exec(head.join('\n'));
	const price = offer?.price ?? (currency === 'CHF' ? money(meta.get('product:price:amount') ?? meta.get('og:price:amount')) : null) ?? (currency ? null : money(seen?.[1]));

	let image = link(product?.image) ?? meta.get('og:image:secure_url') ?? meta.get('og:image') ?? null;
	try {
		image = image && new URL(image, url).href;
	} catch {
		image = null;
	}
	return {
		name, roaster, image, origins, kind, roastFor, roast, flavors: flavors.slice(0, 6), decaf: /entkoffeiniert|koffeinfrei|\bdecaf/i.test(core),
		weight: weight ?? null, price, about: /^(?:order|shop|buy|bestell|kauf|jetzt)\b/i.test(about) ? null : shorten(about)
	};
}
