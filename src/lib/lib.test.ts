import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../../scripts/password.js';
import { ago, beanAge, num, parseNum, parseTime, ratioText, time } from './format.ts';
import { advice } from './advice.ts';
import { CLASSICS } from './classics.ts';
import { freshness, originsText, restDays } from './coffee.ts';
import { emptyValues, extraction, ratio, scale } from './methods.ts';
import { DEFAULT_SETTINGS, readSettings } from './settings.ts';
import { buckets, streak, summarize, week, type StatBrew } from './stats.ts';
import { brewValues, InputError, originList, scale as step, tags, tasteScores, website } from './server/validate.ts';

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
		expect(beanAge('2026-06-01', now)).toBe(9);
		expect(beanAge('2026-07-01', now)).toBeNull();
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

describe('Klassiker', () => {
	it.each(CLASSICS.map((c) => [c.slug, c] as const))('%s besteht die eigene Prüfung', (_, c) => {
		expect(brewValues(c.method, c.values)).toEqual(c.values);
		const last = c.values.steps.findLast((s) => s.water != null);
		if (last && c.values.params.water) expect(last.water).toBe(c.values.params.water);
	});
	it('hat eindeutige Kürzel', () => expect(new Set(CLASSICS.map((c) => c.slug)).size).toBe(CLASSICS.length));
});

describe('Tipps', () => {
	const b = { balance: null, strength: null, dose: 18, yield: 36, time: 25, params: { temp: 93 } };
	it('sauer heisst feiner, bitter heisst gröber', () => {
		expect(advice('espresso', { ...b, balance: -1 })[0]!.title).toBe('Etwas feiner mahlen');
		expect(advice('v60', { ...b, balance: 2 })[0]!.title).toBe('Deutlich gröber mahlen');
	});
	it('dünn und stark ändern das Verhältnis, nicht den Mahlgrad', () => {
		expect(advice('espresso', { ...b, balance: 0, strength: -1 }).map((t) => t.title)).toEqual(['Kürzer: 32 g Yield']);
		expect(advice('v60', { ...b, strength: 1, params: { water: 250 } }).map((t) => t.title)).toEqual(['Mehr Wasser: 270 g']);
	});
	it('sagt nichts ohne Verkostung', () => expect(advice('v60', b)).toEqual([]));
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
		expect(week(list.map((b) => b.brewedAt), now).map((d) => d.count)).toEqual(Array(7).fill(1));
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
