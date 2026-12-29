<!-- Zahl oder Zeit mit Plus/Minus. Leere Felder zeigen den Startwert nur als Vorschlag. -->
<script lang="ts">
	import Minus from '@lucide/svelte/icons/minus';
	import Plus from '@lucide/svelte/icons/plus';
	import { num, parseNum, parseTime, time } from '#lib/format.ts';

	interface Props {
		value: number | null | undefined;
		label: string;
		unit?: string;
		step?: number;
		start: number;
		min?: number;
		max?: number;
		kind?: 'number' | 'time';
		big?: boolean;
	}
	let { value = $bindable(), label, unit = '', step = 1, start, min = 0, max = 100000, kind = 'number', big = false }: Props = $props();

	const id = $props.id();
	const show = (v: number | null | undefined) => (kind === 'time' ? time(v) : num(v));
	const parse = (s: string) => (kind === 'time' ? parseTime(s) : parseNum(s));

	let typing = $state<string | null>(null);
	const invalid = $derived(typing != null && parse(typing) === undefined);

	function bump(dir: 1 | -1) {
		typing = null;
		const next = value == null ? start : Math.round((value + dir * step) * 100) / 100;
		value = Math.min(max, Math.max(min, next));
	}

	let delay: ReturnType<typeof setTimeout>;
	let repeat: ReturnType<typeof setInterval>;
	let held = false;
	function release() {
		clearTimeout(delay);
		clearInterval(repeat);
	}
	function press(dir: 1 | -1) {
		release();
		held = false;
		delay = setTimeout(() => {
			held = true;
			repeat = setInterval(() => bump(dir), 70);
		}, 400);
	}
	function click(dir: 1 | -1) {
		release();
		if (!held) bump(dir);
		held = false;
	}
	$effect(() => release);

	function input(e: Event & { currentTarget: HTMLInputElement }) {
		typing = e.currentTarget.value;
		const v = parse(typing);
		if (v !== undefined) value = v;
	}
</script>

{#snippet button(dir: 1 | -1)}
	<button type="button" aria-label="{label} {dir > 0 ? 'erhöhen' : 'verringern'}"
		class="grid shrink-0 touch-manipulation place-items-center self-stretch text-leaf select-none active:bg-sunk w-11"
		onpointerdown={() => press(dir)} onpointerup={release} onpointerleave={release} onpointercancel={release}
		oncontextmenu={(e) => e.preventDefault()} onclick={() => click(dir)}>
		{#if dir > 0}<Plus size={22} strokeWidth={2.5} />{:else}<Minus size={22} strokeWidth={2.5} />{/if}
	</button>
{/snippet}

<div>
	<label class="label" for={id}>{label}{big && unit ? ` (${unit})` : ''}</label>
	<div class="flex items-center overflow-hidden rounded-xl border bg-surface {big ? 'h-16' : 'h-13'} {invalid ? 'border-cherry' : 'border-line'}">
		{@render button(-1)}
		<div class="flex min-w-0 flex-1 items-baseline justify-center gap-1">
			<input {id} type="text" inputmode={kind === 'time' ? 'text' : 'decimal'} autocomplete="off" enterkeyhint="next"
				value={typing ?? show(value)} placeholder={show(start)} aria-invalid={invalid}
				class="figures field-sizing-content max-w-full min-w-6 bg-transparent text-center font-semibold outline-none {big ? 'text-[1.75rem]' : 'text-xl'}"
				oninput={input} onfocus={(e) => e.currentTarget.select()} onblur={() => (typing = null)} />
			{#if unit && !big}<span class="text-sm text-muted">{unit}</span>{/if}
		</div>
		{@render button(1)}
	</div>
</div>
