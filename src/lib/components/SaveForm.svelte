<!-- Formular, das seinen Inhalt als JSON sendet und bei Verbindungsabbruch nichts verliert -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Snippet } from 'svelte';

	interface Props {
		payload: () => unknown;
		label?: string;
		busy?: boolean;
		onsaved?: () => void;
		children: Snippet;
	}
	let { payload, label = 'Speichern', busy = false, onsaved, children }: Props = $props();
	let saving = $state(false);
	let error = $state('');
</script>

<form method="POST" class="grid gap-6 pb-28" {@attach enhance(({ formData, cancel }) => {
	if (saving || busy) return cancel();
	formData.set('payload', JSON.stringify(payload()));
	saving = true;
	error = '';
	return async ({ result, update }) => {
		if (result.type === 'error') error = 'Keine Verbindung zum Server. Deine Eingaben sind noch da, versuche es gleich nochmal.';
		else if (result.type === 'failure') error = String(result.data?.error ?? 'Das konnte nicht gespeichert werden.');
		else {
			onsaved?.();
			await update({ reset: false });
		}
		saving = false;
	};
})}>
	{@render children()}
	<div class="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-bg px-4 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
		<div class="mx-auto max-w-2xl">
			{#if error}<p role="alert" class="mb-2 font-medium text-cherry">{error}</p>{/if}
			<button class="btn btn-primary w-full" disabled={saving || busy}>{saving ? 'Speichert …' : busy ? 'Foto lädt …' : label}</button>
		</div>
	</div>
</form>
