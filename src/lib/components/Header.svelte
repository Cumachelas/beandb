<script lang="ts">
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import type { Snippet } from 'svelte';

	let { title, back, sub, children }: { title: string; back?: string; sub?: string; children?: Snippet } = $props();
	const longest = $derived(Math.max(...title.split(/[\s-]/).map((w) => w.length)));
</script>

<svelte:head><title>{title} · beandb</title></svelte:head>

<header class="mb-6 flex items-center gap-3">
	{#if back}
		<a href={back} aria-label="Zurück" class="panel grid size-11 shrink-0 place-items-center"><ArrowLeft size={22} strokeWidth={2.75} /></a>
	{/if}
	<div class="min-w-0 flex-1">
		<!-- Schrift so gross, dass das längste Wort neben Pfeil und Knöpfen Platz hat, statt mitten im Wort umzubrechen. Ein Zeichen ist etwa 0,72 em breit. -->
		<h1 class="hyphens-auto" style="font-size: clamp(1.05rem, (100vw - {children ? 14 : 6.25}rem) / {(longest * 0.72).toFixed(2)}, 1.75rem)">{title}</h1>
		{#if sub}<p class="mt-1 text-muted-foreground">{sub}</p>{/if}
	</div>
	{@render children?.()}
</header>
