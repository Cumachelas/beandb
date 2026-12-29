<script lang="ts">
	let { name, color, size = 44 }: { name: string; color: string | null; size?: number } = $props();
</script>

<span class="grid shrink-0 place-items-center rounded-full border-2 border-foreground font-black text-ink uppercase" style="width: {size}px; height: {size}px; font-size: {size * 0.42}px; background: {color ?? '#ffd23f'}" aria-hidden="true">{[...name][0]}</span>
