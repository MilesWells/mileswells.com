export type Direction = 'forward' | 'backward';

export type StarTunnelMessage =
	| {
			type: 'fly';
			canvas: OffscreenCanvas;
			pixelRatio: number;
			direction: Direction;
			colors: string[];
	  }
	| { type: 'change-speed'; from: number; to: number; duration: number };

const LARGEST_PIXEL_RATIO = 1.5;
const COLORS = ['ice', 'ice', 'cyan', 'azure', 'cobalt', 'amber'];

export function flyThroughStars(canvas: HTMLCanvasElement, direction: Direction) {
	const worker = new Worker(new URL('./star-tunnel.worker.ts', import.meta.url), {
		type: 'module'
	});
	const send = (message: StarTunnelMessage, transfer: Transferable[] = []) =>
		worker.postMessage(message, transfer);

	const pixelRatio = Math.min(devicePixelRatio, LARGEST_PIXEL_RATIO);
	canvas.width = innerWidth * pixelRatio;
	canvas.height = innerHeight * pixelRatio;
	const offscreen = canvas.transferControlToOffscreen();
	const theme = getComputedStyle(document.documentElement);
	const colors = COLORS.map((name) => theme.getPropertyValue(`--color-${name}`));
	send({ type: 'fly', canvas: offscreen, pixelRatio, direction, colors }, [offscreen]);

	return {
		changeSpeed: (from: number, to: number, duration: number) =>
			send({ type: 'change-speed', from, to, duration }),
		stop: () => worker.terminate()
	};
}
