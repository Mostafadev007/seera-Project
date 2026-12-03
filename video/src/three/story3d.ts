import * as THREE from 'three';
import {Easing, interpolate} from 'remotion';
import map from '../data/map.json';
import {P} from '../map/camera';
import {ll} from '../map/geo';
import {END, START, T, TOTAL} from '../timeline';
import {Cam3Key, makeCamera3} from './camera3d';

export type Env3 = {
	sunDir: number[];
	sunCol: string;
	sunI: number;
	amb: string;
	ambI: number;
	skyTop: string;
	skyHorizon: string;
	fog: string;
	fogD: number;
	night: number;
	byz: number;
	sas: number;
	byzR: number;
	sasR: number;
	byzC: number[];
	sasC: number[];
	byzCap: number;
	sasCap: number;
	front: number;
	frontPts: number[][];
	spot: number;
	spotR: number;
	spotPos: number[];
	pillar: number;
	meccaPos: number[];
	sand: number;
	curv: number;
	bloom: number;
	clouds: number;
};

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const io = Easing.bezier(0.65, 0, 0.35, 1);
const r = (f: number, pts: number[], vals: number[]) => interpolate(f, pts, vals, {...cl, easing: io});
const mixHex = (a: string, b: string, t: number) => '#' + new THREE.Color(a).lerp(new THREE.Color(b), Math.min(1, Math.max(0, t))).getHexString();
const mix3 = (a: number[], b: number[], t: number) => a.map((v, i) => v + (b[i] - v) * t);

const c = (lon: number, lat: number, w: number, pitch: number, yaw: number, f: number, ease?: (t: number) => number): Cam3Key => {
	const p = ll(lon, lat);
	return {f, x: p[0], z: p[1], w, pitch, yaw, ease};
};
const atP = (k: string, w: number, pitch: number, yaw: number, f: number, ease?: (t: number) => number, dz = 0): Cam3Key => ({f, x: P[k][0], z: P[k][1] + dz, w, pitch, yaw, ease});
const slow = Easing.bezier(0.45, 0, 0.25, 1);
const reveal = Easing.bezier(0.55, 0.0, 0.12, 1);

/** scene 1 camera: dark clouds → reveal of the old world → descent to Mecca → lift towards Constantinople */
const keys1: Cam3Key[] = [
	c(41.5, 25.5, 190, 18, -25, 0),
	c(41.0, 26.5, 230, 20, -18, T(1, 6.0)),
	c(34.5, 31.5, 2300, 50, -4, T(1, 14.2), reveal),
	c(35.5, 31.0, 1950, 47, 9, T(1, 20.6), slow),
	atP('mecca', 520, 21, 4, T(1, 29.4), slow, -30),
	atP('mecca', 300, 27, 48, T(1, 40.5), slow),
	c(32.0, 36.5, 1100, 42, 8, START[1] + 30, Easing.bezier(0.5, 0, 0.3, 1)),
];
export const camera1 = makeCamera3(keys1);

const DAY_SUN = [0.55, 0.62, 0.55];
const DAWN_SUN = [0.85, 0.2, 0.45];
const NIGHT_SUN = [0.7, 0.05, 0.6];

export const env1 = (f: number): Env3 => {
	const dawn = r(f, [T(1, 6.0), T(1, 13.5)], [0, 1]); // night → dawn
	const day = r(f, [T(1, 12), T(1, 19)], [0, 1]); // dawn → day
	const dusk = r(f, [T(1, 20.6), T(1, 26)], [0, 1]); // day → night for Mecca
	const reday = r(f, [T(1, 41), START[1] + 20], [0, 1]);
	const night = Math.max(1 - dawn, dusk * (1 - reday) * 0.82);
	const sunDir = mix3(mix3(mix3(NIGHT_SUN, DAWN_SUN, dawn), DAY_SUN, day * (1 - dusk)), DAWN_SUN, reday * 0.5);
	const sunI = 0.35 + 1.0 * (1 - night);
	const pillar = Math.max(r(f, [T(1, 29.5), T(1, 31.2)], [0, 1]) * r(f, [T(1, 41), START[1]], [1, 0.0]), 0);
	return {
		sunDir,
		sunCol: mixHex('#FFB27A', '#FFF0D6', day),
		sunI,
		amb: mixHex('#2E3B57', '#8292AC', 1 - night),
		ambI: 0.42 + 0.2 * (1 - night),
		skyTop: mixHex(mixHex('#04070C', '#0F1D30', dawn), '#1A3150', day * (1 - dusk)),
		skyHorizon: mixHex(mixHex('#0C121C', '#C98656', dawn * (1 - day * 0.6)), '#7F93A8', day * (1 - dusk) * (1 - reday * 0.3)),
		fog: mixHex(mixHex('#0A0F17', '#5E5048', dawn), '#4E6070', day * (1 - dusk) * 0.9),
		fogD: 0.00022,
		night,
		byz: r(f, [T(1, 8.6), T(1, 9.4)], [0, 1]),
		sas: r(f, [T(1, 11.3), T(1, 12.1)], [0, 1]),
		byzR: interpolate(f, [T(1, 8.8), T(1, 12.5)], [0, 1700], {...cl, easing: Easing.bezier(0.3, 0, 0.3, 1)}),
		sasR: interpolate(f, [T(1, 11.5), T(1, 15.0)], [0, 1500], {...cl, easing: Easing.bezier(0.3, 0, 0.3, 1)}),
		byzC: P.constantinople,
		sasC: P.ctesiphon,
		byzCap: r(f, [T(1, 8.8), T(1, 9.6), T(1, 21), T(1, 24)], [0, 1, 1, 0.3]),
		sasCap: r(f, [T(1, 11.5), T(1, 12.3), T(1, 21), T(1, 24)], [0, 1, 1, 0.3]),
		front: r(f, [T(1, 14.5), T(1, 16.5), T(1, 22), T(1, 26)], [0, 1, 1, 0.25]),
		frontPts: map.frontPts as number[][],
		spot: r(f, [T(1, 21), T(1, 25), T(1, 41), START[1]], [0.25, 1, 1, 0]) * r(f, [T(1, 20.6), T(1, 21.5)], [0, 1]),
		spotR: interpolate(f, [T(1, 21), T(1, 30)], [30, 55], cl),
		spotPos: P.mecca,
		pillar,
		meccaPos: P.mecca,
		sand: 0.3,
		curv: 0.00004,
		bloom: 0.85 + pillar * 0.5,
		clouds: 1 - dawn,
	};
};

// ───────────────────────── whole episode ─────────────────────────
const glide = Easing.bezier(0.33, 0, 0.2, 1);
const keysAll: Cam3Key[] = [
	...keys1.slice(0, -1),
	// scene 2 — Byzantium
	atP('constantinople', 430, 32, 10, T(2, 6.6), glide),
	atP('constantinople', 470, 30, 16, T(2, 8.0), slow),
	c(25, 36.5, 1450, 46, 0, T(2, 14.6), slow),
	c(31, 38.5, 950, 40, -6, T(2, 18.5), slow),
	c(31.5, 38, 900, 38, 6, T(2, 31.6), slow),
	c(37.6, 31.6, 720, 33, -12, T(2, 39.5), slow),
	c(38.6, 31.8, 760, 36, -4, T(2, 49.5), slow),
	c(40.5, 32.2, 900, 40, 8, T(2, 52.6), slow),
	// scene 3 — across the Euphrates to Ctesiphon
	atP('ctesiphon', 540, 30, 18, T(3, 8.6), glide),
	atP('ctesiphon', 430, 27, 26, T(3, 13.0), slow),
	atP('ctesiphon', 470, 30, 10, T(3, 30.2), slow),
	c(42.5, 32.0, 760, 36, 0, T(3, 37.6), slow),
	c(42.0, 32.0, 800, 38, -4, T(3, 40.0), slow),
	c(39, 33.5, 1900, 52, 0, T(3, 46.5), slow),
	c(39.5, 33, 1980, 54, 4, END(3) + 30, slow),
	// scene 4 — down into Arabia, low over the dunes
	c(45, 23.5, 1080, 33, -14, T(4, 6.0), glide),
	c(45, 24.0, 1000, 31, -6, T(4, 13.0), slow),
	c(44.6, 23.2, 960, 34, 4, T(4, 24.0), slow),
	c(43.8, 23.5, 860, 40, 0, T(4, 30.5), slow),
	c(44.0, 23.8, 840, 42, -4, T(4, 35.8), slow),
	c(45.4, 25.6, 620, 36, 6, T(4, 41.0), slow),
	c(45.4, 25.4, 600, 38, 10, T(4, 46.4), slow),
	c(44, 23.5, 1050, 46, 0, T(4, 55.0), slow),
	c(43.5, 23.2, 1000, 44, -4, END(4) + 20, slow),
	// scene 5 — cinematic push into Mecca, orbit, pull out for the routes
	atP('mecca', 200, 24, 18, T(5, 5.5), glide),
	atP('mecca', 150, 22, 32, T(5, 9.0), slow),
	atP('mecca', 120, 22, 62, T(5, 23.8), slow),
	atP('mecca', 520, 34, 22, T(5, 30.0), slow),
	atP('mecca', 560, 40, 8, T(5, 41.5), slow),
	c(40.6, 24.2, 1320, 48, 0, T(5, 46.5), slow),
	c(40.6, 24.0, 1380, 50, 0, END(5), slow),
	// scene 6 — map hidden; reposition for scene 7
	c(40.6, 24.0, 1400, 50, 0, T(6, 2.5), slow),
	c(41.0, 20.5, 820, 34, -10, END(6), slow),
	// scene 7 — Sanaa, then follow the army north at a low, threatening angle
	c(40.6, 20.8, 760, 34, -8, T(7, 8.8), slow),
	atP('sanaa', 520, 28, -16, T(7, 12.4), glide, -40),
	c(41.8, 18.8, 860, 22, -4, T(7, 24.5), Easing.bezier(0.4, 0, 0.6, 1)),
	c(41.6, 19.6, 700, 18, 0, TOTAL, slow),
];
export const cameraAll = makeCamera3(keysAll);

const win = (f: number, a: number, b: number, fi = 40, fo = 40) => Math.min(r(f, [a, a + fi], [0, 1]), r(f, [b - fo, b], [1, 0]));

export const envAll = (f: number): Env3 => {
	const e = env1(f);
	if (f < START[1] - 10) return e;
	// empires recede once the story moves into Arabia
	const lvl = r(f, [START[3], T(4, 4), START[4], T(5, 4)], [1, 0.38, 0.38, 0.22]);
	const hiB = win(f, T(2, 1), T(2, 33), 120, 180);
	const hiS = win(f, T(3, 3), T(3, 33), 180, 180);
	e.byz = Math.min(1, e.byz * lvl * (1 + 0.25 * hiB));
	e.sas = Math.min(1, e.sas * lvl * (1 + 0.25 * hiS));
	e.byzCap = Math.max(0.3 * lvl, hiB);
	e.sasCap = Math.max(0.3 * lvl, hiS);
	e.front = Math.max(e.front, 0.45 * win(f, T(2, 26.5), T(2, 31.8)), win(f, T(3, 40.5), END(3) + 30, 60, 60));
	// desert grade and harsher light over Arabia
	const desert = r(f, [T(4, 0), T(4, 6)], [0, 1]);
	e.sand = 0.3 + 0.5 * desert;
	// Mecca glow (scene 5 Kaaba + halo, scene 7 target)
	const mec = Math.max(win(f, T(5, 3.4), T(5, 42), 60, 90), win(f, T(7, 1), T(7, 25.5), 60, 90));
	e.spot = Math.max(e.spot, mec * 0.7);
	e.spotR = Math.max(e.spotR, 30);
	e.pillar = Math.max(e.pillar, 0.35 * win(f, T(5, 3.4), T(5, 9), 40, 60));
	// golden afternoon in Mecca
	const gold = win(f, START[4], END(5) + 60, 120, 120);
	// scene 7: crimson dusk, darkening as the army approaches
	const dusk = r(f, [START[6], T(7, 9)], [0, 1]);
	const dark = r(f, [T(7, 18), T(7, 27)], [0, 1]);
	e.sunDir = mix3(e.sunDir, DAWN_SUN, Math.max(gold * 0.45, dusk * 0.9));
	e.sunCol = mixHex(mixHex(e.sunCol, '#FFC98A', gold * 0.7), '#FF8A55', dusk);
	e.skyHorizon = mixHex(mixHex(e.skyHorizon, '#D9A06A', gold * 0.6), '#A9452E', dusk);
	e.skyTop = mixHex(e.skyTop, '#1B1424', dusk);
	e.fog = mixHex(mixHex(e.fog, '#7A6A58', gold * 0.5), '#3F2422', dusk);
	e.night = Math.max(e.night, dark * 0.55);
	e.sunI = e.sunI * (1 - 0.35 * dusk);
	e.bloom = 0.85 + e.pillar * 0.5 + dusk * 0.25;
	return e;
};
