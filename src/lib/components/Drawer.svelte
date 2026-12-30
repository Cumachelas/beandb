<!-- NeoBr-Sheet von unten, auf grossen Bildschirmen mittig begrenzt -->
<script lang="ts">
	import { Sheet } from '@neobr/svelte/sheet';
	import type { Snippet } from 'svelte';

	let { open = $bindable(false), title, children }: { open: boolean; title: string; children: Snippet } = $props();
</script>

<Sheet bind:open side="bottom" {title}
	class="mx-auto h-auto max-h-[88dvh] max-w-2xl rounded-t-[1.75rem] border-x-2 p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-none [&_h2]:font-extrabold [&_h2]:normal-case [&>div:first-child>button]:grid [&>div:first-child>button]:size-11 [&>div:first-child>button]:place-items-center">
	<div class="px-0.5 pt-1 pb-2">{@render children()}</div>
</Sheet>
