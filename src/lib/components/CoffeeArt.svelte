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
	<span class="dots block overflow-hidden {cls}" style="background-color: {bg}" title={name}>
		<svg viewBox="0 0 80 80" class="size-full" aria-hidden="true">
			<path d="M20 15h40c2 19 4 37 4 53q0 5-5 5H21q-5 0-5-5c0-16 2-34 4-53z" fill="#14231a" />
			<path d="M20 15l1.500-5q.7-2 3-2h31q2.300 0 3 2l1.500 5z" fill="#f2f3e4" stroke="#14231a" stroke-width="2.500" stroke-linejoin="round" />
			<path d="M21.500 23l-1.200 14" stroke="#fff" stroke-opacity="0.4" stroke-width="2.500" stroke-linecap="round" />
			<rect x="25" y="30" width="30" height="27" rx="6" fill="#f2f3e4" />
			<text x="40" y="49.500" text-anchor="middle" font-size="16" font-weight="900" fill="#14231a" style="font-stretch: 110%">{initials}</text>
			<path d="M28 65q12 3 24 0" stroke={bg} stroke-width="3" stroke-linecap="round" fill="none" />
		</svg>
	</span>
{/if}
