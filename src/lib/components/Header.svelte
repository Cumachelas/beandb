<script lang="ts">
	import ArrowLeft from '@lucide/svelte/icons/arrow-left';
	import type { Snippet } from 'svelte';

	let { title, back, sub, children }: { title: string; back?: string; sub?: string; children?: Snippet } = $props();
</script>

<header class="mb-5 flex items-center gap-2">
	{#if back}
		<a href={back} aria-label="Zurück" class="-ml-3 grid size-11 shrink-0 place-items-center rounded-full"><ArrowLeft size={24} /></a>
	{/if}
	<div class="min-w-0 flex-1">
		<h1>{title}</h1>
		{#if sub}<p class="text-muted">{sub}</p>{/if}
	</div>
	{@render children?.()}
</header>
