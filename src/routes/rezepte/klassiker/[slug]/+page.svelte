<script lang="ts">
	import { enhance } from '$app/forms';
	import Btn from '#lib/components/Btn.svelte';
	import Header from '#lib/components/Header.svelte';
	import MethodBadge from '#lib/components/MethodBadge.svelte';
	import RecipeView from '#lib/components/RecipeView.svelte';
	import { METHODS } from '#lib/methods.ts';

	let { data } = $props();
	const c = $derived(data.classic);
</script>

<Header title={c.name} back="/rezepte" sub={[METHODS[c.method].name, c.by === 'Standard' ? '' : `von ${c.by}`].filter(Boolean).join(', ')}><MethodBadge method={c.method} size={52} /></Header>
{#key c.slug}
	<RecipeView name={c.name} method={c.method} values={c.values} notes={c.notes} brewHref="/bruehen?klassiker={c.slug}">
		<form method="POST" {@attach enhance()}><Btn type="submit" class="w-full">In eigene Rezepte kopieren</Btn></form>
		{#if c.source}<p class="hint">Quelle: <a href={c.source} target="_blank" rel="noreferrer" class="font-semibold text-leaf underline decoration-2 underline-offset-4">{new URL(c.source).host.replace(/^www\./, '')}</a></p>{/if}
	</RecipeView>
{/key}
