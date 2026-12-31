import prettier from 'eslint-config-prettier';
import path from 'node:path';
import css from '@eslint/css';
import js from '@eslint/js';
import betterTailwindcss from 'eslint-plugin-better-tailwindcss';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';
import standard from '@ai-standard/checks/eslint';
import typeRules from '@ai-standard/checks/eslint/type-rules';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

const SCRIPTS = ['**/*.{js,ts,svelte}'];
const STYLESHEETS = ['**/*.css'];

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	{
		files: SCRIPTS,
		extends: [
			js.configs.recommended,
			ts.configs.recommendedTypeChecked,
			svelte.configs.recommended,
			prettier,
			svelte.configs.prettier
		],
		languageOptions: {
			globals: { ...globals.browser, ...globals.node },
			parserOptions: { projectService: true, extraFileExtensions: ['.svelte'] }
		},
		rules: typeRules
	},
	{
		name: 'typescript-already-reports-undefined-names',
		files: SCRIPTS,
		rules: { 'no-undef': 'off' }
	},
	{
		files: STYLESHEETS,
		plugins: { css },
		language: 'css/css',
		languageOptions: { tolerant: true }
	},
	{
		files: [...SCRIPTS, ...STYLESHEETS],
		plugins: { standard },
		rules: { 'standard/no-comments': 'error' }
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: { parser: ts.parser }
		}
	},
	{
		files: SCRIPTS,
		plugins: { 'better-tailwindcss': betterTailwindcss },
		settings: { 'better-tailwindcss': { entryPoint: 'src/routes/layout.css' } },
		rules: { 'better-tailwindcss/enforce-canonical-classes': 'error' }
	},
	{
		files: SCRIPTS,
		rules: {
			'no-nested-ternary': 'error'
		}
	}
);
