declare module '@ai-standard/checks/eslint' {
	import type { ESLint } from 'eslint';

	const plugin: ESLint.Plugin;
	export default plugin;
}

declare module '@ai-standard/checks/eslint/type-rules' {
	import type { Linter } from 'eslint';

	const typeRules: Linter.RulesRecord;
	export default typeRules;
}
