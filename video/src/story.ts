import {Easing, interpolate} from 'remotion';
import {at, CamKey, makeCamera, P} from './map/camera';
import {ll} from './map/geo';
import {MapEnv} from './map/MapLayer';
import {END, PRE, START, T, TOTAL} from './timeline';

const c = (lon: number, lat: number, w: number) => {
	const p = ll(lon, lat);
	return {x: p[0], y: p[1], w};
};
const slow = Easing.bezier(0.45, 0, 0.25, 1);
const glide = Easing.bezier(0.33, 0, 0.2, 1);
const reveal = Easing.bezier(0.6, 0.02, 0.15, 1);

const keys: CamKey[] = [
	// ── scene 1: title in the dark, then pull back to reveal the old world
	{f: 0, ...c(38.5, 29.5, 210)},
	{f: T(1, 6.1), ...c(38.5, 29.5, 260)},
	{f: T(1, 13.5), ...c(31, 33.5, 1850), ease: reveal},
	{f: T(1, 20.6), ...c(33, 32.5, 1640), ease: slow},
	// descend south through the dark to Mecca
	{f: T(1, 29.4), ...at('mecca', 560, 0, -20), ease: slow},
	{f: T(1, 40.5), ...at('mecca', 330), ease: slow},
	// up and north to Constantinople (crosses into scene 2)
	{f: T(2, 6.6), ...at('constantinople', 430), ease: glide},
	// ── scene 2
	{f: T(2, 8.0), ...at('constantinople', 470), ease: slow},
	{f: T(2, 14.6), ...c(25, 36.5, 1450), ease: slow},
	{f: T(2, 18.5), ...c(31, 38.5, 950), ease: slow},
	{f: T(2, 31.6), ...c(31.5, 38, 900), ease: slow},
	{f: T(2, 39.5), ...c(37.6, 31.6, 720), ease: slow},
	{f: T(2, 49.5), ...c(38.6, 31.8, 760), ease: slow},
	{f: T(2, 52.6), ...c(40.5, 32.2, 900), ease: slow},
	// ── scene 3: slide east across the Euphrates to Ctesiphon
	{f: T(3, 8.6), ...at('ctesiphon', 540), ease: glide},
	{f: T(3, 13.0), ...at('ctesiphon', 430), ease: slow},
	{f: T(3, 30.2), ...at('ctesiphon', 470), ease: slow},
	{f: T(3, 37.6), ...c(42.5, 32.0, 760), ease: slow},
	{f: T(3, 40.0), ...c(42.0, 32.0, 800), ease: slow},
	{f: T(3, 46.5), ...c(39, 33.5, 1900), ease: slow},
	{f: END(3) + 30, ...c(39.5, 33, 1980), ease: slow},
	// ── scene 4: down into the heart of Arabia
	{f: T(4, 6.0), ...c(45, 23.5, 1080), ease: glide},
	{f: T(4, 13.0), ...c(45, 24.0, 1000), ease: slow},
	{f: T(4, 24.0), ...c(44.6, 23.2, 960), ease: slow},
	{f: T(4, 30.5), ...c(43.8, 23.5, 860), ease: slow},
	{f: T(4, 35.8), ...c(44.0, 23.8, 840), ease: slow},
	{f: T(4, 41.0), ...c(45.4, 25.6, 620), ease: slow},
	{f: T(4, 46.4), ...c(45.4, 25.4, 600), ease: slow},
	{f: T(4, 55.0), ...c(44, 23.5, 1050), ease: slow},
	{f: END(4) + 20, ...c(43.5, 23.2, 1000), ease: slow},
	// ── scene 5: cinematic push into Mecca
	{f: T(5, 5.5), ...at('mecca', 200), ease: glide},
	{f: T(5, 9.0), ...at('mecca', 150), ease: slow},
	{f: T(5, 23.8), ...at('mecca', 120), ease: slow},
	{f: T(5, 30.0), ...at('mecca', 520), ease: slow},
	{f: T(5, 41.5), ...at('mecca', 560), ease: slow},
	{f: T(5, 46.5), ...c(40.6, 24.2, 1320), ease: slow},
	{f: END(5), ...c(40.6, 24.0, 1380), ease: slow},
	// ── scene 6 (map hidden) — camera repositions on Mecca for scene 7
	{f: T(6, 2.5), ...c(40.6, 24.0, 1400), ease: slow},
	{f: END(6), ...c(41.0, 20.5, 820), ease: slow},
	// ── scene 7: down to Sanaa, then follow the army north
	{f: T(7, 8.8), ...c(40.6, 20.8, 760), ease: slow},
	{f: T(7, 12.4), ...at('sanaa', 520, 0, -40), ease: glide},
	{f: T(7, 24.5), ...c(41.8, 18.8, 860), ease: Easing.bezier(0.4, 0, 0.6, 1)},
	{f: TOTAL, ...c(41.6, 19.6, 700), ease: slow},
];

export const camera = makeCamera(keys);

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const io = Easing.bezier(0.65, 0, 0.35, 1);
const ramp = (f: number, pts: number[], vals: number[]) => interpolate(f, pts, vals, {...cl, easing: io});

export const mapEnv = (f: number): MapEnv => ({
	byz: ramp(f, [T(1, 8.7), T(1, 10.2), START[3], T(4, 4), START[4], T(5, 4)], [0, 1, 1, 0.38, 0.38, 0.22]),
	sas: ramp(f, [T(1, 11.4), T(1, 12.9), START[3], T(4, 4), START[4], T(5, 4)], [0, 1, 1, 0.38, 0.38, 0.22]),
	byzHi: ramp(f, [T(2, 1), T(2, 3), T(2, 30), T(2, 33)], [0, 1, 1, 0]),
	sasHi: ramp(f, [T(3, 3), T(3, 6), T(3, 30), T(3, 33)], [0, 1, 1, 0]),
	sand: ramp(f, [T(4, 0), T(4, 6), END(5), START[5] + 60, START[6], T(7, 3)], [0, 1, 1, 0.75, 0.75, 0.75]),
	relief: ramp(f, [T(4, 1), T(4, 7), T(5, 2), T(5, 5), T(5, 26), T(5, 30), START[6], T(7, 3)], [0, 1, 1, 0.55, 0.55, 0.8, 0.8, 0.9]),
	rivers: ramp(f, [T(1, 8), T(1, 11)], [0, 0.75]),
	graticule: 1,
});

/** whole-map visibility, depth-of-field blur and darkness */
export const mapLook = (f: number) => {
	const visible = Math.min(
		ramp(f, [T(1, 5.9), T(1, 8.6)], [0, 1]),
		ramp(f, [START[5], T(6, 3.5), START[6], T(7, 2.2)], [1, 0, 0, 1]),
		ramp(f, [T(7, 25.2), T(7, 27.5)], [1, 0]),
	);
	const blur = Math.max(
		ramp(f, [T(2, 15.4), T(2, 17.4), T(2, 31.2), T(2, 33)], [0, 7, 7, 0]),
		ramp(f, [T(3, 9.8), T(3, 11.8), T(3, 29.6), T(3, 31.4)], [0, 7, 7, 0]),
		ramp(f, [T(5, 8.2), T(5, 10), T(5, 23.6), T(5, 25.6)], [0, 9, 9, 0]),
		ramp(f, [T(5, 48.8), T(5, 50.4)], [0, 6]) * ramp(f, [END(5), START[5]], [1, 0]),
	);
	const dim = Math.max(
		ramp(f, [T(2, 15.4), T(2, 17.4), T(2, 31.2), T(2, 33)], [0, 0.45, 0.45, 0]),
		ramp(f, [T(3, 9.8), T(3, 11.8), T(3, 29.6), T(3, 31.4)], [0, 0.45, 0.45, 0]),
		ramp(f, [T(5, 8.2), T(5, 10), T(5, 23.6), T(5, 25.6)], [0, 0.72, 0.72, 0]),
		ramp(f, [T(5, 48.8), T(5, 50.4)], [0, 0.5]) * ramp(f, [END(5), START[5]], [1, 0]),
	);
	/** spotlight darkness around Mecca in scene 1 */
	const spot = ramp(f, [T(1, 20.6), T(1, 25), T(1, 40.5), T(2, 3)], [0, 1, 1, 0]);
	return {visible, blur, dim, spot};
};

export {P, PRE};
