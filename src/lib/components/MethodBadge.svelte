<!-- Farbiges Quadrat mit Symbol, dieselbe Farbe steht in den Diagrammen für die Methode -->
<script lang="ts">
	import type { MethodId } from '#lib/methods.ts';
	import MethodIcon from './MethodIcon.svelte';

	let { method, size = 44 }: { method: MethodId; size?: number } = $props();
</script>

<span class="grid shrink-0 place-items-center rounded-brutalist border-2 border-foreground text-ink" style="background: var(--m-{method}); width: {size}px; height: {size}px">
	<MethodIcon {method} size={Math.round(size * 0.58)} />
</span>
