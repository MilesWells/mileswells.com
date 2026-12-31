import { motion } from './motion.svelte.ts';

const MOVE_TIME = 700;
const LONGEST_WAIT = 250;
const FADE_TIME = 300;

type Place = {
	element: HTMLElement;
	left: number;
	top: number;
	width: number;
	height: number;
	opacity: number;
};

export type Arrangement = Map<string, Place>;

const PIECES_IN_CURRENT_VIEW = '[data-piece]:not([inert] *)';

export function readArrangement(main: HTMLElement): Arrangement {
	const pieces = main.querySelectorAll<HTMLElement>(PIECES_IN_CURRENT_VIEW);
	return new Map(
		Array.from(pieces, (element) => {
			const { left, top, width, height } = element.getBoundingClientRect();
			const opacity = Number(getComputedStyle(element).opacity);
			return [element.dataset.piece!, { element, left, top, width, height, opacity }];
		})
	);
}

let moves: Animation[] = [];

export function moveFrom(before: Arrangement, main: HTMLElement): void {
	for (const move of moves) move.cancel();
	moves = [];
	const after = readArrangement(main);
	for (const { element } of after.values()) delete element.dataset.hasMovedOn;
	for (const [piece, { element }] of before) {
		const newElement = after.get(piece)?.element;
		if (newElement && newElement !== element) element.dataset.hasMovedOn = '';
	}
	if (motion.isReduced) return;

	const isOldViewLeaving = [...before.values()].some(({ element }) => element.closest('[inert]'));
	const fadeInDelay = isOldViewLeaving ? MOVE_TIME * 0.6 : 0;
	const findUntransformedPlace = createUntransformedPlaceFinder();
	const starts = [...after].map(([piece, place]) => {
		const old = before.get(piece);
		return { place, old, untransformed: old && findUntransformedPlace(place.element) };
	});
	moves = starts.flatMap(({ place, old, untransformed }, i) => {
		if (!old || !untransformed) return fadeIn(place.element, fadeInDelay);
		if (isSamePlace(old, place) || isNeverSeen(old, place)) return [];
		return place.element.animate(
			[
				{
					offset: 0,
					transform: toTransform(old, untransformed),
					opacity: old.opacity,
					visibility: 'visible'
				}
			],
			{
				duration: MOVE_TIME,
				delay: (i / starts.length) * LONGEST_WAIT,
				easing: 'cubic-bezier(0.5, 0, 0.15, 1)',
				fill: 'backwards'
			}
		);
	});
	for (const place of before.values()) {
		if (!place.element.isConnected && 'fadesWhenRemoved' in place.element.dataset) {
			fadeOutWhereItStood(place, main);
		}
	}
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

const isSeen = ({ left, top, width, height, opacity }: Place) =>
	opacity > 0 && left < innerWidth && left + width > 0 && top < innerHeight && top + height > 0;

const isNeverSeen = (a: Place, b: Place) => !isSeen(a) && !isSeen(b);

const fadeIn = (element: HTMLElement, delay: number) =>
	element.animate([{ offset: 0, opacity: 0 }], { duration: FADE_TIME, delay, fill: 'backwards' });

function fadeOutWhereItStood({ element, left, top, width, height }: Place, main: HTMLElement) {
	const mainRect = main.getBoundingClientRect();
	Object.assign(element.style, {
		position: 'absolute',
		left: `${left - mainRect.left}px`,
		top: `${top - mainRect.top}px`,
		width: `${width}px`,
		height: `${height}px`
	});
	element.inert = true;
	main.append(element);
	element.animate([{ offset: 1, opacity: 0 }], FADE_TIME).onfinish = () => element.remove();
}
