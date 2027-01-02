import type { Album } from './collection';

export type TunedCrate = {
	albums: Album[];
	front: number;
	target: number;
	position: number;
	moveTo: (place: number) => void;
	settle: () => void;
};

class Tuner {
	crate = $state.raw<TunedCrate | null>(null);
}

export const tuner = new Tuner();
