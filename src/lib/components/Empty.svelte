<script lang="ts">
	import type { Snippet } from 'svelte';
	import Bean from './Bean.svelte';

	let { title, text, children }: { title: string; text: string; children?: Snippet } = $props();
</script>

<div class="panel grid justify-items-start gap-3 border-dashed p-5">
	<span class="flex text-leaf"><Bean size={34} turn={-20} /><Bean size={26} turn={28} /></span>
	<h2>{title}</h2>
	<p class="text-muted-foreground">{text}</p>
	{@render children?.()}
</div>
