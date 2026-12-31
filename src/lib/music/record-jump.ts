import { flushSync, mount, unmount } from 'svelte';
import type { OnNavigate } from '@sveltejs/kit';
import RecordJump from '../components/music/RecordJump.svelte';
import { readSavedChoiceIfStorageIsAllowed } from './motion-choice.ts';
import {
	openHole,
	scaleAfterDrift,
	speedOfDrift,
	SPEED_WITHOUT_A_WAIT,
	zoomFromLink,
	zoomFromLinkThenDrift,
	zoomThroughHole,
	type Place
} from './record-zoom.ts';
import { flyThroughStars, type Direction } from './star-tunnel.ts';

const LIFT_TIME = 800;
const TURN_TIME = 1320;
const LONGEST_WAIT_FOR_COVERS = 8000;
const DIVE_TIME = 520;
const ARRIVAL_TIME = 800;
const LONGEST_STAGGER = 200;

const DEPARTURE_TIME = 420;
const CLOSING_TIME = 420;
const LANDING_TIME = 700;

const SPEED_UP = 'cubic-bezier(0.5, 0, 0.9, 0.5)';
const SLOW_DOWN = 'cubic-bezier(0.2, 0.7, 0.2, 1)';

const VEIL_OPACITY = 0.7;
const RECEDED: Keyframe = { transform: 'scale(0.94)' };
const HEADER_AWAY: Keyframe = { transform: 'translateY(-12px)', opacity: 0 };
const IN_PLACE: Keyframe = { transform: 'none', opacity: 1 };

const DISC_OVERFILLS_SCREEN_BY = 1.06;
const RECORD_LINK_ICON = 'main a[href$="/music"] svg';
const SWEET_TUNES = '.sweet-tunes';
const LANDING_PAGE = `main:not(${SWEET_TUNES} main)`;

const findPage = (isSweetTunes: boolean) =>
	document.querySelector<HTMLElement>(isSweetTunes ? SWEET_TUNES : LANDING_PAGE)!;

const isMotionReduced = () =>
	(readSavedChoiceIfStorageIsAllowed() ??
		(matchMedia('(prefers-reduced-motion: reduce)').matches ? 'reduced' : 'full')) === 'reduced';

function findLinkPlace(diagonal: number): Place {
	const icon = document.querySelector(RECORD_LINK_ICON)?.getBoundingClientRect();
	const isOnScreen = icon && icon.bottom > 0 && icon.top < innerHeight;
	if (!isOnScreen) return { x: 0, y: 0, scale: 0.01 };
	return {
		x: icon.left + (icon.width - innerWidth) / 2,
		y: icon.top + (icon.height - innerHeight) / 2,
		scale: icon.width / diagonal
	};
}

function atVanishingPoint(node: Element): Keyframe {
	const { left, top, width, height } = node.getBoundingClientRect();
	const x = (innerWidth - width) / 2 - left;
	const y = (innerHeight - height) / 2 - top;
	return { transform: `translate(${x}px, ${y}px) scale(0.01)`, opacity: 0 };
}

const isInView = (node: Element) => {
	const { left, right, top, bottom } = node.getBoundingClientRect();
	return bottom > 0 && right > 0 && top < innerHeight && left < innerWidth;
};

function findTravellers(sweetTunes: HTMLElement) {
	const crates = [...sweetTunes.querySelectorAll('[aria-label="Crates"] > li')].filter(isInView);
	return crates.length > 0 ? crates : [sweetTunes.querySelector('main')!];
}

function centerScalingOnScreen(page: HTMLElement) {
	const { left, top } = page.getBoundingClientRect();
	page.style.transformOrigin = `${innerWidth / 2 - left}px ${innerHeight / 2 - top}px`;
}

const finishOwnEntrance = (page: HTMLElement) =>
	page
		.getAnimations({ subtree: true })
		.filter(({ effect }) => effect?.getComputedTiming().endTime !== Infinity)
		.forEach((animation) => animation.finish());

const show = (...nodes: HTMLElement[]) =>
	nodes.forEach((node) => (node.style.visibility = 'visible'));

const hide = (...nodes: HTMLElement[]) =>
	nodes.forEach((node) => (node.style.visibility = 'hidden'));

function drawBeforeItIsNeeded(node: HTMLElement) {
	node.style.opacity = '0.01';
	node.style.transform = 'scale(0.01)';
	show(node);
}

const nextFrame = () => new Promise(requestAnimationFrame);
const pause = (time: number) => new Promise((resolve) => setTimeout(resolve, time));

async function loadWhatIsInView(page: HTMLElement) {
	const covers = [...page.querySelectorAll('img')].filter(isInView);
	await Promise.all([
		document.fonts.ready,
		...covers.map((cover) => cover.decode().catch(() => {}))
	]);
}

async function letPagePaintUnderCover() {
	await nextFrame();
	await nextFrame();
}

function createStage(direction: Direction) {
	const diagonal = Math.hypot(innerWidth, innerHeight) * DISC_OVERFILLS_SCREEN_BY;
	const component = mount(RecordJump, { target: document.body, props: { diagonal } });
	flushSync();
	const pieces = component.getPieces();
	const flight = flyThroughStars(pieces.stars, direction);
	const animations: Animation[] = [];

	function animate(node: Element, frames: Keyframe[], options: KeyframeAnimationOptions) {
		const animation = node.animate(frames, { fill: 'both', ...options });
		animations.push(animation);
		return animation;
	}

	function moveHole(duration: number, playback: PlaybackDirection) {
		const options = { duration, direction: playback };
		const { hole, viewThroughHole } = openHole();
		const { rim, sky, tunnel } = pieces;
		tunnel.style.opacity = '';
		show(rim, tunnel);
		animate(rim, [{ opacity: 0 }, { opacity: 1, offset: 0.3 }, { opacity: 1 }], options);
		animate(rim, hole, options);
		animate(sky, viewThroughHole, options);
		return animate(tunnel, hole, options);
	}

	return {
		...pieces,
		diagonal,
		flight,
		animate,
		moveHole,
		letClicksThrough: () => (pieces.stage.style.pointerEvents = 'none'),
		show,
		hide,
		remove() {
			flight.stop();
			animations.forEach((animation) => animation.cancel());
			unmount(component);
		}
	};
}

type Stage = ReturnType<typeof createStage>;
type Jump = {
	stage: Stage;
	outgoing: HTMLElement;
	swapPages: () => Promise<HTMLElement>;
	stopIfReplaced: () => void;
};

async function flyToSweetTunes({ stage, outgoing, swapPages, stopIfReplaced }: Jump) {
	const { animate, flight } = stage;

	stage.show(stage.veil, stage.disc);
	drawBeforeItIsNeeded(stage.rim);
	drawBeforeItIsNeeded(stage.tunnel);
	centerScalingOnScreen(outgoing);
	animate(stage.label, [{ rotate: '-160deg' }, { rotate: '200deg' }], {
		duration: TURN_TIME,
		iterations: Infinity
	});
	animate(stage.veil, [{ opacity: 0 }, { opacity: VEIL_OPACITY }], { duration: LIFT_TIME });
	const zoom = animate(
		stage.disc,
		zoomFromLinkThenDrift(findLinkPlace(stage.diagonal), LIFT_TIME, LONGEST_WAIT_FOR_COVERS),
		{ duration: LIFT_TIME + LONGEST_WAIT_FOR_COVERS }
	);
	await animate(outgoing, [{ transform: 'none' }, RECEDED], {
		duration: LIFT_TIME,
		easing: 'ease-in-out'
	}).finished;

	const incoming = await swapPages();
	finishOwnEntrance(incoming);
	await Promise.race([loadWhatIsInView(incoming), pause(LONGEST_WAIT_FOR_COVERS)]);
	await letPagePaintUnderCover();
	stopIfReplaced();

	const scale = scaleAfterDrift(Number(zoom.currentTime) - LIFT_TIME);
	animate(stage.disc, zoomThroughHole(scale, speedOfDrift(scale, DIVE_TIME)), {
		duration: DIVE_TIME
	});
	flight.changeSpeed(0.5, 1, DIVE_TIME);
	animate(stage.glow, [{ transform: 'scale(0.2)' }, { transform: 'scale(0.5)' }], {
		duration: DIVE_TIME
	});
	await stage.moveHole(DIVE_TIME, 'normal').finished;

	stage.hide(stage.veil, stage.disc, stage.rim);
	flight.changeSpeed(1, 0, ARRIVAL_TIME);
	animate(stage.glow, [{ opacity: 1 }, { transform: 'scale(0.05)', opacity: 0 }], {
		duration: ARRIVAL_TIME * 0.6,
		easing: 'ease-out'
	});
	animate(stage.tunnel, [{ opacity: 1 }, { opacity: 0 }], {
		duration: ARRIVAL_TIME,
		easing: 'ease-out'
	});
	animate(incoming.querySelector('header')!, [HEADER_AWAY, IN_PLACE], {
		duration: ARRIVAL_TIME * 0.7,
		delay: ARRIVAL_TIME * 0.3,
		easing: SLOW_DOWN
	});
	const arrivals = findTravellers(incoming).map((traveller, i, { length }) =>
		animate(traveller, [atVanishingPoint(traveller), { opacity: 1, offset: 0.25 }, IN_PLACE], {
			duration: ARRIVAL_TIME,
			delay: (i / length) * LONGEST_STAGGER,
			easing: SLOW_DOWN
		})
	);
	await Promise.all(arrivals.map(({ finished }) => finished));
}

async function returnToLandingPage({ stage, outgoing, swapPages }: Jump) {
	const { animate, flight } = stage;

	stage.show(stage.tunnel);
	flight.changeSpeed(0, 1, DEPARTURE_TIME);
	animate(stage.glow, [{ transform: 'scale(0)' }, { transform: 'scale(0.5)' }], {
		duration: DEPARTURE_TIME + CLOSING_TIME
	});
	animate(outgoing.querySelector('header')!, [IN_PLACE, HEADER_AWAY], {
		duration: DEPARTURE_TIME * 0.5
	});
	for (const traveller of findTravellers(outgoing))
		animate(traveller, [IN_PLACE, { opacity: 1, offset: 0.8 }, atVanishingPoint(traveller)], {
			duration: DEPARTURE_TIME,
			easing: SPEED_UP
		});
	await animate(stage.tunnel, [{ opacity: 0 }, { opacity: 1 }], {
		duration: DEPARTURE_TIME,
		easing: SPEED_UP
	}).finished;

	stage.show(stage.disc);
	animate(stage.label, [{ rotate: '200deg' }, { rotate: '-60deg' }], {
		duration: CLOSING_TIME + LANDING_TIME
	});
	animate(stage.disc, zoomThroughHole(1, (SPEED_WITHOUT_A_WAIT * CLOSING_TIME) / LANDING_TIME), {
		duration: CLOSING_TIME,
		direction: 'reverse'
	});
	await stage.moveHole(CLOSING_TIME, 'reverse').finished;

	const incoming = await swapPages();
	stage.hide(stage.rim, stage.tunnel);
	stage.show(stage.veil);
	centerScalingOnScreen(incoming);
	const link = findLinkPlace(stage.diagonal);
	animate(stage.veil, [{ opacity: VEIL_OPACITY }, { opacity: 0 }], { duration: LANDING_TIME });
	animate(incoming, [RECEDED, { transform: 'none' }], {
		duration: LANDING_TIME,
		easing: 'ease-in-out'
	});
	await animate(stage.disc, zoomFromLink(link, SPEED_WITHOUT_A_WAIT), {
		duration: LANDING_TIME,
		direction: 'reverse'
	}).finished;
}

let leaveCurrentJump: (() => void) | undefined;

export function jump(navigation: OnNavigate): Promise<void> | undefined {
	leaveCurrentJump?.();
	if (isMotionReduced()) return;

	return new Promise((letNavigationContinue) => {
		const isToSweetTunes = navigation.to?.route.id === '/music';
		const outgoing = findPage(!isToSweetTunes);
		const stage = createStage(isToSweetTunes ? 'forward' : 'backward');
		const pages = [outgoing];
		let isOver = false;

		function end() {
			if (isOver) return;
			isOver = true;
			leaveCurrentJump = undefined;
			removeEventListener('popstate', dropNavigationThatBackOvertook);
			stage.remove();
			for (const page of pages) page.style.transformOrigin = '';
		}
		const dropNavigationThatBackOvertook = end;
		leaveCurrentJump = end;
		addEventListener('popstate', dropNavigationThatBackOvertook);

		function stopIfReplaced() {
			if (isOver) throw new Error('A newer navigation replaced this one');
		}

		async function swapPages() {
			removeEventListener('popstate', dropNavigationThatBackOvertook);
			stage.letClicksThrough();
			outgoing.style.display = 'none';
			letNavigationContinue();
			await navigation.complete.catch(end);
			stopIfReplaced();
			const incoming = findPage(isToSweetTunes);
			pages.push(incoming);
			return incoming;
		}

		const play = isToSweetTunes ? flyToSweetTunes : returnToLandingPage;
		play({ stage, outgoing, swapPages, stopIfReplaced }).then(end, (error) => {
			if (isOver) return;
			end();
			letNavigationContinue();
			throw error;
		});
	});
}
