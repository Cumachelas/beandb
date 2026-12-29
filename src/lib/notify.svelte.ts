import { toast } from '@neobr/svelte/toast';

/** Kurze Rückmeldung nach einer Aktion. Immer nur eine, damit sich nichts über den Inhalt stapelt. */
function show(type: 'success' | 'error', text: string, duration: number) {
	toast.clear();
	toast[type](text, { duration });
}
export const notify = {
	ok: (text: string) => show('success', text, 2200),
	fail: (text: string) => show('error', text, 6000)
};
