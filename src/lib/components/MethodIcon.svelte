<script lang="ts">
	import type { MethodId } from '#lib/methods.ts';

	let { method, size = 24 }: { method: MethodId; size?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
	{#if method === 'espresso'}
		<path d="M2 7h12M14 5h2v5a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7M16 7h6M8 13v2M12 13v2M6 18h8v1a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z" />
	{:else if method === 'v60'}
		<path d="M4 4h16l-6 11h-4zM7 15h10M9 7l2 5M15 7l-2 5M8 18v1a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-1" />
	{:else if method === 'switch'}
		<path d="M4 3h16l-5 9H9zM8 12h8v5H8zM16 14.5h4M12 17v4" /><circle cx="12" cy="14.5" r="1" />
	{:else}
		<path d="M8 3h8l1 8H7zM7 11h10M7 13h10l1 8H6zM17 4l3 1v5M11 3V1.5h2V3" />
	{/if}
</svg>
