import type { Settings } from '#lib/settings.ts';

declare global {
	interface Window {
		/** Steht in app.html */
		beandbTheme: (theme?: Settings['theme']) => void;
	}
	namespace App {
		interface Locals {
			user: { id: number; name: string; isAdmin: boolean; color: string | null; settings: Settings } | null;
		}
	}
}

export {};
