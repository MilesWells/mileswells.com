import { GENRE_CRATES, type Album, type Format } from './collection.ts';
import albumData from './albums.json' with { type: 'json' };
import missingCoverData from './missing-covers.json' with { type: 'json' };

const FORMATS: readonly Format[] = ['vinyl', 'cd'];

function findKnown<Known extends string>(known: readonly Known[], name: string): Known {
	const match = known.find((candidate) => candidate === name);
	if (!match) throw new Error(`albums.json has an unknown name: ${name}`);
	return match;
}

export const albums: Album[] = albumData.map((album) => ({
	...album,
	genreCrate: findKnown(GENRE_CRATES, album.genreCrate),
	copies: album.copies.map((copy) => ({ ...copy, format: findKnown(FORMATS, copy.format) }))
}));

const missingCoverIds = new Set<string>(missingCoverData);

export const SMALLEST_COVER_IS_ENOUGH = '32px';

export const hasCover = (album: Album) => !missingCoverIds.has(album.id);
