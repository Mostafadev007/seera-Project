import {useEffect, useState} from 'react';
import {continueRender, delayRender, staticFile} from 'remotion';
import meta from '../../public/terrain/meta.json';

/** world px per vertical metre (×exaggeration) — 1 world px ≈ 4.68 km */
export const EXAG = 13;
export const M2U = EXAG / 4680;
export const META = meta;

export type Terrain = {
	w: number;
	h: number;
	heights: Float32Array; // world units, row-major, north to south
	sample: (x: number, z: number) => number;
};

let cache: Promise<Terrain> | null = null;

const load = (): Promise<Terrain> => {
	if (cache) return cache;
	cache = new Promise((resolve, reject) => {
		const img = new Image();
		img.onload = () => {
			const c = document.createElement('canvas');
			c.width = img.width;
			c.height = img.height;
			const ctx = c.getContext('2d', {willReadFrequently: true})!;
			ctx.drawImage(img, 0, 0);
			const d = ctx.getImageData(0, 0, img.width, img.height).data;
			const heights = new Float32Array(img.width * img.height);
			for (let i = 0; i < heights.length; i++) {
				const v = (d[i * 4] * 256 + d[i * 4 + 1]) / 65535;
				heights[i] = v * meta.maxElev * M2U;
			}
			const w = img.width, h = img.height;
			const sample = (x: number, z: number) => {
				const u = ((x - meta.x0) / (meta.x1 - meta.x0)) * (w - 1);
				const v = ((z - meta.y0) / (meta.y1 - meta.y0)) * (h - 1);
				if (u < 0 || v < 0 || u > w - 1 || v > h - 1) return 0;
				const i = Math.floor(u), j = Math.floor(v);
				const fu = u - i, fv = v - j;
				const g = (a: number, b: number) => heights[Math.min(h - 1, b) * w + Math.min(w - 1, a)];
				return (g(i, j) * (1 - fu) + g(i + 1, j) * fu) * (1 - fv) + (g(i, j + 1) * (1 - fu) + g(i + 1, j + 1) * fu) * fv;
			};
			resolve({w, h, heights, sample});
		};
		img.onerror = reject;
		img.src = staticFile('terrain/height.png');
	});
	return cache;
};

export const useTerrain = () => {
	const [t, setT] = useState<Terrain | null>(null);
	const [handle] = useState(() => delayRender('Loading terrain heights'));
	useEffect(() => {
		load().then((x) => {
			setT(x);
			continueRender(handle);
		});
	}, [handle]);
	return t;
};
