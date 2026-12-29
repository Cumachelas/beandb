import { fail } from '@sveltejs/kit';
import { InputError } from './validate.ts';

/** Führt eine Formularaktion aus und macht aus Eingabefehlern eine Meldung im Formular */
export async function guard<T>(run: () => T | Promise<T>) {
	try {
		return { ok: true as const, value: await run() };
	} catch (e) {
		if (e instanceof InputError) return { ok: false as const, failure: fail(400, { error: e.message }) };
		throw e;
	}
}
