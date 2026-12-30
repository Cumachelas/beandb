<script lang="ts">
	import Coffee from '@lucide/svelte/icons/coffee';
	import ExternalLink from '@lucide/svelte/icons/external-link';
	import Pencil from '@lucide/svelte/icons/pencil';
	import Btn from '#lib/components/Btn.svelte';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import Header from '#lib/components/Header.svelte';
	import MethodBadge from '#lib/components/MethodBadge.svelte';
	import RecipeView from '#lib/components/RecipeView.svelte';
	import { METHODS } from '#lib/methods.ts';
	import { credit } from '#lib/values.ts';

	let { data } = $props();
	const r = $derived(data.recipe);
	const from = $derived(credit(r.source));
</script>

<Header title={r.name} back="/rezepte" sub={[METHODS[r.method].name, from.by ? `von ${from.by}` : r.by ? `angelegt von ${r.by}` : ''].filter(Boolean).join(', ')}><MethodBadge method={r.method} size={52} /></Header>
{#key r.id}
	<RecipeView name={r.name} method={r.method} values={r} grinder={r.grinder} brewer={r.brewer} notes={r.notes} brewHref="/bruehen?rezept={r.id}">
		{#if r.product || from.link}
			<div class="flex flex-wrap gap-3">
				{#if r.product}<Btn href="/produkte/{r.productId}"><Coffee size={18} strokeWidth={2.75} /> Für {r.product}</Btn>{/if}
				{#if from.link}<Btn href={from.link} target="_blank" rel="noreferrer"><ExternalLink size={18} strokeWidth={2.75} /> {new URL(from.link).host.replace(/^www\./, '')}</Btn>{/if}
			</div>
		{/if}
		<div class="flex flex-wrap gap-3 border-t-2 border-border pt-6">
			<Btn href="/rezepte/{r.id}/bearbeiten"><Pencil size={18} strokeWidth={2.75} /> Bearbeiten</Btn>
			<ConfirmButton variant="ghost" title="Rezept löschen?" text="„{r.name}“ wird für alle gelöscht. Deine Brühungen bleiben.">Löschen</ConfirmButton>
		</div>
	</RecipeView>
{/key}
