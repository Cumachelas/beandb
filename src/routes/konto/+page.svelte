<script lang="ts">
	import { enhance } from '$app/forms';
	import Header from '#lib/components/Header.svelte';

	let { data, form } = $props();
</script>

<main class="grid gap-8">
	<Header title="Konto" back="/mehr" sub={data.user?.name} />
	<form method="POST" action="?/passwort" class="grid gap-4" {@attach enhance()}>
		<h2>Passwort ändern</h2>
		<input type="text" name="username" autocomplete="username" value={data.user?.name} hidden readonly />
		<div>
			<label class="label" for="alt">Aktuelles Passwort</label>
			<input id="alt" name="alt" type="password" class="field" required autocomplete="current-password" />
		</div>
		<div>
			<label class="label" for="neu">Neues Passwort (mindestens 8 Zeichen)</label>
			<input id="neu" name="neu" type="password" class="field" required minlength="8" autocomplete="new-password" />
		</div>
		{#if form && 'error' in form}<p role="alert" class="text-cherry">{form.error}</p>{/if}
		{#if form && 'done' in form}<p role="status" class="text-leaf">Passwort geändert. Andere Geräte sind abgemeldet.</p>{/if}
		<button class="btn">Passwort ändern</button>
	</form>
	<form method="POST" action="?/abmelden" {@attach enhance()}><button class="btn btn-quiet">Abmelden</button></form>
</main>
