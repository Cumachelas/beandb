<script lang="ts">
	import { enhance } from '$app/forms';
	import Btn from '#lib/components/Btn.svelte';
	import Mug from '#lib/components/Mug.svelte';
	import OriginWarning from '#lib/components/OriginWarning.svelte';

	let { data, form } = $props();
</script>

<svelte:head><title>Anmelden</title></svelte:head>
<div class="mx-auto grid max-w-sm gap-7 pt-[12vh]">
	<div>
		<Mug size={104} />
		<h1 class="mt-4 text-[2.75rem]!">Hallo!</h1>
	</div>
	<OriginWarning origin={data.origin} />
	<form method="POST" class="grid gap-4" {@attach enhance()}>
		<div><label class="label" for="name">Name</label><input id="name" name="name" class="field" required maxlength="40" autocomplete="username" autocapitalize="none" value={form?.name ?? ''} /></div>
		<div><label class="label" for="password">Passwort</label><input id="password" name="password" type="password" class="field" required autocomplete="current-password" /></div>
		{#if form?.error}<p role="alert" class="font-semibold text-cherry">{form.error}</p>{/if}
		<Btn type="submit" variant="default" size="lg" class="mt-1">Anmelden</Btn>
	</form>
</div>
