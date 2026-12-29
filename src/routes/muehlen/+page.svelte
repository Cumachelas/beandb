<script lang="ts">
	import { enhance } from '$app/forms';
	import DeleteButton from '#lib/components/DeleteButton.svelte';
	import Header from '#lib/components/Header.svelte';

	let { data, form } = $props();
	let editing = $state<number | null>(null);
</script>

<main class="grid gap-5">
	<Header title="Mühlen" back="/mehr" sub="Mahlgrade sind nur pro Mühle vergleichbar." />
	{#if data.grinders.length}
		<div class="panel rows">
			{#each data.grinders as g (g.id)}
				<div class="p-3">
					{#if editing === g.id}
						<form method="POST" action="?/speichern" class="flex gap-2" {@attach enhance(() => async ({ result, update }) => { await update(); if (result.type === 'success') editing = null; })}>
							<input type="hidden" name="id" value={g.id} />
							<input name="name" class="field" value={g.name} required maxlength="80" aria-label="Name der Mühle" />
							<button class="btn btn-primary">Speichern</button>
						</form>
						<DeleteButton question="{g.name} löschen?" fields={{ id: g.id }} />
					{:else}
						<button type="button" class="flex min-h-11 w-full items-center justify-between text-left font-semibold" onclick={() => (editing = g.id)}>
							{g.name}<span class="font-normal text-muted">Bearbeiten</span>
						</button>
					{/if}
				</div>
			{/each}
		</div>
	{/if}
	<form method="POST" action="?/speichern" class="flex items-end gap-2" {@attach enhance()}>
		<div class="flex-1">
			<label class="label" for="neu">Neue Mühle</label>
			<input id="neu" name="name" class="field" required maxlength="80" autocomplete="off" />
		</div>
		<button class="btn">Hinzufügen</button>
	</form>
	{#if form && 'error' in form}<p role="alert" class="text-cherry">{form.error}</p>{/if}
</main>
