<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import { onMount, untrack } from 'svelte';
	import { RATING, TASTE, type TasteScores } from '#lib/advice.ts';
	import { ALL_FLAVORS, bagLeft, FLAVORS } from '#lib/coffee.ts';
	import { METHODS, type BrewValues, type MethodId } from '#lib/methods.ts';
	import { isoDate, num, randomId, time } from '#lib/format.ts';
	import type { Bag, Brewer, CupItem, Grinder } from '#lib/server/repo.ts';
	import type { Settings } from '#lib/settings.ts';
	import BagFields, { emptyBag, type BagDraft } from './BagFields.svelte';
	import Btn from './Btn.svelte';
	import CupPicker from './CupPicker.svelte';
	import PhotoPicker from './PhotoPicker.svelte';
	import SaveForm from './SaveForm.svelte';
	import ScaleRow from './ScaleRow.svelte';
	import StepsField from './StepsField.svelte';
	import Stepper from './Stepper.svelte';
	import TagInput from './TagInput.svelte';
	import Timer, { type TimerState } from './Timer.svelte';
	import ValueFields from './ValueFields.svelte';

	interface Initial {
		values: BrewValues; bagId: number | null; cupId: number | null; rating: number | null; taste: TasteScores;
		flavors: string[]; notes: string | null; private: boolean; photoIds: string[]; brewedAt: number | null;
	}
	interface Props {
		method: MethodId; productId: number; recipeId?: number | null; initial: Initial; target?: number | null;
		grinders: Grinder[]; brewers: Brewer[]; bags: Bag[]; cups: CupItem[];
		/** Aromen laut Hersteller, als Vorschlag */
		labelFlavors: string[];
		settings: Settings;
		/** Namen eigener Wassermischungen */
		waters?: string[];
		/** Nur neue Brühungen haben Timer und Entwurf */
		draftKey?: string;
		/** Brühung von jemand anderem: „Privat“ entscheidet nur, wem sie gehört */
		foreign?: boolean;
	}
	let { method, productId, recipeId = null, initial, target = null, grinders, brewers, bags, cups, labelFlavors, settings, waters = [], draftKey, foreign = false }: Props = $props();

	const m = $derived(METHODS[method]);
	const fresh = () => ({
		...(JSON.parse(JSON.stringify(initial)) as Initial),
		newGrinder: '', newBrewer: '', newCup: '', newBag: null as BagDraft | null, clientKey: '',
		timer: { startedAt: null, elapsed: 0 } as TimerState
	});
	let form = $state(untrack(fresh));
	let uploading = $state(0);
	let restored = $state(false);
	let ready = $state(false);
	let saved = false;
	let baseline = '';

	const openBags = $derived(bags.filter((b) => !b.finishedAt || b.id === initial.bagId));
	const bagText = (b: Bag) => {
		const left = bagLeft(b);
		return [b.roastDate ? `Röstung ${isoDate(b.roastDate)}` : 'Ohne Röstdatum', !b.openedAt ? 'noch zu' : left != null ? `noch ${num(Math.round(left))} g` : ''].filter(Boolean).join(', ');
	};
	const opens = $derived(bags.some((b) => b.id === form.bagId && !b.openedAt));

	onMount(() => {
		if (!draftKey) return;
		baseline = JSON.stringify(form);
		try {
			const draft = JSON.parse(localStorage.getItem(draftKey) ?? 'null');
			if (draft && Date.now() - draft.at < 3 * 86_400_000) {
				form = { ...fresh(), ...draft.form };
				restored = true;
			}
		} catch { /* unlesbarer Entwurf */ }
		if (!form.clientKey) {
			form.clientKey = randomId();
			if (!restored) baseline = JSON.stringify(form);
		}
		ready = true;
	});

	$effect(() => {
		const now = JSON.stringify(form);
		if (!ready || !draftKey || saved || now === baseline) return;
		try {
			localStorage.setItem(draftKey, JSON.stringify({ at: Date.now(), form: JSON.parse(now) }));
		} catch { /* Speicher voll oder gesperrt */ }
	});

	function clearDraft() {
		saved = true;
		if (draftKey) localStorage.removeItem(draftKey);
	}
	function discard() {
		if (draftKey) localStorage.removeItem(draftKey);
		form = { ...fresh(), clientKey: randomId() };
		baseline = JSON.stringify(form);
		restored = false;
	}

	const localTime = (ms: number) => new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

	function payload() {
		const { timer, ...rest } = $state.snapshot(form);
		// Speichern bei laufendem Timer nimmt die Zeit bis jetzt
		if (timer.startedAt != null) rest.values.time = Math.round((timer.elapsed + Date.now() - timer.startedAt) / 1000);
		return { ...rest, method, productId, recipeId };
	}
</script>

{#snippet heading(n: number, text: string)}
	<h2 class="flex items-center gap-2.5"><span class="grid size-8 place-items-center rounded-full bg-foreground text-base font-black text-background">{n}</span>{text}</h2>
{/snippet}

<SaveForm {payload} busy={uploading > 0} onsaved={clearDraft} label={draftKey ? 'Brühung speichern' : 'Speichern'} done="Brühung gespeichert">
	{#if restored}
		<div class="panel flex items-center justify-between gap-3 border-dashed py-1 pr-1 pl-4 font-medium">
			<span>Dein Entwurf ist wieder da.</span>
			<Btn size="sm" class="my-1 mr-1" onclick={discard}>Verwerfen</Btn>
		</div>
	{/if}

	<section class="grid gap-5">
		{@render heading(1, 'Vorbereiten')}
		<ValueFields {method} bind:values={form.values} bind:newGrinder={form.newGrinder} bind:newBrewer={form.newBrewer} {grinders} {brewers} {waters} />
		<div>
			<span class="label" id="packung">Packung</span>
			{#if form.newBag}
				<div class="panel p-3">
					<BagFields bind:bag={form.newBag} />
					<Btn size="sm" class="mt-3" onclick={() => (form.newBag = null)}>Doch keine neue Packung</Btn>
				</div>
			{:else}
				<div class="flex flex-wrap gap-2" role="group" aria-labelledby="packung">
					{#each openBags as b (b.id)}
						<button type="button" class="chip" aria-pressed={form.bagId === b.id} onclick={() => (form.bagId = form.bagId === b.id ? null : b.id)}>{bagText(b)}</button>
					{/each}
					<button type="button" class="chip border-dashed" onclick={() => (form.newBag = emptyBag())}><Plus size={18} strokeWidth={3} />{openBags.length ? 'Neue' : 'Packung erfassen'}</button>
				</div>
				{#if opens}<p class="hint mt-1.5">Beim Speichern gilt sie als geöffnet.</p>{/if}
			{/if}
		</div>
	</section>

	<section class="grid gap-4">
		{@render heading(2, 'Brühen')}
		{#if draftKey}
			<Timer bind:timer={form.timer} steps={form.values.steps} {target} sound={settings.sound} vibrate={settings.vibrate}
				onstop={(s) => (form.values.time = s)}
				onreset={() => (form.values.time = null)} />
		{/if}
		<div class="grid grid-cols-2 gap-3">
			<Stepper big kind="time" label={m.timeLabel} start={target ?? m.start.time} max={7200} bind:value={form.values.time} />
			{#if m.ratioBy === 'water'}<Stepper big label="Yield" unit="g" step={1} start={m.start.yield} min={0.1} max={5000} bind:value={form.values.yield} />{/if}
		</div>
		<p class="hint -mt-1">{m.timeLabel}: {m.timeHint}.{#if target != null}{' '}Letztes Ziel <span class="figures font-bold text-foreground">{time(target)}</span>.{/if}</p>
		{#if m.steps}<StepsField bind:values={form.values} valve={m.valve} />{/if}
		<CupPicker {cups} bind:value={form.cupId} bind:fresh={form.newCup} />
	</section>

	<section class="grid gap-5">
		{@render heading(3, 'Bewerten')}
		<div class="grid gap-2.5">
			<ScaleRow label="Gesamt" words={RATING} stars bind:value={form.rating} />
			{#each TASTE as t (t.key)}<ScaleRow label={t.label} words={t.words} bind:value={() => form.taste[t.key], (v) => { if (v) form.taste[t.key] = v; else delete form.taste[t.key]; }} />{/each}
		</div>
		<TagInput label="Aromen" options={ALL_FLAVORS} groups={FLAVORS} suggest={labelFlavors} bind:value={form.flavors} />
		<div>
			<label class="label" for="notiz">Notiz</label>
			<textarea id="notiz" class="field" rows="3" maxlength="2000" placeholder="Wie hat er geschmeckt?" value={form.notes ?? ''} oninput={(e) => (form.notes = e.currentTarget.value || null)}></textarea>
		</div>
		{#if form.brewedAt != null}
			<div>
				<label class="label" for="zeitpunkt">Gebrüht am</label>
				<input id="zeitpunkt" type="datetime-local" class="field" value={localTime(form.brewedAt)}
					onchange={(e) => { const t = new Date(e.currentTarget.value).getTime(); if (t) form.brewedAt = t; }} />
			</div>
		{/if}
		<PhotoPicker bind:ids={form.photoIds} bind:uploading />
		{#if !foreign}<label class="flex min-h-11 items-center gap-3"><input type="checkbox" class="check" bind:checked={form.private} /><span><span class="font-semibold">Privat</span> <span class="text-muted-foreground">nur für dich sichtbar</span></span></label>{/if}
	</section>
</SaveForm>
