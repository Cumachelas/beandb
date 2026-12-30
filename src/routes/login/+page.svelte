<script lang="ts">
	import { enhance } from '$app/forms';
	import Btn from '#lib/components/Btn.svelte';
	import Mug from '#lib/components/Mug.svelte';

	let { data, form } = $props();
</script>

<svelte:head><title>{data.setup ? 'Einrichten' : 'Anmelden'}</title></svelte:head>
<div class="mx-auto grid max-w-sm gap-7 pt-[12vh]">
	<div>
		<Mug size={104} />
		<h1 class="mt-4 text-[2.75rem]!">{data.setup ? 'Willkommen' : 'Hallo!'}</h1>
		{#if data.setup}<p class="mt-3 text-lg">Noch ist niemand hier. Leg dein Konto an, danach kannst du weitere Nutzer einladen.</p>{/if}
	</div>
	<form method="POST" class="grid gap-4" {@attach enhance()}>
		<div><label class="label" for="name">Name</label><input id="name" name="name" class="field" required maxlength="40" autocomplete="username" autocapitalize="none" value={form?.name ?? ''} /></div>
		<div><label class="label" for="password">Passwort</label><input id="password" name="password" type="password" class="field" required minlength={data.setup ? 8 : undefined} autocomplete={data.setup ? 'new-password' : 'current-password'} />{#if data.setup}<p class="hint mt-1.5">Mindestens 8 Zeichen.</p>{/if}</div>
		{#if form?.error}<p role="alert" class="font-semibold text-cherry">{form.error}</p>{/if}
		<Btn type="submit" variant="default" size="lg" class="mt-1">{data.setup ? 'Konto anlegen' : 'Anmelden'}</Btn>
	</form>
</div>
