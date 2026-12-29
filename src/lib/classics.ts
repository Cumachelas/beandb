import { emptyValues, type BrewValues, type MethodId } from './methods.ts';

/** Bekannte Rezepte zum Übernehmen. Zeiten und Mengen stammen aus den Quellen, der Rest bleibt leer. */
export interface Classic { slug: string; name: string; method: MethodId; by: string; source?: string; notes: string; values: BrewValues }

const v = (p: Partial<BrewValues>): BrewValues => ({ ...emptyValues(), ...p });

export const CLASSICS: Classic[] = [
	{
		slug: 'espresso-1-2', name: 'Espresso 1:2', method: 'espresso', by: 'Standard',
		notes: 'Der Startpunkt für jede neue Bohne. Menge und Yield fest lassen und nur den Mahlgrad ändern, bis die Zeit passt.',
		values: v({ dose: 18, yield: 36, time: 28, params: { temp: 93 } })
	},
	{
		slug: 'espresso-hell', name: 'Heller Espresso 1:2,5', method: 'espresso', by: 'Standard',
		notes: 'Für helle und Omni-Röstungen: mehr Yield und heisser, damit die Säure nicht spitz wird.',
		values: v({ dose: 18, yield: 45, time: 30, params: { temp: 95 } })
	},
	{
		slug: 'ristretto', name: 'Ristretto 1:1,5', method: 'espresso', by: 'Standard',
		notes: 'Dicht und süss. Passt zu dunkleren Röstungen und Milch.',
		values: v({ dose: 18, yield: 27, time: 26, params: { temp: 92 } })
	},
	{
		slug: 'hoffmann-v60', name: 'V60 für eine Tasse', method: 'v60', by: 'James Hoffmann', source: 'https://aeroprecipe.com/recipes/james-hoffmann-better-1-cup-v60-technique',
		notes: 'Mittelfein mahlen, Wasser direkt nach dem Kochen. Fünf gleich grosse Aufgüsse.',
		values: v({
			dose: 15, yield: 220, time: 180, params: { water: 250, temp: 100, bloomWater: 50, bloomTime: 45 },
			steps: [
				{ at: 0, water: 50, note: 'Bloom, dann sanft schwenken' }, { at: 45, water: 100 }, { at: 70, water: 150 }, { at: 90, water: 200 },
				{ at: 110, water: 250, note: 'Danach sanft schwenken' }
			]
		})
	},
	{
		slug: 'kasuya-46', name: '4:6-Methode', method: 'v60', by: 'Tetsu Kasuya', source: 'https://en.philocoffea.com/blogs/blog/coffee-brewing-method',
		notes: 'Grob mahlen. Die ersten 40 % steuern den Geschmack: erster Aufguss kleiner wird süsser, grösser wird frischer. Die restlichen 60 % steuern die Stärke.',
		values: v({
			dose: 20, yield: 260, time: 210, params: { water: 300, temp: 92, bloomWater: 60, bloomTime: 45 },
			steps: [{ at: 0, water: 60 }, { at: 45, water: 120 }, { at: 90, water: 180 }, { at: 135, water: 240 }, { at: 165, water: 300 }]
		})
	},
	{
		slug: 'kasuya-hybrid', name: 'Switch Hybrid', method: 'switch', by: 'Tetsu Kasuya', source: 'https://honestcoffeeguide.com/brew-recipes/tetsu-kasuya-hybrid-method/',
		notes: 'Erst Durchlauf, dann Immersion mit kühlerem Wasser. Nach dem zweiten Aufguss kaltes Wasser in den Kessel geben, bis er bei 70 °C ist.',
		values: v({
			dose: 20, yield: 240, time: 180, params: { water: 280, temp: 93, bloomWater: 60, bloomTime: 30 },
			steps: [
				{ at: 0, water: 60, valve: 'offen' }, { at: 30, water: 120, valve: 'offen', note: 'Kessel auf 70 °C abkühlen' },
				{ at: 75, water: 280, valve: 'zu', temp: 70 }, { at: 105, valve: 'offen', note: 'Ablaufen lassen' }
			]
		})
	},
	{
		slug: 'moka-klassisch', name: 'Moka mit heissem Wasser', method: 'moka', by: 'Standard',
		notes: 'Kochendes Wasser bis unter das Ventil, Sieb locker füllen und nicht andrücken. Kleine Hitze, vom Herd nehmen, bevor es sprudelt. Mengen an deine Kanne anpassen.',
		values: v({ dose: 15, yield: 100, time: 240, params: { water: 150, potSize: '3 Tassen', heat: 'mittel-niedrig', preheated: true } })
	},
	{
		slug: 'hoffmann-aeropress', name: 'AeroPress ohne Drama', method: 'aeropress', by: 'James Hoffmann', source: 'https://aeroprecipe.com/recipes/james-hoffmann-aeropress-recipe',
		notes: 'Feines Ende von mittel. Nicht spülen, nicht vorheizen. Kolben sofort aufsetzen, damit nichts durchtropft.',
		values: v({
			dose: 11, yield: 180, time: 180, params: { water: 200, temp: 99, position: 'Normal', pressTime: 30 },
			steps: [{ at: 0, water: 200, note: 'Kolben aufsetzen' }, { at: 120, note: 'Sanft schwenken' }, { at: 150, note: 'Langsam pressen' }]
		})
	}
];
