import {geoMercator} from 'd3-geo';
import {line, curveCatmullRom} from 'd3-shape';
import map from '../data/map.json';
import {Cam, project} from './camera';

export const proj = geoMercator().center(map.center as [number, number]).scale(map.scale).translate([0, 0]);
export const ll = (lon: number, lat: number): [number, number] => proj([lon, lat]) as [number, number];

const curve = line<[number, number]>().curve(curveCatmullRom.alpha(0.5));
const straight = line<[number, number]>();

/** an already-projected screen polyline as an SVG path */
export const pathOf = (pts: [number, number][], smooth = true) => (smooth ? curve : straight)(pts) ?? '';

/** a world-space polyline turned into a screen-space path for the current camera */
export const screenPath = (pts: [number, number][], cam: Cam, smooth = true) =>
	(smooth ? curve : straight)(pts.map((p) => project(cam, p))) ?? '';

/** point along a polyline (world) at fraction t of its length */
export const along = (pts: [number, number][], t: number): {p: [number, number]; angle: number} => {
	const seg: number[] = [];
	let total = 0;
	for (let i = 1; i < pts.length; i++) {
		const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
		seg.push(l);
		total += l;
	}
	let target = Math.max(0, Math.min(1, t)) * total;
	for (let i = 0; i < seg.length; i++) {
		if (target <= seg[i] || i === seg.length - 1) {
			const k = seg[i] === 0 ? 0 : Math.min(1, target / seg[i]);
			const a = pts[i], b = pts[i + 1];
			return {p: [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k], angle: Math.atan2(b[1] - a[1], b[0] - a[0])};
		}
		target -= seg[i];
	}
	return {p: pts[pts.length - 1], angle: 0};
};

/** partial polyline up to fraction t */
export const partial = (pts: [number, number][], t: number): [number, number][] => {
	if (t <= 0) return [pts[0]];
	const seg: number[] = [];
	let total = 0;
	for (let i = 1; i < pts.length; i++) {
		const l = Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]);
		seg.push(l);
		total += l;
	}
	let target = Math.min(1, t) * total;
	const out: [number, number][] = [pts[0]];
	for (let i = 0; i < seg.length; i++) {
		if (target >= seg[i]) {
			out.push(pts[i + 1]);
			target -= seg[i];
		} else {
			const k = target / seg[i];
			const a = pts[i], b = pts[i + 1];
			out.push([a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k]);
			break;
		}
	}
	return out;
};

/** densify a polyline with Catmull-Rom so partial drawing follows the curve */
export const densify = (pts: [number, number][], n = 12): [number, number][] => {
	const out: [number, number][] = [];
	for (let i = 0; i < pts.length - 1; i++) {
		const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[i + 1], p3 = pts[Math.min(pts.length - 1, i + 2)];
		for (let k = 0; k < n; k++) {
			const t = k / n, t2 = t * t, t3 = t2 * t;
			out.push([
				0.5 * (2 * p1[0] + (-p0[0] + p2[0]) * t + (2 * p0[0] - 5 * p1[0] + 4 * p2[0] - p3[0]) * t2 + (-p0[0] + 3 * p1[0] - 3 * p2[0] + p3[0]) * t3),
				0.5 * (2 * p1[1] + (-p0[1] + p2[1]) * t + (2 * p0[1] - 5 * p1[1] + 4 * p2[1] - p3[1]) * t2 + (-p0[1] + 3 * p1[1] - 3 * p2[1] + p3[1]) * t3),
			]);
		}
	}
	out.push(pts[pts.length - 1]);
	return out;
};
