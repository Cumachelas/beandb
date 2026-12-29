<script lang="ts">
	import Star from '@lucide/svelte/icons/star';

	let { value, size = 16 }: { value: number; size?: number } = $props();
</script>

<span class="inline-flex shrink-0 text-cherry" role="img" aria-label="{value} von 5 Sternen">
	{#each [1, 2, 3, 4, 5] as n (n)}<Star {size} strokeWidth={2.25} fill={n <= Math.round(value) ? 'currentColor' : 'none'} />{/each}
</span>
