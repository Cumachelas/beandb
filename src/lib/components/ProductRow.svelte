<script lang="ts">
	import Coffee from '@lucide/svelte/icons/coffee';
	import type { Snippet } from 'svelte';

	let { href, photo, name, sub, children }: { href: string; photo: string | null; name: string; sub: string; children?: Snippet } = $props();
</script>

<div class="flex items-center gap-3 p-3">
	<a {href} class="flex min-w-0 flex-1 items-center gap-3">
		{#if photo}
			<img src="/fotos/{photo}?klein" alt="" loading="lazy" class="size-14 shrink-0 rounded-lg bg-sunk object-cover" />
		{:else}
			<span class="grid size-14 shrink-0 place-items-center rounded-lg bg-sunk text-muted"><Coffee size={22} /></span>
		{/if}
		<span class="min-w-0">
			<span class="block truncate font-semibold">{name}</span>
			<span class="block truncate text-sm text-muted">{sub}</span>
		</span>
	</a>
	{@render children?.()}
</div>
