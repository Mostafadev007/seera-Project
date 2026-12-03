import * as THREE from 'three';
import {Easing, interpolate} from 'remotion';
import map from '../data/map.json';
import {P} from '../map/camera';
import {ll} from '../map/geo';
import {START, T} from '../timeline';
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
export const camera1 = makeCamera3([
	c(41.5, 25.5, 190, 18, -25, 0),
	c(41.0, 26.5, 230, 20, -18, T(1, 6.0)),
	c(34.5, 31.5, 2300, 50, -4, T(1, 14.2), reveal),
	c(35.5, 31.0, 1950, 47, 9, T(1, 20.6), slow),
	atP('mecca', 520, 21, 4, T(1, 29.4), slow, -30),
	atP('mecca', 300, 27, 48, T(1, 40.5), slow),
	c(32.0, 36.5, 1100, 42, 8, START[1] + 30, Easing.bezier(0.5, 0, 0.3, 1)),
]);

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
