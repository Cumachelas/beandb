<script lang="ts">
	let { ids, alt }: { ids: string[]; alt: string } = $props();
</script>

{#if ids.length}
	<div class="-mx-4 flex snap-x snap-mandatory gap-2 overflow-x-auto px-4">
		{#each ids as id, i (id)}
			<a href="/fotos/{id}" target="_blank" class="shrink-0 snap-center {ids.length === 1 ? 'w-full' : 'w-[85%]'}" data-sveltekit-reload>
				<img src="/fotos/{id}" alt="{alt} {i + 1}" class="aspect-4/3 w-full rounded-2xl bg-sunk object-cover" />
			</a>
		{/each}
	</div>
{/if}
