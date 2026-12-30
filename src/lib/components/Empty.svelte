<script lang="ts">
	import type { Snippet } from 'svelte';
	import Mug from './Mug.svelte';

	let { title, text, children }: { title: string; text: string; children?: Snippet } = $props();
</script>

<div class="panel grid justify-items-start gap-3 border-dashed p-5">
	<Mug size={60} color="#ffd23f" />
	<h2>{title}</h2>
	<p class="text-muted-foreground">{text}</p>
	{@render children?.()}
</div>
