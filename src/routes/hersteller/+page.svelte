<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Btn from '#lib/components/Btn.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Header from '#lib/components/Header.svelte';
	import RoasterMark from '#lib/components/RoasterMark.svelte';

	let { data } = $props();
</script>

<Header title="Hersteller" back="/mehr"><Btn variant="secondary" href="/hersteller/neu"><Plus size={20} strokeWidth={3} /> Neu</Btn></Header>
{#if data.roasters.length}
	<div class="panel rows overflow-hidden">
		{#each data.roasters as r (r.id)}
			<a href="/hersteller/{r.id}" class="flex items-center gap-3 p-3 active:bg-muted">
				<RoasterMark photo={r.photo} name={r.name} />
				<span class="min-w-0 flex-1"><span class="block truncate font-extrabold">{r.name}</span><span class="block truncate text-sm text-muted-foreground">{[r.location, r.products === 1 ? '1 Kaffee' : `${r.products} Kaffees`].filter(Boolean).join(', ')}</span></span>
			</a>
		{/each}
	</div>
{:else}<Empty title="Noch keine Hersteller" text="Sie entstehen von selbst, wenn du einen Kaffee erfasst."><Btn variant="default" href="/produkte/neu">Kaffee erfassen</Btn></Empty>{/if}
