export type Place = { x: number; y: number; scale: number };

type ZoomFrame = Keyframe & { offset: number };

const FRAMES = 40;
const FLIGHT_THROUGH_THE_HOLE = Math.log(2.6);
const SPEED_AT_THE_LINK = 5;
const SPEED_THROUGH_THE_HOLE = 1.6;
const DRIFT_PER_MILLISECOND = 0.00008;

export const SPEED_WITHOUT_A_WAIT = 1.3;

const progressOf = (frame: number) => frame / FRAMES;
const easeInAndOut = (t: number) => t * t * (3 - 2 * t);

function glide(from: number, to: number, startSpeed: number, endSpeed: number, t: number) {
	const eased = easeInAndOut(t);
	return (
		from * (1 - eased) + to * eased + startSpeed * t * (1 - t) ** 2 - endSpeed * t * t * (1 - t)
	);
}

const toFrame = (offset: number, { x, y, scale }: Place): ZoomFrame => ({
	offset,
	transform: `translate(${x}px, ${y}px) scale(${scale})`
});

export const zoomFromLink = (link: Place, endSpeed: number): ZoomFrame[] =>
	Array.from({ length: FRAMES + 1 }, (_, frame) => {
		const t = progressOf(frame);
		const distanceLeft = 1 - easeInAndOut(t);
		return toFrame(t, {
			x: link.x * distanceLeft,
			y: link.y * distanceLeft,
			scale: Math.exp(glide(Math.log(link.scale), 0, SPEED_AT_THE_LINK, endSpeed, t))
		});
	});

export const zoomThroughHole = (startScale: number, startSpeed: number): Keyframe[] =>
	Array.from({ length: FRAMES + 1 }, (_, frame) => {
		const t = progressOf(frame);
		const growth = glide(0, FLIGHT_THROUGH_THE_HOLE, startSpeed, SPEED_THROUGH_THE_HOLE, t);
		return toFrame(t, { x: 0, y: 0, scale: startScale * Math.exp(growth) });
	});

export const scaleAfterDrift = (time: number) => 1 + DRIFT_PER_MILLISECOND * time;

export const speedOfDrift = (scale: number, duration: number) =>
	(DRIFT_PER_MILLISECOND / scale) * duration;

export function zoomFromLinkThenDrift(
	link: Place,
	zoomTime: number,
	driftTime: number
): Keyframe[] {
	const zoomShare = zoomTime / (zoomTime + driftTime);
	const zoom = zoomFromLink(link, speedOfDrift(1, zoomTime));
	return [
		...zoom.map((frame) => ({ ...frame, offset: frame.offset * zoomShare })),
		toFrame(1, { x: 0, y: 0, scale: scaleAfterDrift(driftTime) })
	];
}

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
