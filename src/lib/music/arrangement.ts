import { motion } from './motion.svelte.ts';

export const LAYERS_BETWEEN_NEIGHBORS = 100;

const MOVE_TIME = 700;
const LONGEST_WAIT = 250;
const FADE_TIME = 300;
const LIFT_TIME = 380;
const DROP_TIME = 550;
const DROP_DELAY_SO_ROOM_IS_MADE_FIRST = 200;
const ABOVE_THE_CRATE = '0 -45%';
const SOLID_FROM_CRATE_TO = 0.4;

type Place = {
	element: HTMLElement;
	parent: HTMLElement;
	left: number;
	top: number;
	width: number;
	height: number;
	opacity: number;
	isHidden: boolean;
	layer: string;
	shade: number;
};

export type Arrangement = Map<string, Place>;

const PIECES_IN_CURRENT_VIEW = '[data-piece]:not([inert] *)';
const PIECES_THAT_STAY = '[data-piece]:not([inert], [inert] *)';

export const readArrangement = (main: HTMLElement) => readPlaces(main, PIECES_IN_CURRENT_VIEW);

function readPlaces(main: HTMLElement, selector: string): Arrangement {
	const pieces = main.querySelectorAll<HTMLElement>(selector);
	return new Map(
		Array.from(pieces, (element) => {
			const { left, top, width, height } = element.getBoundingClientRect();
			const { opacity, visibility, zIndex: layer } = getComputedStyle(element);
			return [
				element.dataset.piece!,
				{
					element,
					parent: element.parentElement!,
					left,
					top,
					width,
					height,
					opacity: Number(opacity),
					isHidden: visibility === 'hidden',
					layer,
					shade: readShade(element)
				}
			];
		})
	);
}

function readShade(element: HTMLElement): number {
	const overlay = getComputedStyle(element, '::after');
	if (overlay.content !== 'none') return Number(overlay.opacity);
	const [, brightness = '1'] = /brightness\((.+?)\)/.exec(getComputedStyle(element).filter) ?? [];
	return 1 - Number(brightness);
}

let moves: Animation[] = [];

export function moveFrom(before: Arrangement, main: HTMLElement): void {
	for (const move of moves) move.cancel();
	moves = [];
	const after = readPlaces(main, PIECES_THAT_STAY);
	for (const { element } of after.values()) delete element.dataset.hasMovedOn;
	for (const [piece, { element }] of before) {
		const newElement = after.get(piece)?.element;
		if (!newElement || newElement === element) continue;
		if (element.inert) element.remove();
		else element.dataset.hasMovedOn = '';
	}
	if (motion.isReduced) return;

	const isOldViewLeaving = [...before.values()].some(({ element }) => element.closest('[inert]'));
	const findUntransformedPlace = createUntransformedPlaceFinder();
	const starts = [...after].map(([piece, place]) => {
		const old = before.get(piece);
		return { place, old, untransformed: old && findUntransformedPlace(place.element) };
	});
	moves = starts.flatMap(({ place, old, untransformed }, i) => {
		if (!old || !untransformed) {
			if (!isSeen(place)) return [];
			return isOldViewLeaving ? fadeIn(place.element) : dropIn(place, i / starts.length);
		}
		if (isSamePlace(old, place) || isNeverSeen(old, place)) return [];
		keepCoverInSight(old, place);
		const timing: KeyframeAnimationOptions = {
			duration: MOVE_TIME,
			delay: (i / starts.length) * LONGEST_WAIT,
			easing: 'cubic-bezier(0.5, 0, 0.15, 1)',
			fill: 'backwards'
		};
		const move = place.element.animate(
			[
				{
					offset: 0,
					transform: toTransform(old, untransformed),
					opacity: old.opacity,
					...(old.isHidden || place.isHidden ? { visibility: 'visible' } : {})
				}
			],
			timing
		);
		return [move, ...changeLayerOnTheWay(old, place, timing)];
	});
	const removed = [...before.values()].filter(
		(place) => !place.element.isConnected && isSeen(place)
	);
	const taken = removed.filter(({ element }) => !after.has(element.dataset.piece!));
	taken.forEach((place, i) => {
		putBackWhereItStood(place, main);
		leave(place, i / taken.length);
	});
}

const DARKEST_SHADE_IN_FRONT = 0.3;

const SHARED_WAIT_SO_NEIGHBORS_KEEP_THEIR_ORDER = LONGEST_WAIT / 2;

const wasInFront = ({ shade, isHidden }: Place) => !isHidden && shade < DARKEST_SHADE_IN_FRONT;

function changeLayerOnTheWay(old: Place, place: Place, timing: KeyframeAnimationOptions) {
	const { element } = place;
	const changes: Animation[] = [];
	if (old.layer !== place.layer)
		changes.push(
			element.animate([{ offset: 0, zIndex: old.layer }], {
				...timing,
				delay: SHARED_WAIT_SO_NEIGHBORS_KEEP_THEIR_ORDER
			})
		);
	if (wasInFront(old) && old.shade !== place.shade)
		changes.push(
			element.animate([{ offset: 0, opacity: old.shade }], { ...timing, pseudoElement: '::after' })
		);
	return changes;
}

function keepCoverInSight(old: Place, place: Place) {
	const oldCover = old.element.querySelector('img');
	const cover = place.element.querySelector('img');
	if (!oldCover || !cover || oldCover === cover) return;
	const isShrinking = old.width > place.width;
	if (isShrinking) {
		cover.decoding = 'sync';
		cover.sizes = oldCover.sizes;
	}
	cover.loading = 'eager';
}

type UntransformedPlace = Pick<Place, 'left' | 'top' | 'width' | 'height'>;

function createUntransformedPlaceFinder() {
	const parentRects = new Map<Element, DOMRect>();
	return (element: HTMLElement): UntransformedPlace => {
		const parent = element.offsetParent!;
		const parentRect = parentRects.get(parent) ?? parent.getBoundingClientRect();
		parentRects.set(parent, parentRect);
		return {
			left: parentRect.left + element.offsetLeft,
			top: parentRect.top + element.offsetTop,
			width: element.offsetWidth,
			height: element.offsetHeight
		};
	};
}

function toTransform(old: Place, untransformed: UntransformedPlace): string {
	const x = old.left + old.width / 2 - (untransformed.left + untransformed.width / 2);
	const y = old.top + old.height - (untransformed.top + untransformed.height);
	return `translate(${x}px, ${y}px) scale(${old.width / untransformed.width})`;
}

const isSamePlace = (a: Place, b: Place) =>
	Math.abs(a.left - b.left) < 1 &&
	Math.abs(a.top - b.top) < 1 &&
	Math.abs(a.width - b.width) < 1 &&
	a.opacity === b.opacity;

const isSeen = ({ left, top, width, height, opacity, isHidden }: Place) =>
	!isHidden &&
	opacity > 0 &&
	left < innerWidth &&
	left + width > 0 &&
	top < innerHeight &&
	top + height > 0;

const isNeverSeen = (a: Place, b: Place) => !isSeen(a) && !isSeen(b);

const fadeIn = (element: HTMLElement) =>
	element.animate([{ offset: 0, opacity: 0 }], {
		duration: FADE_TIME,
		delay: MOVE_TIME * 0.6,
		fill: 'backwards'
	});

const dropIn = ({ element, opacity }: Place, turn: number) =>
	element.animate(
		[
			{ offset: 0, opacity: 0, translate: ABOVE_THE_CRATE },
			{ offset: 1 - SOLID_FROM_CRATE_TO, opacity }
		],
		{
			duration: DROP_TIME,
			delay: DROP_DELAY_SO_ROOM_IS_MADE_FIRST + turn * LONGEST_WAIT,
			easing: 'cubic-bezier(0.3, 1.4, 0.5, 1)',
			fill: 'backwards'
		}
	);

function putBackWhereItStood({ element, parent, ...place }: Place, main: HTMLElement) {
	element.inert = true;
	if (parent.isConnected) return parent.append(element);
	const { left, top } = main.getBoundingClientRect();
	Object.assign(element.style, {
		position: 'absolute',
		left: `${place.left - left}px`,
		top: `${place.top - top}px`,
		width: `${place.width}px`,
		height: `${place.height}px`,
		transform: 'none'
	});
	main.append(element);
}

function leave({ element, opacity }: Place, turn: number) {
	const isCrate = 'fadesWhenRemoved' in element.dataset;
	const keyframes = isCrate
		? [{ offset: 1, opacity: 0 }]
		: [
				{ offset: SOLID_FROM_CRATE_TO, opacity },
				{ offset: 1, opacity: 0, translate: ABOVE_THE_CRATE }
			];
	element.animate(keyframes, {
		duration: LIFT_TIME,
		delay: turn * LONGEST_WAIT,
		easing: 'ease-in',
		fill: 'forwards'
	}).onfinish = () => element.remove();
}
