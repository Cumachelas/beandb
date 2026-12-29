<!-- Fünf Stufen mit einer Mitte, z. B. sauer … bitter -->
<script lang="ts">
	let { value = $bindable(), label, names, ends }: { value: number | null; label: string; names: readonly string[]; ends: [string, string] } = $props();
	// Abweichung in beide Richtungen wird kräftiger, die Mitte ist das Ziel
	const colors = ['bg-[#3c97ea]', 'bg-[#9ccbf5]', 'bg-success', 'bg-[#f3b27a]', 'bg-[#e07a1f]'];
</script>

<fieldset>
	<legend class="label flex w-full justify-between gap-2"><span>{label}</span><span class="font-medium text-muted-foreground">{value == null ? '' : names[value + 2]}</span></legend>
	<div class="grid grid-cols-5 overflow-hidden rounded-brutalist border-2 border-foreground bg-card">
		{#each names as name, i (name)}
			<button type="button" aria-label={name} aria-pressed={value === i - 2}
				class="grid h-12 touch-manipulation place-items-center border-foreground not-first:border-l-2 {value === i - 2 ? colors[i] : ''}"
				onclick={() => (value = value === i - 2 ? null : i - 2)}>
				<span class="rounded-full border-2 {value === i - 2 ? 'size-4 border-ink bg-ink' : i === 2 ? 'size-3.5 border-foreground' : 'size-2.5 border-muted-foreground'}"></span>
			</button>
		{/each}
	</div>
	<div class="mt-1 flex justify-between text-sm text-muted-foreground"><span>{ends[0]}</span><span>{ends[1]}</span></div>
</fieldset>
