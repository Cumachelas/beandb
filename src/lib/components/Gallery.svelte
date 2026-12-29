<script lang="ts">
	let { ids, alt }: { ids: string[]; alt: string } = $props();
</script>

{#if ids.length}
	<div class="scroller snap-x snap-mandatory">
		{#each ids as id, i (id)}
			<a href="/fotos/{id}" target="_blank" class="snap-center {ids.length === 1 ? 'w-full' : 'w-[85%] md:w-[48%]'}" data-sveltekit-reload>
				<img src="/fotos/{id}" alt="{alt} {i + 1}" class="aspect-4/3 w-full rounded-brutalist border-2 border-foreground bg-muted object-cover" />
			</a>
		{/each}
	</div>
{/if}
