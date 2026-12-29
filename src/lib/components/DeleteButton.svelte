<script lang="ts">
	import { enhance } from '$app/forms';

	let { question, label = 'Löschen', fields = {} }: { question: string; label?: string; fields?: Record<string, string | number> } = $props();
	let error = $state('');
</script>

<form method="POST" action="?/loeschen" {@attach enhance(({ cancel }) => {
	if (!confirm(question)) return cancel();
	error = '';
	return async ({ result, update }) => {
		if (result.type === 'failure') error = String(result.data?.error);
		else if (result.type === 'error') error = 'Keine Verbindung zum Server.';
		else await update();
	};
})}>
	{#each Object.entries(fields) as [name, value] (name)}<input type="hidden" {name} {value} />{/each}
	<button class="btn btn-quiet">{label}</button>
	{#if error}<p role="alert" class="text-cherry">{error}</p>{/if}
</form>
