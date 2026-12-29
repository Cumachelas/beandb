<script lang="ts">
	import '../app.css';
	import { page } from '$app/state';
	import BookOpen from '@lucide/svelte/icons/book-open';
	import Coffee from '@lucide/svelte/icons/coffee';
	import House from '@lucide/svelte/icons/house';
	import Menu from '@lucide/svelte/icons/menu';
	import Plus from '@lucide/svelte/icons/plus';

	let { data, children } = $props();

	const items = [
		{ href: '/', label: 'Start', icon: House, match: /^\/$|^\/bruehungen/ },
		{ href: '/produkte', label: 'Produkte', icon: Coffee, match: /^\/produkte/ },
		{ href: '/bruehen', label: 'Brühen', icon: Plus, match: /^$/ },
		{ href: '/rezepte', label: 'Rezepte', icon: BookOpen, match: /^\/rezepte/ },
		{ href: '/mehr', label: 'Mehr', icon: Menu, match: /^\/(mehr|hersteller|muehlen|konto)/ }
	];
	// Auf Formularseiten sitzt unten der Speichern-Knopf
	const focus = $derived(/\/(neu|bearbeiten)$|^\/bruehen$|^\/login$/.test(page.url.pathname) || !data.user);
</script>

<svelte:head><title>beandb</title></svelte:head>

<div class="mx-auto min-h-dvh w-full max-w-2xl px-4 pt-[max(1rem,env(safe-area-inset-top))] {focus ? '' : 'pb-28'}">
	{@render children()}
</div>

{#if !focus}
	<nav aria-label="Hauptnavigation" class="fixed inset-x-0 bottom-0 z-20 border-t border-line bg-surface pb-[env(safe-area-inset-bottom)]">
		<ul class="mx-auto grid max-w-2xl grid-cols-5">
			{#each items as item (item.href)}
				{const active = $derived(item.match.test(page.url.pathname))}
				<li>
					<a href={item.href} aria-current={active ? 'page' : undefined}
						class="flex min-h-16 flex-col items-center justify-center gap-0.5 text-xs font-medium {active ? 'text-ink' : 'text-muted'}">
						{#if item.href === '/bruehen'}
							<span class="grid size-10 place-items-center rounded-full bg-cherry text-on-cherry"><item.icon size={24} strokeWidth={2.5} /></span>
							<span class="sr-only">{item.label}</span>
						{:else}
							<item.icon size={22} strokeWidth={active ? 2.5 : 2} />
							{item.label}
						{/if}
					</a>
				</li>
			{/each}
		</ul>
	</nav>
{/if}
