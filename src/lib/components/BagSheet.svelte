<script lang="ts">
	import { enhance } from '$app/forms';
	import { notify } from '#lib/notify.svelte.ts';
	import type { Bag } from '#lib/server/repo.ts';
	import BagFields, { emptyBag, type BagDraft } from './BagFields.svelte';
	import Btn from './Btn.svelte';
	import Drawer from './Drawer.svelte';

	interface Props {
		open: boolean; bag: Bag | null;
		/** Vorherige Packung: Inhalt und Preis sind beim Nachkaufen meist gleich */
		last?: Bag;
		/** Tage bis zum Trinkfenster, der beste Moment zum Einfrieren */
		ready: number;
	}
	let { open = $bindable(), bag, last, ready }: Props = $props();
	let draft = $state<BagDraft>(emptyBag());
	let error = $state('');
	let sure = $state(false);

	$effect(() => {
		if (!open) return;
		draft = bag ? { roastDate: bag.roastDate, weight: bag.weight, price: bag.price, frozenAt: bag.frozenAt, thawedAt: bag.thawedAt, notes: bag.notes } : { ...emptyBag(), weight: last?.weight ?? null, price: last?.price ?? null };
		error = '';
		sure = false;
	});
	const send = (done: string) => () => async ({ result, update }: { result: { type: string; data?: Record<string, unknown> }; update: (o?: { reset?: boolean }) => Promise<void> }) => {
		if (result.type === 'failure') error = String(result.data?.error);
		else if (result.type === 'error') error = 'Keine Verbindung zum Server.';
		else {
			open = false;
			await update({ reset: false });
			notify.ok(done);
		}
	};
</script>

<Drawer bind:open title={bag ? 'Packung bearbeiten' : 'Neue Packung'}>
	<form method="POST" action="?/packung" class="grid gap-5" {@attach enhance(({ formData }) => { formData.set('payload', JSON.stringify($state.snapshot(draft))); return send('Packung gespeichert')(); })}>
		{#if bag}<input type="hidden" name="id" value={bag.id} />{/if}
		<BagFields bind:bag={draft} />
		<div>
			<div class="grid grid-cols-2 gap-3">
				<div><label class="label" for="ein">Eingefroren am</label><input id="ein" type="date" class="field" value={draft.frozenAt ?? ''} onchange={(e) => { draft.frozenAt = e.currentTarget.value || null; if (!draft.frozenAt) draft.thawedAt = null; }} /></div>
				{#if draft.frozenAt}<div><label class="label" for="auf">Aufgetaut am</label><input id="auf" type="date" class="field" min={draft.frozenAt} value={draft.thawedAt ?? ''} onchange={(e) => (draft.thawedAt = e.currentTarget.value || null)} /></div>{/if}
			</div>
			<p class="hint mt-1.5">Im Gefrierfach altert er nicht. Am besten luftdicht einfrieren, wenn er ausgeruht ist, hier etwa {ready} Tage nach der Röstung.</p>
		</div>
		<div><label class="label" for="packungsnotiz">Notiz</label><input id="packungsnotiz" class="field" maxlength="500" autocomplete="off" value={draft.notes ?? ''} oninput={(e) => (draft.notes = e.currentTarget.value || null)} /></div>
		{#if error}<p role="alert" class="font-semibold text-cherry">{error}</p>{/if}
		<Btn type="submit" variant="default" size="lg">Speichern</Btn>
	</form>
	{#if bag}
		<div class="mt-4 flex flex-wrap items-center justify-between gap-2">
			<div class="flex flex-wrap gap-2"><form method="POST" action="?/leer" {@attach enhance(send(bag.finishedAt ? 'Wieder offen' : 'Als leer markiert'))}><input type="hidden" name="id" value={bag.id} /><input type="hidden" name="leer" value={bag.finishedAt ? '0' : '1'} /><Btn type="submit" size="sm">{bag.finishedAt ? 'Doch nicht leer' : 'Ist leer'}</Btn></form>
				{#if bag.openedAt && !bag.finishedAt && !bag.brewCount}<form method="POST" action="?/oeffnen" {@attach enhance(send('Wieder zu'))}><input type="hidden" name="id" value={bag.id} /><input type="hidden" name="auf" value="0" /><Btn type="submit" size="sm">Doch noch zu</Btn></form>{/if}</div>
			{#if sure}
				<form method="POST" action="?/packungLoeschen" {@attach enhance(send('Packung gelöscht'))}><input type="hidden" name="id" value={bag.id} /><Btn type="submit" size="sm" variant="destructive">Wirklich löschen</Btn></form>
			{:else}<Btn size="sm" variant="ghost" onclick={() => (sure = true)}>Löschen</Btn>{/if}
		</div>
		{#if sure}<p class="hint mt-2">Die Brühungen bleiben, verlieren aber ihr Röstdatum.</p>{/if}
	{/if}
</Drawer>
