import { ESLint } from 'eslint';
import { expect, test } from './fixtures.ts';

test.skip(({ viewport }) => viewport!.width < 640, 'no browser, so one project is enough');

const eslint = new ESLint();

const SCRIPT = 'src/lib/jobs.ts';
const COMPONENT = 'src/lib/components/Pill.svelte';
const STYLESHEET = 'src/routes/layout.css';

async function countBannedComments(filePath: string, code: string) {
	const [{ messages }] = await eslint.lintText(code, { filePath });
	expect(messages.filter(({ fatal }) => fatal)).toEqual([]);
	return messages.filter(({ ruleId }) => ruleId === 'standard/no-comments').length;
}

for (const { place, filePath, code } of [
	{ place: 'a script line', filePath: SCRIPT, code: '// why\nexport {};' },
	{ place: 'JSDoc', filePath: SCRIPT, code: '/** why */\nexport const a = 1;' },
	{ place: 'a component script', filePath: COMPONENT, code: '<script>\n// why\n</script>' },
	{ place: 'markup', filePath: COMPONENT, code: '<!-- why -->\n<p>a</p>' },
	{ place: 'a component style', filePath: COMPONENT, code: '<style>\n/* why */\n</style>' },
	{
		place: 'a style value',
		filePath: COMPONENT,
		code: '<p>a</p><style>\np { color: red /* why */; }\n</style>'
	},
	{ place: 'a stylesheet', filePath: STYLESHEET, code: '/* why */\na { color: red; }' },
	{
		place: 'the explanation of a directive',
		filePath: SCRIPT,
		code: '// eslint-disable-next-line no-var -- why\nexport var a = 1;'
	}
]) {
	test(`bans a comment in ${place}`, async () => {
		expect(await countBannedComments(filePath, code)).toBe(1);
	});
}

for (const { what, filePath, code } of [
	{
		what: 'an ESLint directive',
		filePath: SCRIPT,
		code: '// eslint-disable-next-line no-var\nexport var a = 1;'
	},
	{
		what: 'a Svelte directive',
		filePath: COMPONENT,
		code: '<!-- svelte-ignore a11y_no_noninteractive_tabindex -->\n<p>a</p>'
	},
	{
		what: 'comment marks inside a style string',
		filePath: COMPONENT,
		code: "<p>a</p><style>\np::before { content: '/* a */'; }\n</style>"
	}
]) {
	test(`allows ${what}`, async () => {
		expect(await countBannedComments(filePath, code)).toBe(0);
	});
}
