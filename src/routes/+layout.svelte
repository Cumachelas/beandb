<script lang="ts">
	import '../app.css';
	import { Toaster } from '@neobr/svelte/toast';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import ChartColumn from '@lucide/svelte/icons/chart-column';
	import Coffee from '@lucide/svelte/icons/coffee';
	import History from '@lucide/svelte/icons/history';
	import House from '@lucide/svelte/icons/house';
	import Menu from '@lucide/svelte/icons/menu';
	import Plus from '@lucide/svelte/icons/plus';
	import Search from '@lucide/svelte/icons/search';
	import { page } from '$app/state';
	import Bean from '#lib/components/Bean.svelte';

	let { data, children } = $props();

	const items = [
		{ href: '/', label: 'Start', icon: House, match: /^\/$/ },
		{ href: '/produkte', label: 'Kaffees', icon: Coffee, match: /^\/produkte/ },
		{ href: '/bruehen', label: 'Brühen', icon: Plus, match: /^$/ },
		{ href: '/rezepte', label: 'Rezepte', icon: BookOpen, match: /^\/rezepte/ },
		{ href: '/mehr', label: 'Mehr', icon: Menu, match: /^\/(mehr|hersteller|geraete|pflege|wasser|verkostung|konto|nutzer|system|einstellungen|statistik|rueckblick|bruehungen|suche)/ }
	];
	// Am grossen Bildschirm ist Platz für alles
	const wide = [
		items[0]!, items[1]!, items[3]!,
		{ href: '/bruehungen', label: 'Brühungen', icon: History, match: /^\/bruehungen/ },
		{ href: '/statistik', label: 'Statistik', icon: ChartColumn, match: /^\/(statistik|rueckblick)/ },
		{ href: '/suche', label: 'Suche', icon: Search, match: /^\/suche/ },
		{ href: '/mehr', label: 'Mehr', icon: Menu, match: /^\/(mehr|hersteller|geraete|pflege|wasser|verkostung|konto|nutzer|system|einstellungen)/ }
	];
	const path = $derived(page.url.pathname);
	// Auf Formularseiten sitzt unten der Speichern-Knopf
	const focus = $derived(/\/(neu|bearbeiten)$|^\/bruehen$/.test(path));
</script>

<svelte:head><title>beandb</title></svelte:head>

{#if data.user}
	<nav aria-label="Hauptnavigation" class="fixed inset-y-0 left-0 hidden w-60 flex-col gap-1 border-r-2 border-foreground bg-card p-4 lg:flex">
		<a href="/" class="mb-5 flex items-center gap-2 px-2 text-primary"><Bean size={30} /><span class="display text-2xl text-foreground">beandb</span></a>
		{#each wide as item (item.href)}
			<a href={item.href} aria-current={item.match.test(path) ? 'page' : undefined} class="flex min-h-12 items-center gap-3 rounded-brutalist border-2 px-3 font-bold {item.match.test(path) ? 'border-foreground bg-secondary text-secondary-foreground' : 'border-transparent hover:bg-muted'}"><item.icon size={21} strokeWidth={2.5} />{item.label}</a>
		{/each}
		<a href="/bruehen" class="mt-4 flex min-h-13 items-center justify-center gap-2 rounded-brutalist border-2 border-foreground bg-primary text-lg font-extrabold text-primary-foreground lift"><Plus size={22} strokeWidth={3} /> Brühen</a>
	</nav>
{/if}

<div class={data.user ? 'lg:pl-60' : ''}>
	<main class="mx-auto min-h-dvh w-full max-w-2xl px-4 pt-[max(1rem,env(safe-area-inset-top))] lg:pt-8 {focus || !data.user ? '' : 'pb-32 lg:pb-12'}">
		{@render children()}
	</main>
</div>

{#if data.user && !focus}
	<nav aria-label="Navigation" class="fixed inset-x-0 bottom-0 z-20 border-t-2 border-foreground bg-card pb-[env(safe-area-inset-bottom)] lg:hidden">
		<ul class="mx-auto grid max-w-2xl grid-cols-5">
			{#each items as item (item.href)}
				{const active = $derived(item.match.test(path))}
				<li class="relative">
					{#if item.href === '/bruehen'}
						<a href={item.href} aria-label="Brühen" class="absolute -top-6 left-1/2 grid size-17 -translate-x-1/2 touch-manipulation place-items-center rounded-full border-2 border-foreground bg-primary text-primary-foreground shadow-brutalist active:translate-y-1 active:shadow-none"><Plus size={32} strokeWidth={3} /></a>
					{:else}
						<a href={item.href} aria-current={active ? 'page' : undefined} class="flex min-h-17 flex-col items-center justify-center gap-1 text-[0.8125rem] font-bold {active ? '' : 'text-muted-foreground'}">
							<span class="grid h-7 w-12 place-items-center rounded-full {active ? 'bg-secondary text-secondary-foreground' : ''}"><item.icon size={20} strokeWidth={2.5} /></span>
							{item.label}
						</a>
					{/if}
				</li>
			{/each}
		</ul>
	</nav>
{/if}

<!-- NeoBr zeigt Meldungen unten rechts, dort liegt hier die Navigation. Als kleine Marke oben, die keinen Tipp abfängt -->
<div role="status" class="[&>div]:top-[max(0.75rem,env(safe-area-inset-top))]! [&>div]:right-0! [&>div]:bottom-auto! [&>div]:mx-auto [&>div]:max-w-full! [&>div]:items-center [&>div]:p-0! [&_.group]:pointer-events-none! [&_.group]:w-auto [&_.group]:max-w-[calc(100vw-2rem)] [&_.group]:px-4 [&_.group]:py-2.5 [&_.text-xs]:text-base [&_.text-xs]:font-bold [&_.text-xs]:opacity-100 [&_button]:hidden">
	<Toaster />
</div>
