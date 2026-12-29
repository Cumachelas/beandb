<script lang="ts">
	const colors = ['#ffd23f', '#ff6347', '#6fdc97', '#8cc4f7', '#f59fd0', '#ffb03a', '#c5b0ff'];
	let { photo, name, size = 52 }: { photo: string | null | undefined; name: string; size?: number } = $props();
	/** Feste Farbe je Name */
	const bg = $derived(colors[[...name].reduce((h, c) => (h * 31 + c.codePointAt(0)!) >>> 0, 7) % colors.length]);
</script>

{#if photo}<img src="/fotos/{photo}?klein" alt="" class="shrink-0 rounded-brutalist border-2 border-foreground bg-white object-cover" style="width: {size}px; height: {size}px" loading="lazy" />
{:else}<span class="display grid shrink-0 place-items-center rounded-brutalist border-2 border-foreground text-ink uppercase" style="background: {bg}; width: {size}px; height: {size}px; font-size: {size * 0.42}px" aria-hidden="true">{[...name][0]}</span>{/if}
