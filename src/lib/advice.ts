import { num, time } from './format.ts';
import type { MethodId, Params } from './methods.ts';

/** −2 sauer … 0 ausgewogen … 2 bitter */
export type Balance = number | null;
/** −2 wässrig … 0 passt … 2 zu stark */
export type Strength = number | null;

export const BALANCE = ['Sehr sauer', 'Etwas sauer', 'Ausgewogen', 'Etwas bitter', 'Sehr bitter'];
export const STRENGTH = ['Wässrig', 'Etwas dünn', 'Genau richtig', 'Etwas stark', 'Zu stark'];
export const balanceText = (v: Balance) => (v == null ? null : (BALANCE[v + 2] ?? null));
export const strengthText = (v: Strength) => (v == null ? null : (STRENGTH[v + 2] ?? null));

export interface TasteScores { acidity?: number; sweetness?: number; body?: number; bitterness?: number; finish?: number }
export const TASTE: { key: keyof TasteScores; label: string }[] = [
	{ key: 'acidity', label: 'Säure' },
	{ key: 'sweetness', label: 'Süsse' },
	{ key: 'body', label: 'Körper' },
	{ key: 'bitterness', label: 'Bitterkeit' },
	{ key: 'finish', label: 'Nachklang' }
];

export interface Tip { title: string; text: string }

interface Brewed { uneven?: boolean; balance: Balance; strength: Strength; dose: number | null; yield: number | null; time: number | null; params: Params }

/**
 * Was beim nächsten Mal ändern? Sauer heisst meist unterextrahiert, bitter überextrahiert.
 * Stärke ist davon getrennt und hängt am Verhältnis. Immer nur eine Sache auf einmal ändern,
 * deshalb steht das Wichtigste zuerst.
 */
export function advice(method: MethodId, b: Brewed): Tip[] {
	const tips: Tip[] = [];
	const { balance, strength } = b;
	const espresso = method === 'espresso';
	const temp = typeof b.params.temp === 'number' ? b.params.temp : null;
	const water = typeof b.params.water === 'number' ? b.params.water : null;

	// Beides zugleich heisst: Ein Teil des Kaffees bekam zu viel Wasser, ein anderer zu wenig. Der Mahlgrad hilft da nicht.
	if (b.uneven) {
		if (espresso) {
			tips.push({ title: 'Sieb sauberer vorbereiten', text: 'Sauer und bitter zugleich heisst meist: Das Wasser hat sich einen Kanal gesucht. Klumpen auflösen, gleichmässig verteilen, gerade tampen.' });
			tips.push({ title: 'Mahlgrad vorerst lassen', text: 'Erst wenn zwei Shots gleich laufen, sagt die Zeit etwas über den Mahlgrad aus.' });
		} else if (method === 'moka') {
			tips.push({ title: 'Trichter gleichmässig füllen', text: 'Locker bis zum Rand, glatt streichen, nicht andrücken. Sonst sucht sich das Wasser einen Kanal.' });
		} else {
			tips.push({ title: 'Alles gleichmässig benetzen', text: 'Sauer und bitter zugleich heisst meist: ungleichmässig durchflossen. Beim Bloom rühren oder schwenken, dann ruhig aufgiessen.' });
			tips.push({ title: 'Kaffeebett eben halten', text: 'Nach dem letzten Aufguss leicht schwenken, damit nichts am Rand hängen bleibt.' });
		}
	} else if (balance != null && balance < 0) {
		if (method === 'moka') {
			tips.push({ title: 'Hitze runter', text: 'Langsamer brühen lassen, dann löst das Wasser mehr. Danach etwas feiner mahlen.' });
		} else {
			tips.push({ title: balance === -2 ? 'Deutlich feiner mahlen' : 'Etwas feiner mahlen', text: b.time ? `Zuletzt ${time(b.time)}. Feiner heisst längere Zeit und mehr Süsse.` : 'Feiner heisst längere Zeit und mehr Süsse.' });
			if (espresso && b.yield) tips.push({ title: `Mehr Yield: ${num(Math.round(b.yield * 1.1))} g`, text: 'Falls feiner nicht reicht. Der Espresso wird dabei etwas leichter.' });
		}
		if (temp && temp < 96 && method !== 'moka') tips.push({ title: `Heisser: ${num(Math.min(99, temp + (espresso ? 1 : 2)))} °C`, text: 'Hilft vor allem bei hellen Röstungen.' });
	} else if (balance != null && balance > 0) {
		if (method === 'moka') {
			tips.push({ title: 'Früher vom Herd', text: 'Kanne runter, bevor es sprudelt, und unten kurz abkühlen. Vorgeheiztes Wasser hilft auch.' });
			tips.push({ title: 'Etwas gröber mahlen', text: 'Das Pulver sollte gröber sein als für Espresso.' });
		} else {
			tips.push({ title: balance === 2 ? 'Deutlich gröber mahlen' : 'Etwas gröber mahlen', text: b.time ? `Zuletzt ${time(b.time)}. Gröber heisst kürzere Zeit und weniger Bitterkeit.` : 'Gröber heisst kürzere Zeit und weniger Bitterkeit.' });
			if (espresso && b.yield) tips.push({ title: `Weniger Yield: ${num(Math.round(b.yield * 0.92))} g`, text: 'Früher stoppen lässt die bitteren letzten Gramm weg.' });
		}
		if (temp && temp > 88 && method !== 'moka') tips.push({ title: `Kühler: ${num(temp - (espresso ? 1 : 2))} °C`, text: 'Hilft vor allem bei dunklen Röstungen.' });
	}

	if (strength != null && strength < 0 && b.dose) {
		if (espresso && b.yield) tips.push({ title: `Kürzer: ${num(Math.round(b.yield * 0.9))} g Yield`, text: 'Weniger Getränk aus gleich viel Kaffee wird dichter.' });
		else tips.push({ title: `Mehr Kaffee: ${num(Math.round(b.dose * 1.07 * 2) / 2)} g`, text: `Dünn ist eine Frage des Verhältnisses${water ? `, das Wasser bleibt bei ${num(water)} g` : ''}.` });
	} else if (strength != null && strength > 0) {
		if (espresso && b.yield) tips.push({ title: `Länger: ${num(Math.round(b.yield * 1.1))} g Yield`, text: 'Mehr Getränk aus gleich viel Kaffee wird leichter.' });
		else if (water) tips.push({ title: `Mehr Wasser: ${num(Math.round((water * 1.07) / 5) * 5)} g`, text: 'Der Kaffee bleibt gleich, der Mahlgrad auch.' });
	}

	if (!tips.length && balance === 0 && (strength ?? 0) === 0) tips.push({ title: 'Nichts ändern', text: 'Passt so. Speicher die Werte als Rezept, dann findest du sie wieder.' });
	return tips;
}
