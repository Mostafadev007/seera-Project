import {interpolateZoom} from 'd3-interpolate';
import {Easing} from 'remotion';
import {H, W} from '../theme';
import map from '../data/map.json';

export type Cam = {x: number; y: number; w: number};
export type CamKey = Cam & {f: number; ease?: (t: number) => number};

export const P = map.places as unknown as Record<string, [number, number]>;

const defaultEase = Easing.bezier(0.65, 0, 0.35, 1);

/** One continuous camera: piecewise "fly-to" moves (van Wijk zoom paths) between keyframes. */
export const makeCamera = (keys: CamKey[]) => {
	const sorted = [...keys].sort((a, b) => a.f - b.f);
	const interps = sorted.slice(1).map((b, i) => {
		const a = sorted[i];
		return interpolateZoom([a.x, a.y, a.w], [b.x, b.y, b.w]);
	});
	return (frame: number): Cam => {
		if (frame <= sorted[0].f) return sorted[0];
		for (let i = 1; i < sorted.length; i++) {
			const b = sorted[i];
			if (frame <= b.f) {
				const a = sorted[i - 1];
				const t = (b.ease ?? defaultEase)((frame - a.f) / Math.max(1, b.f - a.f));
				const [x, y, w] = interps[i - 1](t);
				return {x, y, w};
			}
		}
		return sorted[sorted.length - 1];
	};
};

/** gentle hand-held drift so the camera is never dead still */
export const drift = (c: Cam, frame: number): Cam => ({
	x: c.x + Math.sin(frame / 517) * c.w * 0.006 + Math.sin(frame / 231) * c.w * 0.0015,
	y: c.y + Math.cos(frame / 643) * c.w * 0.004,
	w: c.w * (1 + Math.sin(frame / 911) * 0.006),
});

export const project = (c: Cam, p: [number, number]): [number, number] => {
	const k = W / c.w;
	return [(p[0] - c.x) * k + W / 2, (p[1] - c.y) * k + H / 2];
};

export const viewBox = (c: Cam) => {
	const h = (c.w * H) / W;
	return `${c.x - c.w / 2} ${c.y - h / 2} ${c.w} ${h}`;
};

/** frame a world point at a given visible width (world px) */
export const at = (place: string | [number, number], w: number, dx = 0, dy = 0): Cam => {
	const p = typeof place === 'string' ? P[place] : place;
	return {x: p[0] + dx, y: p[1] + dy, w};
};
