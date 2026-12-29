<script lang="ts">
	import { page } from '$app/state';
	import Btn from '#lib/components/Btn.svelte';
	const missing = $derived(page.status === 404);
</script>

<svelte:head><title>{missing ? 'Nicht gefunden' : 'Fehler'} · beandb</title></svelte:head>
<div class="grid justify-items-start gap-4 pt-16">
	<p class="display text-8xl text-primary">{page.status}</p>
	<h1>{missing ? 'Hier ist nichts' : 'Das hat nicht geklappt'}</h1>
	<p class="text-muted-foreground">{missing ? 'Der Eintrag wurde gelöscht oder die Adresse stimmt nicht.' : page.status === 403 ? 'Dafür fehlt dir die Berechtigung.' : 'Prüfe die Verbindung und versuche es nochmal.'}</p>
	<Btn variant="default" href="/">Zum Start</Btn>
</div>
