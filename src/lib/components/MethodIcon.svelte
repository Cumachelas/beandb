<script lang="ts">
	import type { MethodId } from '#lib/methods.ts';

	let { method, size = 24 }: { method: MethodId; size?: number } = $props();
	const paths: Record<MethodId, string> = {
		espresso: 'M2 7h12M14 5h2v5a3 3 0 0 1-3 3H7a3 3 0 0 1-3-3V7M16 7h6M8 13v2M12 13v2M6 18h8v1a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2z',
		v60: 'M4 4h16l-6 11h-4zM7 15h10M9 7l2 5M15 7l-2 5M8 18v1a2 2 0 0 0 2 2h4a2 2 0 0 0 2-2v-1',
		switch: 'M4 3h16l-5 9H9zM8 12h8v5H8zM16 14.5h4M12 17v4M11 14.5h2',
		moka: 'M8 3h8l1 8H7zM7 11h10M7 13h10l1 8H6zM17 4l3 1v5M11 3V1.5h2V3',
		aeropress: 'M9 2h6M10 2v7M14 2v7M7 7h10v10H7zM5 17h14M8 17v2h8v-2M12 19v3M10 12h7M14 15h3',
		frenchpress: 'M12 1v8M10.500 1h3M6 6h11v15H6zM6 9h11M6 13h11M17 9h2a1.500 1.500 0 0 1 1.500 1.500v5A1.500 1.500 0 0 1 19 17h-2M5 21h13',
		chemex: 'M6 2l4.500 8L5 19a1.500 1.500 0 0 0 1.300 2.500h11.400A1.500 1.500 0 0 0 19 19l-5.500-9L18 2M9.500 9h5M9.500 12h5M7.500 16h9'
	};
</script>

<svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
	<path d={paths[method]} />
</svg>
