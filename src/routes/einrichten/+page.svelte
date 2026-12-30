<script lang="ts">
	import Check from '@lucide/svelte/icons/check';
	import { untrack } from 'svelte';
	import { enhance } from '$app/forms';
	import ActionForm from '#lib/components/ActionForm.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import MethodBadge from '#lib/components/MethodBadge.svelte';
	import Mug from '#lib/components/Mug.svelte';
	import OriginWarning from '#lib/components/OriginWarning.svelte';
	import Person from '#lib/components/Person.svelte';
	import ThemePicker from '#lib/components/ThemePicker.svelte';
	import { METHOD_LIST, type MethodId } from '#lib/methods.ts';
	import { DEFAULT_SETTINGS, type Theme } from '#lib/settings.ts';

	let { data } = $props();
	let at = $state(0);
	let theme = $state<Theme>(DEFAULT_SETTINGS.theme);
	let methods = $state<MethodId[]>(untrack(() => [...DEFAULT_SETTINGS.methods]));
	let grinder = $state('');
	let error = $state('');
	let busy = $state(false);

	// Eingeladene haben schon ein Konto und laden selbst niemanden ein
	const steps = $derived(data.user && !data.user.isAdmin ? (['aussehen', 'methoden'] as const) : (['konto', 'aussehen', 'methoden', 'personen'] as const));
	// Nach dem Anlegen des Kontos und beim erneuten Öffnen geht es hinter dem Konto weiter
	const first = $derived(data.user?.isAdmin ? 1 : 0);
	const index = $derived(Math.max(at, first));
	const step = $derived(steps[index]!);
	const last = $derived(index === steps.length - 1);

	let heading = $state<HTMLElement>();
	let shown = untrack(() => index);
	$effect(() => {
		if (index === shown) return;
		shown = index;
		// Neue Seite, neuer Anfang, auch für Vorleseprogramme
		scrollTo(0, 0);
		heading?.focus({ preventScroll: true });
	});

	const titles = { konto: 'Willkommen', aussehen: 'Wie soll es aussehen?', methoden: 'Wie brühst du?', personen: 'Wer brüht mit?' };
	const texts = {
		konto: 'Noch ist niemand hier. Leg dein Konto an, der Rest ist in einer Minute erledigt.',
		aussehen: 'Gilt nur für dich.',
		methoden: 'Nur diese stehen beim Brühen zur Wahl.',
		personen: 'Kaffees und Rezepte teilt ihr euch. Du kannst auch später jemanden anlegen.'
	};

	function pickTheme(t: Theme) {
		theme = t;
		window.beandbTheme(t);
	}
	const toggle = (id: MethodId) => (methods = methods.includes(id) ? methods.filter((m) => m !== id) : [...methods, id]);
</script>

<svelte:head><title>Einrichten</title></svelte:head>
<div class="mx-auto grid max-w-md gap-7 pt-[6vh] pb-10">
	<div class="flex gap-2" role="img" aria-label="Schritt {index + 1} von {steps.length}">
		{#each steps as s, i (s)}<span class="h-3 flex-1 rounded-full border-2 border-foreground {i <= index ? 'bg-secondary' : 'bg-card'}"></span>{/each}
	</div>
	<OriginWarning origin={data.origin} />
	<div>
		{#if index === 0}<Mug size={96} />{/if}
		<h1 class="mt-3 text-[2.25rem]! outline-none" tabindex="-1" bind:this={heading}>{titles[step]}</h1>
		<p class="mt-2 text-lg text-muted-foreground">{texts[step]}</p>
	</div>

	{#if step === 'konto'}
		<ActionForm action="?/konto">
			{#snippet children(busy)}
				<div><label class="label" for="name">Name</label><input id="name" name="name" class="field" required maxlength="40" autocomplete="username" autocapitalize="none" /></div>
				<div><label class="label" for="passwort">Passwort</label><input id="passwort" name="passwort" type="password" class="field" required minlength="8" maxlength="200" autocomplete="new-password" /><p class="hint mt-1.5">Mindestens 8 Zeichen.</p></div>
				<Btn type="submit" variant="default" size="lg" class="mt-1" disabled={busy}>Konto anlegen</Btn>
			{/snippet}
		</ActionForm>
	{:else if step === 'aussehen'}
		<ThemePicker value={theme} onpick={pickTheme} />
	{:else if step === 'methoden'}
		<div class="grid grid-cols-2 gap-2" role="group" aria-label="Zubereitungsarten">
			{#each METHOD_LIST as m (m.id)}
				<button type="button" class="chip relative min-h-26 flex-col px-2 py-3" aria-pressed={methods.includes(m.id)} onclick={() => toggle(m.id)}>
					<MethodBadge method={m.id} size={44} />{m.name}
					{#if methods.includes(m.id)}<Check size={20} strokeWidth={3.5} class="absolute top-2 right-2" />{/if}
				</button>
			{/each}
		</div>
		{#if !data.hasGrinder}
			<div><label class="label" for="muehle">Deine Mühle</label><input id="muehle" class="field" bind:value={grinder} maxlength="80" autocomplete="off" placeholder="z. B. Comandante C40" /><p class="hint mt-1.5">Freiwillig. Damit bleibt dir pro Kaffee der Mahlgrad gemerkt.</p></div>
		{/if}
	{:else}
		{#if data.people.length}
			<ul class="panel rows">{#each data.people as p (p.id)}<li class="flex items-center gap-3 p-3"><Person name={p.name} color={p.color} size={42} /><span class="font-extrabold capitalize">{p.name}</span></li>{/each}</ul>
		{/if}
		<ActionForm action="?/person" done="Angelegt" reset class="panel grid gap-4 p-4">
			{#snippet children(busy)}
				<div><label class="label" for="person">Name</label><input id="person" name="name" class="field" required maxlength="40" autocomplete="off" autocapitalize="none" /></div>
				<div><label class="label" for="start">Startpasswort</label><input id="start" name="passwort" class="field" required minlength="8" maxlength="200" autocomplete="off" autocapitalize="none" spellcheck="false" /><p class="hint mt-1.5">Mindestens 8 Zeichen. Gib beides weiter, ändern lässt es sich unter „Konto“.</p></div>
				<Btn type="submit" disabled={busy}>Person anlegen</Btn>
			{/snippet}
		</ActionForm>
	{/if}

	{#if step !== 'konto'}
		<form method="POST" action="?/fertig" class="grid gap-3" {@attach enhance(({ formData }) => {
			formData.set('payload', JSON.stringify({ settings: { theme, methods: $state.snapshot(methods) }, grinder }));
			busy = true;
			error = '';
			return async ({ result, update }) => {
				if (result.type === 'failure') error = String(result.data?.error ?? 'Das hat nicht geklappt.');
				else if (result.type === 'error') error = 'Keine Verbindung zum Server.';
				else await update();
				busy = false;
			};
		})}>
			{#if error}<p role="alert" class="font-semibold text-cherry">{error}</p>{/if}
			<div class="flex gap-3">
				{#if index > first}<Btn size="lg" onclick={() => (at = index - 1)}>Zurück</Btn>{/if}
				{#if last}<Btn type="submit" variant="default" size="lg" class="flex-1" disabled={busy || !methods.length}>{busy ? 'Speichert …' : 'Los geht’s'}</Btn>
				{:else}<Btn variant="default" size="lg" class="flex-1" disabled={!methods.length} onclick={() => (at = index + 1)}>Weiter</Btn>{/if}
			</div>
			{#if !methods.length}<p class="hint">Wähle mindestens eine Zubereitungsart.</p>{/if}
		</form>
	{/if}
</div>
