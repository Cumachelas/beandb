<script lang="ts">
	import Star from '@lucide/svelte/icons/star';

	let { value = $bindable() }: { value: number | null } = $props();
</script>

<fieldset>
	<legend class="label">Bewertung</legend>
	<div class="-mx-1.5 flex text-cherry">
		{#each [1, 2, 3, 4, 5] as n (n)}
			<button type="button" aria-label="{n} von 5 Sternen" aria-pressed={value === n} class="grid h-12 w-13 touch-manipulation place-items-center"
				onclick={() => (value = value === n ? null : n)}>
				<Star size={34} strokeWidth={1.75} fill={value != null && n <= value ? 'currentColor' : 'none'} />
			</button>
		{/each}
	</div>
</fieldset>
