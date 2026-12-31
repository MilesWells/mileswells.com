import type { Album } from './collection.ts';
import albumData from './albums.json';
import missingCoverData from './missing-covers.json';

export const albums = albumData as Album[];

const missingCoverIds = new Set<string>(missingCoverData);

export const SMALLEST_COVER_IS_ENOUGH = '32px';

export const hasCover = (album: Album) => !missingCoverIds.has(album.id);
