import { describe, expect, it } from 'vitest';
import { hashPassword, verifyPassword } from '../../scripts/password.js';
import { ago, beanAge, num, parseNum, parseTime, ratioText, time } from './format.ts';
import { emptyValues, ratio } from './methods.ts';
import { brewValues, InputError, website } from './server/validate.ts';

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
