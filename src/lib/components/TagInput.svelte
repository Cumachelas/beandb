<!-- Mehrere Begriffe mit Vorschlägen, eigene Begriffe gehen auch -->
<script lang="ts">
	import Plus from '@lucide/svelte/icons/plus';
	import X from '@lucide/svelte/icons/x';
	import Btn from './Btn.svelte';

	interface Props { value: string[]; label: string; options: string[]; groups?: { group: string; items: string[] }[]; placeholder?: string; max?: number; /** Naheliegende Begriffe, immer sichtbar */ suggest?: string[] }
	let { value = $bindable(), label, options, groups, placeholder = 'Suchen oder eintippen', max = 20, suggest = [] }: Props = $props();

	const id = $props.id();
	let q = $state('');
	let browse = $state(false);
	const has = (s: string) => value.some((v) => v.toLowerCase() === s.toLowerCase());
	const term = $derived(q.trim());
	const hits = $derived(term ? options.filter((o) => o.toLowerCase().includes(term.toLowerCase()) && !has(o)).slice(0, 8) : []);
	const fresh = $derived(term && !has(term) && !options.some((o) => o.toLowerCase() === term.toLowerCase()));

	function toggle(s: string) {
		if (has(s)) value = value.filter((v) => v.toLowerCase() !== s.toLowerCase());
		else if (value.length < max) value = [...value, s];
		q = '';
	}
	function key(e: KeyboardEvent) {
		if ((e.key === 'Enter' || e.key === ',') && term) {
			e.preventDefault();
			const exact = options.find((o) => o.toLowerCase() === term.toLowerCase());
			if (!has(exact ?? term)) toggle(exact ?? term);
			else q = '';
		} else if (e.key === 'Backspace' && !q && value.length) value = value.slice(0, -1);
	}
</script>

<div>
	<label class="label" for={id}>{label}</label>
	<div class="field flex flex-wrap items-center gap-1.5 p-1.5 has-focus-visible:outline-3 has-focus-visible:outline-ring">
		{#each value as v (v)}
			<button type="button" class="inline-flex min-h-9 items-center gap-1 rounded-[4px] bg-secondary pr-1.5 pl-2.5 text-[0.9375rem] font-semibold text-secondary-foreground" aria-label="{v} entfernen" onclick={() => toggle(v)}>{v}<X size={15} strokeWidth={3} /></button>
		{/each}
		<input {id} class="min-h-9 min-w-32 flex-1 bg-transparent px-2 outline-none" bind:value={q} placeholder={value.length ? '' : placeholder} maxlength="60" autocomplete="off" enterkeyhint="done" onkeydown={key} />
	</div>
	{#if !term && suggest.some((s) => !has(s))}
		<div class="mt-2 flex flex-wrap gap-2">{#each suggest.filter((s) => !has(s)) as o (o)}<button type="button" class="chip" onclick={() => toggle(o)}><Plus size={16} strokeWidth={3} />{o}</button>{/each}</div>
	{/if}
	{#if hits.length || fresh}
		<div class="mt-2 flex flex-wrap gap-2">
			{#each hits as o (o)}<button type="button" class="chip" onclick={() => toggle(o)}>{o}</button>{/each}
			{#if fresh}<button type="button" class="chip" onclick={() => toggle(term)}><Plus size={16} strokeWidth={3} />{term}</button>{/if}
		</div>
	{/if}
	{#if groups && !term}
		<Btn size="sm" class="mt-2" aria-expanded={browse} onclick={() => (browse = !browse)}>{browse ? 'Liste schliessen' : 'Alle Aromen'}</Btn>
		{#if browse}
			<div class="panel mt-3 grid gap-4 p-3">
				{#each groups as g (g.group)}
					<div>
						<p class="mb-2 text-sm font-bold">{g.group}</p>
						<div class="flex flex-wrap gap-2">{#each g.items as o (o)}<button type="button" class="chip" aria-pressed={has(o)} onclick={() => toggle(o)}>{o}</button>{/each}</div>
					</div>
				{/each}
			</div>
		{/if}
	{/if}
</div>
