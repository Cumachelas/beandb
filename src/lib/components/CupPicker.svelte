<!-- Tasse zur Brühung: antippen, nochmal antippen löst sie wieder -->
<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import type { CupItem } from '#lib/server/repo.ts';
	import Btn from './Btn.svelte';
	import CupArt from './CupArt.svelte';

	let { cups, value = $bindable(), fresh = $bindable() }: { cups: CupItem[]; value: number | null; fresh: string } = $props();
	const id = $props.id();
	let adding = $state(false);
</script>

<div>
	{#if adding || fresh}
		<label class="label" for={id}>Neue Tasse</label>
		<input {id} class="field" bind:value={fresh} placeholder="z. B. Blaue von Oma" maxlength="80" autocomplete="off" />
		<p class="hint mt-1.5">Bild und Herkunft kannst du danach unter „Tassen“ ergänzen.</p>
		<Btn size="sm" class="mt-2" onclick={() => { adding = false; fresh = ''; }}>{cups.length ? 'Vorhandene wählen' : 'Ohne Tasse'}</Btn>
	{:else if !cups.length}
		<span class="label">Tasse</span>
		<button type="button" class="chip border-dashed" onclick={() => (adding = true)}><Plus size={18} strokeWidth={3} />Tasse erfassen</button>
	{:else}
		<span class="label" {id}>Tasse</span>
		<div class="scroller" role="group" aria-labelledby={id}>
			{#each cups as c (c.id)}
				{const on = $derived(value === c.id)}
				<button type="button" aria-pressed={on} onclick={() => { value = on ? null : c.id; }} class="flex w-22 touch-manipulation flex-col overflow-hidden rounded-brutalist border-2 border-foreground {on ? 'bg-secondary text-secondary-foreground' : 'bg-card'}">
					<CupArt photo={c.photo} id={c.id} class="aspect-square w-full border-b-2 border-foreground" />
					<span class="flex min-h-10 w-full items-center justify-center px-1 py-1 text-center text-[0.8125rem] leading-tight font-bold"><span class="line-clamp-2 hyphens-auto [overflow-wrap:anywhere]">{c.name}</span></span>
				</button>
			{/each}
			<button type="button" class="chip w-22 flex-col border-dashed px-1 text-sm" onclick={() => { adding = true; value = null; }}><Plus size={22} strokeWidth={3} />Neue</button>
		</div>
	{/if}
</div>
