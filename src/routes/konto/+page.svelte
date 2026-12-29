<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import { untrack } from 'svelte';
	import ActionForm from '#lib/components/ActionForm.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import Header from '#lib/components/Header.svelte';
	import Person from '#lib/components/Person.svelte';
	import { ago } from '#lib/format.ts';
	import { AVATAR_COLORS } from '#lib/settings.ts';

	let { data } = $props();
	const user = $derived(data.user!);
	let name = $state(untrack(() => data.user!.name));
	let color = $state(untrack(() => data.user!.color ?? AVATAR_COLORS[0]!));
</script>

<Header title="Konto" back="/mehr" />
<div class="grid gap-10">
	<ActionForm action="?/profil" done="Profil gespeichert">
		{#snippet children(busy)}
			<div class="flex items-center gap-4">
				<Person name={name || '?'} {color} size={76} />
				<fieldset class="flex flex-1 flex-wrap gap-1"><legend class="label">Farbe</legend>
					{#each AVATAR_COLORS as c, i (c)}<label class="grid size-11 cursor-pointer place-items-center"><input type="radio" name="farbe" value={c} bind:group={color} class="peer sr-only" aria-label="Farbe {i + 1}" /><span class="size-8 rounded-full border-2 border-foreground peer-checked:ring-3 peer-checked:ring-ring peer-checked:ring-offset-2 peer-checked:ring-offset-background peer-focus-visible:outline-3" style="background: {c}"></span></label>{/each}
				</fieldset>
			</div>
			<div><label class="label" for="name">Name</label><input id="name" name="name" class="field" bind:value={name} required maxlength="40" autocomplete="username" autocapitalize="none" /><p class="hint mt-1.5">Damit meldest du dich auch an.</p></div>
			<Btn type="submit" disabled={busy}>Profil speichern</Btn>
		{/snippet}
	</ActionForm>

	<section class="grid gap-4"><h2>Passwort ändern</h2>
		<ActionForm action="?/passwort" done="Passwort geändert, andere Geräte sind abgemeldet" reset>
			{#snippet children(busy)}
				<input type="text" name="username" autocomplete="username" value={user.name} hidden readonly />
				<div><label class="label" for="alt">Aktuelles Passwort</label><input id="alt" name="alt" type="password" class="field" required autocomplete="current-password" /></div>
				<div><label class="label" for="neu">Neues Passwort</label><input id="neu" name="neu" type="password" class="field" required minlength="8" maxlength="200" autocomplete="new-password" /><p class="hint mt-1.5">Mindestens 8 Zeichen.</p></div>
				<Btn type="submit" disabled={busy}>Passwort ändern</Btn>
			{/snippet}
		</ActionForm>
	</section>

	<section class="grid gap-3"><h2>Angemeldete Geräte</h2>
		<ul class="panel rows">{#each data.sessions as s (s.key)}<li class="flex min-h-16 items-center justify-between gap-3 py-2 pr-2 pl-4"><span><span class="block font-bold">{s.device}</span><span class="text-sm text-muted-foreground">{s.current ? 'dieses Gerät' : s.lastSeen ? `zuletzt ${ago(s.lastSeen)}` : ''}</span></span>
			{#if !s.current}<ActionForm action="?/geraet" class="" done="Gerät abgemeldet">{#snippet children(busy)}<input type="hidden" name="key" value={s.key} /><Btn type="submit" size="sm" variant="ghost" disabled={busy}>Abmelden</Btn>{/snippet}</ActionForm>{/if}</li>{/each}</ul>
		{#if data.sessions.length > 2}<ActionForm action="?/andere" done="Alle anderen Geräte sind abgemeldet">{#snippet children(busy)}<Btn type="submit" disabled={busy}>Alle anderen abmelden</Btn>{/snippet}</ActionForm>{/if}
	</section>

	<section class="grid gap-3"><h2>Deine Daten</h2><p class="text-muted-foreground">Alle Brühungen als Tabelle für Excel, oder alles zusammen als JSON.</p>
		<div class="grid grid-cols-2 gap-3"><Btn href="/export/csv" data-sveltekit-reload><Download size={18} strokeWidth={2.75} /> CSV</Btn><Btn href="/export/json" data-sveltekit-reload><Download size={18} strokeWidth={2.75} /> JSON</Btn></div></section>

	<ActionForm action="?/abmelden">{#snippet children(busy)}<Btn type="submit" size="lg" disabled={busy}>Abmelden</Btn>{/snippet}</ActionForm>
</div>
