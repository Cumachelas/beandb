<!-- Was beim nächsten Mal ändern? Das Erste zählt, der Rest nur, wenn das nicht reicht. -->
<script lang="ts">
	import type { Tip } from '#lib/advice.ts';

	let { tips, title }: { tips: Tip[]; title: string } = $props();
</script>

{#if tips.length}
	<section class="rounded-brutalist border-2 border-foreground bg-secondary p-4 text-secondary-foreground shadow-brutalist">
		<h2 class="mb-1 text-base">{title}</h2>
		<p class="display text-2xl">{tips[0]!.title}</p>
		<p class="mt-2 font-medium">{tips[0]!.text}</p>
		{#if tips.length > 1}
			<p class="mt-3 text-sm font-bold">Reicht das nicht, danach einzeln probieren:</p>
			<ul class="mt-1 grid gap-1 text-sm">{#each tips.slice(1) as t (t.title)}<li><strong>{t.title}.</strong> {t.text}</li>{/each}</ul>
		{/if}
	</section>
{/if}
