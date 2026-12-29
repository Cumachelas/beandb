<!-- Kleines Formular mit Fehlertext und kurzer Bestätigung -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { Snippet } from 'svelte';
	import { notify } from '#lib/notify.svelte.ts';

	interface Props { action: string; done?: string; reset?: boolean; class?: string; ondone?: () => void; children: Snippet<[boolean]> }
	let { action, done, reset = false, class: cls = 'grid gap-4', ondone, children }: Props = $props();
	let error = $state('');
	let busy = $state(false);
</script>

<form method="POST" {action} class={cls} {@attach enhance(() => {
	busy = true;
	error = '';
	return async ({ result, update }) => {
		if (result.type === 'failure') error = String(result.data?.error ?? 'Das hat nicht geklappt.');
		else if (result.type === 'error') error = 'Keine Verbindung zum Server.';
		else {
			await update({ reset });
			ondone?.();
			if (done) notify.ok(done);
		}
		busy = false;
	};
})}>
	{@render children(busy)}
	{#if error}<p role="alert" class="font-semibold text-cherry">{error}</p>{/if}
</form>
