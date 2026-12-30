<!-- Foto des Kaffees, ohne Foto eine gezeichnete Packung in fester Farbe je Kaffee -->
<script lang="ts">
	let { photo, id, roaster, name, class: cls = '' }: { photo: string | null; id: number; roaster: string; name: string; class?: string } = $props();
	const colors = ['#ffd23f', '#ff6347', '#6fdc97', '#8cc4f7', '#f59fd0', '#ffb03a', '#c5b0ff'];
	const bg = $derived(colors[(id * 3) % colors.length]);
	const initials = $derived(roaster.split(/\s+/).filter((w) => /^[\p{L}\d]/u.test(w)).map((w) => w[0]).join('').slice(0, 2).toUpperCase());
</script>

{#if photo}
	<img src="/fotos/{photo}?klein" alt="" class="bg-muted object-cover {cls}" loading="lazy" />
{:else}
	<span class="block overflow-hidden {cls}" style="background: {bg}" title={name}>
		<svg viewBox="0 0 80 80" class="size-full" aria-hidden="true">
			<path d="M20 15h40l3 57H17z" fill="#14231a" />
			<path d="M20 15l2-7h36l2 7z" fill="#f2f3e4" stroke="#14231a" stroke-width="2" />
			<rect x="24" y="30" width="32" height="27" fill="#f2f3e4" />
			<text x="40" y="49.500" text-anchor="middle" font-size="16" font-weight="900" fill="#14231a" style="font-stretch: 110%">{initials}</text>
			<path d="M27 64h26" stroke={bg} stroke-width="3" />
		</svg>
	</span>
{/if}
