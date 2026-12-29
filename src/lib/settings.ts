import { isMethod, type MethodId } from './methods.ts';

export type Theme = 'dark' | 'light' | 'system';
export interface Settings {
	theme: Theme;
	/** Zubereitungsarten, die in der Auswahl erscheinen */
	methods: MethodId[];
	sound: boolean;
	vibrate: boolean;
	/** Eigene Brühungen dürfen andere Nutzer sehen */
	share: boolean;
}

export const DEFAULT_SETTINGS: Settings = { theme: 'dark', methods: ['espresso', 'v60', 'switch', 'moka'], sound: true, vibrate: true, share: false };

/** Füllt Lücken und verwirft Unbekanntes, damit alte Einstellungen nie stören */
export function readSettings(raw: unknown): Settings {
	const r = (typeof raw === 'object' && raw !== null ? raw : {}) as Record<string, unknown>;
	const bool = (k: 'sound' | 'vibrate' | 'share') => (typeof r[k] === 'boolean' ? (r[k] as boolean) : DEFAULT_SETTINGS[k]);
	const methods = Array.isArray(r.methods) ? r.methods.filter(isMethod) : [];
	return {
		theme: r.theme === 'light' || r.theme === 'system' ? r.theme : 'dark',
		methods: methods.length ? [...new Set(methods)] : DEFAULT_SETTINGS.methods,
		sound: bool('sound'), vibrate: bool('vibrate'), share: bool('share')
	};
}

export const AVATAR_COLORS = ['#ffd23f', '#ff6b4a', '#5bb0ff', '#ff8fd0', '#5fd68b', '#a98bff', '#ff9d4d', '#f1f4e6'];
