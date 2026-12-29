<script lang="ts">
	import { onMount, untrack } from 'svelte';
	import { METHODS, type BrewValues, type MethodId } from '#lib/methods.ts';
	import { randomId } from '#lib/format.ts';
	import PhotoPicker from './PhotoPicker.svelte';
	import RatingInput from './RatingInput.svelte';
	import SaveForm from './SaveForm.svelte';
	import Timer, { type TimerState } from './Timer.svelte';
	import ValueFields from './ValueFields.svelte';

	interface Initial {
		values: BrewValues; roastDate: string | null; rating: number | null; notes: string | null; photoIds: string[]; brewedAt: number | null;
	}
	interface Props {
		method: MethodId;
		productId: number;
		recipeId?: number | null;
		initial: Initial;
		target?: { time: number | null; laps: Record<string, number> };
		grinders: { id: number; name: string }[];
		/** Nur neue Brühungen haben Timer und Entwurf */
		draftKey?: string;
	}
	let { method, productId, recipeId = null, initial, target, grinders, draftKey }: Props = $props();

	const fresh = () => ({
		...(JSON.parse(JSON.stringify(initial)) as Initial),
		newGrinder: '',
		clientKey: '',
		timer: { startedAt: null, elapsed: 0 } as TimerState
	});
	let form = $state(untrack(fresh));
	let uploading = $state(0);
	let restored = $state(false);
	let ready = $state(false);
	let saved = false;
	let baseline = '';

	const laps = $derived(METHODS[method].fields.flatMap((f) =>
		f.type === 'time' && f.lap ? [{ key: f.key, label: f.lap, value: form.values.params[f.key] as number | undefined }] : []));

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

<SaveForm {payload} busy={uploading > 0} onsaved={clearDraft} label={draftKey ? 'Brühung speichern' : 'Speichern'}>
	{#if restored}
		<div class="flex items-center justify-between gap-3 rounded-xl bg-leaf-soft py-1 pr-1 pl-4 text-leaf">
			<span>Entwurf wiederhergestellt.</span>
			<button type="button" class="btn btn-quiet" onclick={discard}>Verwerfen</button>
		</div>
	{/if}

	{#if draftKey}
		<Timer bind:timer={form.timer} steps={form.values.steps} {laps}
			onstop={(s) => (form.values.time = s)}
			onlap={(key, s) => (form.values.params[key] = s)}
			onreset={() => {
				form.values.time = null;
				for (const l of laps) delete form.values.params[l.key];
			}} />
	{/if}

	<ValueFields {method} bind:values={form.values} bind:newGrinder={form.newGrinder} {grinders} {target} />

	<section class="grid gap-4">
		<h2>Ergebnis</h2>
		<RatingInput bind:value={form.rating} />
		<div>
			<label class="label" for="notiz">Notiz</label>
			<textarea id="notiz" class="field" rows="3" maxlength="2000" placeholder="Wie hat er geschmeckt?" value={form.notes ?? ''} oninput={(e) => (form.notes = e.currentTarget.value || null)}></textarea>
		</div>
		<div>
			<label class="label" for="roestdatum">Röstdatum der Packung</label>
			<input id="roestdatum" type="date" class="field" value={form.roastDate ?? ''} onchange={(e) => (form.roastDate = e.currentTarget.value || null)} />
		</div>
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
