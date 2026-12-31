const TOOL_DIRECTIVE =
	/^\s*(eslint-disable|eslint-enable|@ts-expect-error|prettier-ignore|svelte-ignore|\/ <reference )/;
const DIRECTIVE_EXPLANATION = /\s--\s/;
const STYLE_STRING_OR_COMMENT = /(["'])(?:\\.|(?!\1).)*\1|\/\*[\s\S]*?\*\//g;

const isBareToolDirective = (text) =>
	TOOL_DIRECTIVE.test(text) && !DIRECTIVE_EXPLANATION.test(text);

const findStyleComments = (styleText) =>
	[...styleText.matchAll(STYLE_STRING_OR_COMMENT)].filter(([match]) => match.startsWith('/*'));

export default {
	rules: {
		'no-comments': {
			meta: {
				type: 'suggestion',
				docs: {
					description:
						'Code says what it does through names, types, and tests. Only tool directives may be comments.'
				},
				messages: {
					comment:
						'Comments are banned. Say it with a name, a type, or a test, or break up a function that is hard to name.'
				},
				schema: []
			},
			create({ report, sourceCode }) {
				const reportComment = (loc) => report({ loc, messageId: 'comment' });

				const reportCommentsOutsideMarkup = () => {
					const comments = sourceCode.getAllComments?.() ?? sourceCode.comments;
					for (const { value, loc } of comments)
						if (!isBareToolDirective(value)) reportComment(loc);
				};

				return {
					Program: reportCommentsOutsideMarkup,
					StyleSheet: reportCommentsOutsideMarkup,
					SvelteHTMLComment({ value, loc }) {
						if (!isBareToolDirective(value)) reportComment(loc);
					},
					'SvelteStyleElement > SvelteText'({ value, range: [styleStart] }) {
						for (const { 0: comment, index } of findStyleComments(value)) {
							const start = styleStart + index;
							reportComment({
								start: sourceCode.getLocFromIndex(start),
								end: sourceCode.getLocFromIndex(start + comment.length)
							});
						}
					}
				};
			}
		}
	}
};
