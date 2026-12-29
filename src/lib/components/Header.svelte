<script lang="ts">
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import type { Snippet } from 'svelte';

	let { title, back, sub, children }: { title: string; back?: string; sub?: string; children?: Snippet } = $props();
</script>

<svelte:head><title>{title} · beandb</title></svelte:head>

<header class="mb-6 flex items-center gap-3">
	{#if back}
		<a href={back} aria-label="Zurück" class="panel grid size-11 shrink-0 place-items-center"><ArrowLeft size={22} strokeWidth={2.75} /></a>
	{/if}
	<div class="min-w-0 flex-1">
		<!-- Lange Wörter neben Knöpfen auf schmalen Handys kleiner setzen statt mitten im Wort zu trennen -->
		<h1 class={children && title.split(/\s/).some((w) => w.length > 6) ? 'max-[360px]:text-[1.35rem]!' : ''}>{title}</h1>
		{#if sub}<p class="mt-1 text-muted-foreground">{sub}</p>{/if}
	</div>
	{@render children?.()}
</header>
