<!-- Knopf, der vor einer endgültigen Aktion nachfragt -->
<script lang="ts">
	import { enhance } from '$app/forms';
	import type { ComponentProps, Snippet } from 'svelte';
	import Btn from './Btn.svelte';
	import Drawer from './Drawer.svelte';

	interface Props {
		title: string; text: string; action?: string; confirm?: string; fields?: Record<string, string | number>;
		variant?: ComponentProps<typeof Btn>['variant']; size?: ComponentProps<typeof Btn>['size']; class?: string; children: Snippet;
	}
	let { title, text, action = '?/loeschen', confirm = 'Löschen', fields = {}, variant = 'outline', size = 'default', class: cls = '', children, ...rest }: Props = $props();
	let open = $state(false);
	let error = $state('');
	let busy = $state(false);
</script>

<Btn {variant} {size} class={cls} onclick={() => { error = ''; open = true; }} {...rest}>{@render children()}</Btn>

<Drawer bind:open {title}>
	<p class="mb-5">{text}</p>
	{#if error}<p role="alert" class="mb-4 font-semibold text-cherry">{error}</p>{/if}
	<form method="POST" {action} class="grid grid-cols-2 gap-3 pb-1" {@attach enhance(() => {
		busy = true;
		error = '';
		return async ({ result, update }) => {
			if (result.type === 'failure') error = String(result.data?.error ?? 'Das hat nicht geklappt.');
			else if (result.type === 'error') error = 'Keine Verbindung zum Server.';
			else {
				open = false;
				await update();
			}
			busy = false;
		};
	})}>
		{#each Object.entries(fields) as [name, value] (name)}<input type="hidden" {name} {value} />{/each}
		<Btn onclick={() => (open = false)}>Abbrechen</Btn>
		<Btn type="submit" variant="destructive" disabled={busy}>{confirm}</Btn>
	</form>
</Drawer>
