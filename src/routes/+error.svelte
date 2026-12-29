<script lang="ts">
	import { page } from '$app/state';
</script>

<div class="grid gap-4 pt-16">
	<h1>{page.status === 404 ? 'Hier ist nichts' : 'Das hat nicht geklappt'}</h1>
	<p class="text-muted">
		{page.status === 404 ? 'Der Eintrag wurde gelöscht oder die Adresse stimmt nicht.' : 'Prüfe die Verbindung und versuche es nochmal.'}
	</p>
	<div><a class="btn btn-primary" href="/">Zum Start</a></div>
</div>
