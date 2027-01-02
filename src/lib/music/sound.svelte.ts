import { browser } from '$app/environment';
import knobUrl from './sounds/knob.wav';
import needleUrl from './sounds/needle.mp3';
import sleeveUrl from './sounds/sleeve.mp3';
import switchUrl from './sounds/switch.wav';

const SOUND_URLS = {
	knob: knobUrl,
	switch: switchUrl,
	sleeve: sleeveUrl,
	needle: needleUrl
};

type SoundName = keyof typeof SOUND_URLS;

type Speaker = {
	context: AudioContext;
	recordings: Record<SoundName, Promise<AudioBuffer | null>>;
};

const STORAGE_KEY = 'sweet-tunes-sound';
const LONGEST_WAIT = 400;

function readIsOnIfStorageIsAllowed(): boolean {
	if (!browser) return false;
	try {
		return localStorage.getItem(STORAGE_KEY) === 'on';
	} catch {
		return false;
	}
}

function saveIsOnIfStorageIsAllowed(newIsOn: boolean): void {
	try {
		localStorage.setItem(STORAGE_KEY, newIsOn ? 'on' : 'off');
	} catch {
		return;
	}
}

let isOn = $state(readIsOnIfStorageIsAllowed());
let speaker: Speaker | null = null;
let needleInGroove: AudioBufferSourceNode | null = null;

async function load(context: AudioContext, url: string): Promise<AudioBuffer | null> {
	try {
		const response = await fetch(url);
		return await context.decodeAudioData(await response.arrayBuffer());
	} catch {
		return null;
	}
}

function connectSpeaker(): Speaker {
	const context = new AudioContext();
	return {
		context,
		recordings: {
			knob: load(context, SOUND_URLS.knob),
			switch: load(context, SOUND_URLS.switch),
			sleeve: load(context, SOUND_URLS.sleeve),
			needle: load(context, SOUND_URLS.needle)
		}
	};
}

export function wakeSpeakerDuringClickOrKeyPress(): void {
	if (!isOn) return;
	speaker ??= connectSpeaker();
	if (speaker.context.state !== 'running') void speaker.context.resume();
}

function disconnectSpeaker(): void {
	void speaker?.context.close();
	speaker = null;
	needleInGroove = null;
}

function liftNeedle(): void {
	needleInGroove?.stop();
	needleInGroove = null;
}

export async function playSound(name: SoundName): Promise<void> {
	if (!speaker) return;
	const { context, recordings } = speaker;
	if (name === 'sleeve') liftNeedle();
	const askedAt = performance.now();
	const recording = await recordings[name];
	const isTooLate = performance.now() - askedAt > LONGEST_WAIT;
	if (!recording || isTooLate || speaker?.context !== context) return;
	const source = new AudioBufferSourceNode(context, { buffer: recording });
	source.connect(context.destination);
	source.start();
	if (name === 'needle') needleInGroove = source;
}

export const sound = {
	get isOn(): boolean {
		return isOn;
	},
	set isOn(newIsOn: boolean) {
		isOn = newIsOn;
		saveIsOnIfStorageIsAllowed(newIsOn);
		if (newIsOn) wakeSpeakerDuringClickOrKeyPress();
		else disconnectSpeaker();
	}
};
