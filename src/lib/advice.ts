import { num, time } from './format.ts';
import type { MethodId, Params } from './methods.ts';

/** Alles wird gleich bewertet: 1 bis 5, mit einem Wort für jede Stufe */
export const RATING = ['Weg damit', 'Geht so', 'Gut', 'Sehr gut', 'Perfekt'];
export interface TasteScores { acidity?: number; sweetness?: number; bitterness?: number; body?: number }
export const TASTE: { key: keyof TasteScores; label: string; words: string[] }[] = [
	{ key: 'acidity', label: 'Säure', words: ['kaum', 'wenig', 'angenehm', 'viel', 'zu viel'] },
	{ key: 'sweetness', label: 'Süsse', words: ['keine', 'wenig', 'angenehm', 'viel', 'sehr viel'] },
	{ key: 'bitterness', label: 'Bitterkeit', words: ['keine', 'wenig', 'angenehm', 'viel', 'zu viel'] },
	{ key: 'body', label: 'Körper', words: ['wässrig', 'dünn', 'rund', 'kräftig', 'zu schwer'] }
];
/** Was auffällt, in wenigen Worten für Tabellen */
export function tasteText(t: TasteScores): string {
	const out: string[] = [];
	if ((t.acidity ?? 0) >= 4) out.push(t.acidity === 5 ? 'zu sauer' : 'sauer');
	if ((t.bitterness ?? 0) >= 4) out.push(t.bitterness === 5 ? 'zu bitter' : 'bitter');
	if (t.body && t.body <= 2) out.push(t.body === 1 ? 'wässrig' : 'dünn');
	return out.join(', ') || (t.acidity && t.bitterness ? 'ausgewogen' : '');
}
/** Alle Kriterien in einer Zeile, zum Verschicken */
export const tasteLine = (t: TasteScores) => TASTE.filter((x) => t[x.key]).map((x) => `${x.label}: ${x.words[t[x.key]! - 1]}`).join(', ');

export interface Tip { title: string; text: string }

interface Brewed { rating: number | null; taste: TasteScores; dose: number | null; yield: number | null; time: number | null; params: Params }

/**
 * Was beim nächsten Mal ändern? Sauer heisst meist unterextrahiert, bitter überextrahiert.
 * Stärke ist davon getrennt und hängt am Verhältnis. Immer nur eine Sache auf einmal ändern,
 * deshalb steht das Wichtigste zuerst.
 */
export function advice(method: MethodId, b: Brewed): Tip[] {
	const tips: Tip[] = [];
	const t = b.taste;
	const sour = Math.max(0, (t.acidity ?? 0) - 3);
	const bitter = Math.max(0, (t.bitterness ?? 0) - 3);
	const known = t.acidity != null || t.bitterness != null;
	if (b.rating === 5) return [{ title: 'Nichts ändern', text: 'Passt so. Speicher die Werte als Rezept, dann findest du sie wieder.' }];
	const espresso = method === 'espresso';
	const temp = typeof b.params.temp === 'number' ? b.params.temp : null;
	const water = typeof b.params.water === 'number' ? b.params.water : null;

	// Beides zugleich heisst: Ein Teil des Kaffees bekam zu viel Wasser, ein anderer zu wenig. Der Mahlgrad hilft da nicht.
	if (sour && bitter) {
		if (espresso) {
			tips.push({ title: 'Sieb sauberer vorbereiten', text: 'Sauer und bitter zugleich heisst meist: Das Wasser hat sich einen Kanal gesucht. Klumpen auflösen, gleichmässig verteilen, gerade tampen.' });
			tips.push({ title: 'Mahlgrad vorerst lassen', text: 'Erst wenn zwei Shots gleich laufen, sagt die Zeit etwas über den Mahlgrad aus.' });
		} else if (method === 'moka') {
			tips.push({ title: 'Trichter gleichmässig füllen', text: 'Locker bis zum Rand, glatt streichen, nicht andrücken. Sonst sucht sich das Wasser einen Kanal.' });
		} else {
			tips.push({ title: 'Alles gleichmässig benetzen', text: 'Sauer und bitter zugleich heisst meist: ungleichmässig durchflossen. Beim Bloom rühren oder schwenken, dann ruhig aufgiessen.' });
			tips.push({ title: 'Kaffeebett eben halten', text: 'Nach dem letzten Aufguss leicht schwenken, damit nichts am Rand hängen bleibt.' });
		}
	} else if (sour) {
		if (method === 'moka') {
			tips.push({ title: 'Hitze runter', text: 'Langsamer brühen lassen, dann löst das Wasser mehr. Danach etwas feiner mahlen.' });
		} else {
			tips.push({ title: sour === 2 ? 'Deutlich feiner mahlen' : 'Etwas feiner mahlen', text: b.time ? `Zuletzt ${time(b.time)}. Feiner heisst längere Zeit und mehr Süsse.` : 'Feiner heisst längere Zeit und mehr Süsse.' });
			if (espresso && b.yield) tips.push({ title: `Mehr Yield: ${num(Math.round(b.yield * 1.1))} g`, text: 'Falls feiner nicht reicht. Der Espresso wird dabei etwas leichter.' });
		}
		if (temp && temp < 96 && method !== 'moka') tips.push({ title: `Heisser: ${num(Math.min(99, temp + (espresso ? 1 : 2)))} °C`, text: 'Hilft vor allem bei hellen Röstungen.' });
	} else if (bitter) {
		if (method === 'moka') {
			tips.push({ title: 'Früher vom Herd', text: 'Kanne runter, bevor es sprudelt, und unten kurz abkühlen. Vorgeheiztes Wasser hilft auch.' });
			tips.push({ title: 'Etwas gröber mahlen', text: 'Das Pulver sollte gröber sein als für Espresso.' });
		} else {
			tips.push({ title: bitter === 2 ? 'Deutlich gröber mahlen' : 'Etwas gröber mahlen', text: b.time ? `Zuletzt ${time(b.time)}. Gröber heisst kürzere Zeit und weniger Bitterkeit.` : 'Gröber heisst kürzere Zeit und weniger Bitterkeit.' });
			if (espresso && b.yield) tips.push({ title: `Weniger Yield: ${num(Math.round(b.yield * 0.92))} g`, text: 'Früher stoppen lässt die bitteren letzten Gramm weg.' });
		}
		if (temp && temp > 88 && method !== 'moka') tips.push({ title: `Kühler: ${num(temp - (espresso ? 1 : 2))} °C`, text: 'Hilft vor allem bei dunklen Röstungen.' });
	}

	if (t.body && t.body <= 2 && b.dose) {
		if (espresso && b.yield) tips.push({ title: `Kürzer: ${num(Math.round(b.yield * 0.9))} g Yield`, text: 'Weniger Getränk aus gleich viel Kaffee wird dichter.' });
		else tips.push({ title: `Mehr Kaffee: ${num(Math.round(b.dose * 1.07 * 2) / 2)} g`, text: `Dünn ist eine Frage des Verhältnisses${water ? `, das Wasser bleibt bei ${num(water)} g` : ''}.` });
	} else if (t.body === 5) {
		if (espresso && b.yield) tips.push({ title: `Länger: ${num(Math.round(b.yield * 1.1))} g Yield`, text: 'Mehr Getränk aus gleich viel Kaffee wird leichter.' });
		else if (water) tips.push({ title: `Mehr Wasser: ${num(Math.round((water * 1.07) / 5) * 5)} g`, text: 'Der Kaffee bleibt gleich, der Mahlgrad auch.' });
	}

	if (!tips.length && known && (b.rating ?? 4) === 4) tips.push({ title: 'Nur noch Feinschliff', text: 'Nichts sticht heraus. Ändere höchstens eine Kleinigkeit am Mahlgrad.' });
	return tips;
}
