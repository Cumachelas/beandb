<script lang="ts">
	import Pencil from '@lucide/svelte/icons/pencil';
	import DeleteButton from '#lib/components/DeleteButton.svelte';
	import Gallery from '#lib/components/Gallery.svelte';
	import Header from '#lib/components/Header.svelte';
	import Stars from '#lib/components/Stars.svelte';
	import ValueList from '#lib/components/ValueList.svelte';
	import { beanAge, dateTime, isoDate } from '#lib/format.ts';
	import { METHODS } from '#lib/methods.ts';

	let { data } = $props();
	const b = $derived(data.brew);
	const age = $derived(beanAge(b.roastDate, b.brewedAt));
</script>

<main class="grid gap-5">
	<div>
		<Header title={METHODS[b.method].name} back="/produkte/{b.productId}" sub={dateTime(b.brewedAt)}>
			<a href="/bruehungen/{b.id}/bearbeiten" aria-label="Bearbeiten" class="grid size-11 place-items-center rounded-full bg-sunk"><Pencil size={20} /></a>
		</Header>
		<p><a href="/produkte/{b.productId}" class="font-semibold text-cherry">{b.product}</a> <span class="text-muted">{b.roaster}</span></p>
	</div>
	{#if b.rating}<Stars value={b.rating} size={28} />{/if}
	{#if b.notes}<p class="text-lg whitespace-pre-line">{b.notes}</p>{/if}
	<ValueList method={b.method} values={b} grinder={b.grinder} />
	<Gallery ids={b.photoIds} alt="Foto der Brühung" />
	{#if b.roastDate || b.recipe}
		<p class="text-muted">
			{#if b.roastDate}Geröstet am {isoDate(b.roastDate)}{#if age != null}{' '}({age} {age === 1 ? 'Tag' : 'Tage'} alt){/if}.{/if}
			{#if b.recipe}Rezept: <a class="font-semibold text-cherry" href="/rezepte/{b.recipeId}">{b.recipe}</a>{/if}
		</p>
	{/if}
	<div class="flex flex-wrap gap-3">
		<a class="btn btn-primary" href="/bruehen?produkt={b.productId}&methode={b.method}&von={b.id}">Nochmal brühen</a>
		<a class="btn" href="/rezepte/neu?bruehung={b.id}">Als Rezept speichern</a>
		<DeleteButton question="Diese Brühung endgültig löschen?" />
	</div>
</main>
