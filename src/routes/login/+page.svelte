<script lang="ts">
	import { enhance } from '$app/forms';

	let { data, form } = $props();
</script>

<main class="mx-auto grid max-w-sm gap-6 pt-[18vh]">
	<h1 class="text-5xl font-extrabold">bean<span class="text-cherry">db</span></h1>
	{#if data.noUsers}
		<div class="rounded-xl bg-leaf-soft p-4 text-leaf">
			Es gibt noch keinen Nutzer. Lege auf dem Server einen an:
			<code class="mt-2 block font-mono text-sm break-all">beandb user add deinname</code>
		</div>
	{/if}
	<form method="POST" class="grid gap-4" {@attach enhance()}>
		<div>
			<label class="label" for="name">Name</label>
			<input id="name" name="name" class="field" required autocomplete="username" autocapitalize="none" value={form?.name ?? ''} />
		</div>
		<div>
			<label class="label" for="password">Passwort</label>
			<input id="password" name="password" type="password" class="field" required autocomplete="current-password" />
		</div>
		{#if form?.error}<p role="alert" class="font-medium text-cherry">{form.error}</p>{/if}
		<button class="btn btn-primary">Anmelden</button>
	</form>
</main>
