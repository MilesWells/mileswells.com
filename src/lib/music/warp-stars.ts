type Size = { width: number; height: number };

export type WarpStarsMessage =
	| ({ type: 'show'; canvas: OffscreenCanvas } & Size)
	| ({ type: 'resize' } & Size)
	| { type: 'move' }
	| { type: 'stop' }
	| { type: 'streak' };
