import type { Settings } from '#lib/settings.ts';

declare global {
	interface Window {
		/** Steht in app.html */
		beandbTheme: (theme?: Settings['theme']) => void;
		/** Angebot von Chrome, die App zu installieren, solange es noch nicht benutzt ist */
		beandbInstall: { prompt: () => Promise<unknown>; userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }> } | null;
	}
	namespace App {
		interface Locals {
			/** `isNew`: Die Einrichtung steht noch aus */
			user: { id: number; name: string; isAdmin: boolean; color: string | null; settings: Settings; isNew: boolean } | null;
		}
	}
}

export {};
