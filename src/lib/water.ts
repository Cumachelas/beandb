/** Wasserhärte. Gespeichert wird in mg/l als CaCO₃ („ppm“), Schweizer Wasserwerke geben °fH an. */
export const FH = 10;
export const DH = 17.848;
export type Unit = 'mg/l' | '°fH' | '°dH';
export const UNITS: Unit[] = ['°fH', '°dH', 'mg/l'];
const factor = (u: Unit) => (u === '°fH' ? FH : u === '°dH' ? DH : 1);
export const toPpm = (v: number, u: Unit) => Math.round(v * factor(u) * 10) / 10;
export const fromPpm = (v: number, u: Unit) => Math.round((v / factor(u)) * 10) / 10;

/** Richtwerte für Filter und Espresso, Quellen streuen: Gesamthärte 50–80, Karbonathärte um 40 */
export const TARGET = { gh: [50, 80], kh: [30, 50], khIdeal: 40 } as const;

/** Was macht dieses Wasser mit dem Kaffee? */
export function waterVerdict(gh: number | null, kh: number | null): string[] {
	const out: string[] = [];
	if (kh != null) {
		if (kh > 80) out.push('Viel Karbonat puffert die Säure weg, der Kaffee wird flach.');
		else if (kh > TARGET.kh[1]) out.push('Etwas viel Karbonat, helle Röstungen wirken dadurch stumpfer.');
		else if (kh < TARGET.kh[0]) out.push('Wenig Karbonat, der Kaffee wirkt schnell spitz und sauer.');
	}
	if (gh != null) {
		if (gh > 120) out.push('Hartes Wasser, Maschine und Kocher verkalken.');
		else if (gh < 20) out.push('Fast ohne Mineralien, der Kaffee wird dünn.');
	}
	if (!out.length && (gh != null || kh != null)) out.push('Liegt im üblichen Bereich für Kaffee.');
	return out;
}

/** Verdünnen mit entmineralisiertem Wasser, bis die Karbonathärte passt. Anteil Leitungswasser 0–1, null wenn unnötig. */
export function dilute(gh: number | null, kh: number | null, target: number = TARGET.khIdeal) {
	if (kh == null || kh <= target) return null;
	const share = target / kh;
	return { share, tapPerLitre: Math.round(share * 100) * 10, gh: gh == null ? null : Math.round(gh * share), kh: target };
}
