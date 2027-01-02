import { asset } from '$app/paths';
import { hasCover } from './albums.ts';
import type { Album } from './collection.ts';

export const COVER_WIDTHS = [96, 250, 500];
const CLOSE_UP_WIDTHS = [...COVER_WIDTHS, 1200];
export const CLOSE_UP_SIZES = '(max-width: 760px) 58vw, 38vw';

const FOCUS_REST_TIME = 200;

export const toCoverUrl = (album: Album, width: number) =>
	asset(`/music/covers/${album.id}-${width}.webp`);

const toSrcset = (album: Album, widths: number[]) =>
	widths.map((width) => `${toCoverUrl(album, width)} ${width}w`).join(', ');

export const toCoverSrcset = (album: Album) => toSrcset(album, COVER_WIDTHS);
export const toCloseUpSrcset = (album: Album) => toSrcset(album, CLOSE_UP_WIDTHS);

function loadCloseUpCover(album: Album) {
	const cover = new Image();
	cover.sizes = CLOSE_UP_SIZES;
	cover.srcset = toCloseUpSrcset(album);
}

export const loadCloseUpCoverOnPressOrRestingFocus = (album: Album) => (record: HTMLElement) => {
	if (!hasCover(album)) return;
	let focusRest: ReturnType<typeof setTimeout> | undefined;

	const load = () => loadCloseUpCover(album);
	const loadOnceFocusRests = () => (focusRest = setTimeout(load, FOCUS_REST_TIME));
	const forgetFocus = () => clearTimeout(focusRest);

	record.addEventListener('pointerdown', load);
	record.addEventListener('focus', loadOnceFocusRests);
	record.addEventListener('blur', forgetFocus);
	return () => {
		forgetFocus();
		record.removeEventListener('pointerdown', load);
		record.removeEventListener('focus', loadOnceFocusRests);
		record.removeEventListener('blur', forgetFocus);
	};
};
