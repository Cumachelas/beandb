<script lang="ts">
	import { enhance } from '$app/forms';
	import { notify } from '#lib/notify.svelte.ts';
	import type { Bag } from '#lib/server/repo.ts';
	import BagFields, { emptyBag, type BagDraft } from './BagFields.svelte';
	import Btn from './Btn.svelte';
	import Drawer from './Drawer.svelte';
	import { Switch } from '@neobr/svelte/switch';

	let { open = $bindable(), bag }: { open: boolean; bag: Bag | null } = $props();
	let draft = $state<BagDraft>(emptyBag());
	let error = $state('');
	let sure = $state(false);

	$effect(() => {
		if (!open) return;
		draft = bag ? { roastDate: bag.roastDate, weight: bag.weight, price: bag.price, frozen: bag.frozen, notes: bag.notes } : emptyBag();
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
		<div class="flex min-h-11 items-center justify-between gap-3"><span class="font-semibold" id="gefroren">Eingefroren</span><Switch bind:checked={draft.frozen} aria-labelledby="gefroren" class="h-8 w-14 [&>span]:size-5" /></div>
		{#if error}<p role="alert" class="font-semibold text-cherry">{error}</p>{/if}
		<Btn type="submit" variant="default" size="lg">Speichern</Btn>
	</form>
	{#if bag}
		<div class="mt-4 flex flex-wrap items-center justify-between gap-2">
			<form method="POST" action="?/leer" {@attach enhance(send(bag.finishedAt ? 'Wieder offen' : 'Als leer markiert'))}><input type="hidden" name="id" value={bag.id} /><input type="hidden" name="leer" value={bag.finishedAt ? '0' : '1'} /><Btn type="submit" size="sm">{bag.finishedAt ? 'Doch nicht leer' : 'Ist leer'}</Btn></form>
			{#if sure}
				<form method="POST" action="?/packungLoeschen" {@attach enhance(send('Packung gelöscht'))}><input type="hidden" name="id" value={bag.id} /><Btn type="submit" size="sm" variant="destructive">Wirklich löschen</Btn></form>
			{:else}<Btn size="sm" variant="ghost" onclick={() => (sure = true)}>Löschen</Btn>{/if}
		</div>
		{#if sure}<p class="hint mt-2">Die Brühungen bleiben, verlieren aber ihr Röstdatum.</p>{/if}
	{/if}
</Drawer>
