import tailwindcss from '@tailwindcss/vite';
import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig, type BuildOptions } from 'vite';
import { z } from 'zod';

const isLibraryFile = (filename: string) => filename.split(/[/\\]/).includes('node_modules');

const SVELTE_RUNTIME = /svelte.src.internal.client/;
const CODE_THAT_PAGES_SHARE = /svelte.src|preload-helper|rolldown.runtime/;

const keepMusicOnlySvelteOffTheLandingPage: BuildOptions = {
	rolldownOptions: {
		treeshake: {
			moduleSideEffects: [{ test: SVELTE_RUNTIME, sideEffects: false }]
		},
		output: {
			codeSplitting: {
				groups: [{ name: 'shared', test: CODE_THAT_PAGES_SHARE, minShareCount: 2 }]
			}
		}
	}
};

const OTHER_WORKTREES = `${import.meta.dirname}/.claude/worktrees/**`;

const OTHER_TYPED_FILES = ['../scripts/**/*.ts', '../*.config.js', '../*.config.ts', '../*.d.ts'];

export default defineConfig({
	build: keepMusicOnlySvelteOffTheLandingPage,
	server: { watch: { ignored: [OTHER_WORKTREES] } },
	plugins: [
		tailwindcss(),
		sveltekit({
			compilerOptions: {
				runes: ({ filename }) => (isLibraryFile(filename) ? undefined : true)
			},
			adapter: adapter(),
			typescript: {
				config: ({ include, ...config }) => ({
					...config,
					include: [...z.array(z.string()).parse(include), ...OTHER_TYPED_FILES]
				})
			}
		})
	]
});
