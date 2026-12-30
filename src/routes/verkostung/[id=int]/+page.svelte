<script lang="ts">
	import { onMount } from 'svelte';
	import ActionForm from '#lib/components/ActionForm.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import ConfirmButton from '#lib/components/ConfirmButton.svelte';
	import Header from '#lib/components/Header.svelte';
	import TagInput from '#lib/components/TagInput.svelte';
	import { ALL_FLAVORS, FLAVORS } from '#lib/coffee.ts';
	import { date } from '#lib/format.ts';
	import { SCORES } from '#lib/tasting.ts';

	let { data } = $props();
	const t = $derived(data.tasting);
	interface Draft { score: number | null; flavors: string[]; notes: string }
	let cups = $state<Record<string, Draft>>({});
	const key = $derived(`beandb:verkostung:${t.id}`);
	const cup = (code: string): Draft => cups[code] ?? { score: null, flavors: [], notes: '' };
	const change = (code: string, part: Partial<Draft>) => {
		cups[code] = { ...cup(code), ...part };
		try {
			localStorage.setItem(key, JSON.stringify(cups));
		} catch { /* Speicher voll oder gesperrt */ }
	};
	const open = $derived(t.cups.filter((c) => cup(c.code).score == null).length);

	onMount(() => {
		if (t.revealed) return;
		try {
			cups = JSON.parse(localStorage.getItem(key) ?? '{}');
		} catch { /* unlesbarer Zwischenstand */ }
	});
</script>

<Header title={t.revealed ? 'Aufgelöst' : data.pour ? 'Einschenken' : 'Verkosten'} back="/verkostung" sub={[t.name, date(t.createdAt)].filter(Boolean).join(', ')} />

{#if data.pour}
	<div class="grid gap-6">
		<p class="rounded-brutalist border-2 border-foreground bg-secondary p-4 font-semibold text-secondary-foreground shadow-brutalist">Nur für die Person, die einschenkt. Wer verkostet, schaut jetzt weg.</p>
		<ol class="panel rows">{#each t.cups as c (c.code)}<li class="flex items-center gap-4 p-4"><span class="display figures text-4xl">{c.code}</span><span class="font-extrabold">{c.coffee?.name}</span></li>{/each}</ol>
		<p>Schreib jede Nummer auf ein Stück Klebeband unter oder neben die Tasse. Brüh alle gleich, mit demselben Verhältnis und demselben Wasser.</p>
		<Btn variant="default" size="lg" href="/verkostung/{t.id}" data-sveltekit-replacestate>Fertig, Namen verstecken</Btn>
	</div>
{:else if t.revealed}
	<div class="grid gap-6">
		<ol class="grid gap-4">
			{#each t.cups as c (c.code)}
				{const place = $derived(t.cups.findIndex((x) => x.score === c.score) + 1)}
				<li class="panel p-4 {place === 1 ? 'bg-secondary! text-secondary-foreground' : ''}">
					<div class="flex items-center gap-4"><span class="display figures text-5xl">{place}</span><span class="min-w-0 flex-1"><span class="block text-lg leading-tight font-extrabold">{#if c.coffee?.id}<a href="/produkte/{c.coffee.id}" class="chip min-h-11 text-left whitespace-normal">{c.coffee.name}</a>{:else}{c.coffee?.name}{/if}</span><span class="text-sm">Tasse {c.code}, {c.score ? SCORES[c.score - 1]!.toLowerCase() : ''}</span></span><span class="figures text-2xl font-black">{c.score}<span class="text-base font-bold">/9</span></span></div>
					{#if c.flavors.length}<p class="mt-2 font-semibold">{c.flavors.join(', ')}</p>{/if}
					{#if c.notes}<p class="mt-1 whitespace-pre-line">{c.notes}</p>{/if}
				</li>
			{/each}
		</ol>
		<div><ConfirmButton variant="ghost" title="Verkostung löschen?" text="Noten und Notizen sind danach weg.">Löschen</ConfirmButton></div>
	</div>
{:else}
	<div class="grid gap-7">
		<p>Riechen, schlürfen, vergleichen, auch wenn sie abkühlen. Dann jeder Tasse eine Note geben, 5 ist neutral.</p>
		{#each t.cups as c (c.code)}
			{const d = $derived(cup(c.code))}
			<section class="panel grid gap-4 p-4">
				<h2 class="display figures text-4xl!">{c.code}</h2>
				<fieldset class="min-w-0">
					<legend class="label flex w-full justify-between gap-2"><span>Note</span><span class="font-medium text-muted-foreground">{d.score ? SCORES[d.score - 1] : ''}</span></legend>
					<div class="grid grid-cols-9 overflow-hidden rounded-brutalist border-2 border-foreground">
						{#each SCORES as label, i (label)}<button type="button" aria-label="Tasse {c.code}: {i + 1}, {label}" aria-pressed={d.score === i + 1} class="figures h-12 touch-manipulation border-foreground font-bold not-first:border-l-2 {d.score === i + 1 ? 'bg-primary text-primary-foreground' : ''}" onclick={() => change(c.code, { score: i + 1 })}>{i + 1}</button>{/each}
					</div>
				</fieldset>
				<TagInput label="Was schmeckst du?" options={ALL_FLAVORS} groups={FLAVORS} bind:value={() => d.flavors, (v) => change(c.code, { flavors: v })} />
				<div><label class="label" for="notiz-{c.code}">Notiz</label><input id="notiz-{c.code}" class="field" maxlength="500" autocomplete="off" value={d.notes} oninput={(e) => change(c.code, { notes: e.currentTarget.value })} /></div>
			</section>
		{/each}
		<ActionForm action="?/aufloesen" class="grid gap-3" ondone={() => localStorage.removeItem(key)}>
			{#snippet children(busy)}
				<input type="hidden" name="payload" value={JSON.stringify({ cups: t.cups.map((c) => ({ code: c.code, ...cup(c.code) })) })} />
				<Btn type="submit" variant="default" size="lg" disabled={busy || open > 0}>{open ? `Noch ${open} ohne Note` : 'Auflösen'}</Btn>
			{/snippet}
		</ActionForm>
		<div class="flex flex-wrap justify-between gap-3"><Btn size="sm" variant="ghost" href="/verkostung/{t.id}?einschenken">Zuordnung zeigen</Btn><ConfirmButton size="sm" variant="ghost" title="Verkostung löschen?" text="Noten und Notizen sind danach weg.">Löschen</ConfirmButton></div>
	</div>
{/if}
