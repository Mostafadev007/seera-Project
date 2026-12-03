import * as THREE from 'three';
import {CONST_PATHS} from '../scenes/Scene2';
import {canvasTex, drawFrame, drawParchment, rnd, scribble, text} from './textures';
import {NASKH} from '../fonts';

/** cut-paper layer: fill silhouettes, then gold edge strokes, from SVG path strings in a vb (viewBox) space */
const paper = (
	key: string,
	vb: [number, number],
	fills: string[],
	strokes: {d: string; w?: number}[],
	fillCol: string,
	edge = '#C99436',
	edgeW = 5,
	shade = true,
) =>
	canvasTex(key, 1024, Math.round((1024 * vb[1]) / vb[0]), (ctx, w, h) => {
		const s = w / vb[0];
		ctx.scale(s, s);
		const all = new Path2D();
		fills.forEach((d) => all.addPath(new Path2D(d)));
		// gold rim (thick stroke behind fill = cut edge)
		ctx.strokeStyle = edge;
		ctx.lineWidth = edgeW * 2;
		ctx.lineJoin = 'round';
		fills.forEach((d) => ctx.stroke(new Path2D(d)));
		ctx.fillStyle = fillCol;
		fills.forEach((d) => ctx.fill(new Path2D(d)));
		if (shade) {
			// paper grain + vertical light gradient, clipped to the silhouette
			ctx.save();
			fills.forEach((d) => ctx.clip(new Path2D(d), 'nonzero'));
			ctx.restore();
			const g = ctx.createLinearGradient(0, 0, 0, vb[1]);
			g.addColorStop(0, 'rgba(255,240,200,0.18)');
			g.addColorStop(1, 'rgba(60,30,5,0.25)');
			ctx.globalCompositeOperation = 'source-atop';
			ctx.fillStyle = g;
			ctx.fillRect(0, 0, vb[0], vb[1]);
			for (let i = 0; i < 500; i++) {
				ctx.fillStyle = `rgba(${rnd(i) > 0.5 ? '255,255,255' : '80,50,20'},0.05)`;
				ctx.fillRect(rnd(i * 3) * vb[0], rnd(i * 7) * vb[1], 3, 3);
			}
			ctx.globalCompositeOperation = 'source-over';
		}
		ctx.strokeStyle = edge;
		ctx.lineCap = 'round';
		ctx.lineJoin = 'round';
		strokes.forEach((p) => {
			ctx.lineWidth = p.w ?? 2;
			ctx.stroke(new Path2D(p.d));
		});
	});

// ─── Constantinople (viewBox 760×540) ───
const hagiaFill = [
	'M30 500 V440 H730 V500 Z',
	'M95 440 V412 H130 V440 Z', 'M225 440 V412 H260 V440 Z', 'M500 440 V412 H535 V440 Z', 'M630 440 V412 H665 V440 Z',
	'M140 440 V382 A30 30 0 0 1 200 382 V440 Z', 'M560 440 V382 A30 30 0 0 1 620 382 V440 Z',
	'M200 440 V300 H560 V440 Z',
	'M210 300 Q212 246 290 240 V300 Z', 'M550 300 Q548 246 470 240 V300 Z',
	'M290 300 V262 H470 V300 Z',
	'M280 262 A100 100 0 0 1 480 262 Z',
	'M377 166 V136 H383 V166 Z', 'M370 143 H390 V149 H370 Z',
];
export const hagiaTex = () => paper('hagia', [760, 540], hagiaFill, CONST_PATHS.map((p) => ({d: p.d, w: (p.w ?? 2) * 0.9})), '#EAD8AE');

const skyline = () => {
	const f: string[] = ['M0 540 V430 H760 V540 Z'];
	let x = 10;
	let i = 0;
	while (x < 740) {
		const w = 40 + rnd(i * 3) * 50;
		const h = 60 + rnd(i * 5) * 120;
		f.push(`M${x} 440 V${440 - h} H${x + w} V440 Z`);
		if (rnd(i * 7) > 0.45) f.push(`M${x} ${440 - h} A${w / 2} ${w / 2} 0 0 1 ${x + w} ${440 - h} Z`);
		else f.push(`M${x + w / 2 - 6} ${440 - h} V${440 - h - 40} H${x + w / 2 + 6} V${440 - h} Z`);
		x += w + 6 + rnd(i * 11) * 20;
		i++;
	}
	return f;
};
export const skylineTex = () => paper('skyline', [760, 540], skyline(), [], '#B48A52', '#8E6526', 4);

const walls = () => {
	const f: string[] = ['M0 540 V420 H760 V540 Z'];
	for (let x = 0; x < 760; x += 24) f.push(`M${x} 420 V404 H${x + 12} V420 Z`);
	for (const tx of [40, 230, 420, 610]) {
		f.push(`M${tx} 420 V340 H${tx + 90} V420 Z`);
		for (let k = 0; k < 4; k++) f.push(`M${tx + k * 24} 340 V322 H${tx + k * 24 + 14} V340 Z`);
	}
	return f;
};
export const wallsTex = () =>
	paper(
		'walls',
		[760, 540],
		walls(),
		[40, 230, 420, 610].map((tx) => ({d: `M${tx + 35} 420 V390 A10 10 0 0 1 ${tx + 55} 390 V420`, w: 2.5})),
		'#D9BF8C',
	);

const waves = () => {
	let d = 'M0 540 V470';
	for (let x = 0; x <= 760; x += 40) d += ` Q${x + 20} ${452 + (x % 80 ? 6 : -6)} ${x + 40} 470`;
	return [d + ' V540 Z'];
};
export const wavesTex = () => paper('waves', [760, 540], waves(), [], '#5C7F8C', '#C99436', 4);

// ─── Taq Kasra (Ctesiphon) ───
export const taqTex = (paths: {d: string; w?: number}[]) =>
	paper(
		'taq',
		[760, 540],
		['M10 500 V490 H750 V500 Z', 'M90 500 V150 H262 V500 Z', 'M498 500 V150 H670 V500 Z', 'M258 500 V320 Q260 36 380 30 Q500 36 502 320 V500 H474 V326 Q470 72 380 66 Q290 72 286 326 V500 Z'],
		paths,
		'#C9714E',
		'#E7B04F',
	);

// ─── elephant (Scene7 silhouette), viewBox centred ───
export const elephantTex = () =>
	paper(
		'elephant',
		[260, 150],
		[
			'M130 0 M68 64 C60 34 100 18 140 22 C182 26 208 44 210 76 C212 94 204 104 196 108 L90 108 C74 104 68 88 68 64 Z',
			'M74 52 C44 34 20 48 22 74 C23 90 30 100 26 120 C24 132 18 138 12 140 C20 144 32 138 36 124 C40 108 38 94 46 86 C54 80 66 84 72 90 Z',
			...[[86, 0], [106, 0], [170, 0], [190, 0]].map(([lx]) => `M${lx - 9} 100 L${lx + 9} 100 L${lx + 8} 144 L${lx - 8} 144 Z`),
		],
		[{d: 'M34 90 C26 100 16 102 8 98', w: 3}],
		'#1A0E0C',
		'#C2362F',
		3,
		false,
	);

// ─── shields, seals ───
export const shieldTex = (key: string, fillCol: string, edge: string, label: string) =>
	canvasTex(key, 512, 600, (ctx, w, h) => {
		const d = new Path2D('M256 20 C340 60 430 60 480 50 C480 300 420 480 256 580 C92 480 32 300 32 50 C82 60 172 60 256 20 Z');
		ctx.strokeStyle = edge;
		ctx.lineWidth = 22;
		ctx.stroke(d);
		ctx.fillStyle = fillCol;
		ctx.fill(d);
		ctx.strokeStyle = edge;
		ctx.lineWidth = 5;
		ctx.stroke(new Path2D('M256 70 C320 100 390 100 430 95 C430 290 380 430 256 520 C132 430 82 290 82 95 C122 100 192 100 256 70 Z'));
		text(ctx, label, w / 2, h * 0.45, 62, edge, 700);
	});

export const sealTex = (key: string, icon: (ctx: CanvasRenderingContext2D) => void) =>
	canvasTex(key, 256, 256, (ctx, w, h) => {
		const g = ctx.createRadialGradient(w * 0.4, h * 0.35, 10, w / 2, h / 2, w / 2);
		g.addColorStop(0, '#C23348');
		g.addColorStop(1, '#5E0D18');
		ctx.fillStyle = g;
		ctx.fillRect(0, 0, w, h);
		ctx.strokeStyle = 'rgba(255,190,190,0.35)';
		ctx.lineWidth = 6;
		ctx.beginPath();
		ctx.arc(w / 2, h / 2, w * 0.36, 0, Math.PI * 2);
		ctx.stroke();
		ctx.save();
		ctx.translate(w / 2, h / 2);
		ctx.strokeStyle = 'rgba(40,0,6,0.75)';
		ctx.fillStyle = 'rgba(40,0,6,0.6)';
		ctx.lineWidth = 9;
		ctx.lineCap = 'round';
		icon(ctx);
		ctx.restore();
	});

// ─── page textures ───
export const pageTex = (key: string, draw: (ctx: CanvasRenderingContext2D, w: number, h: number) => void, base?: string) =>
	canvasTex(key, 1024, 1434, (ctx, w, h) => {
		drawParchment(ctx, w, h, key.length * 7, base);
		drawFrame(ctx, w, h);
		draw(ctx, w, h);
	});

export const titleRight = () =>
	pageTex('p-title-R', (ctx, w, h) => {
		text(ctx, '﴾ مسار السيرة ﴿', w / 2, 230, 46, '#8A5A1E', 400);
		text(ctx, 'العالم قبل المولد', w / 2, h * 0.42, 118, '#7A4A12');
		ctx.strokeStyle = '#A8792B';
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.moveTo(w * 0.25, h * 0.5);
		ctx.lineTo(w * 0.75, h * 0.5);
		ctx.stroke();
		text(ctx, 'النصف الثاني من القرن السادس الميلادي', w / 2, h * 0.56, 46, '#5A3A18', 400);
		scribble(ctx, 170, h * 0.68, w - 170, 6, 46, 9);
	});

export const byzLeft = () =>
	pageTex('p-byz-L', (ctx, w, h) => {
		text(ctx, 'بيزنطة', w / 2, 230, 120, '#7A4A12');
		text(ctx, 'العملاق المنهك من الداخل', w / 2, 340, 48, '#6A4518', 400);
		scribble(ctx, 170, 430, w - 170, 4, 46, 5);
		const rows = ['ضرائب مرهقة', 'صراعات مذهبية', 'حرب استنزاف'];
		rows.forEach((r, i) => {
			const y = 700 + i * 170;
			text(ctx, r, w * 0.42, y, 58, '#3A2410');
			ctx.strokeStyle = 'rgba(120,80,30,0.5)';
			ctx.setLineDash([6, 10]);
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.moveTo(170, y + 50);
			ctx.lineTo(w - 170, y + 50);
			ctx.stroke();
			ctx.setLineDash([]);
		});
	});

export const byzRight = () =>
	pageTex('p-byz-R', (ctx, w, h) => {
		const g = ctx.createLinearGradient(0, h * 0.55, 0, h);
		g.addColorStop(0, 'rgba(70,110,130,0)');
		g.addColorStop(1, 'rgba(70,110,130,0.35)');
		ctx.fillStyle = g;
		ctx.fillRect(70, 70, w - 140, h - 140);
		text(ctx, 'القسطنطينية', w / 2, h - 200, 64, '#6A4518');
		text(ctx, 'عاصمة الروم على البوسفور', w / 2, h - 130, 36, '#6A4518', 400, NASKH);
	});

export const persiaLeft = () =>
	pageTex('p-per-L', (ctx, w, h) => {
		text(ctx, 'فارس', w / 2, 230, 120, '#7A1A22');
		text(ctx, 'العرش والنار', w / 2, 340, 52, '#6A1A20', 400);
		scribble(ctx, 170, 430, w - 170, 5, 46, 11);
		text(ctx, 'المدائن', w / 2, h - 180, 60, '#6A1A20');
	});
export const persiaRight = () =>
	pageTex('p-per-R', (ctx, w, h) => {
		text(ctx, 'إيوان كسرى', w / 2, h - 200, 64, '#6A1A20');
		text(ctx, 'قلب الدولة الساسانية', w / 2, h - 130, 36, '#6A1A20', 400, NASKH);
	});

/** page 7: Arabia map sketch with the red thread Sanaa → Mecca */
export const threatLeft = () =>
	pageTex(
		'p-thr-L',
		(ctx, w, h) => {
			text(ctx, 'الخطر الزاحف من الجنوب', w / 2, 220, 70, '#6A1414');
			// stylised peninsula
			ctx.strokeStyle = '#6A4518';
			ctx.lineWidth = 4;
			ctx.fillStyle = 'rgba(180,130,70,0.25)';
			const pen = new Path2D('M260 420 C420 400 640 440 780 560 C860 700 880 860 820 1000 C700 1120 520 1200 420 1180 C360 1100 330 960 300 840 C270 700 250 560 260 420 Z');
			ctx.fill(pen);
			ctx.stroke(pen);
			const mecca: [number, number] = [380, 820], sanaa: [number, number] = [500, 1120];
			ctx.strokeStyle = '#B3263A';
			ctx.lineWidth = 9;
			ctx.setLineDash([22, 14]);
			ctx.beginPath();
			ctx.moveTo(...sanaa);
			ctx.quadraticCurveTo(470, 960, mecca[0], mecca[1]);
			ctx.stroke();
			ctx.setLineDash([]);
			for (const [p, n, c] of [[mecca, 'مكة', '#7A4A12'], [sanaa, 'صنعاء', '#8A1A1A']] as const) {
				ctx.fillStyle = c;
				ctx.beginPath();
				ctx.arc(p[0], p[1], 16, 0, Math.PI * 2);
				ctx.fill();
				text(ctx, n, p[0] + 110, p[1], 52, c);
			}
			ctx.strokeStyle = 'rgba(179,38,58,0.6)';
			ctx.lineWidth = 4;
			for (const r of [40, 70, 100]) {
				ctx.beginPath();
				ctx.arc(mecca[0], mecca[1], r, 0, Math.PI * 2);
				ctx.stroke();
			}
		},
		'#D9C39A',
	);
export const threatRight = () =>
	pageTex(
		'p-thr-R',
		(ctx, w, h) => {
			text(ctx, 'هدفٌ واحد: هدم الكعبة', w / 2, h - 200, 64, '#7A1414');
		},
		'#D9C39A',
	);

export type Tex = THREE.Texture;
