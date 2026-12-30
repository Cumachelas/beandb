<script lang="ts">
	import Pencil from '@lucide/svelte/icons/pencil';
	import Btn from '#lib/components/Btn.svelte';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import Header from '#lib/components/Header.svelte';
	import MethodBadge from '#lib/components/MethodBadge.svelte';
	import RecipeView from '#lib/components/RecipeView.svelte';
	import { METHODS } from '#lib/methods.ts';

	let { data } = $props();
	const r = $derived(data.recipe);
	const link = $derived(r.source && /^https?:\/\//.test(r.source) ? r.source : null);
</script>

<Header title={r.name} back="/rezepte" sub={[METHODS[r.method].name, r.by ? `angelegt von ${r.by}` : ''].filter(Boolean).join(', ')}><MethodBadge method={r.method} size={52} /></Header>
{#key r.id}
	<RecipeView name={r.name} method={r.method} values={r} grinder={r.grinder} brewer={r.brewer} notes={r.notes} brewHref="/bruehen?rezept={r.id}">
		{#if r.product}<p>Für <a class="font-bold underline decoration-2 underline-offset-4" href="/produkte/{r.productId}">{r.product}</a>.</p>{/if}
		{#if r.source}<p class="hint">Quelle: {#if link}<a href={link} target="_blank" rel="noreferrer" class="font-semibold break-all text-leaf underline decoration-2 underline-offset-4">{link.replace(/^https?:\/\/(www\.)?/, '').split('/')[0]}</a>{:else}{r.source}{/if}</p>{/if}
		<div class="flex flex-wrap gap-3 border-t-2 border-border pt-6">
			<Btn href="/rezepte/{r.id}/bearbeiten"><Pencil size={18} strokeWidth={2.75} /> Bearbeiten</Btn>
			<ConfirmButton variant="ghost" title="Rezept löschen?" text="„{r.name}“ wird für alle gelöscht. Deine Brühungen bleiben.">Löschen</ConfirmButton>
		</div>
	</RecipeView>
{/key}
