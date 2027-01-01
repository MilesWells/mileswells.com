import { cubicOut } from 'svelte/easing';
import type { StarTunnelMessage } from './star-tunnel.ts';

const STAR_COUNT = 520;
const NEAREST_DEPTH = 0.03;
const STARS_CROSSED_PER_MILLISECOND = 0.0024;
const LONGEST_FRAME = 34;

const createStars = (colors: string[]) =>
	Array.from({ length: STAR_COUNT }, () => {
		const angle = Math.random() * Math.PI * 2;
		return {
			x: Math.cos(angle),
			y: Math.sin(angle),
			radius: 0.06 + Math.random() * 0.7,
			depth: NEAREST_DEPTH + Math.random() * (1 - NEAREST_DEPTH),
			color: colors[Math.floor(Math.random() * colors.length)]
		};
	});

function wrapDepth(depth: number) {
	if (depth < NEAREST_DEPTH) return depth + 1 - NEAREST_DEPTH;
	if (depth > 1) return depth - 1 + NEAREST_DEPTH;
	return depth;
}

let change = { from: 0, to: 0, start: 0, duration: 1 };

function speedAt(now: number) {
	const progress = Math.max(0, Math.min(1, (now - change.start) / change.duration));
	return change.from + (change.to - change.from) * cubicOut(progress);
}

function fly({
	canvas,
	pixelRatio,
	direction,
	colors
}: Extract<StarTunnelMessage, { type: 'fly' }>) {
	const context = canvas.getContext('2d')!;
	const reach = Math.hypot(canvas.width, canvas.height) / 2;
	context.translate(canvas.width / 2, canvas.height / 2);
	context.globalCompositeOperation = 'lighter';
	context.lineCap = 'round';

	const stars = createStars(colors);
	const step = STARS_CROSSED_PER_MILLISECOND * (direction === 'forward' ? -1 : 1);

	function draw(speed: number, elapsed: number) {
		context.clearRect(-canvas.width / 2, -canvas.height / 2, canvas.width, canvas.height);
		for (const star of stars) {
			star.depth = wrapDepth(star.depth + step * speed * elapsed);
			const near = (star.radius / star.depth) * reach;
			const far = (star.radius / (star.depth + speed * 0.42)) * reach;
			const closeness = 1 - star.depth;
			context.globalAlpha = 0.15 + closeness * 0.75;
			context.strokeStyle = star.color;
			context.lineWidth = (0.6 + closeness * 2.6) * pixelRatio;
			context.beginPath();
			context.moveTo(star.x * far, star.y * far);
			context.lineTo(star.x * near + 0.1, star.y * near);
			context.stroke();
		}
	}

	let last = performance.now();
	requestAnimationFrame(function frame(now) {
		draw(speedAt(now), Math.min(now - last, LONGEST_FRAME));
		last = now;
		requestAnimationFrame(frame);
	});
}

addEventListener('message', ({ data }: MessageEvent<StarTunnelMessage>) => {
	switch (data.type) {
		case 'fly':
			return fly(data);
		case 'change-speed':
			change = { ...data, start: performance.now() };
	}
});
