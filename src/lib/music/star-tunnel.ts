import { cubicOut } from 'svelte/easing';

export type Direction = 'forward' | 'backward';

const STAR_COUNT = 520;
const NEAREST_DEPTH = 0.03;
const STARS_CROSSED_PER_MILLISECOND = 0.0024;
const LONGEST_FRAME = 34;
const LARGEST_PIXEL_RATIO = 1.5;
const COLORS = ['ice', 'ice', 'cyan', 'azure', 'cobalt', 'amber'];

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

export function flyThroughStars(canvas: HTMLCanvasElement, direction: Direction) {
	const context = canvas.getContext('2d')!;
	const pixelRatio = Math.min(devicePixelRatio, LARGEST_PIXEL_RATIO);
	canvas.width = innerWidth * pixelRatio;
	canvas.height = innerHeight * pixelRatio;
	const reach = Math.hypot(canvas.width, canvas.height) / 2;
	context.translate(canvas.width / 2, canvas.height / 2);
	context.globalCompositeOperation = 'lighter';
	context.lineCap = 'round';

	const theme = getComputedStyle(document.documentElement);
	const stars = createStars(COLORS.map((name) => theme.getPropertyValue(`--color-${name}`)));
	const step = STARS_CROSSED_PER_MILLISECOND * (direction === 'forward' ? -1 : 1);

	let change = { from: 0, to: 0, start: 0, duration: 1 };
	function speedAt(now: number) {
		const progress = Math.max(0, Math.min(1, (now - change.start) / change.duration));
		return change.from + (change.to - change.from) * cubicOut(progress);
	}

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
	let frameId = requestAnimationFrame(function frame(now) {
		draw(speedAt(now), Math.min(now - last, LONGEST_FRAME));
		last = now;
		frameId = requestAnimationFrame(frame);
	});

	return {
		changeSpeed(from: number, to: number, duration: number) {
			change = { from, to, start: performance.now(), duration };
		},
		stop: () => cancelAnimationFrame(frameId)
	};
}
