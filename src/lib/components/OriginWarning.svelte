<!-- Passt ORIGIN nicht zur Adresse im Browser, lehnt der Server jedes Formular ab. Hier steht, was einzutragen ist. -->
<script lang="ts">
	import { onMount } from 'svelte';

	let { origin }: { origin: string } = $props();
	let actual = $state('');
	onMount(() => (actual = location.origin));
</script>

{#if actual && actual !== origin}
	<div role="alert" class="panel grid gap-2 bg-destructive! p-4 text-destructive-foreground">
		<p class="text-lg font-extrabold">Die Adresse stimmt noch nicht</p>
		<p>Der Server erwartet <strong class="break-all">{origin}</strong>. So kannst du nichts speichern. Trag das in die Konfiguration ein und starte neu:</p>
		<code class="font-bold break-all">ORIGIN={actual}</code>
	</div>
{/if}
