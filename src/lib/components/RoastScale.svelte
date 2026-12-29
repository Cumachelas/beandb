<!-- Fünf Bohnen von hell bis dunkel. Mit `onpick` zum Auswählen. -->
<script lang="ts">
	import { ROAST_LEVELS } from '#lib/coffee.ts';

	let { value, onpick }: { value: number | null; onpick?: (v: number | null) => void } = $props();
	const colors = ['#d9a566', '#b87b41', '#8d5527', '#5f3516', '#33190a'];
</script>

{#snippet bean(i: number, on: boolean)}
	<svg width="30" height="30" viewBox="0 0 24 24" aria-hidden="true" class={on ? '' : 'opacity-30'}><g transform="rotate(25 12 12)"><ellipse cx="12" cy="12" rx="7" ry="9.500" fill={colors[i]} stroke="var(--color-foreground)" stroke-width="1.500" /><path d="M12 3c-3 3 3 6 0 9s3 6 0 9" fill="none" stroke="#fff" stroke-opacity="0.65" stroke-width="1.400" stroke-linecap="round" /></g></svg>
{/snippet}

{#if onpick}
	<fieldset>
		<legend class="label flex w-full justify-between"><span>Röststufe</span><span class="font-medium text-muted-foreground">{value ? ROAST_LEVELS[value - 1] : ''}</span></legend>
		<div class="grid grid-cols-5 overflow-hidden rounded-brutalist border-2 border-foreground bg-card">
			{#each ROAST_LEVELS as name, i (name)}
				<button type="button" aria-label={name} aria-pressed={value === i + 1} class="grid h-14 touch-manipulation place-items-center border-foreground not-first:border-l-2 {value === i + 1 ? 'bg-secondary' : ''}" onclick={() => onpick(value === i + 1 ? null : i + 1)}>{@render bean(i, true)}</button>
			{/each}
		</div>
		<div class="mt-1 flex justify-between text-sm text-muted-foreground"><span>hell</span><span>dunkel</span></div>
	</fieldset>
{:else if value}
	<span class="inline-flex items-center" role="img" aria-label="Röststufe {ROAST_LEVELS[value - 1]}">{#each ROAST_LEVELS as name, i (name)}{@render bean(i, i + 1 === value)}{/each}</span>
{/if}
