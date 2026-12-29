<script lang="ts" module>
	/** Läuft über Zeitstempel weiter, auch wenn die Seite neu geladen wird */
	export interface TimerState { startedAt: number | null; elapsed: number }
</script>

<script lang="ts">
	import Pause from '@lucide/svelte/icons/pause';
	import Play from '@lucide/svelte/icons/play';
	import RotateCcw from '@lucide/svelte/icons/rotate-ccw';
	import { num, time } from '#lib/format.ts';
	import type { Step } from '#lib/methods.ts';

	interface Props {
		timer: TimerState;
		steps: Step[];
		laps: { key: string; label: string; value: number | undefined }[];
		onstop: (seconds: number) => void;
		onlap: (key: string, seconds: number) => void;
		onreset: () => void;
	}
	let { timer = $bindable(), steps, laps, onstop, onlap, onreset }: Props = $props();

	let now = $state(Date.now());
	const running = $derived(timer.startedAt != null);
	const ms = $derived(timer.elapsed + (timer.startedAt != null ? Math.max(0, now - timer.startedAt) : 0));
	const seconds = $derived(Math.floor(ms / 1000));

	const sorted = $derived([...steps].sort((a, b) => a.at - b.at));
	const current = $derived(sorted.findLast((s) => s.at <= seconds));
	const next = $derived(sorted.find((s) => s.at > seconds));
	const describe = (s: Step) =>
		[s.water != null ? `bis ${num(s.water)} g` : '', s.valve ? `Ventil ${s.valve}` : '', s.temp ? `${num(s.temp)} °C` : '', s.note ?? ''].filter(Boolean).join(', ') || 'Nächster Schritt';

	$effect(() => {
		if (!running) return;
		now = Date.now();
		const tick = setInterval(() => (now = Date.now()), 100);

		// Display anlassen. Der Browser gibt die Sperre frei, sobald die App in den Hintergrund geht.
		let lock: WakeLockSentinel | undefined;
		let stopped = false;
		const acquire = async () => {
			if (document.visibilityState !== 'visible' || !('wakeLock' in navigator)) return;
			try {
				const l = await navigator.wakeLock.request('screen');
				if (stopped) void l.release();
				else lock = l;
			} catch { /* z. B. Energiesparmodus */ }
		};
		void acquire();
		document.addEventListener('visibilitychange', acquire);
		return () => {
			stopped = true;
			clearInterval(tick);
			document.removeEventListener('visibilitychange', acquire);
			void lock?.release();
		};
	});

	let lastStep: Step | undefined;
	$effect(() => {
		if (running && current && current !== lastStep && seconds > 0 && navigator.userActivation?.hasBeenActive) navigator.vibrate?.(200);
		lastStep = current;
	});

	function toggle() {
		if (timer.startedAt != null) {
			const elapsed = timer.elapsed + Date.now() - timer.startedAt;
			timer = { startedAt: null, elapsed };
			onstop(Math.round(elapsed / 1000));
		} else timer = { startedAt: Date.now(), elapsed: timer.elapsed };
	}
	function reset() {
		timer = { startedAt: null, elapsed: 0 };
		onreset();
	}
</script>

<section aria-label="Timer" class="z-10 grid gap-3 rounded-2xl p-4 {running ? 'sticky top-2 bg-leaf text-bg shadow-lg' : 'bg-leaf-soft text-leaf'}">
	<div class="flex items-center justify-between gap-3">
		<span class="figures text-6xl leading-none font-extrabold" role="timer">{time(seconds)}</span>
		<div class="flex gap-2">
			{#if !running && ms > 0}
				<button type="button" aria-label="Timer zurücksetzen" class="grid size-14 place-items-center rounded-full bg-surface text-ink" onclick={reset}><RotateCcw size={22} /></button>
			{/if}
			<button type="button" aria-label={running ? 'Timer stoppen' : 'Timer starten'} class="grid size-14 touch-manipulation place-items-center rounded-full bg-cherry text-on-cherry" onclick={toggle}>
				{#if running}<Pause size={26} fill="currentColor" />{:else}<Play size={26} fill="currentColor" />{/if}
			</button>
		</div>
	</div>
	{#if sorted.length && (running || ms > 0)}
		<div>
			{#if current}<p class="text-lg font-bold">{describe(current)}</p>{/if}
			{#if next}<p class="figures">In {time(next.at - seconds)}: {describe(next)}</p>{/if}
		</div>
	{/if}
	{#if running}
		{#each laps as lap (lap.key)}
			<button type="button" class="btn bg-surface text-ink" onclick={() => onlap(lap.key, seconds)}>
				{lap.label}{#if lap.value != null}<span class="figures">{time(lap.value)}</span>{/if}
			</button>
		{/each}
	{/if}
</section>
