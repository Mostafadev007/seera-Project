import * as THREE from 'three';
import {AMIRI} from '../fonts';

/** deterministic random */
export const rnd = (i: number) => {
	const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
	return s - Math.floor(s);
};

export type Draw = (ctx: CanvasRenderingContext2D, w: number, h: number) => void;

const cache: Record<string, THREE.CanvasTexture> = {};

/** canvas texture built once (fonts must already be loaded — see useBookAssets) */
export const canvasTex = (key: string, w: number, h: number, draw: Draw, srgb = true) => {
	if (cache[key]) return cache[key];
	const c = document.createElement('canvas');
	c.width = w;
	c.height = h;
	const ctx = c.getContext('2d')!;
	draw(ctx, w, h);
	const t = new THREE.CanvasTexture(c);
	t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
	t.anisotropy = 8;
	t.needsUpdate = true;
	cache[key] = t;
	return t;
};

export const fontsReady = () =>
	Promise.all([`700 64px "Amiri"`, `400 40px "Amiri"`, `400 40px "Amiri Quran"`, `600 40px "Noto Naskh Arabic"`].map((f) => document.fonts.load(f, 'ابجد')));

/** aged parchment page; `dark` darkens it for the night pages */
export const drawParchment = (ctx: CanvasRenderingContext2D, w: number, h: number, seed = 1, base = '#E8D6AE') => {
	ctx.fillStyle = base;
	ctx.fillRect(0, 0, w, h);
	// mottling
	for (let i = 0; i < 900; i++) {
		const x = rnd(i * 3 + seed) * w, y = rnd(i * 7 + seed * 13) * h, r = 8 + rnd(i * 11 + seed) * 70;
		const g = ctx.createRadialGradient(x, y, 0, x, y, r);
		const a = 0.035 + rnd(i * 5 + seed) * 0.05;
		g.addColorStop(0, rnd(i + seed) > 0.5 ? `rgba(120,80,30,${a})` : `rgba(255,245,220,${a})`);
		g.addColorStop(1, 'rgba(0,0,0,0)');
		ctx.fillStyle = g;
		ctx.fillRect(x - r, y - r, r * 2, r * 2);
	}
	// fibres
	ctx.strokeStyle = 'rgba(110,75,35,0.05)';
	ctx.lineWidth = 1;
	for (let i = 0; i < 260; i++) {
		const x = rnd(i * 17 + seed) * w, y = rnd(i * 19 + seed) * h, l = 10 + rnd(i * 23) * 40, a = rnd(i * 29) * Math.PI;
		ctx.beginPath();
		ctx.moveTo(x, y);
		ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
		ctx.stroke();
	}
	// burnt edges
	const e = ctx.createRadialGradient(w / 2, h / 2, Math.min(w, h) * 0.35, w / 2, h / 2, Math.max(w, h) * 0.75);
	e.addColorStop(0, 'rgba(0,0,0,0)');
	e.addColorStop(1, 'rgba(70,40,10,0.55)');
	ctx.fillStyle = e;
	ctx.fillRect(0, 0, w, h);
};

/** gold double frame like a manuscript border */
export const drawFrame = (ctx: CanvasRenderingContext2D, w: number, h: number, m = 56, col = '#A8792B') => {
	ctx.strokeStyle = col;
	ctx.lineWidth = 5;
	ctx.strokeRect(m, m, w - m * 2, h - m * 2);
	ctx.lineWidth = 1.5;
	ctx.strokeRect(m + 14, m + 14, w - m * 2 - 28, h - m * 2 - 28);
	// corner ornaments
	for (const [x, y] of [[m, m], [w - m, m], [m, h - m], [w - m, h - m]]) {
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(Math.PI / 4);
		ctx.fillStyle = col;
		ctx.fillRect(-11, -11, 22, 22);
		ctx.restore();
	}
};

export const text = (
	ctx: CanvasRenderingContext2D,
	s: string,
	x: number,
	y: number,
	size: number,
	col = '#3A2410',
	weight = 700,
	family = AMIRI,
) => {
	ctx.font = `${weight} ${size}px ${family}`;
	ctx.fillStyle = col;
	ctx.textAlign = 'center';
	ctx.textBaseline = 'middle';
	ctx.direction = 'rtl';
	ctx.fillText(s, x, y);
};

/** faint "manuscript" lines (illegible strokes) */
export const scribble = (ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, rows: number, gap = 44, seed = 3) => {
	ctx.strokeStyle = 'rgba(60,36,14,0.32)';
	ctx.lineCap = 'round';
	for (let r = 0; r < rows; r++) {
		const y = y0 + r * gap;
		let x = x1 - rnd(r + seed) * 30;
		const end = r === rows - 1 ? x0 + (x1 - x0) * 0.45 : x0;
		while (x > end) {
			const l = 30 + rnd(x * 0.37 + r) * 90;
			ctx.lineWidth = 2.2 + rnd(x + r) * 1.6;
			ctx.beginPath();
			ctx.moveTo(x, y + Math.sin(x * 0.05) * 2);
			ctx.bezierCurveTo(x - l * 0.3, y - 6, x - l * 0.6, y + 6, x - l, y);
			ctx.stroke();
			x -= l + 14 + rnd(x * 0.11) * 16;
		}
	}
};

export const woodTex = () =>
	canvasTex('wood', 1024, 1024, (ctx, w, h) => {
		ctx.fillStyle = '#2A1A0E';
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 220; i++) {
			const y = rnd(i * 3.1) * h;
			ctx.strokeStyle = `rgba(${rnd(i) > 0.5 ? '70,44,24' : '18,10,5'},${0.25 + rnd(i * 7) * 0.35})`;
			ctx.lineWidth = 1 + rnd(i * 5) * 4;
			ctx.beginPath();
			for (let x = 0; x <= w; x += 16) ctx.lineTo(x, y + Math.sin(x * 0.006 + i) * 10 + Math.sin(x * 0.021 + i * 2) * 3);
			ctx.stroke();
		}
	});

export const leatherTex = (title: string) =>
	canvasTex('leather:' + title, 1024, 1434, (ctx, w, h) => {
		ctx.fillStyle = '#4A2716';
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 1400; i++) {
			const x = rnd(i * 3) * w, y = rnd(i * 5 + 2) * h, r = 2 + rnd(i * 7) * 14;
			ctx.fillStyle = `rgba(${rnd(i) > 0.5 ? '20,8,4' : '110,60,34'},${0.08 + rnd(i * 9) * 0.1})`;
			ctx.beginPath();
			ctx.arc(x, y, r, 0, Math.PI * 2);
			ctx.fill();
		}
		drawFrame(ctx, w, h, 70, '#C9973F');
		// central medallion
		ctx.strokeStyle = '#D8A84E';
		ctx.lineWidth = 4;
		ctx.beginPath();
		ctx.arc(w / 2, h * 0.42, 210, 0, Math.PI * 2);
		ctx.stroke();
		ctx.lineWidth = 1.5;
		ctx.beginPath();
		ctx.arc(w / 2, h * 0.42, 226, 0, Math.PI * 2);
		ctx.stroke();
		for (let k = 0; k < 16; k++) {
			const a = (k / 16) * Math.PI * 2;
			ctx.beginPath();
			ctx.moveTo(w / 2 + Math.cos(a) * 226, h * 0.42 + Math.sin(a) * 226);
			ctx.lineTo(w / 2 + Math.cos(a) * 262, h * 0.42 + Math.sin(a) * 262);
			ctx.stroke();
		}
		text(ctx, title, w / 2, h * 0.42, 120, '#E7B95C');
		text(ctx, 'العالم قبل المولد', w / 2, h * 0.72, 64, '#D8A84E', 400);
	});
