<!-- Hauptmenü: am grossen Bildschirm feste Spalte links, am Handy ein Blatt von links -->
<script lang="ts">
	import BookOpen from '@lucide/svelte/icons/book-open';
	import ChartColumn from '@lucide/svelte/icons/chart-column';
	import CupSoda from '@lucide/svelte/icons/cup-soda';
	import Coffee from '@lucide/svelte/icons/coffee';
	import Droplets from '@lucide/svelte/icons/droplets';
	import FlaskConical from '@lucide/svelte/icons/flask-conical';
	import History from '@lucide/svelte/icons/history';
	import House from '@lucide/svelte/icons/house';
	import Server from '@lucide/svelte/icons/server';
	import Settings from '@lucide/svelte/icons/settings';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import Store from '@lucide/svelte/icons/store';
	import Users from '@lucide/svelte/icons/users';
	import Wrench from '@lucide/svelte/icons/wrench';
	import { page } from '$app/state';
	import Person from './Person.svelte';

	interface Props { user: { name: string; color: string | null; isAdmin: boolean }; due: number; backupBad: boolean; onpick?: () => void }
	let { user, due, backupBad, onpick }: Props = $props();

	const main = [
		{ href: '/', label: 'Start', icon: House, match: /^\/$/ },
		{ href: '/produkte', label: 'Kaffees', icon: Coffee, match: /^\/produkte/ },
		{ href: '/rezepte', label: 'Rezepte', icon: BookOpen, match: /^\/rezepte/ },
		{ href: '/bruehungen', label: 'Brühungen', icon: History, match: /^\/bruehungen/ },
		{ href: '/hersteller', label: 'Hersteller', icon: Store, match: /^\/hersteller/ },
		{ href: '/statistik', label: 'Statistik', icon: ChartColumn, match: /^\/(statistik|rueckblick)/ }
	];
	const more = $derived([
		{ href: '/geraete', label: 'Mühlen und Geräte', icon: Wrench },
		{ href: '/tassen', label: 'Tassen', icon: CupSoda },
		{ href: '/pflege', label: 'Pflege', icon: Sparkles, badge: due ? `${due} fällig` : '' },
		{ href: '/wasser', label: 'Wasser', icon: Droplets },
		{ href: '/verkostung', label: 'Blind verkosten', icon: FlaskConical },
		{ href: '/einstellungen', label: 'Einstellungen', icon: Settings },
		...(user.isAdmin ? [{ href: '/nutzer', label: 'Nutzer', icon: Users }, { href: '/system', label: 'System', icon: Server, badge: backupBad ? 'Prüfen' : '' }] : [])
	]);
	const path = $derived(page.url.pathname);
</script>

<ul class="grid gap-1">
	{#each main as l (l.href)}
		{const on = $derived(l.match.test(path))}
		<li><a href={l.href} onclick={onpick} aria-current={on ? 'page' : undefined} class="flex min-h-12 items-center gap-3 rounded-brutalist border-2 px-3 text-lg {on ? 'border-foreground bg-secondary text-secondary-foreground' : 'border-transparent hover:bg-muted active:bg-muted'}"><l.icon size={22} strokeWidth={2.5} /><span class="comic">{l.label}</span></a></li>
	{/each}
</ul>
<ul class="mt-3 grid border-t-2 border-border pt-3">
	{#each more as l (l.href)}
		{const on = $derived(path.startsWith(l.href))}
		<li><a href={l.href} onclick={onpick} aria-current={on ? 'page' : undefined} class="flex min-h-11 items-center gap-3 rounded-brutalist border-2 px-3 font-semibold {on ? 'border-foreground bg-secondary text-secondary-foreground' : 'border-transparent hover:bg-muted active:bg-muted'}"><l.icon size={20} strokeWidth={2.5} /><span class="flex-1">{l.label}</span>{#if 'badge' in l && l.badge}<span class="figures rounded-full border-2 border-foreground bg-primary px-2 text-sm font-black text-primary-foreground">{l.badge}</span>{/if}</a></li>
	{/each}
	<li><a href="/konto" onclick={onpick} aria-current={path === '/konto' ? 'page' : undefined} class="flex min-h-12 items-center gap-3 rounded-brutalist border-2 px-2.5 font-semibold {path === '/konto' ? 'border-foreground bg-secondary text-secondary-foreground' : 'border-transparent hover:bg-muted active:bg-muted'}"><Person name={user.name} color={user.color} size={26} />Konto</a></li>
</ul>
