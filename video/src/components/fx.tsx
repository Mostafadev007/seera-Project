import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {C, H, W} from '../theme';

export const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const EASE = Easing.bezier(0.16, 1, 0.3, 1);
export const EASE_IO = Easing.bezier(0.65, 0, 0.35, 1);

/** 0→1 over [a, a+d] then 1→0 over [b, b+d2] */
export const env = (f: number, a: number, b = Infinity, d = 40, d2 = d) => {
	const i = interpolate(f, [a, a + d], [0, 1], {...clamp, easing: EASE_IO});
	const o = b === Infinity ? 1 : interpolate(f, [b, b + d2], [1, 0], {...clamp, easing: EASE_IO});
	return Math.min(i, o);
};

export const prog = (f: number, a: number, d: number, easing = EASE_IO) =>
	interpolate(f, [a, a + d], [0, 1], {...clamp, easing});

const rand = (i: number) => {
	const s = Math.sin(i * 12.9898 + 78.233) * 43758.5453;
	return s - Math.floor(s);
};

/** floating luminous dust motes */
export const Dust: React.FC<{opacity?: number; count?: number; color?: string}> = ({opacity = 1, count = 70, color = C.goldBright}) => {
	const f = useCurrentFrame();
	if (opacity <= 0.001) return null;
	return (
		<AbsoluteFill style={{pointerEvents: 'none', opacity}}>
			<svg width={W} height={H}>
				{new Array(count).fill(0).map((_, i) => {
					const depth = 0.3 + rand(i * 3) * 0.7;
					const speed = 0.08 + depth * 0.25;
					const x = (rand(i) * W + f * speed * (rand(i * 7) - 0.3) + Math.sin(f / (90 + i * 3) + i) * 30 * depth + W * 4) % W;
					const y = (rand(i * 5) * H - f * speed * 0.6 + Math.cos(f / (120 + i * 2) + i) * 20 + H * 40) % H;
					const tw = 0.45 + 0.55 * Math.sin(f / (25 + rand(i * 11) * 40) + i * 2);
					const r = 0.6 + depth * 2.1;
					return <circle key={i} cx={x} cy={y} r={r} fill={color} opacity={(0.12 + 0.5 * depth) * tw} />;
				})}
			</svg>
		</AbsoluteFill>
	);
};

/** cinematic vignette + subtle top/bottom grade */
export const Vignette: React.FC<{strength?: number}> = ({strength = 1}) => (
	<AbsoluteFill
		style={{
			pointerEvents: 'none',
			opacity: strength,
			background:
				'radial-gradient(ellipse 75% 70% at 50% 48%, rgba(0,0,0,0) 45%, rgba(3,5,9,0.55) 80%, rgba(2,3,6,0.92) 100%)',
		}}
	/>
);

/** film grain from a precomputed noise texture, jittered per frame */
export const Grain: React.FC<{opacity?: number}> = ({opacity = 0.07}) => {
	const f = useCurrentFrame();
	const ox = Math.floor(rand(f) * 256);
	const oy = Math.floor(rand(f + 99) * 256);
	return (
		<AbsoluteFill
			style={{
				pointerEvents: 'none',
				opacity,
				mixBlendMode: 'overlay',
				backgroundImage: `url(${GRAIN_URL})`,
				backgroundPosition: `${ox}px ${oy}px`,
				backgroundSize: '256px 256px',
			}}
		/>
	);
};

// 256x256 noise tile generated once at load time (deterministic)
const makeGrain = () => {
	if (typeof document === 'undefined') return '';
	const c = document.createElement('canvas');
	c.width = 256;
	c.height = 256;
	const ctx = c.getContext('2d');
	if (!ctx) return '';
	const img = ctx.createImageData(256, 256);
	for (let i = 0; i < 256 * 256; i++) {
		const v = Math.floor(rand(i * 1.37) * 255);
		img.data[i * 4] = v;
		img.data[i * 4 + 1] = v;
		img.data[i * 4 + 2] = v;
		img.data[i * 4 + 3] = 255;
	}
	ctx.putImageData(img, 0, 0);
	return c.toDataURL('image/png');
};
const GRAIN_URL = makeGrain();

/** soft light sweep across the frame */
export const LightSweep: React.FC<{p: number; color?: string; angle?: number; opacity?: number}> = ({p, color = 'rgba(243,213,138,0.16)', angle = 105, opacity = 1}) => (
	<AbsoluteFill
		style={{
			pointerEvents: 'none',
			opacity: opacity * Math.sin(Math.PI * Math.min(1, Math.max(0, p))),
			background: `linear-gradient(${angle}deg, transparent ${p * 140 - 40}%, ${color} ${p * 140 - 20}%, transparent ${p * 140}%)`,
			mixBlendMode: 'screen',
		}}
	/>
);
