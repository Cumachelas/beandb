<script lang="ts">
	import { Switch } from '@neobr/svelte/switch';
	import Monitor from '@lucide/svelte/icons/monitor';
	import Moon from '@lucide/svelte/icons/moon';
	import Sun from '@lucide/svelte/icons/sun';
	import { untrack } from 'svelte';
	import { deserialize } from '$app/forms';
	import { refreshAll } from '$app/navigation';
	import Header from '#lib/components/Header.svelte';
	import MethodBadge from '#lib/components/MethodBadge.svelte';
	import { METHOD_LIST, type MethodId } from '#lib/methods.ts';
	import { notify } from '#lib/notify.svelte.ts';
	import type { Settings } from '#lib/settings.ts';

	let { data } = $props();
	let s = $state<Settings>(untrack(() => JSON.parse(JSON.stringify(data.user!.settings))));
	const themes = [{ id: 'dark', name: 'Dunkel', icon: Moon }, { id: 'light', name: 'Hell', icon: Sun }, { id: 'system', name: 'System', icon: Monitor }] as const;

	/** Jede Änderung gilt sofort. Klappt das Speichern nicht, springt sie zurück. */
	async function change(patch: Partial<Settings>) {
		const before = $state.snapshot(s);
		Object.assign(s, patch);
		if (patch.theme) window.beandbTheme(patch.theme);
		const body = new FormData();
		body.set('payload', JSON.stringify($state.snapshot(s)));
		try {
			const res = await fetch('/einstellungen', { method: 'POST', body, headers: { 'x-sveltekit-action': 'true' } });
			if (deserialize(await res.text()).type !== 'success') throw new Error();
			await refreshAll();
		} catch {
			s = before;
			if (patch.theme) window.beandbTheme(before.theme);
			notify.fail('Nicht gespeichert. Prüfe die Verbindung.');
		}
	}
	function toggle(id: MethodId) {
		const methods = s.methods.includes(id) ? s.methods.filter((m) => m !== id) : [...s.methods, id];
		if (methods.length) void change({ methods });
		else notify.fail('Eine Methode muss bleiben.');
	}
	const switches = [
		{ key: 'sound', title: 'Ton beim Timer', text: 'Ein Signal, wenn der nächste Aufguss dran ist.' },
		{ key: 'vibrate', title: 'Vibration beim Timer', text: 'Nur auf Android, iPhones können das im Browser nicht.' },
		{ key: 'share', title: 'Meine Brühungen teilen', text: 'Andere Nutzer sehen sie beim jeweiligen Kaffee. Ändern kannst nur du sie.' }
	] as const;
</script>

<Header title="Einstellungen" back="/mehr" />
<div class="grid gap-9">
	<section><h2 class="mb-3">Aussehen</h2>
		<div class="grid grid-cols-3 gap-2" role="group" aria-label="Aussehen">{#each themes as t (t.id)}<button type="button" class="chip min-h-20 flex-col gap-1.5" aria-pressed={s.theme === t.id} onclick={() => change({ theme: t.id })}><t.icon size={24} strokeWidth={2.5} />{t.name}</button>{/each}</div></section>
	<section><h2 class="mb-1">Zubereitungsarten</h2><p class="hint mb-3">Diese stehen beim Brühen zur Wahl.</p>
		<ul class="panel rows">{#each METHOD_LIST as m (m.id)}<li class="flex items-center gap-3 p-3"><MethodBadge method={m.id} size={42} /><span class="flex-1 font-bold" id="m-{m.id}">{m.name}</span><Switch bind:checked={() => s.methods.includes(m.id), () => toggle(m.id)} aria-labelledby="m-{m.id}" variant="success" class="h-8 w-14 [&>span]:size-5 data-[state=checked]:[&>span]:translate-x-7 data-[state=checked]:[&>span]:bg-ink" /></li>{/each}</ul></section>
	<section><h2 class="mb-3">Verhalten</h2>
		<ul class="panel rows">{#each switches as w (w.key)}<li class="flex items-center gap-4 p-4"><span class="flex-1"><span class="block font-bold" id="s-{w.key}">{w.title}</span><span class="text-sm text-muted-foreground">{w.text}</span></span><Switch bind:checked={() => s[w.key], (v) => void change({ [w.key]: v })} aria-labelledby="s-{w.key}" variant="success" class="h-8 w-14 [&>span]:size-5 data-[state=checked]:[&>span]:translate-x-7 data-[state=checked]:[&>span]:bg-ink" /></li>{/each}</ul></section>
</div>
