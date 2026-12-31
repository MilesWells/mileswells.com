import { crossfade, type CrossfadeParams, type TransitionConfig } from 'svelte/transition';

export type FlightParams = CrossfadeParams & {
	key: string;
	appearanceOrder?: number;
};

type Flight = (node: Element, params: FlightParams) => () => TransitionConfig;

const HIDDEN = 0;
const SOLID = 1;

const withOpacity =
	(
		flight: Flight,
		opacity: typeof HIDDEN | typeof SOLID,
		flightsWithOneEnd: WeakSet<TransitionConfig>
	): Flight =>
	(node, params) => {
		const start = flight(node, params);
		return () => {
			const config = start();
			const { css } = config;
			if (!css || flightsWithOneEnd.has(config)) return config;
			return {
				...config,
				css: (t, u) => css(t, u).replace(/opacity:[^;]*/, `opacity: ${opacity}`)
			};
		};
	};

export function solidCrossfade({
	fallback,
	...options
}: CrossfadeParams & {
	fallback: (node: Element, params: FlightParams) => TransitionConfig;
}): [send: Flight, receive: Flight] {
	const flightsWithOneEnd = new WeakSet<TransitionConfig>();
	const [send, receive]: [Flight, Flight] = crossfade({
		...options,
		fallback: (node, params) => {
			const config = fallback(node, params as FlightParams);
			flightsWithOneEnd.add(config);
			return config;
		}
	});
	return [
		withOpacity(send, HIDDEN, flightsWithOneEnd),
		withOpacity(receive, SOLID, flightsWithOneEnd)
	];
}
