<!-- beandb als richtige App installieren. Der eigene Knopf umgeht „Verknüpfung erstellen“ im Chrome-Menü, das nur einen Tab öffnet. -->
<script lang="ts">
	import Download from '@lucide/svelte/icons/download';
	import { onMount } from 'svelte';
	import { notify } from '#lib/notify.svelte.ts';
	import Btn from './Btn.svelte';

	let inTab = $state(false);
	let ready = $state(false);
	let device = $state<'android' | 'ios' | null>(null);

	onMount(() => {
		inTab = !matchMedia('(display-mode: standalone)').matches && !(navigator as { standalone?: boolean }).standalone;
		device = /android/i.test(navigator.userAgent) ? 'android' : /iphone|ipad/i.test(navigator.userAgent) ? 'ios' : null;
		// Das Angebot fängt app.html ab, es kann vor diesem Bauteil da sein
		const sync = () => (ready = !!window.beandbInstall);
		const done = () => (inTab = false);
		sync();
		addEventListener('beandb:install', sync);
		addEventListener('appinstalled', done);
		return () => {
			removeEventListener('beandb:install', sync);
			removeEventListener('appinstalled', done);
		};
	});

	async function install() {
		const offer = window.beandbInstall;
		if (!offer) return;
		// Chrome erlaubt jedes Angebot nur einmal
		window.beandbInstall = null;
		ready = false;
		await offer.prompt();
		if ((await offer.userChoice).outcome === 'accepted') notify.ok('Wird installiert');
	}
</script>

{#if inTab && (ready || device)}
	<section class="panel grid gap-3 p-4">
		<h2>Als App installieren</h2>
		{#if ready}
			<p>Eigenes Symbol, ganzer Bildschirm, kein Browser-Tab.</p>
			<Btn variant="default" onclick={install}><Download size={20} strokeWidth={2.75} /> Installieren</Btn>
		{:else if device === 'ios'}
			<p>In Safari auf „Teilen“ tippen, dann „Zum Home-Bildschirm“.</p>
		{:else}
			<p>Schon installiert? Dann öffne beandb über die App-Übersicht statt im Browser.</p>
			<p>Sonst in Chrome im Menü ⋮ „Zum Startbildschirm hinzufügen“ und dort <strong>„Installieren“</strong> wählen. „Verknüpfung erstellen“ öffnet nur einen Tab.</p>
		{/if}
		{#if device === 'android'}<p class="hint">Ein altes beandb-Symbol vorher vom Startbildschirm löschen, deine Daten bleiben.</p>{/if}
	</section>
{/if}
