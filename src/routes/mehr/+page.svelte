<script lang="ts">
	import ChartColumn from '@lucide/svelte/icons/chart-column';
	import ChevronRight from '@lucide/svelte/icons/chevron-right';
	import History from '@lucide/svelte/icons/history';
	import Server from '@lucide/svelte/icons/server';
	import Search from '@lucide/svelte/icons/search';
	import Droplets from '@lucide/svelte/icons/droplets';
	import FlaskConical from '@lucide/svelte/icons/flask-conical';
	import Sparkles from '@lucide/svelte/icons/sparkles';
	import Settings from '@lucide/svelte/icons/settings';
	import Store from '@lucide/svelte/icons/store';
	import Users from '@lucide/svelte/icons/users';
	import Wrench from '@lucide/svelte/icons/wrench';
	import Header from '#lib/components/Header.svelte';
	import InstallCard from '#lib/components/InstallCard.svelte';
	import Person from '#lib/components/Person.svelte';

	let { data } = $props();
	const user = $derived(data.user!);
	const big = [
		{ href: '/bruehungen', label: 'Brühungen', icon: History, bg: '#ff6347' }, { href: '/statistik', label: 'Statistik', icon: ChartColumn, bg: '#6fdc97' },
		{ href: '/hersteller', label: 'Hersteller', icon: Store, bg: '#ffd23f' }, { href: '/suche', label: 'Suche', icon: Search, bg: '#8cc4f7' }
	];
	const small = $derived([
		{ href: '/verkostung', label: 'Blind verkosten', icon: FlaskConical }, { href: '/geraete', label: 'Mühlen und Geräte', icon: Wrench },
		{ href: '/pflege', label: 'Pflege', icon: Sparkles, badge: data.due }, { href: '/wasser', label: 'Wasser', icon: Droplets }, { href: '/einstellungen', label: 'Einstellungen', icon: Settings },
		...(user.isAdmin ? [{ href: '/nutzer', label: 'Nutzer verwalten', icon: Users }, { href: '/system', label: 'System und Backup', icon: Server, badge: data.backupBad ? '!' : 0 }] : [])
	]);
</script>

<Header title="Mehr" />
<div class="grid gap-5">
	<a href="/konto" class="panel lift flex items-center gap-4 p-4"><Person name={user.name} color={user.color} size={56} /><span class="min-w-0 flex-1"><span class="block truncate text-xl font-extrabold capitalize">{user.name}</span><span class="text-sm text-muted-foreground">Profil, Passwort, Geräte, Export</span></span><ChevronRight size={22} strokeWidth={3} /></a>
	<InstallCard />
	<nav class="grid gap-5" aria-label="Weitere Bereiche">
		<div class="grid grid-cols-2 gap-3">{#each big as l (l.href)}<a href={l.href} class="lift flex min-h-28 flex-col justify-between rounded-brutalist border-2 border-foreground p-3.5 text-ink" style="background: {l.bg}"><l.icon size={30} strokeWidth={2.5} /><span class="text-lg font-extrabold">{l.label}</span></a>{/each}</div>
		<div class="panel rows overflow-hidden">{#each small as l (l.href)}<a href={l.href} class="flex min-h-15 items-center gap-3 px-4 font-bold active:bg-muted"><l.icon size={21} strokeWidth={2.5} /><span class="flex-1">{l.label}</span>{#if 'badge' in l && l.badge}<span class="figures rounded-full border-2 border-foreground bg-primary px-2 text-sm font-black text-primary-foreground">{l.badge === '!' ? 'Prüfen' : `${l.badge} fällig`}</span>{/if}<ChevronRight size={20} strokeWidth={3} /></a>{/each}</div>
	</nav>
</div>
