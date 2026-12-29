<script lang="ts">
	import Star from '@lucide/svelte/icons/star';

	let { value = $bindable() }: { value: number | null } = $props();
	const words = ['Weg damit', 'Geht so', 'Gut', 'Sehr gut', 'Perfekt'];
</script>

<fieldset>
	<legend class="label">Bewertung</legend>
	<div class="flex items-center gap-3">
		<div class="-ml-1.5 flex text-cherry">
			{#each [1, 2, 3, 4, 5] as n (n)}
				<button type="button" aria-label="{n} von 5 Sternen" aria-pressed={value === n} class="grid h-12 w-12 touch-manipulation place-items-center transition-transform active:scale-90"
					onclick={() => (value = value === n ? null : n)}>
					<Star size={36} strokeWidth={2} fill={value != null && n <= value ? 'currentColor' : 'none'} />
				</button>
			{/each}
		</div>
		{#if value}<span class="font-bold">{words[value - 1]}</span>{/if}
	</div>
</fieldset>
