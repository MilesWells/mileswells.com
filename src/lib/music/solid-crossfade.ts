import { crossfade, type CrossfadeParams, type TransitionConfig } from 'svelte/transition';

export type FlightParams = CrossfadeParams & { key: string };

type Flight = (node: Element, params: FlightParams) => () => TransitionConfig;

type FlightsOfOpenRecord = {
	leaveCrate: Flight;
	openFromCrate: Flight;
	closeToCrate: Flight;
	returnToCrate: Flight;
};

const HIDDEN = 0;
const SOLID = 1;

const withOpacity =
	(flight: Flight, opacity: typeof HIDDEN | typeof SOLID): Flight =>
	(node, params) => {
		const start = flight(node, params);
		return () => {
			const config = start();
			const { css } = config;
			if (!css) return config;
			return {
				...config,
				css: (t, u) => css(t, u).replace(/opacity:[^;]*/, `opacity: ${opacity}`)
			};
		};
	};

const appearOrDisappearAtOnce = () => ({ duration: 0 });

export function solidCrossfade(options: CrossfadeParams): FlightsOfOpenRecord {
	const [send, receive]: [Flight, Flight] = crossfade({
		...options,
		fallback: appearOrDisappearAtOnce
	});
	return {
		leaveCrate: withOpacity(send, HIDDEN),
		openFromCrate: withOpacity(receive, SOLID),
		closeToCrate: withOpacity(send, SOLID),
		returnToCrate: withOpacity(receive, HIDDEN)
	};
}
