<script lang="ts">
	import '../app.css';
	import { Sheet } from '@neobr/svelte/sheet';
	import { Toaster } from '@neobr/svelte/toast';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Coffee from '@lucide/svelte/icons/coffee';
	import House from '@lucide/svelte/icons/house';
	import Menu from '@lucide/svelte/icons/menu';
	import Plus from '@lucide/svelte/icons/plus';
	import { afterNavigate } from '$app/navigation';
	import { page } from '$app/state';
	import Bean from '#lib/components/Bean.svelte';
	import MainMenu from '#lib/components/Menu.svelte';

	let { data, children } = $props();
	let open = $state(false);
	afterNavigate(() => (open = false));

	const items = [
		{ href: '/', label: 'Start', icon: House, match: /^\/$/ },
		{ href: '/produkte', label: 'Kaffees', icon: Coffee, match: /^\/produkte/ },
		{ href: '/bruehen', label: 'Brühen', icon: Plus, match: /^$/ },
		{ href: '/rezepte', label: 'Rezepte', icon: BookOpen, match: /^\/rezepte/ }
	];
	const path = $derived(page.url.pathname);
	const elsewhere = $derived(!items.some((i) => i.match.test(path)));
	// Auf Formularseiten sitzt unten der Speichern-Knopf
	const focus = $derived(/\/(neu|bearbeiten)$|^\/bruehen$/.test(path));
	const alert = $derived(data.due > 0 || data.backupBad);
</script>

<svelte:head><title>beandb</title></svelte:head>

{#if data.user}
	<nav aria-label="Hauptmenü" class="fixed inset-y-0 right-0 hidden w-64 flex-col overflow-y-auto border-l-2 border-foreground bg-card p-4 lg:flex">
		<a href="/" class="mb-4 flex items-center gap-2 px-2 text-primary"><Bean size={30} /><span class="display text-2xl text-foreground">beandb</span></a>
		<a href="/bruehen" class="lift mb-4 flex min-h-13 shrink-0 items-center justify-center gap-2 rounded-brutalist border-2 border-foreground bg-primary text-lg font-extrabold text-primary-foreground"><Plus size={22} strokeWidth={3} /> Brühen</a>
		<MainMenu user={data.user} due={data.due} backupBad={data.backupBad} />
	</nav>
{/if}

<div class={data.user ? 'lg:pr-64' : ''}>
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
			<li>
				<button type="button" aria-haspopup="dialog" aria-expanded={open} onclick={() => (open = true)} class="flex min-h-17 w-full flex-col items-center justify-center gap-1 text-[0.8125rem] font-bold {elsewhere ? '' : 'text-muted-foreground'}">
					<span class="relative grid h-7 w-12 place-items-center rounded-full {elsewhere ? 'bg-secondary text-secondary-foreground' : ''}"><Menu size={20} strokeWidth={2.5} />{#if alert}<span class="absolute top-0 right-1.5 size-3 rounded-full border-2 border-foreground bg-primary"></span>{/if}</span>
					Menü{#if alert}<span class="sr-only">, etwas ist fällig</span>{/if}
				</button>
			</li>
		</ul>
	</nav>
	<Sheet bind:open side="right" title="Menü" class="w-[min(20rem,86vw)] overflow-y-auto p-4 pb-[max(1.25rem,env(safe-area-inset-bottom))] shadow-none [&_h2]:font-extrabold [&_h2]:normal-case [&>div:first-child>button]:grid [&>div:first-child>button]:size-11 [&>div:first-child>button]:place-items-center">
		<nav aria-label="Hauptmenü"><MainMenu user={data.user} due={data.due} backupBad={data.backupBad} onpick={() => (open = false)} /></nav>
	</Sheet>
{/if}

<!-- NeoBr zeigt Meldungen unten rechts, dort liegt hier die Navigation. Als kleine Marke oben, die keinen Tipp abfängt -->
<div role="status" class="[&>div]:top-[max(0.75rem,env(safe-area-inset-top))]! [&>div]:right-0! [&>div]:bottom-auto! [&>div]:mx-auto [&>div]:max-w-full! [&>div]:items-center [&>div]:p-0! [&_.group]:pointer-events-none! [&_.group]:w-auto [&_.group]:max-w-[calc(100vw-2rem)] [&_.group]:px-4 [&_.group]:py-2.5 [&_.text-xs]:text-base [&_.text-xs]:font-bold [&_.text-xs]:opacity-100 [&_button]:hidden">
	<Toaster />
</div>
