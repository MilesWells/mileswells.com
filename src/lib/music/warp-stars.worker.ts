import { cubicOut } from 'svelte/easing';
import type { WarpStarsMessage } from './warp-stars.ts';

const STAR_COUNT = 170;
const NEAREST_DEPTH = 0.05;
const DRIFT_PER_SECOND = 0.0288;
const STREAK_PER_SECOND = 1.92;
const STREAK_LENGTH = 0.032;
const SPEED_UP_TIME = 400;
const SLOW_DOWN_TIME = 1700;
const LONGEST_STEP = 100;

type Star = { x: number; y: number; depth: number };

const stars = Array.from({ length: STAR_COUNT }, (): Star => ({
	x: Math.random() - 0.5,
	y: Math.random() - 0.5,
	depth: NEAREST_DEPTH + Math.random() * (1 - NEAREST_DEPTH)
}));

let context: OffscreenCanvasRenderingContext2D;
let frameId = 0;
let lastFrameTime: number | undefined;
let streak = { startTime: -Infinity, startSpeed: 0 };

function streakSpeedAt(time: number) {
	const elapsed = time - streak.startTime;
	if (elapsed < SPEED_UP_TIME)
		return streak.startSpeed + (1 - streak.startSpeed) * cubicOut(elapsed / SPEED_UP_TIME);
	return 1 - cubicOut(Math.min(1, (elapsed - SPEED_UP_TIME) / SLOW_DOWN_TIME));
}

function drawTrail(star: Star, tailDepth: number) {
	const { width, height } = context.canvas;
	const project = (depth: number) =>
		[(0.5 + (star.x / depth) * 0.5) * width, (0.5 + (star.y / depth) * 0.5) * height] as const;
	const [x, y] = project(star.depth);
	context.strokeStyle = `rgb(207 232 255 / ${0.75 * (1 - star.depth) + 0.12})`;
	context.lineWidth = 1.6 * (1 - star.depth) + 0.5;
	context.beginPath();
	context.moveTo(...project(tailDepth));
	context.lineTo(x + 0.1, y);
	context.stroke();
}

function draw(streakSpeed: number) {
	context.clearRect(0, 0, context.canvas.width, context.canvas.height);
	context.lineCap = 'round';
	for (const star of stars) drawTrail(star, Math.min(1, star.depth + streakSpeed * STREAK_LENGTH));
}

function moveStars(seconds: number, streakSpeed: number) {
	for (const star of stars) {
		star.depth -= seconds * (DRIFT_PER_SECOND + streakSpeed * STREAK_PER_SECOND);
		if (star.depth < NEAREST_DEPTH) star.depth = 1;
	}
}

function animate(time: number) {
	const step = Math.min(LONGEST_STEP, time - (lastFrameTime ?? time));
	lastFrameTime = time;
	const streakSpeed = streakSpeedAt(time);
	moveStars(step / 1000, streakSpeed);
	draw(streakSpeed);
	frameId = requestAnimationFrame(animate);
}

function resize({ width, height }: { width: number; height: number }) {
	Object.assign(context.canvas, { width, height });
	draw(0);
}

addEventListener('message', ({ data }: MessageEvent<WarpStarsMessage>) => {
	switch (data.type) {
		case 'show':
			context = data.canvas.getContext('2d')!;
			return resize(data);
		case 'resize':
			return resize(data);
		case 'move':
			lastFrameTime = undefined;
			frameId = requestAnimationFrame(animate);
			return;
		case 'stop':
			return cancelAnimationFrame(frameId);
		case 'streak': {
			const startTime = lastFrameTime ?? performance.now();
			streak = { startTime, startSpeed: streakSpeedAt(startTime) };
		}
	}
});
