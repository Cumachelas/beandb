<script lang="ts">
	let { size = 24, turn = 35 }: { size?: number; turn?: number } = $props();
</script>

<svg width={size} height={size} viewBox="0 0 24 24" aria-hidden="true"><g transform="rotate({turn} 12 12)"><ellipse cx="12" cy="12" rx="7.500" ry="10" fill="currentColor" /><path d="M12 2c-3 3.500 3 6.500 0 10s3 6.500 0 10" fill="none" stroke="var(--color-card)" stroke-width="1.800" stroke-linecap="round" /></g></svg>
