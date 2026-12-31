import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

const isLibraryFile = (filename: string) => filename.split(/[/\\]/).includes('node_modules');

export default defineConfig({
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) => (isLibraryFile(filename) ? undefined : true)
			},
			adapter: adapter(),
			typescript: {
				config: (config) => ({ ...config, include: [...config.include, '../scripts/**/*.ts'] })
			}
		})
	]
});
