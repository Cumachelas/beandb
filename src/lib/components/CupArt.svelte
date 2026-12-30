<!-- Foto der Tasse, ohne Foto eine gezeichnete in fester Farbe -->
<script lang="ts">
	import Mug from './Mug.svelte';

	let { photo, id, class: cls = '' }: { photo: string | null; id: number; class?: string } = $props();
	const colors = [['#8cc4f7', '#ff6347'], ['#ffd23f', '#8cc4f7'], ['#6fdc97', '#ffd23f'], ['#f59fd0', '#6fdc97'], ['#c5b0ff', '#ffb03a']];
	const [bg, mug] = $derived(colors[id % colors.length]!);
</script>

{#if photo}<img src="/fotos/{photo}?klein" alt="" class="bg-muted object-cover {cls}" loading="lazy" />
{:else}<span class="dots grid place-items-center overflow-hidden [&>svg]:size-[68%] {cls}" style="background-color: {bg}"><Mug color={mug} line="#14231a" /></span>{/if}
