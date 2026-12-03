import {FPS} from './theme';

/** narration length of each scene in seconds (from the supplied WAV files) */
export const DUR = [52.17, 52.8, 53.56, 61.3, 56.89, 49.27, 32.91];
/** silent lead-in before scene 1 (title draws with the wind) */
export const PRE = Math.round(2.2 * FPS);
/** breathing room between scenes, the camera keeps moving through it */
export const GAP = Math.round(0.9 * FPS);
/** outro after the last line (logo) */
export const TAIL = Math.round(7.5 * FPS);

export const START: number[] = [];
{
	let s = PRE;
	for (let i = 0; i < DUR.length; i++) {
		START.push(s);
		s += Math.ceil(DUR[i] * FPS) + GAP;
	}
}
export const LEN = DUR.map((d) => Math.ceil(d * FPS));
export const TOTAL = START[6] + LEN[6] + TAIL;

/** global frame of second `sec` of scene n (1-based) */
export const T = (n: number, sec: number) => START[n - 1] + Math.round(sec * FPS);
/** scene end (global frame) */
export const END = (n: number) => START[n - 1] + LEN[n - 1];
