<!-- Freitext mit antippbaren Vorschlägen -->
<script lang="ts">
	interface Props {
		value: string | null | undefined; label: string; options: string[]; placeholder?: string; required?: boolean;
		/** Zeigt, dass ein unbekannter Name einen neuen Eintrag anlegt */
		creates?: boolean;
		/** Vorschläge schon vor dem Tippen zeigen */
		eager?: boolean;
	}
	let { value = $bindable(), label, options, placeholder = '', required = false, creates = false, eager = false }: Props = $props();

	const id = $props.id();
	let focused = $state(false);
	const q = $derived((value ?? '').trim().toLowerCase());
	const exact = $derived(options.some((o) => o.toLowerCase() === q));
	const hits = $derived(q || eager ? options.filter((o) => o.toLowerCase().includes(q) && o.toLowerCase() !== q).slice(0, 6) : []);
</script>

<!-- Vorschläge bleiben sichtbar, solange der Fokus im Block ist, sonst schluckt der Fokuswechsel den Tipp -->
<div onfocusin={() => (focused = true)} onfocusout={(e) => { if (!e.currentTarget.contains(e.relatedTarget as Node | null)) focused = false; }}>
	<label class="label" for={id}>{label}</label>
	<input {id} class="field" value={value ?? ''} oninput={(e) => (value = e.currentTarget.value)} {placeholder} {required} maxlength="120" autocomplete="off" autocapitalize="words" />
	{#if focused && !exact && hits.length}
		<div class="mt-2 flex flex-wrap gap-2">
			{#each hits as o (o)}<button type="button" class="chip" onpointerdown={(e) => e.preventDefault()} onclick={() => (value = o)}>{o}</button>{/each}
		</div>
	{:else if creates && q && !exact}
		<p class="mt-1.5 text-sm font-medium text-leaf">Wird beim Speichern neu angelegt.</p>
	{/if}
</div>
