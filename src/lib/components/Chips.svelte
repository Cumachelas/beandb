<!-- Auswahl aus wenigen Möglichkeiten. Nochmal antippen wählt ab. -->
<script lang="ts" generics="T extends string | number | boolean">
	interface Props {
		value: T | null | undefined;
		options: { value: T; label: string; hint?: string }[];
		label?: string;
		/** Gleich breite Felder statt frei umbrechender Knöpfe */
		cols?: number;
		required?: boolean;
	}
	let { value = $bindable(), options, label, cols, required = false }: Props = $props();
</script>

<fieldset class="min-w-0">
	{#if label}<legend class="label">{label}</legend>{/if}
	<div class={cols ? 'grid gap-2' : 'flex flex-wrap gap-2'} style={cols ? `grid-template-columns: repeat(${cols}, minmax(0, 1fr))` : undefined}>
		{#each options as o (o.value)}
			<button type="button" class="chip {o.hint ? 'flex-col gap-0 px-2 py-2' : cols ? 'px-1.5' : ''}" aria-pressed={value === o.value}
				onclick={() => (value = value === o.value && !required ? null : o.value)}>
				{o.label}{#if o.hint}<span class="text-xs leading-tight font-medium opacity-80">{o.hint}</span>{/if}
			</button>
		{/each}
	</div>
</fieldset>
