<script lang="ts">
	import Star from '@lucide/svelte/icons/star';

	let { value, size = 16 }: { value: number; size?: number } = $props();
</script>

<span class="inline-flex text-cherry" role="img" aria-label="{value} von 5 Sternen">
	{#each { length: 5 } as _, i (i)}
		<Star {size} fill={i < value ? 'currentColor' : 'none'} class={i < value ? '' : 'opacity-35'} />
	{/each}
</span>
