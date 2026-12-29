<script lang="ts">
	import BrewRow from '#lib/components/BrewRow.svelte';
	import Header from '#lib/components/Header.svelte';
	import { METHOD_LIST, type MethodId } from '#lib/methods.ts';

	let { data } = $props();
	let method = $state<MethodId | null>(null);
	const hits = $derived(method ? data.brews.filter((b) => b.method === method) : data.brews);
</script>

<main>
	<Header title="Brühungen" back="/" />
	<div class="mb-4 flex flex-wrap gap-2">
		{#each METHOD_LIST as m (m.id)}
			<button type="button" class="chip" aria-pressed={method === m.id} onclick={() => (method = method === m.id ? null : m.id)}>{m.name}</button>
		{/each}
	</div>
	{#if hits.length}
		<div class="panel rows">{#each hits as b (b.id)}<BrewRow brew={b} showProduct />{/each}</div>
		{#if data.brews.length === 500}<p class="mt-3 text-sm text-muted">Angezeigt werden die letzten 500.</p>{/if}
	{:else}
		<p class="text-muted">Noch keine Brühung.</p>
	{/if}
</main>
