import type { Handle } from '@sveltejs/kit';

const FONT_THAT_ONLY_NOTES_USE = 'caveat';

export const handle: Handle = ({ event, resolve }) =>
	resolve(event, {
		preload: ({ type, path }) =>
			type === 'font' &&
			path.includes('-latin-wght-normal') &&
			!path.includes(FONT_THAT_ONLY_NOTES_USE)
	});
