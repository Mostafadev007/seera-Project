// Precomputes every geographic path of the video into one JSON file, in "world pixels".
// The video camera then only moves a viewBox over these fixed paths.
import fs from 'node:fs';
import path from 'node:path';
import {fileURLToPath} from 'node:url';
import {geoMercator, geoPath} from 'd3-geo';
import {contours} from 'd3-contour';
import {feature} from 'topojson-client';
import pc from 'polygon-clipping';

const here = path.dirname(fileURLToPath(import.meta.url));
const root = path.join(here, '..');
const atlas = (f) => JSON.parse(fs.readFileSync(path.join(root, 'node_modules/world-atlas', f), 'utf8'));

export const SCALE = 1200;
export const CENTER = [40, 28];
const projection = geoMercator().center(CENTER).scale(SCALE).translate([0, 0]);
const [x0, y0] = projection([-20, 56]);
const [x1, y1] = projection([90, -2]);
projection.clipExtent([[x0, y0], [x1, y1]]);
const gp = geoPath(projection).digits(1);

// ---- land (10m for crisp coasts at deep zoom) -------------------------------------------
const land10 = feature(atlas('land-10m.json'), atlas('land-10m.json').objects.land);
const LAND_TOL = 0.22;
const projRing = (ring) => {
	const out = [];
	for (const c of ring) {
		const p = projection(c);
		if (p) out.push([+p[0].toFixed(1), +p[1].toFixed(1)]);
	}
	return out;
};
const ringArea = (r) => {
	let a = 0;
	for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]);
	return Math.abs(a / 2);
};
const sqSegDist = (p, a, b) => {
	let x = a[0], y = a[1];
	let dx = b[0] - x, dy = b[1] - y;
	if (dx !== 0 || dy !== 0) {
		const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy);
		if (t > 1) { x = b[0]; y = b[1]; } else if (t > 0) { x += dx * t; y += dy * t; }
	}
	dx = p[0] - x; dy = p[1] - y;
	return dx * dx + dy * dy;
};
const simplify = (pts, tol) => {
	if (pts.length < 4) return pts;
	const sq = tol * tol;
	const keep = new Uint8Array(pts.length);
	keep[0] = keep[pts.length - 1] = 1;
	const stack = [[0, pts.length - 1]];
	while (stack.length) {
		const [a, b] = stack.pop();
		let md = 0, mi = -1;
		for (let i = a + 1; i < b; i++) {
			const d = sqSegDist(pts[i], pts[a], pts[b]);
			if (d > md) { md = d; mi = i; }
		}
		if (md > sq) { keep[mi] = 1; stack.push([a, mi], [mi, b]); }
	}
	return pts.filter((_, i) => keep[i]);
};
const inBox = (r) => r.some(([x, y]) => x > x0 && x < x1 && y > y0 && y < y1);
const landMP = [];
for (const polyC of land10.features[0].geometry.coordinates) {
	const rings = polyC.map(projRing).map((r) => simplify(r, LAND_TOL)).filter((r) => r.length > 3 && ringArea(r) > 1.5);
	if (!rings.length || !inBox(rings[0]) || ringArea(rings[0]) < 12) continue;
	landMP.push(rings);
}
const box = [[[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]]];
const landClipped = pc.intersection(landMP, [box]);
const mpToD = (mp) => mp.map((polyR) => polyR.map((r) => 'M' + r.map((p) => `${p[0]},${p[1]}`).join('L') + 'Z').join('')).join('');
const landPath = mpToD(landClipped);

// ---- historical regions c. 570 CE (clipped to land later in SVG) -------------------------
const L = [[43, 40], [42.2, 38.8], [41.4, 37.6], [40.8, 37.0], [40.6, 36.0], [40.45, 35.15]];
const byz = [
	[13.5, 45.8], [19, 44.8], [22.5, 44.6], [26, 43.9], [28.6, 44.3], [29.8, 45.3], [33, 44.4], [36.5, 45.2],
	[39, 43.5], [41.8, 41.6], [42.6, 40.9], ...L, [39, 34.3], [37.6, 33.1], [36.9, 32.2], [36.2, 30.7],
	[35.2, 29.4], [34.9, 28.0], [34.0, 27.5], [35.6, 23.9], [33.6, 23.4], [32.8, 23.6], [31.0, 24.5],
	[28.5, 26.5], [25.5, 29.4], [24.0, 30.2], [20.0, 29.8], [17.5, 30.6], [15, 31], [11.5, 32.0], [9.5, 33.3],
	[8.0, 35.0], [8.5, 36.6], [9.8, 37.6], [12.3, 38.3], [15.8, 38.1], [18.5, 39.8], [16.0, 42.5], [13.4, 45.0],
];
const byzItaly = [[12.2, 45.5], [12.6, 44.0], [13.6, 43.5], [14.0, 42.5], [15.2, 41.9], [16.0, 41.4], [18.6, 40.1],
	[17.0, 38.8], [15.6, 37.9], [15.4, 38.9], [14.0, 40.8], [12.8, 41.3], [11.6, 42.2], [11.9, 43.9]];
const byzIslands = [[8.0, 43.2], [9.9, 43.2], [9.9, 38.7], [8.0, 38.7]];
const byzSpain = [[-6.4, 36.5], [-2, 36.5], [0.2, 38.7], [-1.0, 38.9], [-3.5, 37.8], [-6.0, 37.2]];
const sas = [
	...[...L].reverse(), [44, 41.5], [46.5, 41.9], [48.4, 42.0], [50, 41], [53, 39.5], [56, 38.3], [60, 37.9],
	[62.5, 37.5], [65, 36.8], [66.5, 35], [67, 32], [66.8, 28], [67.5, 25.2], [63, 24.6], [59, 23.5], [58.4, 22.2],
	[56.2, 22.4], [55.0, 23.8], [52.5, 24.2], [51.2, 24.7], [50.3, 25.6], [49.0, 27.2], [48.0, 28.8], [47.0, 29.5],
	[45.6, 30.3], [44.3, 31.2], [43.5, 32.3], [42.5, 33.5], [41.3, 34.4],
];
const clipLand = (pts) => mpToD(pc.intersection(landClipped, [[projRing([...pts, pts[0]])]]));
const poly = (pts) => {
	const ring = [...pts, pts[0]];
	// d3 expects clockwise exterior rings on the sphere: reverse if needed
	const f = {type: 'Feature', geometry: {type: 'Polygon', coordinates: [ring]}};
	const p = gp(f);
	if (p && p.length > 0 && gp.area(f) < 1e8) return p;
	return gp({type: 'Feature', geometry: {type: 'Polygon', coordinates: [ring.slice().reverse()]}});
};
const line = (pts) => gp({type: 'Feature', geometry: {type: 'LineString', coordinates: pts}});

// ---- rivers (hand-traced, stylised) --------------------------------------------------------
const euphrates = [[38.5, 39.5], [38.3, 38.8], [38.0, 37.0], [38.3, 36.3], [39.0, 35.95], [40.15, 35.33], [40.9, 34.45],
	[41.9, 34.4], [42.4, 34.1], [43.3, 33.4], [44.1, 32.6], [44.4, 32.0], [45.3, 31.3], [46.3, 31.0], [47.4, 31.0]];
const tigris = [[39.8, 38.5], [40.2, 37.9], [41.6, 37.3], [42.3, 37.1], [43.1, 36.35], [43.3, 35.4], [43.8, 34.3],
	[44.3, 33.5], [44.6, 33.1], [45.5, 32.5], [46.7, 31.8], [47.2, 31.2], [47.43, 31.0]];
const shatt = [[47.43, 31.0], [47.8, 30.6], [48.2, 30.2], [48.6, 29.95]];
const nile = [[32.53, 15.6], [33.0, 16.6], [33.97, 17.7], [33.8, 18.6], [32.2, 18.8], [31.3, 18.0], [30.5, 19.4],
	[30.4, 20.6], [31.4, 21.9], [32.9, 22.6], [32.9, 24.1], [32.65, 25.7], [32.5, 26.2], [31.9, 26.6], [31.2, 27.2],
	[30.8, 28.1], [31.1, 29.0], [31.25, 30.05], [30.9, 30.8], [30.4, 31.4]];
const nile2 = [[31.25, 30.05], [31.5, 30.9], [31.8, 31.45]];

// ---- relief: noise field + ridges, contoured -------------------------------------------------
const hash = (x, y) => {
	const s = Math.sin(x * 127.1 + y * 311.7) * 43758.5453;
	return s - Math.floor(s);
};
const smooth = (t) => t * t * (3 - 2 * t);
const vnoise = (x, y) => {
	const xi = Math.floor(x), yi = Math.floor(y);
	const xf = x - xi, yf = y - yi;
	const a = hash(xi, yi), b = hash(xi + 1, yi), c = hash(xi, yi + 1), d = hash(xi + 1, yi + 1);
	const u = smooth(xf), v = smooth(yf);
	return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
};
const fbm = (x, y) => {
	let s = 0, amp = 0.5, f = 1;
	for (let i = 0; i < 5; i++) {
		s += amp * vnoise(x * f, y * f);
		f *= 2.03;
		amp *= 0.5;
	}
	return s;
};
const ridges = [
	{pts: [[35.3, 29.5], [36.6, 27.0], [38.6, 24.0], [40.0, 21.0], [41.6, 18.0], [43.2, 15.2], [44.2, 13.4]], h: 1.0, w: 1.3},
	{pts: [[56.0, 26.0], [56.8, 24.5], [58.3, 23.3], [59.6, 22.4]], h: 0.8, w: 0.9},
	{pts: [[43.5, 37.3], [46.0, 35.0], [48.5, 33.0], [51.0, 30.5], [54.5, 28.5], [57.5, 27.5]], h: 1.0, w: 1.6},
	{pts: [[29.5, 36.8], [33.0, 37.2], [36.5, 38.0], [40.0, 38.7], [43.5, 39.5]], h: 0.9, w: 1.3},
	{pts: [[35.6, 33.0], [36.2, 34.4], [36.4, 35.6]], h: 0.6, w: 0.6},
	{pts: [[44.0, 21.0], [45.0, 24.5], [46.0, 26.5]], h: 0.45, w: 0.8}, // Tuwaiq escarpment
	{pts: [[33.5, 28.5], [34.0, 29.0]], h: 0.6, w: 0.5}, // Sinai
	{pts: [[48, 37], [52, 36.0], [56, 36.6], [59, 36.6]], h: 0.9, w: 1.0}, // Alborz
];
const distSeg = (p, a, b) => {
	const dx = b[0] - a[0], dy = b[1] - a[1];
	const t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy)));
	const x = a[0] + t * dx, y = a[1] + t * dy;
	return Math.hypot(p[0] - x, p[1] - y);
};
const elevation = (lon, lat) => {
	let h = 0;
	for (const r of ridges) {
		let d = Infinity;
		for (let i = 0; i < r.pts.length - 1; i++) d = Math.min(d, distSeg([lon, lat], r.pts[i], r.pts[i + 1]));
		h = Math.max(h, r.h * Math.exp(-(d * d) / (2 * r.w * r.w)));
	}
	return h * (0.55 + 0.9 * fbm(lon * 0.9, lat * 0.9)) + 0.18 * fbm(lon * 0.35 + 9, lat * 0.35 + 3);
};
// grid in world pixel space for the relief area
const R = {lon0: 26, lon1: 62, lat0: 11, lat1: 41};
const [gx0, gy0] = projection([R.lon0, R.lat1]);
const [gx1, gy1] = projection([R.lon1, R.lat0]);
const STEP = 4; // world px per cell
const nx = Math.ceil((gx1 - gx0) / STEP), ny = Math.ceil((gy1 - gy0) / STEP);
const values = new Float64Array(nx * ny);
for (let j = 0; j < ny; j++) {
	for (let i = 0; i < nx; i++) {
		const [lon, lat] = projection.invert([gx0 + i * STEP, gy0 + j * STEP]);
		values[j * nx + i] = elevation(lon, lat);
	}
}
const levels = [0.22, 0.32, 0.42, 0.52, 0.62, 0.72, 0.82, 0.92, 1.02];
const contourPaths = contours().size([nx, ny]).thresholds(levels)(values).map((c) => {
	const d = c.coordinates.map((poly) => poly.map((ring) => {
		// simplify a bit: keep every point, transform to world px
		return 'M' + ring.map(([i, j]) => `${(gx0 + i * STEP).toFixed(1)},${(gy0 + j * STEP).toFixed(1)}`).join('L') + 'Z';
	}).join('')).join('');
	return {level: c.value, d};
});
const reliefLand = pc.intersection(landClipped, [[[[gx0, gy0], [gx1, gy0], [gx1, gy1], [gx0, gy1], [gx0, gy0]]]]);
const contourClipped = contours().size([nx, ny]).thresholds(levels)(values).map((c) => {
	const mp = c.coordinates.map((polyR) => polyR.map((ring) => ring.map(([i, j]) => [+(gx0 + i * STEP).toFixed(1), +(gy0 + j * STEP).toFixed(1)])));
	try {
		const mps = mp.map((polyR) => polyR.map((r) => simplify(r, 0.9)).filter((r) => r.length > 3 && ringArea(r) > 8)).filter((x) => x.length);
		return {level: c.value, d: mpToD(pc.intersection(reliefLand, mps))};
	} catch (e) {
		return {level: c.value, d: mpToD(mp)};
	}
});

// ---- places ----------------------------------------------------------------------------------
const places = {
	constantinople: [28.98, 41.01], mecca: [39.826, 21.4225], ctesiphon: [44.58, 33.09], hira: [44.4, 31.95],
	sanaa: [44.2, 15.35], damascus: [36.3, 33.5], bosra: [36.48, 32.52], jerusalem: [35.23, 31.78],
	alexandria: [29.92, 31.2], antioch: [36.16, 36.2], taif: [40.42, 21.27], yathrib: [39.61, 24.47],
	gaza: [34.45, 31.5], petra: [35.44, 30.33], dara: [40.95, 37.17], nisibis: [41.22, 37.07], rome: [12.5, 41.9],
	babylon: [44.42, 32.54], aksum: [38.72, 14.13], najran: [44.13, 17.5],
	// tribes
	quraysh: [39.83, 21.42], thaqif: [40.42, 21.27], hawazin: [41.1, 22.4], ghatafan: [41.4, 25.9],
	kinda: [45.4, 19.6], bakr: [47.1, 25.2], taghlib: [44.2, 26.8],
};
const proj = Object.fromEntries(Object.entries(places).map(([k, v]) => [k, projection(v).map((n) => +n.toFixed(1))]));
const pl = (pts) => pts.map((p) => projection(p).map((n) => +n.toFixed(1)));

const routes = {
	winter: [[39.83, 21.42], [40.42, 21.27], [41.4, 20.2], [42.6, 19.2], [43.4, 18.3], [44.13, 17.5], [44.3, 16.4], [44.2, 15.35]],
	summer: [[39.83, 21.42], [39.61, 24.47], [37.92, 26.6], [36.57, 28.38], [35.44, 30.33], [35.95, 31.6], [36.48, 32.52]],
	abraha: [[44.2, 15.35], [44.1, 16.5], [43.6, 17.6], [42.9, 18.6], [42.0, 19.6], [41.0, 20.6], [40.42, 21.27], [39.83, 21.42]],
	ghassanArc: [[35.2, 29.6], [36.7, 30.7], [37.8, 32.1], [38.4, 33.7], [38.4, 35.1]],
	lakhmArc: [[45.8, 29.4], [43.9, 30.6], [42.8, 32.0], [42.2, 33.6], [42.3, 35.0]],
};
const R_EARTH = 6371;
const hav = (a, b) => {
	const r = Math.PI / 180;
	const dl = (b[1] - a[1]) * r, dn = (b[0] - a[0]) * r;
	const h = Math.sin(dl / 2) ** 2 + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dn / 2) ** 2;
	return 2 * R_EARTH * Math.asin(Math.sqrt(h));
};
const routeKm = Object.fromEntries(Object.entries(routes).map(([k, v]) => [k, Math.round(v.slice(1).reduce((s, p, i) => s + hav(v[i], p), 0))]));
console.log('route km', routeKm);
const out = {
	routes: Object.fromEntries(Object.entries(routes).map(([k, v]) => [k, pl(v)])),
	routeKm,
	scale: SCALE,
	center: CENTER,
	land: landPath,
	byz: [clipLand(byz), clipLand(byzItaly), clipLand(byzIslands), clipLand(byzSpain)].join(''),
	sas: clipLand(sas),
	frontline: line(L.concat([[39.4, 34.1], [38.4, 33.0]])),
	frontPts: pl(L.concat([[39.4, 34.1], [38.4, 33.0]])),
	rivers: [line(euphrates), line(tigris), line(shatt), line(nile), line(nile2)],
	euphratesPts: pl(euphrates),
	contours: contourClipped,
	places: proj,
	reliefBox: [gx0, gy0, gx1, gy1],
};
fs.mkdirSync(path.join(root, 'src/data'), {recursive: true});
fs.writeFileSync(path.join(root, 'src/data/map.json'), JSON.stringify(out));
console.log('land chars', landPath.length, 'contours', contourClipped.map((c) => c.d.length));

// ---- raw geometry for the 3D bake (world px, unclipped polygons) -------------------------------
fs.mkdirSync(path.join(root, 'raw'), {recursive: true});
fs.writeFileSync(
	path.join(root, 'raw/geo3d.json'),
	JSON.stringify({
		land: landClipped,
		byz: [byz, byzItaly, byzIslands, byzSpain].map((r) => projRing([...r, r[0]])),
		sas: [projRing([...sas, sas[0]])],
		rivers: [euphrates, tigris, shatt, nile, nile2].map((r) => projRing(r)),
	}),
);
