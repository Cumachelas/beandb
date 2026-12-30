import adapter from '@sveltejs/adapter-node';
import { sveltekit } from '@sveltejs/kit/vite';
import tailwindcss from '@tailwindcss/vite';
import { defineConfig } from 'vitest/config';

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},
			adapter: adapter(),
			csp: {
				mode: 'nonce',
				directives: {
					'default-src': ['self'], 'script-src': ['self'], 'connect-src': ['self'], 'img-src': ['self', 'data:', 'blob:'], 'font-src': ['self', 'data:'],
					// Balkenlängen und Methodenfarben stehen als style am Element
					'style-src': ['self', 'unsafe-inline'],
					'object-src': ['none'], 'base-uri': ['self'], 'form-action': ['self'], 'frame-ancestors': ['none']
				}
			}
		})
	],
	test: { include: ['src/**/*.test.ts'] }
});
