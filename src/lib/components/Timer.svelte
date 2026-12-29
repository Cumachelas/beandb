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
		timer: TimerState; steps: Step[]; laps: { key: string; label: string; value: number | undefined }[]; target: number | null; sound: boolean; vibrate: boolean;
		onstop: (seconds: number) => void; onlap: (key: string, seconds: number) => void; onreset: () => void;
	}
	let { timer = $bindable(), steps, laps, target, sound, vibrate, onstop, onlap, onreset }: Props = $props();

	let now = $state(Date.now());
	const running = $derived(timer.startedAt != null);
	const ms = $derived(timer.elapsed + (timer.startedAt != null ? Math.max(0, now - timer.startedAt) : 0));
	const seconds = $derived(Math.floor(ms / 1000));

	const sorted = $derived([...steps].sort((a, b) => a.at - b.at));
	const index = $derived(sorted.findLastIndex((s) => s.at <= seconds));
	const current = $derived(sorted[index]);
	const next = $derived(sorted[index + 1]);
	/** Ziel des laufenden Balkens: nächster Schritt, danach die Zielzeit */
	const until = $derived(next?.at ?? (target != null && target > (current?.at ?? 0) ? target : null));
	const progress = $derived(until == null ? 0 : Math.min(1, (ms / 1000 - (current?.at ?? 0)) / (until - (current?.at ?? 0))));

	const side = (s: Step) => [s.valve ? `Ventil ${s.valve}` : '', s.temp ? `${num(s.temp)} °C` : '', s.note ?? ''].filter(Boolean).join(', ');
	const describe = (s: Step) => [s.water != null ? `bis ${num(s.water)} g` : '', side(s)].filter(Boolean).join(', ') || 'nächster Schritt';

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

	let audio: AudioContext | undefined;
	function beep(freq: number, delay = 0) {
		if (!audio) return;
		const at = audio.currentTime + delay;
		const osc = audio.createOscillator();
		const gain = audio.createGain();
		osc.frequency.value = freq;
		gain.gain.setValueAtTime(0.0001, at);
		gain.gain.exponentialRampToValueAtTime(0.35, at + 0.02);
		gain.gain.exponentialRampToValueAtTime(0.0001, at + 0.28);
		osc.connect(gain).connect(audio.destination);
		osc.start(at);
		osc.stop(at + 0.3);
	}
	$effect(() => () => void audio?.close());

	let last: number | undefined;
	$effect(() => {
		if (running && index >= 0 && last !== undefined && index > last) {
			if (sound) { beep(880); beep(1175, 0.16); }
			if (vibrate) navigator.vibrate?.([180, 80, 180]);
		}
		last = index;
	});

	function toggle() {
		if (timer.startedAt != null) {
			const elapsed = timer.elapsed + Date.now() - timer.startedAt;
			timer = { startedAt: null, elapsed };
			onstop(Math.round(elapsed / 1000));
			return;
		}
		// Töne erlaubt der Browser erst nach einem Tipp, hier ist einer
		if (sound && 'AudioContext' in window) {
			audio ??= new AudioContext();
			void audio.resume();
		}
		timer = { startedAt: Date.now(), elapsed: timer.elapsed };
	}
	function reset() {
		timer = { startedAt: null, elapsed: 0 };
		last = undefined;
		onreset();
	}
</script>

<section aria-label="Timer" class="z-10 grid gap-3 rounded-brutalist border-2 border-foreground p-4 text-ink bg-success shadow-brutalist {running ? 'sticky top-2' : ''}">
	<div class="flex items-center justify-between gap-3">
		<span class="display figures text-[4.25rem]" role="timer">{time(seconds)}</span>
		<div class="flex gap-2">
			{#if !running && ms > 0}
				<button type="button" aria-label="Timer zurücksetzen" class="grid size-14 place-items-center rounded-full border-2 border-ink bg-white" onclick={reset}><RotateCcw size={22} strokeWidth={2.75} /></button>
			{/if}
			<button type="button" aria-label={running ? 'Timer stoppen' : 'Timer starten'} class="grid size-16 touch-manipulation place-items-center rounded-full border-2 border-ink bg-primary shadow-[0_4px_0_0_#14231a] active:translate-y-1 active:shadow-none" onclick={toggle}>
				{#if running}<Pause size={28} fill="currentColor" />{:else}<Play size={28} fill="currentColor" class="translate-x-0.5" />{/if}
			</button>
		</div>
	</div>

	{#if running || ms > 0}
		{#if current && (current.water != null || side(current))}
			<div class="flex items-baseline gap-3">
				{#if current.water != null}<p class="display figures text-4xl">{num(current.water)} g</p>{/if}
				<p class="text-lg leading-tight font-bold">{side(current) || (index === 0 ? 'eingiessen' : 'weiter eingiessen')}</p>
			</div>
		{/if}
		{#if until != null}
			<div class="h-3 overflow-hidden rounded-full border-2 border-ink bg-white/60"><div class="h-full bg-ink" style="width: {progress * 100}%"></div></div>
			<p class="figures font-semibold">{#if next}In {time(next.at - seconds)}: {describe(next)}{:else}Ziel {time(until)}{/if}</p>
		{/if}
	{:else if sorted.length || target != null}
		<p class="figures font-semibold">{[sorted.length ? `${sorted.length} ${sorted.length === 1 ? 'Schritt' : 'Schritte'}` : '', target != null ? `Ziel ${time(target)}` : ''].filter(Boolean).join(', ')}</p>
	{/if}

	{#if running}
		{#each laps as lap (lap.key)}
			<button type="button" class="min-h-12 rounded-brutalist border-2 border-ink bg-white font-bold" onclick={() => onlap(lap.key, seconds)}>
				{lap.label}{#if lap.value != null}{' '}<span class="figures">{time(lap.value)}</span>{/if}
			</button>
		{/each}
	{/if}
</section>
