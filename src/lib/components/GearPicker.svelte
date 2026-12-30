<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import Btn from './Btn.svelte';

	interface Props { value: number | null; fresh: string; label: string; items: { id: number; name: string }[]; placeholder: string }
	let { value = $bindable(), fresh = $bindable(), label, items, placeholder }: Props = $props();
	const id = $props.id();
	let adding = $state(false);
</script>

<div>
	{#if adding || !items.length || fresh}
		<label class="label" for={id}>{label}</label>
		<input {id} class="field" bind:value={fresh} {placeholder} maxlength="80" autocomplete="off" />
		{#if items.length}<Btn size="sm" class="mt-2" onclick={() => { adding = false; fresh = ''; }}>Vorhandene wählen</Btn>{/if}
	{:else}
		<span class="label" {id}>{label}</span>
		<div class="flex flex-wrap gap-2" role="group" aria-labelledby={id}>
			{#each items as g (g.id)}
				<button type="button" class="chip" aria-pressed={value === g.id} onclick={() => (value = value === g.id ? null : g.id)}>{g.name}</button>
			{/each}
			<button type="button" class="chip border-dashed px-3" aria-label="{label} neu anlegen" onclick={() => (adding = true)}><Plus size={18} strokeWidth={3} /></button>
		</div>
	{/if}
</div>
