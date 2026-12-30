<!-- Gezeichnete Tasse mit Gesicht -->
<script lang="ts">
	let { size = 64, color = '#ff6347', line = 'var(--color-foreground)', mood = 'froh', steam = true }: { size?: number; color?: string; line?: string; mood?: 'froh' | 'oh'; steam?: boolean } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 64 64" fill="none" stroke={line} stroke-width="3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
	{#if steam}<path d="M23 15c-3-4 3-5 0-10M35 15c-3-4 3-5 0-10" />{/if}
	<path d="M46 29h4.500a7.500 7.500 0 0 1 0 15H44" />
	<path d="M10.500 22h37l-2.300 26.500a9 9 0 0 1-9 8.500H21.800a9 9 0 0 1-9-8.500z" fill={color} />
	<path d="M16.500 28l.9 10" stroke="#fff" stroke-opacity="0.75" />
	<g stroke="#14231a">
		<path d="M24 35v2.500M35 35v2.500" stroke-width="4" />
		{#if mood === 'froh'}<path d="M25.500 43.500c2 3 6 3 8 0" />{:else}<circle cx="29.500" cy="45" r="2.300" fill="#14231a" stroke-width="1" />{/if}
	</g>
</svg>
