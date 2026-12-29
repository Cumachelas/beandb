<script lang="ts">
	import BrewRow from '#lib/components/BrewRow.svelte';
	import Header from '#lib/components/Header.svelte';
	import MethodIcon from '#lib/components/MethodIcon.svelte';
	import ProductRow from '#lib/components/ProductRow.svelte';
	import { ago } from '#lib/format.ts';
	import { METHODS } from '#lib/methods.ts';

	let { data } = $props();
</script>

<main class="grid gap-8">
	{#if data.recent.length}
		<section>
			<Header title="Nochmal brühen" />
			<div class="panel rows">
				{#each data.recent as b (b.productId)}
					<ProductRow href="/produkte/{b.productId}" photo={b.photo} name={b.product} sub="{b.roaster}, {ago(b.brewedAt)}">
						<a class="btn btn-primary shrink-0 px-3.5" href="/bruehen?produkt={b.productId}&methode={b.method}&von={b.id}" aria-label="{b.product} nochmal als {METHODS[b.method].name} brühen">
							<MethodIcon method={b.method} size={26} />
						</a>
					</ProductRow>
				{/each}
			</div>
		</section>
		<section>
			<div class="mb-3 flex items-baseline justify-between">
				<h2>Letzte Brühungen</h2>
				<a href="/bruehungen" class="-my-2 py-2 font-semibold text-cherry">Alle</a>
			</div>
			<div class="panel rows">
				{#each data.brews as b (b.id)}<BrewRow brew={b} showProduct />{/each}
			</div>
		</section>
	{:else}
		<section class="grid gap-4 pt-10">
			<h1 class="text-3xl">Was ist in der Mühle?</h1>
			<p class="text-muted">Fotografiere die Packung, trag Name und Hersteller ein, und brüh los. Beim nächsten Mal sind deine Werte schon da.</p>
			<div class="flex flex-wrap gap-3">
				<a class="btn btn-primary" href="/produkte/neu?bruehen">Erstes Produkt erfassen</a>
				<a class="btn" href="/bruehen">Brühen</a>
			</div>
		</section>
	{/if}
</main>
