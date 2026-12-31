import prettier from 'eslint-config-prettier';
import path from 'node:path';
import css from '@eslint/css';
import js from '@eslint/js';
import svelte from 'eslint-plugin-svelte';
import { defineConfig, includeIgnoreFile } from 'eslint/config';
import globals from 'globals';
import ts from 'typescript-eslint';
import noComments from './eslint/no-comments.js';

const gitignorePath = path.resolve(import.meta.dirname, '.gitignore');

const SCRIPTS = ['**/*.{js,ts,svelte}'];
const STYLESHEETS = ['**/*.css'];

export default defineConfig(
	includeIgnoreFile(gitignorePath),
	{
		files: SCRIPTS,
		extends: [
			js.configs.recommended,
			ts.configs.recommended,
			svelte.configs.recommended,
			prettier,
			svelte.configs.prettier
		],
		languageOptions: { globals: { ...globals.browser, ...globals.node } }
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
		plugins: { site: noComments },
		rules: { 'site/no-comments': 'error' }
	},
	{
		files: ['**/*.svelte', '**/*.svelte.ts', '**/*.svelte.js'],
		languageOptions: {
			parserOptions: {
				projectService: true,
				extraFileExtensions: ['.svelte'],
				parser: ts.parser
			}
		}
	},
	{
		files: SCRIPTS,
		rules: {
			'no-nested-ternary': 'error'
		}
	}
);
