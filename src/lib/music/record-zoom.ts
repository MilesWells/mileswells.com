export type Place = { x: number; y: number; scale: number };

const FRAMES = 40;
const FILLS_THE_SCREEN = Math.log(1);
const FLOWN_THROUGH = Math.log(2.6);
const SPEED_AT_THE_LINK = 5;
const SPEED_AS_IT_FILLS_THE_SCREEN = 1.3;
const SPEED_THROUGH_THE_HOLE = 1.6;

const progressOf = (frame: number) => frame / FRAMES;
const easeInAndOut = (t: number) => t * t * (3 - 2 * t);

function glide(from: number, to: number, startSpeed: number, endSpeed: number, t: number) {
	const eased = easeInAndOut(t);
	return (
		from * (1 - eased) + to * eased + startSpeed * t * (1 - t) ** 2 - endSpeed * t * t * (1 - t)
	);
}

const toFrame = (offset: number, { x, y, scale }: Place): Keyframe => ({
	offset,
	transform: `translate(${x}px, ${y}px) scale(${scale})`
});

export const zoomFromLink = (link: Place): Keyframe[] =>
	Array.from({ length: FRAMES + 1 }, (_, frame) => {
		const t = progressOf(frame);
		const distanceLeft = 1 - easeInAndOut(t);
		return toFrame(t, {
			x: link.x * distanceLeft,
			y: link.y * distanceLeft,
			scale: Math.exp(
				glide(
					Math.log(link.scale),
					FILLS_THE_SCREEN,
					SPEED_AT_THE_LINK,
					SPEED_AS_IT_FILLS_THE_SCREEN,
					t
				)
			)
		});
	});

export const zoomThroughHole = (speedRatio: number): Keyframe[] =>
	Array.from({ length: FRAMES + 1 }, (_, frame) => {
		const t = progressOf(frame);
		const startSpeed = SPEED_AS_IT_FILLS_THE_SCREEN * speedRatio;
		const scale = Math.exp(
			glide(FILLS_THE_SCREEN, FLOWN_THROUGH, startSpeed, SPEED_THROUGH_THE_HOLE, t)
		);
		return toFrame(t, { x: 0, y: 0, scale });
	});

const HOLE_FRAMES = 80;
const SPINDLE_HOLE = 0.01;
const HOLE_ACCELERATION = 2.7;

export function openHole(): { hole: Keyframe[]; viewThroughHole: Keyframe[] } {
	const sizes = Array.from({ length: HOLE_FRAMES + 1 }, (_, frame) =>
		Math.max(SPINDLE_HOLE, (frame / HOLE_FRAMES) ** HOLE_ACCELERATION)
	);
	return {
		hole: sizes.map((size) => ({ transform: `scale(${size})` })),
		viewThroughHole: sizes.map((size) => ({ transform: `scale(${1 / size})` }))
	};
}

export function joinZooms(first: Keyframe[], firstShare: number, second: Keyframe[]): Keyframe[] {
	const place = (frames: Keyframe[], start: number, share: number) =>
		frames.map((frame) => ({ ...frame, offset: start + (frame.offset as number) * share }));
	return [...place(first, 0, firstShare), ...place(second, firstShare, 1 - firstShare).slice(1)];
}
