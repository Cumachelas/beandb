<!-- Säulen über die Zeit, eine Reihe, eine Farbe. Antippen oder Fokus zeigt den genauen Wert. -->
<script lang="ts">
	interface Col { label: string; value: number; text: string; /** Kurzform für die Achse */ tick?: string }
	let { cols, name, height = 150 }: { cols: Col[]; name: string; height?: number } = $props();

	const top = $derived.by(() => {
		const max = Math.max(1, ...cols.map((c) => c.value));
		const step = [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000].find((s) => max / s <= 4) ?? 1000;
		return Math.ceil(max / step) * step;
	});
	let active = $state<number | null>(null);
	const every = $derived(Math.ceil(cols.length / 6));
	const best = $derived(cols.reduce((m, c, i) => (c.value > (cols[m]?.value ?? 0) ? i : m), 0));

	function move(e: PointerEvent & { currentTarget: HTMLElement }) {
		const r = e.currentTarget.getBoundingClientRect();
		active = Math.min(cols.length - 1, Math.max(0, Math.floor(((e.clientX - r.left) / r.width) * cols.length)));
	}
</script>

<figure aria-label={name}>
	<div class="grid grid-cols-[auto_1fr] gap-x-2">
		<div class="figures relative w-6 text-right text-sm text-muted-foreground" style="height: {height}px" aria-hidden="true">
			<span class="absolute top-0 right-0 -translate-y-1/2">{top}</span><span class="absolute right-0 bottom-0 translate-y-1/2">0</span>
		</div>
		<div class="relative touch-pan-y" style="height: {height}px" role="group" aria-label="{name}, Säulen" onpointermove={move} onpointerdown={move} onpointerleave={() => (active = null)}>
			<div class="absolute inset-x-0 top-0 border-t border-border"></div>
			<div class="absolute inset-x-0 top-1/2 border-t border-border"></div>
			<div class="absolute inset-x-0 bottom-0 border-t-2 border-foreground"></div>
			<div class="absolute inset-0 flex items-end gap-[2px]">
				{#each cols as c, i (i)}
					<button type="button" tabindex={c.value ? 0 : -1} aria-label="{c.label}: {c.text}" class="group flex h-full min-w-0 flex-1 cursor-default items-end justify-center outline-none" onfocus={() => (active = i)} onblur={() => (active = null)}>
						<span class="block w-full max-w-6 rounded-t-[4px] group-focus-visible:outline-3 group-focus-visible:outline-ring {active != null && active !== i ? 'opacity-45' : ''}" style="height: {(c.value / top) * 100}%; background: var(--m-aeropress)"></span>
					</button>
				{/each}
			</div>
			{#if active == null && cols[best]?.value}
				<span class="figures pointer-events-none absolute text-sm font-bold" style="left: {((best + 0.5) / cols.length) * 100}%; bottom: calc({(cols[best].value / top) * 100}% + 2px); transform: translateX(-50%)">{cols[best].value}</span>
			{/if}
			{#if active != null && cols[active]}
				<div class="pointer-events-none absolute -top-2 z-10 rounded-brutalist border-2 border-foreground bg-card px-2.5 py-1 whitespace-nowrap" style="left: {((active + 0.5) / cols.length) * 100}%; transform: translate(-{((active + 0.5) / cols.length) * 100}%, -60%)">
					<strong class="figures">{cols[active]!.text}</strong> <span class="text-sm text-muted-foreground">{cols[active]!.label}</span>
				</div>
			{/if}
		</div>
		<span></span>
		<div class="figures relative mt-1 h-5 text-sm text-muted-foreground" aria-hidden="true">
			{#each cols as c, i (i)}
				{#if i % every === 0}<span class="absolute whitespace-nowrap {(i / every) % 2 ? 'max-[360px]:hidden' : ''}" style="left: {((i + 0.5) / cols.length) * 100}%; transform: translateX({i === 0 ? '-20%' : i > cols.length - 2 ? '-80%' : '-50%'})">{c.tick ?? c.label}</span>{/if}
			{/each}
		</div>
	</div>
	<details class="mt-2">
		<summary class="inline-flex min-h-11 items-center text-sm font-semibold text-leaf underline decoration-2 underline-offset-4">Als Tabelle</summary>
		<table class="figures w-full text-sm"><caption class="sr-only">{name}</caption><tbody>
			{#each cols.filter((c) => c.value) as c, i (i)}<tr class="border-t border-border"><th scope="row" class="py-1 text-left font-medium">{c.label}</th><td class="py-1 text-right font-bold">{c.text}</td></tr>{/each}
		</tbody></table>
	</details>
</figure>
