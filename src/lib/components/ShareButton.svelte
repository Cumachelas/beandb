<!-- Teilen-Menü des Handys, sonst in die Zwischenablage -->
<script lang="ts">
	import Share2 from '@lucide/svelte/icons/share-2';
	import { notify } from '#lib/notify.svelte.ts';
	import Btn from './Btn.svelte';

	let { title, text }: { title: string; text: string } = $props();
	async function share() {
		try {
			if (navigator.share) await navigator.share({ title, text });
			else {
				await navigator.clipboard.writeText(text);
				notify.ok('Kopiert');
			}
		} catch (e) {
			// Abgebrochen ist kein Fehler
			if ((e as Error).name !== 'AbortError') notify.fail('Teilen geht in diesem Browser nicht.');
		}
	}
</script>

<Btn onclick={share}><Share2 size={18} strokeWidth={2.75} /> Teilen</Btn>
