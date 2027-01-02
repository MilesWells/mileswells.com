<script lang="ts">
	import { flushSync, onMount } from 'svelte';
	import { cubicInOut, quadOut } from 'svelte/easing';
	import type { EasingFunction, TransitionConfig } from 'svelte/transition';
	import { onNavigate } from '$app/navigation';
	import { parseAddress } from '$lib/music/browse';
	import type { Album } from '$lib/music/collection';
	import { CLOSE_UP_SIZES } from '$lib/music/covers';
	import { closeSleeveToCrate, openSleeveFromCrate } from '$lib/music/flight';
	import { moveTime } from '$lib/music/motion.svelte';
	import {
		BROWSE_TIME,
		DISC_OUT_TIME,
		DISC_RETURN_TIME,
		SLEEVE_FLIGHT_TIME
	} from '$lib/music/record-times';
	import { playSound } from '$lib/music/sound.svelte';
	import Disc from './Disc.svelte';
	import Sleeve from './Sleeve.svelte';

	type Props = { album: Album; browseStep: -1 | 0 | 1 };
	let { album, browseStep }: Props = $props();

	type Stage = 'sleeve flies' | 'disc is out' | 'disc returns';
	let stage = $state<Stage>('sleeve flies');

	onMount(() => void playSound('sleeve'));

	function bringOutDisc() {
		stage = 'disc is out';
		void playSound('needle');
	}

	let isSlidingAside = false;
	let reportDiscInSleeve: (() => void) | undefined;

	onNavigate(({ to }) => {
		const isPutBack =
			to?.route.id === '/sweet-tunes' && parseAddress(to.url.searchParams).albumId === null;
		if (isSlidingAside || !isPutBack) return;
		void playSound('sleeve');
		if (stage !== 'disc is out') return;
		const discInSleeve = new Promise<void>((resolve) => (reportDiscInSleeve = resolve));
		flushSync(() => (stage = 'disc returns'));
		return discInSleeve;
	});

	const STAY_IN_PLACE: TransitionConfig = { duration: 0 };

	const slideTowards = (side: number): TransitionConfig => ({
		duration: moveTime(BROWSE_TIME),
		easing: quadOut,
		css: (t, u) => `opacity: ${t}; transform: translateX(${side * u * 30}%)`
	});

	const comeInWhileBrowsing = (_record: Element) =>
		browseStep === 0 ? STAY_IN_PLACE : slideTowards(browseStep);
	const leaveWhileBrowsing = (_record: Element) =>
		browseStep === 0 ? STAY_IN_PLACE : slideTowards(-browseStep);

	const flight = $derived({ key: album.id, duration: moveTime(SLEEVE_FLIGHT_TIME) });
	const comeFromCrate = (sleeve: Element) =>
		browseStep === 0 ? openSleeveFromCrate(sleeve, flight) : STAY_IN_PLACE;
	const returnToCrate = (sleeve: Element) =>
		browseStep === 0 ? closeSleeveToCrate(sleeve, flight) : STAY_IN_PLACE;

	type Slide = { duration: number; easing: EasingFunction };
	const slideDisc = (_disc: Element, { duration, easing }: Slide) => ({
		duration: moveTime(duration),
		easing,
		css: (t: number, u: number) =>
			`opacity: ${t === 0 ? 0 : 1}; transform: translateX(calc(${-u} * var(--way-out-of-sleeve)))`
	});

	const rollDisc = (roll: Element, slide: Slide) => ({
		...slideDisc(roll, slide),
		css: (_t: number, u: number) => `transform: rotate(${-u * 200}deg)`
	});

	const discReturn = $derived({
		duration: browseStep === 0 ? DISC_RETURN_TIME : 0,
		easing: cubicInOut
	});
</script>

<div
	class="sleeve-and-disc"
	in:comeInWhileBrowsing|global
	out:leaveWhileBrowsing|global
	onoutrostart={() => (isSlidingAside = browseStep !== 0)}
>
	<div class="disc-in-sight" data-format={album.copy.format}>
		{#if stage === 'disc is out'}
			<div
				class="disc"
				in:slideDisc|global={{ duration: DISC_OUT_TIME, easing: quadOut }}
				out:slideDisc|global={discReturn}
				onoutroend={() => reportDiscInSleeve?.()}
			>
				<div
					in:rollDisc|global={{ duration: DISC_OUT_TIME, easing: quadOut }}
					out:rollDisc|global={discReturn}
				>
					<Disc {album} format={album.copy.format} />
				</div>
			</div>
		{/if}
	</div>

	<div class="sleeve" in:comeFromCrate|global onintroend={bringOutDisc} out:returnToCrate|global>
		<Sleeve {album} sizes={CLOSE_UP_SIZES} loadsFirst isCloseUp />
	</div>
</div>

<style>
	.sleeve-and-disc {
		position: relative;
		grid-area: 1 / 1;
	}

	.sleeve {
		position: relative;
	}

	.disc-in-sight {
		position: absolute;
		inset: 0;
	}

	.disc {
		--way-out-of-sleeve: calc(50 / 96 * 100%);
		position: absolute;
		top: 2%;
		left: 52%;
		width: 96%;
		overflow: clip;
		overflow-clip-margin: 3.25rem;
	}

	.disc-in-sight[data-format='cd'] {
		--cover-width: calc(12 / 13.7 * 100%);
		--cover-left: calc(1.45 / 13.7 * 100%);
		clip-path: inset(-100vmax -100vmax -100vmax calc(var(--cover-left) + var(--cover-width)));
	}

	.disc-in-sight[data-format='cd'] .disc {
		--way-out-of-sleeve: 52%;
		left: calc(var(--cover-left) + var(--cover-width) * 0.52);
		width: var(--cover-width);
	}
</style>
