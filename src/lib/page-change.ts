import type { OnNavigate } from '@sveltejs/kit';

type Animate = (navigation: OnNavigate) => Promise<void> | undefined;

let animate: Animate | undefined;

export function animatePageChangesWith(newAnimate: Animate) {
	animate = newAnimate;
}

export function animatePageChange(navigation: OnNavigate) {
	const from = navigation.from?.route.id;
	const to = navigation.to?.route.id;
	if (from && to && from !== to) return animate?.(navigation);
}
