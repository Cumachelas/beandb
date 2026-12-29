<!-- Freitext mit antippbaren Vorschlägen -->
<script lang="ts">
	let { value = $bindable(), label, options, placeholder = '', required = false }:
		{ value: string; label: string; options: string[]; placeholder?: string; required?: boolean } = $props();

	const id = $props.id();
	const q = $derived(value.trim().toLowerCase());
	const hits = $derived(options.filter((o) => o.toLowerCase().includes(q) && o.toLowerCase() !== q).slice(0, 6));
	const exact = $derived(options.some((o) => o.toLowerCase() === q));
</script>

<div>
	<label class="label" for={id}>{label}</label>
	<input {id} class="field" bind:value {placeholder} {required} maxlength="120" autocomplete="off" autocapitalize="words" />
	{#if !exact && hits.length}
		<div class="mt-2 flex flex-wrap gap-2">
			{#each hits as o (o)}<button type="button" class="chip" onclick={() => (value = o)}>{o}</button>{/each}
		</div>
	{:else if q && !exact}
		<p class="mt-1.5 text-sm text-leaf">Wird beim Speichern neu angelegt.</p>
	{/if}
</div>
