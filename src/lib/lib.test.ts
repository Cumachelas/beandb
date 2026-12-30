import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../../scripts/password.js';
import { ago, beanAge, isFrozen, num, parseNum, parseTime, ratioText, time } from './format.ts';
import { advice } from './advice.ts';
import { careState, everyText } from './care.ts';
import { bagLeft, freshness, originsText, restDays, runsLow } from './coffee.ts';
import { bumpGrind, grindText, offScale, parseGrind, scaleText } from './grind.ts';
import { tasteProfile, type RatedCoffee } from './profile.ts';
import { readShop } from './shop.ts';
import { newCups } from './tasting.ts';
import { credit, shareText } from './values.ts';
import { dilute, fromPpm, toPpm, waterVerdict } from './water.ts';
import { isPublic } from './server/fetch-public.ts';
import { drinkName, emptyValues, extraction, ratio, scale } from './methods.ts';
import { DEFAULT_SETTINGS, readSettings } from './settings.ts';
import { buckets, streak, summarize, yearRecap, type StatBrew } from './stats.ts';
import { brewValues, InputError, originList, scale as step, tags, tasteScores, website } from './server/validate.ts';

describe('Mahlgrad', () => {
	const g = { parts: 3, min: 0, max: 40 };
	it('liest Brüche, Kommazahlen und Zeichen', () => {
		expect(parseGrind('24 1/3')).toBeCloseTo(24.333);
		expect(parseGrind('1/2')).toBe(0.5);
		expect(parseGrind('24⅓')).toBeCloseTo(24.333);
		expect(parseGrind('24,5')).toBe(24.5);
		expect(parseGrind('')).toBeNull();
		for (const x of ['M4', '1/0', '24 1/', '1 2 3']) expect(parseGrind(x), x).toBeUndefined();
	});
	it('geht in den Rasten der Mühle weiter', () => {
		expect(['24', '24 1/3', '24 2/3', '24,5'].map((x) => bumpGrind(x, 1, g))).toEqual(['24 1/3', '24 2/3', '25', '24 2/3']);
		expect(['24', '24 1/3', '24,5'].map((x) => bumpGrind(x, -1, g))).toEqual(['23 2/3', '24', '24 1/3']);
		expect(bumpGrind('7 3/4', -1, { parts: 4, min: 0, max: 11 })).toBe('7 1/2');
		expect(bumpGrind('1/2', -1, { parts: 2, min: 0, max: 11 })).toBe('0');
	});
	it('bleibt auf der Skala und beginnt in der Mitte', () => {
		expect(bumpGrind('40', 1, g)).toBe('40');
		expect(bumpGrind('0', -1, g)).toBe('0');
		expect(bumpGrind(null, 1, g)).toBe('20');
		expect([offScale('41', g), offScale('40', g), offScale('M4', g)]).toEqual([true, false, false]);
	});
	it('kommt ohne Angaben zur Mühle aus', () => {
		const none = { parts: null, min: null, max: null };
		expect([bumpGrind('24', 1, none), bumpGrind('2,4', 1, none), bumpGrind('M4', 1, none)]).toEqual(['25', '2,5', 'M4']);
		expect(scaleText(none)).toBe('');
		expect(scaleText(g)).toBe('Skala 0 bis 40, Schritte von 1/3');
		expect(grindText(24.25, 4)).toBe('24 1/4');
	});
});

describe('Getränkeart', () => {
	it('nennt das Getränk, sonst die Methode', () => {
		expect([drinkName('espresso', { drink: 'Cappuccino' }), drinkName('espresso', { drink: 'Pur' }), drinkName('v60', {})]).toEqual(['Cappuccino', 'Espresso', 'V60']);
	});
});

describe('Quelle eines Rezepts', () => {
	it('trennt Person und Link', () => {
		expect(credit('James Hoffmann, https://example.com/a')).toEqual({ by: 'James Hoffmann', link: 'https://example.com/a' });
		expect(credit('https://example.com/a')).toEqual({ by: '', link: 'https://example.com/a' });
		expect(credit('Buch von Anna')).toEqual({ by: 'Buch von Anna', link: null });
		expect(credit(null)).toEqual({ by: '', link: null });
	});
});

describe('Zahlen und Zeiten', () => {
	it('liest Komma und Punkt', () => {
		expect(parseNum('18,5')).toBe(18.5);
		expect(parseNum(' 18.5 ')).toBe(18.5);
		expect(parseNum('')).toBeNull();
		expect(parseNum('abc')).toBeUndefined();
		expect(num(18.5)).toBe('18,5');
	});
	it('liest Zeiten als m:ss oder Sekunden', () => {
		expect(parseTime('2:45')).toBe(165);
		expect(parseTime('165')).toBe(165);
		expect(parseTime('2:75')).toBeUndefined();
		expect(time(165)).toBe('2:45');
		expect(time(5)).toBe('0:05');
	});
	it('rechnet Tage nach Kalender, nicht nach 24 Stunden', () => {
		const now = new Date(2026, 5, 10, 0, 30).getTime();
		expect(ago(new Date(2026, 5, 9, 23, 50).getTime(), now)).toBe('gestern');
		expect(beanAge({ roastDate: '2026-06-01' }, now)).toBe(9);
		expect(beanAge({ roastDate: '2026-07-01' }, now)).toBeNull();
	});
});

describe('Ratio', () => {
	it('nutzt bei Espresso den Yield, sonst das Wasser', () => {
		const v = { ...emptyValues(), dose: 18, yield: 36, params: { water: 270 } };
		expect(ratioText(ratio('espresso', v))).toBe('1:2');
		expect(ratioText(ratio('v60', v))).toBe('1:15');
		expect(ratio('v60', { ...v, params: {} })).toBeNull();
	});
});

describe('Validierung', () => {
	it('verwirft Felder fremder Methoden', () => {
		const v = brewValues('espresso', { dose: 18, params: { pressure: 9, water: 250, dripper: '02' }, steps: [{ at: 0 }] });
		expect(v.params).toEqual({ pressure: 9 });
		expect(v.steps).toEqual([]);
	});
	it('sortiert Schritte und behält das Ventil nur beim Switch', () => {
		const raw = { steps: [{ at: 45, water: 120, valve: 'zu' }, { at: 0, water: 45, valve: 'offen' }] };
		expect(brewValues('switch', raw).steps).toEqual([{ at: 0, water: 45, valve: 'offen' }, { at: 45, water: 120, valve: 'zu' }]);
		expect(brewValues('v60', raw).steps[0]).toEqual({ at: 0, water: 45 });
	});
	it('meldet unmögliche Werte statt sie zu speichern', () => {
		expect(() => brewValues('v60', { dose: -1 })).toThrow(InputError);
		expect(() => brewValues('v60', { params: { temp: 200 } })).toThrow('Temperatur');
		expect(() => brewValues('v60', { dose: '18' })).toThrow(InputError);
	});
	it('lässt nur Webadressen als Website zu', () => {
		expect(website('beispiel.ch')).toBe('https://beispiel.ch/');
		expect(() => website('javascript:alert(1)')).toThrow(InputError);
		expect(() => website('ftp://x.ch')).toThrow(InputError);
	});
});

it('prüft Passwörter', async () => {
	const h = await hashPassword('kaffeekaffee');
	expect(await verifyPassword('kaffeekaffee', h)).toBe(true);
	expect(await verifyPassword('falsch', h)).toBe(false);
});

describe('Umrechnen', () => {
	it('rechnet Wasser, Yield und Aufgüsse mit, Zeiten nicht', () => {
		const v = { ...emptyValues(), dose: 15, yield: 220, time: 180, params: { water: 250, bloomWater: 50, temp: 94 }, steps: [{ at: 0, water: 50 }, { at: 45, water: 250 }] };
		expect(scale(v, 30)).toMatchObject({ dose: 30, yield: 440, time: 180, params: { water: 500, bloomWater: 100, temp: 94 }, steps: [{ at: 0, water: 100 }, { at: 45, water: 500 }] });
		expect(v.params.water).toBe(250);
	});
	it('berechnet die Extraktion nur mit TDS', () => {
		expect(extraction({ dose: 18, yield: 36, params: { tds: 10 } })).toBe(20);
		expect(extraction({ dose: 18, yield: 36, params: {} })).toBeNull();
	});
});

describe('Tipps', () => {
	const b = { rating: null, taste: {}, dose: 18, yield: 36, time: 25, params: { temp: 93 } };
	it('sauer heisst feiner, bitter heisst gröber', () => {
		expect(advice('espresso', { ...b, taste: { acidity: 4 } })[0]!.title).toBe('Etwas feiner mahlen');
		expect(advice('v60', { ...b, taste: { bitterness: 5 } })[0]!.title).toBe('Deutlich gröber mahlen');
	});
	it('dünn und stark ändern das Verhältnis, nicht den Mahlgrad', () => {
		expect(advice('espresso', { ...b, taste: { acidity: 3, bitterness: 3, body: 2 } }).map((t) => t.title)).toEqual(['Kürzer: 32 g Yield']);
		expect(advice('v60', { ...b, taste: { body: 5 }, params: { water: 250 } }).map((t) => t.title)).toEqual(['Mehr Wasser: 270 g']);
	});
	it('sagt nichts ohne Bewertung und lässt Perfektes in Ruhe', () => {
		expect(advice('v60', b)).toEqual([]);
		expect(advice('v60', { ...b, rating: 5, taste: { acidity: 4 } }).map((t) => t.title)).toEqual(['Nichts ändern']);
	});
});

describe('Bohnen', () => {
	it('lässt Espresso und helle Röstungen länger ruhen', () => {
		expect(restDays('espresso', 1)).toBeGreaterThan(restDays('filter', 1));
		expect(restDays('filter', 1)).toBeGreaterThan(restDays('filter', 5));
	});
	it('kennt die Stufen der Frische', () => {
		expect(freshness(null, 'filter', 1)).toBeNull();
		expect(freshness(6, 'filter', 1)).toMatchObject({ state: 'ruht', label: 'Ruht noch 1 Tag' });
		expect(freshness(7, 'filter', 1)!.state).toBe('top');
		expect(freshness(50, 'filter', 1)!.state).toBe('spaet');
		expect(freshness(90, 'filter', 1)!.state).toBe('alt');
	});
	it('nennt jedes Land im Blend einmal', () => expect(originsText([{ country: 'Brasilien' }, { country: 'Indien' }, { country: 'Brasilien' }])).toBe('Brasilien + Indien'));
});

describe('Statistik', () => {
	const now = new Date(2026, 3, 2, 12).getTime(); // kurz nach der Zeitumstellung
	const at = (d: number, h = 8) => new Date(2026, 3, 2 - d, h).getTime();
	const brew = (d: number, o: Partial<StatBrew> = {}): StatBrew => ({
		method: 'v60', dose: 15, water: 250, yield: 220, rating: 4, brewedAt: at(d), productId: 1, product: 'A', roaster: 'R', countries: ['Kenia'], pricePerGram: 0.08, ...o
	});
	it('verliert über die Zeitumstellung keinen Tag', () => {
		const list = Array.from({ length: 10 }, (_, i) => brew(i));
		const { unit, rows } = buckets(list, 10, now);
		expect(unit).toBe('Tag');
		expect(rows.map((r) => r.count)).toEqual(Array(10).fill(1));
		expect(streak(list.map((b) => b.brewedAt), now)).toBe(10);
	});
	it('unterbricht die Serie heute erst, wenn der Tag vorbei ist', () => {
		expect(streak([at(1), at(2)], now)).toBe(2);
		expect(streak([at(2)], now)).toBe(0);
	});
	it('zählt nur den Zeitraum und lässt Fehlendes weg', () => {
		const s = summarize([brew(0), brew(1, { rating: null, dose: null }), brew(2, { productId: 2, product: 'B', rating: 5, pricePerGram: null }), brew(40)], 30, now);
		expect(s).toMatchObject({ count: 3, grams: 30, products: 2, rating: 4.5, pricedCount: 1, activeDays: 3, ratings: [0, 0, 0, 1, 1] });
		expect(s.perCup).toBeCloseTo(1.2);
		expect(s.best.map((p) => p.name)).toEqual(['B', 'A']);
		expect(summarize([], null, now)).toMatchObject({ count: 0, rating: null, perCup: null });
	});
});

describe('Eingaben prüfen', () => {
	it('füllt Einstellungen auf und verwirft Unbekanntes', () => {
		expect(readSettings(null)).toEqual(DEFAULT_SETTINGS);
		expect(readSettings({ theme: 'pink', methods: ['v60', 'v60', 'tee'], share: 'ja' })).toEqual({ ...DEFAULT_SETTINGS, methods: ['v60'] });
	});
	it('räumt Listen auf', () => {
		expect(tags([' Honig ', 'honig', '', 'Jasmin'], 'Aromen')).toEqual(['Honig', 'Jasmin']);
		expect(tasteScores({ acidity: 4, body: 9, fremd: 1 })).toEqual({ acidity: 4 });
		expect(originList([{ country: 'Kenia', fremd: 1 }, {}])).toEqual([{ country: 'Kenia' }]);
		expect(step(6, 1, 5)).toBeNull();
	});
});

describe('Gefrierfach', () => {
	const at = (d: number) => new Date(2026, 5, d, 12).getTime();
	const bag = { roastDate: '2026-06-01', frozenAt: '2026-06-08', thawedAt: '2026-06-20' };
	it('zählt die gefrorene Zeit nicht zum Alter', () => {
		expect(beanAge(bag, at(5))).toBe(4);
		expect(beanAge(bag, at(15))).toBe(7);
		expect(beanAge(bag, at(23))).toBe(10);
		expect(beanAge({ ...bag, thawedAt: null }, at(28))).toBe(7);
	});
	it('weiss, wann die Packung im Gefrierfach lag', () => {
		expect([5, 8, 19, 20].map((d) => isFrozen(bag, at(d)))).toEqual([false, true, true, false]);
	});
	it('meldet zur Neige gehende Packungen nach echtem Verbrauch', () => {
		expect(runsLow({ weight: 250, used: 200, loss: 0, brewCount: 10 })).toBe(true);
		expect(runsLow({ weight: 250, used: 180, loss: 0, brewCount: 10 })).toBe(false);
		expect(runsLow({ weight: 250, used: 0, loss: 0, brewCount: 0 })).toBe(false);
		expect(runsLow({ weight: 250, used: 180, loss: 30, brewCount: 10 })).toBe(true);
	});
	it('rechnet Korrekturen in beide Richtungen ein', () => {
		expect(bagLeft({ weight: 250, used: 100, loss: 20 })).toBe(130);
		expect(bagLeft({ weight: 250, used: 100, loss: -10 })).toBe(160);
		expect(bagLeft({ weight: null, used: 100, loss: 0 })).toBeNull();
	});
});

describe('Sauer und bitter zugleich', () => {
	const b = { rating: 2, taste: { acidity: 4, bitterness: 5 }, dose: 18, yield: 36, time: 20, params: { temp: 93 } };
	it('rät zur Vorbereitung statt zum Mahlgrad', () => {
		expect(advice('espresso', b)[0]!.title).toBe('Sieb sauberer vorbereiten');
		expect(advice('v60', b)[0]!.title).toBe('Alles gleichmässig benetzen');
		expect([...advice('espresso', b), ...advice('v60', b), ...advice('moka', b)].some((t) => /(feiner|gröber) mahlen/.test(t.title))).toBe(false);
	});
});

describe('Pflege', () => {
	const now = new Date(2026, 5, 30, 8).getTime();
	const ago = (n: number) => new Date(2026, 5, 30 - n, 22).getTime();
	it('zählt Kalendertage und nimmt, was zuerst kommt', () => {
		expect(careState({ everyDays: 7, everyBrews: null }, ago(6), 0, now)).toMatchObject({ due: false, label: 'In 1 Tag' });
		expect(careState({ everyDays: 7, everyBrews: null }, ago(7), 0, now)).toMatchObject({ due: true, label: 'Heute fällig' });
		expect(careState({ everyDays: 7, everyBrews: null }, ago(10), 0, now).label).toBe('Seit 3 Tagen fällig');
		expect(careState({ everyDays: 30, everyBrews: 50 }, ago(1), 50, now).due).toBe(true);
		expect(careState({ everyDays: 30, everyBrews: 50 }, ago(10), 20, now)).toMatchObject({ due: false, label: 'In 20 Tagen oder 30 Brühungen' });
		expect(everyText({ everyDays: 1, everyBrews: 100 })).toBe('alle 1 Tag oder alle 100 Brühungen');
	});
});

describe('Wasser', () => {
	it('rechnet zwischen den Einheiten', () => {
		expect(toPpm(15, '°fH')).toBe(150);
		expect(toPpm(10, '°dH')).toBe(178.5);
		expect(fromPpm(178.5, '°dH')).toBe(10);
	});
	it('verdünnt hartes Wasser auf die Karbonathärte 40', () => {
		expect(dilute(200, 160)).toEqual({ share: 0.25, tapPerLitre: 250, gh: 50, kh: 40 });
		expect(dilute(60, 40)).toBeNull();
		expect(dilute(60, null)).toBeNull();
	});
	it('urteilt nur über Bekanntes', () => {
		expect(waterVerdict(null, null)).toEqual([]);
		expect(waterVerdict(60, 40)).toEqual(['Liegt im üblichen Bereich für Kaffee.']);
		expect(waterVerdict(200, 160)).toHaveLength(2);
	});
});

describe('Geschmacksprofil', () => {
	const brew = (productId: number, rating: number | null, p: Partial<RatedCoffee> = {}): RatedCoffee => ({ productId, rating, roast: 1, roastFor: 'filter', processes: [], countries: [], roaster: 'A', flavors: [], ...p });
	it('schweigt, solange es zu wenig weiss', () => {
		expect(tasteProfile([brew(1, 5), brew(2, 4)])).toEqual({ ready: false, rated: 2, coffees: 2 });
	});
	it('findet Vorlieben erst ab drei Brühungen je Merkmal', () => {
		const p = tasteProfile([
			...[5, 5, 4].map((r) => brew(1, r, { processes: ['Natural'], flavors: ['Himbeere'] })), ...[3, 2, 3].map((r) => brew(2, r, { processes: ['Gewaschen'], flavors: ['Zitrone'] })),
			...[4, 4].map((r) => brew(3, r, { processes: ['Honey'], flavors: ['Honig'] })), brew(4, null)
		]);
		if (!p.ready) throw new Error('nicht bereit');
		expect(p.groups.find((g) => g.label === 'Aufbereitung')!.rows.map((r) => r.name)).toEqual(['Natural', 'Gewaschen']);
		expect(p.flavors.map((f) => f.name)).toEqual(['Himbeere']);
	});
});

describe('Verkostung', () => {
	it('verteilt jeden Kaffee genau einmal auf eindeutige Nummern', () => {
		const cups = newCups([1, 2, 3, 4].map((id) => ({ id, name: `K${id}` })));
		expect(new Set(cups.map((c) => c.code)).size).toBe(4);
		expect(cups.map((c) => c.productId).sort()).toEqual([1, 2, 3, 4]);
		expect(cups.every((c) => /^\d{3}$/.test(c.code) && c.score === null)).toBe(true);
	});
});

describe('Rückblick', () => {
	it('fasst nur das gewählte Jahr zusammen', () => {
		const b = (y: number, m: number, d: number, productId: number): StatBrew => ({ method: 'v60', dose: 15, water: 250, yield: 220, rating: 4, brewedAt: new Date(y, m, d, 8).getTime(), productId, product: `K${productId}`, roaster: 'Stoll', countries: ['Kenia'], pricePerGram: 0.1 });
		const r = yearRecap([b(2025, 11, 31, 1), b(2026, 0, 1, 1), b(2026, 0, 2, 2), b(2026, 0, 3, 2), b(2026, 5, 1, 2), b(2027, 0, 1, 3)], 2026)!;
		expect(r).toMatchObject({ count: 4, grams: 60, activeDays: 4, longest: 3, discovered: 1, hour: 8 });
		expect(r.product).toMatchObject({ product: 'K2', count: 3 });
		expect(r.spent).toBeCloseTo(6);
		expect(r.months.slice(0, 6)).toEqual([3, 0, 0, 0, 0, 1]);
		expect(yearRecap([], 2026)).toBeNull();
	});
});

describe('Teilen', () => {
	it('schreibt nur, was bekannt ist', () => {
		const t = shareText({ title: 'Standard', method: 'switch', values: { ...emptyValues(), dose: 15, params: { water: 250, temp: 94 }, steps: [{ at: 0, water: 45, valve: 'offen' }] }, grinder: null, brewer: null, notes: null });
		expect(t).toBe('Standard (V60 Switch)\n\nKaffee: 15 g\nWasser: 250 g\nRatio: 1:16,7\nTemperatur: 94 °C\n\nAufgüsse:\n0:00  bis 45 g, Ventil offen');
	});
});

describe('Shop-Seite lesen', () => {
	const page = (ld: object | null, main = '', head = '') => `<html><head>${head}${ld ? `<script type="application/ld+json">${JSON.stringify(ld)}</script>` : ''}</head><body><nav>Brasilien Kenia</nav><main>${main}</main></body></html>`;
	const url = 'https://roesterei.ch/shop/hambela';
	it('nimmt Produktdaten und Beschreibung', () => {
		const c = readShop(page(
			{ '@graph': [{ '@type': 'Product', name: 'Hambela 250g', brand: { name: 'Stoll' }, image: ['/bild.jpg'], description: 'Omni-Röstung. Noten von Jasmin, Pfirsich &amp; Honig. Bio.', offers: { price: '18.50', priceCurrency: 'CHF' } }] },
			'<h1>Hambela</h1><p>Äthiopien, Guji. Varietät Heirloom, gewaschen, 1900–2100 m ü. M., helle Röstung, 100% Arabica</p><h2>Das könnte dir auch gefallen</h2><p>Kolumbien Natural</p>'
		), url)!;
		expect(c).toMatchObject({ name: 'Hambela', roaster: 'Stoll', image: 'https://roesterei.ch/bild.jpg', roastFor: 'omni', roast: 1, flavors: ['Jasmin', 'Pfirsich', 'Honig'], weight: 250, price: 18.5, kind: 'single' });
		expect(c.origins).toEqual([{ country: 'Äthiopien', region: 'Guji', process: 'Gewaschen', varieties: ['Heirloom'], altitude: '1900–2100' }]);
	});
	it('erkennt Blends und englische Begriffe', () => {
		const c = readShop(page({ '@type': 'Product', name: 'House Blend', description: 'Brazil and Ethiopia. Dark chocolate and hazelnut. For espresso, 80% Arabica.' }), url)!;
		expect(c).toMatchObject({ kind: 'blend', roastFor: 'espresso', flavors: ['Dunkle Schokolade', 'Haselnuss'] });
		expect(c.origins.map((o) => o.country)).toEqual(['Brasilien', 'Äthiopien']);
	});
	const html = (lines: string[]) => lines.map((l) => `<div>${l}</div>`).join('');
	it('liest beschriftete Tabellen in drei Bauarten', () => {
		const want = [{ country: 'Kolumbien', region: 'Huila', farm: 'Villa Pastora, Yulieth Mora', altitude: '1680', process: 'Natural', varieties: ['Pink Bourbon'] }];
		const facts: [string, string][] = [['Variety', 'Pink Bourbon'], ['Processing', 'Natural'], ['Producer', 'Yulieth Mora'], ['Farm', 'Villa Pastora'], ['Origin', 'Huila, Colombia'], ['Altitude', '1680 masl']];
		for (const rows of [facts.flat(), facts.map((f) => f.join(': ')), [...facts.map((f) => f[0]), ...facts.map((f) => f[1])]]) {
			expect(readShop(page(null, `<h1>Villa Pastora</h1>${html(rows)}`), url)!.origins, rows.join('|')).toEqual(want);
		}
		const ld = { '@type': 'Product', name: 'Villa Pastora', additionalProperty: facts.map(([name, value]) => ({ '@type': 'PropertyValue', name, value })) };
		expect(readShop(page(ld), url)!.origins).toEqual(want);
	});
	it('nimmt Aromen aus dem Untertitel, auch unbekannte', () => {
		expect(readShop(page(null, `<h1>Chelbesa</h1>${html(['Black Tea, Orange, and Goji Berry', 'CHF 23.00', 'Country', 'Ethiopia'])}`), url)).toMatchObject({ flavors: ['Schwarztee', 'Orange', 'Goji Berry'], price: 23 });
	});
	it('liest Anteile und Aufbereitung im Blend', () => {
		const c = readShop(page(null, `<h1>Vasco Blend</h1>${html(['60% Brasilien, 40% Uganda', 'Region: Brasilien/Uganda', 'Verarbeitung: natural/washed', 'Röstung: 5/6'])}`), url)!;
		expect(c.origins).toEqual([{ country: 'Brasilien', percent: 60, process: 'Natural' }, { country: 'Uganda', percent: 40, process: 'Gewaschen' }]);
		expect(c).toMatchObject({ kind: 'blend', roast: 4 });
	});
	it('wählt unter den Varianten die Packung um 250 g mit ihrem Preis', () => {
		const offer = (name: string, price: number) => ({ '@type': 'Product', name, offers: { '@type': 'Offer', price, priceCurrency: 'CHF' } });
		expect(readShop(page({ '@type': 'ProductGroup', name: 'Kieni', hasVariant: [offer('Kieni - 1kg', 60), offer('Kieni - 250g', 18), offer('Kieni - 500g', 33)] }), url)).toMatchObject({ name: 'Kieni', weight: 250, price: 18 });
		const woo = JSON.stringify([{ attributes: { attribute_pa_groesse: '1-kg' }, display_price: 60 }, { attributes: { attribute_pa_groesse: '250-g' }, display_price: 17.5 }]).replaceAll('"', '&quot;');
		expect(readShop(page(null, `<h1>Kieni</h1><span>CHF</span><form data-product_variations="${woo}"></form>`), url)).toMatchObject({ weight: 250, price: 17.5 });
	});
	it('hält ein im Text erwähntes Land nicht für die Herkunft', () => {
		expect(readShop(page({ '@type': 'Product', name: 'La Papaya', description: 'Gesha aus Ecuador. Die Varietät wurde in Panama berühmt und stammt aus Äthiopien.' }), url)!.origins.map((o) => o.country)).toEqual(['Ecuador']);
	});
	it('übernimmt keine Preise in fremder Währung', () => {
		expect(readShop(page({ '@type': 'Product', name: 'X', offers: { price: 12, priceCurrency: 'EUR' } }), url)!.price).toBeNull();
	});
	it('erkennt, wenn der Shop auf die Startseite umleitet', () => {
		expect(readShop(page(null, '<h1>Willkommen</h1>'), 'https://roesterei.ch/de')).toBeNull();
	});
	it('stolpert nicht über kaputtes JSON oder riesige Eingaben', () => {
		expect(readShop('<script type="application/ld+json">{kaputt</script><h1>Kieni</h1>', url)!.name).toBe('Kieni');
		for (const part of ['<', '<script ', '<script>', '<main>', '<h1>', '<meta ', '<nav>', '&', '&a', ' 1', '1,', '\n ', '- ', '1000 m - ', '<a href="', '<!--']) {
			const start = Date.now();
			readShop(page(null, `<h1>X</h1>${part.repeat(300_000 / part.length)}`), url);
			readShop(`<h1>${part.repeat(300_000 / part.length)}`, url);
			readShop(page({ '@type': 'Product', name: part.repeat(50_000), description: part.repeat(50_000), brand: part.repeat(50_000) }), url);
			expect(Date.now() - start, part).toBeLessThan(1500);
		}
	});
});

describe('Adressen aus dem Heimnetz', () => {
	it('sind für den Shop-Import gesperrt', () => {
		for (const ip of ['127.0.0.1', '10.0.0.5', '192.168.0.64', '172.20.0.1', '169.254.169.254', '100.100.1.1', '0.0.0.0', '::1', 'fe80::1', 'fd00::1', '::ffff:192.168.0.1', '64:ff9b::c0a8:1', '2002:c0a8:1::', 'x']) expect(isPublic(ip), ip).toBe(false);
		for (const ip of ['1.1.1.1', '185.60.216.35', '2606:4700::1111']) expect(isPublic(ip), ip).toBe(true);
	});
});
