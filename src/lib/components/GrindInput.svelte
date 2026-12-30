<!-- Mahlgrad mit Knöpfen, die sich an die Rasten der gewählten Mühle halten -->
<script lang="ts">
	import { bumpGrind, offScale, scaleText, type Scale } from '#lib/grind.ts';
	import { num } from '#lib/format.ts';
	import { hold } from '#lib/hold.ts';

	let { value = $bindable(), grinder }: { value: string | null; grinder?: Scale } = $props();
	const id = $props.id();
	const g = $derived(grinder ?? { parts: null, min: null, max: null });
	const bump = (dir: 1 | -1) => (value = bumpGrind(value, dir, g));
	const info = $derived(scaleText(g));
</script>

{#snippet button(dir: 1 | -1, text: string)}
	<button type="button" class="w-20 shrink-0 touch-manipulation border-foreground bg-muted text-sm font-bold select-none active:bg-secondary active:text-ink {dir > 0 ? 'border-l-2' : 'border-r-2'}" {@attach hold(() => bump(dir))}>{text}</button>
{/snippet}

<div>
	<label class="label" for={id}>Mahlgrad</label>
	<div class="flex h-13 overflow-hidden rounded-brutalist border-2 border-foreground bg-card has-focus-visible:outline-3 has-focus-visible:outline-ring">
		{@render button(-1, '− feiner')}
		<input {id} class="figures min-w-0 flex-1 bg-transparent text-center text-xl font-extrabold outline-none placeholder:text-base placeholder:font-medium" value={value ?? ''} maxlength="40" autocomplete="off"
			placeholder={g.min != null && g.max != null ? `${num(g.min)}–${num(g.max)}` : 'z. B. 24'} oninput={(e) => (value = e.currentTarget.value || null)} />
		{@render button(1, 'gröber +')}
	</div>
	{#if offScale(value, g)}<p class="mt-1.5 text-sm font-semibold text-cherry">Liegt ausserhalb der Skala deiner Mühle. {info}.</p>
	{:else if info}<p class="hint mt-1.5">{info}</p>{/if}
</div>
