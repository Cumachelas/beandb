<script lang="ts">
	import ChevronDown from '@lucide/svelte/icons/chevron-down';
	import Plus from '@lucide/svelte/icons/plus';
	import { onMount, untrack } from 'svelte';
	import { BALANCE, STRENGTH, TASTE, type TasteScores } from '#lib/advice.ts';
	import { ALL_FLAVORS, FLAVORS } from '#lib/coffee.ts';
	import { METHODS, type BrewValues, type MethodId } from '#lib/methods.ts';
	import { isoDate, num, randomId, time } from '#lib/format.ts';
	import type { Bag, Brewer, Grinder } from '#lib/server/repo.ts';
	import type { Settings } from '#lib/settings.ts';
	import BagFields, { emptyBag, type BagDraft } from './BagFields.svelte';
	import FieldGrid from './FieldGrid.svelte';
	import PhotoPicker from './PhotoPicker.svelte';
	import RatingInput from './RatingInput.svelte';
	import SaveForm from './SaveForm.svelte';
	import ScaleInput from './ScaleInput.svelte';
	import StepsEditor from './StepsEditor.svelte';
	import Stepper from './Stepper.svelte';
	import TagInput from './TagInput.svelte';
	import Timer, { type TimerState } from './Timer.svelte';
	import ValueFields from './ValueFields.svelte';

	interface Initial {
		values: BrewValues; bagId: number | null; rating: number | null; balance: number | null; strength: number | null; uneven: boolean; taste: TasteScores;
		flavors: string[]; notes: string | null; photoIds: string[]; brewedAt: number | null;
	}
	interface Props {
		method: MethodId; productId: number; recipeId?: number | null; initial: Initial; target?: { time: number | null; laps: Record<string, number> };
		grinders: Grinder[]; brewers: Brewer[]; bags: Bag[];
		/** Aromen laut Hersteller, als Vorschlag */
		labelFlavors: string[];
		settings: Settings;
		/** Namen eigener Wassermischungen */
		waters?: string[];
		/** Nur neue Brühungen haben Timer und Entwurf */
		draftKey?: string;
	}
	let { method, productId, recipeId = null, initial, target, grinders, brewers, bags, labelFlavors, settings, waters = [], draftKey }: Props = $props();

	const m = $derived(METHODS[method]);
	const fresh = () => ({
		...(JSON.parse(JSON.stringify(initial)) as Initial),
		newGrinder: '', newBrewer: '', newBag: null as BagDraft | null, clientKey: '',
		timer: { startedAt: null, elapsed: 0 } as TimerState
	});
	let form = $state(untrack(fresh));
	let uploading = $state(0);
	let restored = $state(false);
	let ready = $state(false);
	let saved = false;
	let baseline = '';

	const laps = $derived(m.fields.flatMap((f) =>
		f.type === 'time' && f.lap ? [{ key: f.key, label: f.lap, value: form.values.params[f.key] as number | undefined }] : []));
	const afterFields = $derived(m.fields.filter((f) => f.after));
	const openBags = $derived(bags.filter((b) => !b.finishedAt || b.id === initial.bagId));
	const bagText = (b: Bag) => [b.roastDate ? `Röstung ${isoDate(b.roastDate)}` : 'Ohne Röstdatum', b.weight ? `noch ${num(Math.max(0, Math.round(b.weight - b.used)))} g` : ''].filter(Boolean).join(', ');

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
			<button type="button" class="min-h-11 px-3 font-bold text-cherry" onclick={discard}>Verwerfen</button>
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
					<button type="button" class="mt-2 min-h-11 font-semibold text-leaf underline decoration-2 underline-offset-4" onclick={() => (form.newBag = null)}>Doch keine neue Packung</button>
				</div>
			{:else}
				<div class="flex flex-wrap gap-2" role="group" aria-labelledby="packung">
					{#each openBags as b (b.id)}
						<button type="button" class="chip" aria-pressed={form.bagId === b.id} onclick={() => (form.bagId = form.bagId === b.id ? null : b.id)}>{bagText(b)}</button>
					{/each}
					<button type="button" class="chip border-dashed" onclick={() => (form.newBag = emptyBag())}><Plus size={18} strokeWidth={3} />{openBags.length ? 'Neue' : 'Röstdatum erfassen'}</button>
				</div>
			{/if}
		</div>
	</section>

	<section class="grid gap-4">
		{@render heading(2, 'Brühen')}
		{#if draftKey}
			<Timer bind:timer={form.timer} steps={form.values.steps} {laps} target={target?.time ?? null} sound={settings.sound} vibrate={settings.vibrate}
				onstop={(s) => (form.values.time = s)}
				onlap={(key, s) => (form.values.params[key] = s)}
				onreset={() => {
					form.values.time = null;
					for (const l of laps) delete form.values.params[l.key];
				}} />
		{/if}
		<div class="grid grid-cols-2 gap-3">
			<Stepper big kind="time" label={m.timeLabel} start={target?.time ?? m.start.time} max={7200} bind:value={form.values.time} />
			{#if m.ratioBy === 'water'}<Stepper big label="Yield" unit="g" step={1} start={m.start.yield} min={0.1} max={5000} bind:value={form.values.yield} />{/if}
		</div>
		<p class="hint -mt-1">{m.timeLabel}: {m.timeHint}.{#if target?.time != null}{' '}Letztes Ziel <span class="figures font-bold text-foreground">{time(target.time)}</span>.{/if}</p>
		{#if m.steps}
			<details class="group">
				<summary class="flex min-h-11 items-center gap-2 font-semibold text-leaf">
					<ChevronDown size={20} strokeWidth={3} class="transition-transform group-open:rotate-180" /> Aufgüsse planen{form.values.steps.length ? ` (${form.values.steps.length})` : ''}
				</summary>
				<div class="pt-3"><StepsEditor bind:values={form.values} valve={m.valve} /></div>
			</details>
		{/if}
	</section>

	<section class="grid gap-5">
		{@render heading(3, 'Schmecken')}
		<RatingInput bind:value={form.rating} />
		<div class="grid gap-2">
			<ScaleInput label="Balance" names={BALANCE} ends={['sauer', 'bitter']} bind:value={() => form.balance, (v) => { form.balance = v; if (v != null) form.uneven = false; }} />
			<button type="button" class="chip justify-self-start" aria-pressed={form.uneven} onclick={() => { form.uneven = !form.uneven; if (form.uneven) form.balance = null; }}>Sauer und bitter zugleich</button>
		</div>
		<ScaleInput label="Stärke" names={STRENGTH} ends={['wässrig', 'zu stark']} bind:value={form.strength} />
		<div>
			<label class="label" for="notiz">Notiz</label>
			<textarea id="notiz" class="field" rows="3" maxlength="2000" placeholder="Wie hat er geschmeckt?" value={form.notes ?? ''} oninput={(e) => (form.notes = e.currentTarget.value || null)}></textarea>
		</div>
		<details class="group" open={form.flavors.length > 0 || Object.keys(form.taste).length > 0}>
			<summary class="flex min-h-11 items-center gap-2 font-semibold text-leaf">
				<ChevronDown size={20} strokeWidth={3} class="transition-transform group-open:rotate-180" /> Genauer verkosten
			</summary>
			<div class="grid gap-5 pt-3">
				{#if labelFlavors.length}
					<div>
						<span class="label">Steht auf der Packung. Was davon schmeckst du?</span>
						<div class="flex flex-wrap gap-2">
							{#each labelFlavors as f (f)}
								<button type="button" class="chip" aria-pressed={form.flavors.includes(f)} onclick={() => (form.flavors = form.flavors.includes(f) ? form.flavors.filter((x) => x !== f) : [...form.flavors, f])}>{f}</button>
							{/each}
						</div>
					</div>
				{/if}
				<TagInput label="Aromen" options={ALL_FLAVORS} groups={FLAVORS} bind:value={form.flavors} />
				<div class="grid gap-3">
					{#each TASTE as t (t.key)}
						<fieldset class="flex items-center justify-between gap-3">
							<legend class="sr-only">{t.label}, 1 bis 5</legend>
							<span class="font-semibold" aria-hidden="true">{t.label}</span>
							<div class="flex overflow-hidden rounded-brutalist border-2 border-foreground">
								{#each [1, 2, 3, 4, 5] as n (n)}
									<button type="button" aria-label="{t.label} {n}" aria-pressed={form.taste[t.key] === n} class="figures h-11 w-10 border-foreground font-bold not-first:border-l-2 {n <= (form.taste[t.key] ?? 0) ? 'bg-secondary text-ink' : 'bg-card'}"
										onclick={() => { if (form.taste[t.key] === n) delete form.taste[t.key]; else form.taste[t.key] = n; }}>{n}</button>
								{/each}
							</div>
						</fieldset>
					{/each}
				</div>
			</div>
		</details>
		<FieldGrid fields={afterFields} bind:params={form.values.params} laps={target?.laps} />
		{#if form.brewedAt != null}
			<div>
				<label class="label" for="zeitpunkt">Gebrüht am</label>
				<input id="zeitpunkt" type="datetime-local" class="field" value={localTime(form.brewedAt)}
					onchange={(e) => { const t = new Date(e.currentTarget.value).getTime(); if (t) form.brewedAt = t; }} />
			</div>
		{/if}
		<PhotoPicker bind:ids={form.photoIds} bind:uploading />
	</section>
</SaveForm>
