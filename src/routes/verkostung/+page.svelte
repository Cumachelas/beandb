<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import ActionForm from '#lib/components/ActionForm.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import Empty from '#lib/components/Empty.svelte';
	import Header from '#lib/components/Header.svelte';
	import { date } from '#lib/format.ts';

	let { data } = $props();
	let picked = $state<number[]>([]);
	let name = $state('');
	let q = $state('');
	const list = $derived(data.products.filter((p) => picked.includes(p.id) || `${p.name} ${p.roaster}`.toLowerCase().includes(q.trim().toLowerCase())).slice(0, 40));
	const toggle = (id: number) => (picked = picked.includes(id) ? picked.filter((x) => x !== id) : picked.length < 8 ? [...picked, id] : picked);
</script>

<Header title="Blind verkosten" back="/mehr" />
<div class="grid gap-9">
	{#if data.products.length < 2}
		<Empty title="Zwei Kaffees braucht es" text="Erfasse mindestens zwei Kaffees, dann kannst du sie blind gegeneinander antreten lassen."><Btn variant="default" href="/produkte/neu">Kaffee erfassen</Btn></Empty>
	{:else}
		<section class="grid gap-4">
			<p>Jemand schenkt ein, du probierst, ohne zu wissen, was drin ist. Erst nach deinen Noten löst beandb auf.</p>
			<fieldset class="min-w-0">
				<legend class="label">Welche Kaffees? {picked.length ? `(${picked.length})` : ''}</legend>
				{#if data.products.length > 8}<input type="search" class="field mb-3" aria-label="Kaffee suchen" placeholder="Suchen" bind:value={q} />{/if}
				<div class="panel rows max-h-96 overflow-y-auto">
					{#each list as p (p.id)}
						{const on = $derived(picked.includes(p.id))}
						<button type="button" aria-pressed={on} class="flex min-h-14 w-full items-center gap-3 px-4 py-2 text-left" onclick={() => toggle(p.id)}>
							<span class="grid size-7 shrink-0 place-items-center rounded-[4px] border-2 border-foreground {on ? 'bg-secondary text-ink' : ''}">{#if on}<Check size={18} strokeWidth={3.5} />{/if}</span>
							<span class="min-w-0"><span class="block truncate font-extrabold">{p.name}</span><span class="block truncate text-sm text-muted-foreground">{p.roaster}{p.open ? ', offen' : ''}</span></span>
						</button>
					{/each}
				</div>
			</fieldset>
			<ActionForm action="" class="grid gap-4">
				{#snippet children(busy)}
					<input type="hidden" name="payload" value={JSON.stringify({ products: picked, name })} />
					<div><label class="label" for="name">Name</label><input id="name" class="field" bind:value={name} maxlength="80" autocomplete="off" placeholder="Freiwillig, z. B. Sonntag mit Anna" /></div>
					<Btn type="submit" variant="default" size="lg" disabled={busy || picked.length < 2}>{picked.length < 2 ? 'Mindestens zwei wählen' : 'Tassen auslosen'}</Btn>
				{/snippet}
			</ActionForm>
		</section>
	{/if}
	{#if data.tastings.length}
		<section><h2 class="mb-3">Bisher</h2>
			<ul class="panel rows overflow-hidden">{#each data.tastings as t (t.id)}<li><a href="/verkostung/{t.id}" class="flex min-h-16 items-center justify-between gap-3 px-4 py-2 active:bg-muted"><span class="min-w-0"><span class="block truncate font-extrabold">{t.name ?? date(t.createdAt)}</span><span class="block truncate text-sm text-muted-foreground">{t.cups} Tassen{t.name ? `, ${date(t.createdAt)}` : ''}{t.winner ? `, Sieger: ${t.winner}` : ''}</span></span>{#if !t.revealed}<span class="shrink-0 font-bold text-leaf">Weiter</span>{/if}</a></li>{/each}</ul>
		</section>
	{/if}
</div>
