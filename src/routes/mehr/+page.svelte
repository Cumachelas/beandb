<script lang="ts">
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import Header from '#lib/components/Header.svelte';

	let { data } = $props();
	const links = [['/bruehungen', 'Alle Brühungen'], ['/hersteller', 'Hersteller'], ['/muehlen', 'Mühlen'], ['/konto', 'Konto']];
</script>

<main>
	<Header title="Mehr" sub="Angemeldet als {data.user?.name}" />
	<nav class="panel rows" aria-label="Weitere Bereiche">
		{#each links as [href, label] (href)}
			<a {href} class="flex min-h-14 items-center justify-between px-4 font-semibold">{label}<ChevronRight size={20} class="text-muted" /></a>
		{/each}
	</nav>
</main>
