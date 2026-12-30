<!-- Ein Kriterium von 1 bis 5. Alle sehen gleich aus, nochmal antippen löscht. -->
<script lang="ts">
	import Star from '@lucide/svelte/icons/star';

	let { value = $bindable(), label, words, stars = false }: { value: number | null | undefined; label: string; words: readonly string[]; stars?: boolean } = $props();
</script>

<fieldset class="grid grid-cols-[6.25rem_1fr] items-center gap-3">
	<legend class="sr-only">{label}, 1 bis 5</legend>
	<div class="min-w-0" aria-hidden="true"><span class="block leading-tight font-extrabold">{label}</span><span class="block text-sm text-muted-foreground">{value ? words[value - 1] : '–'}</span></div>
	<div class="grid grid-cols-5 overflow-hidden rounded-brutalist border-2 border-foreground bg-card">
		{#each words as word, i (word)}
			{const on = $derived(value != null && i < value)}
			<button type="button" aria-label="{label} {i + 1} von 5, {word}" aria-pressed={value === i + 1} onclick={() => (value = value === i + 1 ? null : i + 1)}
				class="figures grid h-12 touch-manipulation place-items-center border-foreground text-lg font-extrabold not-first:border-l-2 {on ? 'bg-secondary text-ink' : 'text-muted-foreground'}">
				{#if stars}<Star size={22} strokeWidth={2.5} fill={on ? 'currentColor' : 'none'} />{:else}{i + 1}{/if}
			</button>
		{/each}
	</div>
</fieldset>
