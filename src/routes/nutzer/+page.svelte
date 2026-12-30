<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import ActionForm from '#lib/components/ActionForm.svelte';
	import Btn from '#lib/components/Btn.svelte';
	import Drawer from '#lib/components/Drawer.svelte';
	import Header from '#lib/components/Header.svelte';
	import Person from '#lib/components/Person.svelte';
	import { ago } from '#lib/format.ts';

	let { data } = $props();
	let adding = $state(false);
	let openId = $state<number | null>(null);
	const picked = $derived(data.users.find((u) => u.id === openId));
	const me = $derived(data.user!.id);
</script>

<Header title="Nutzer"><Btn variant="secondary" onclick={() => (adding = true)}><Plus size={20} strokeWidth={3} /> Neu</Btn></Header>
<ul class="panel rows overflow-hidden">
	{#each data.users as u (u.id)}
		<li><button type="button" class="flex w-full items-center gap-3 p-3 text-left active:bg-muted" onclick={() => (openId = u.id)}>
			<Person name={u.name} color={u.color} size={48} />
			<span class="min-w-0 flex-1"><span class="block truncate font-extrabold "><span class="capitalize">{u.name}</span>{u.id === me ? ' (du)' : ''}</span><span class="block truncate text-sm text-muted-foreground">{[u.isAdmin ? 'Verwalter' : '', `${u.brews} ${u.brews === 1 ? 'Brühung' : 'Brühungen'}`, u.lastSeen ? `zuletzt ${ago(u.lastSeen)}` : 'noch nie da'].filter(Boolean).join(', ')}</span></span>
			<span class="font-bold text-leaf">Öffnen</span>
		</button></li>
	{/each}
</ul>
<p class="hint mt-4">Kaffees, Hersteller, Rezepte und Tassen teilen sich alle. Brühungen können alle sehen und bearbeiten, ausser sie sind privat.</p>

<Drawer bind:open={adding} title="Neuer Nutzer">
	<ActionForm action="?/anlegen" done="Nutzer angelegt" reset ondone={() => (adding = false)}>
		{#snippet children(busy)}
			<div><label class="label" for="name">Name</label><input id="name" name="name" class="field" required maxlength="40" autocomplete="off" autocapitalize="none" /></div>
			<div><label class="label" for="passwort">Startpasswort</label><input id="passwort" name="passwort" type="text" class="field" required minlength="8" maxlength="200" autocomplete="new-password" autocapitalize="none" spellcheck="false" /><p class="hint mt-1.5">Mindestens 8 Zeichen. Die Person kann es unter Konto selbst ändern.</p></div>
			<label class="flex min-h-11 items-center gap-3 font-semibold"><input type="checkbox" name="verwalter" class="check" /> Darf Nutzer verwalten</label>
			<Btn type="submit" variant="default" size="lg" disabled={busy}>Anlegen</Btn>
		{/snippet}
	</ActionForm>
</Drawer>

<Drawer bind:open={() => !!picked, (v) => { if (!v) openId = null; }} title={picked?.name ?? ''}>
	{#if picked}
		<div class="grid gap-7">
			<ActionForm action="?/passwort" done="Neues Passwort gesetzt" reset ondone={() => (openId = null)}>
				{#snippet children(busy)}
					<input type="hidden" name="id" value={picked.id} />
					<div><label class="label" for="reset">Neues Passwort setzen</label><input id="reset" name="passwort" type="text" class="field" required minlength="8" maxlength="200" autocomplete="new-password" autocapitalize="none" spellcheck="false" /><p class="hint mt-1.5">Alle Geräte dieser Person werden abgemeldet.</p></div>
					<Btn type="submit" disabled={busy}>Passwort setzen</Btn>
				{/snippet}
			</ActionForm>
			<ActionForm action="?/rolle" done="Rolle geändert">
				{#snippet children(busy)}<input type="hidden" name="id" value={picked.id} /><input type="hidden" name="verwalter" value={picked.isAdmin ? '0' : '1'} /><Btn type="submit" disabled={busy}>{picked.isAdmin ? 'Darf keine Nutzer mehr verwalten' : 'Darf Nutzer verwalten'}</Btn>{/snippet}
			</ActionForm>
			{#if picked.id !== me}
				<ActionForm action="?/loeschen" done="Nutzer gelöscht" class="grid gap-3 border-t-2 border-border pt-5" ondone={() => (openId = null)}>
					{#snippet children(busy)}
						<input type="hidden" name="id" value={picked.id} />
						<div><label class="label" for="sicher">Löschen: zur Sicherheit „{picked.name}“ eintippen</label><input id="sicher" name="name" class="field" required autocomplete="off" autocapitalize="none" /><p class="hint mt-1.5">Löscht das Konto und {picked.brews} {picked.brews === 1 ? 'Brühung' : 'Brühungen'} endgültig. Kaffees und Rezepte bleiben.</p></div>
						<Btn type="submit" variant="destructive" disabled={busy}>Endgültig löschen</Btn>
					{/snippet}
				</ActionForm>
			{/if}
		</div>
	{/if}
</Drawer>
