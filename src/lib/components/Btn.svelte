<!-- NeoBr-Button in Daumengrösse -->
<script lang="ts">
	import { Button } from '@neobr/svelte/button';
	import type { ComponentProps } from 'svelte';

	let { variant = 'outline', size = 'default', class: cls = '', type = 'button', children, ...rest }: ComponentProps<typeof Button> = $props();
	const sizes = { default: 'h-auto min-h-12 px-5 py-2 text-base', sm: 'h-auto min-h-11 px-3.5 py-1.5 text-[0.9375rem]', lg: 'h-auto min-h-15 px-6 py-3 text-lg', icon: 'size-12' };
	const flat = $derived(variant === 'ghost' || variant === 'link' ? 'shadow-none hover:shadow-none hover:translate-y-0 active:translate-y-0' : variant === 'outline' ? 'bg-card' : '');
</script>

<Button {variant} type={rest.href ? undefined : type} class="gap-2 tracking-normal! whitespace-normal font-extrabold touch-manipulation {sizes[size ?? 'default']} {flat} {cls}" {...rest}>
	{@render children?.()}
</Button>
