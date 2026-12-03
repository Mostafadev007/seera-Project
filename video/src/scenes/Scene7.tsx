import React from 'react';
import {AbsoluteFill, Easing, useCurrentFrame} from 'remotion';
import {C, H, W} from '../theme';
import {AMIRI, NASKH} from '../fonts';
import {EASE, EASE_IO, env, LightSweep, prog} from '../components/fx';
import {ChapterTitle, Draw} from '../components/ui';

const s = (sec: number) => Math.round(sec * 60);

/** abstract geometric elephant, facing left (towards the north-west / Mecca), legs animated */
const Elephant: React.FC<{x: number; y: number; scale: number; phase: number; o: number}> = ({x, y, scale, phase, o}) => {
	const leg = (k: number) => Math.sin(phase + k * Math.PI) * 6;
	const bob = Math.abs(Math.sin(phase)) * 2.2;
	return (
		<g transform={`translate(${x} ${y - bob * scale}) scale(${scale})`} opacity={o}>
			<path
				d="M-62 -66 C-70 -96 -30 -112 10 -108 C52 -104 78 -86 80 -54 C82 -36 74 -26 66 -22 L-40 -22 C-56 -26 -62 -42 -62 -66 Z"
				fill="#07090D"
			/>
			{/* head + trunk */}
			<path d="M-56 -78 C-86 -96 -110 -82 -108 -56 C-107 -40 -100 -30 -104 -10 C-106 2 -112 8 -118 10 C-110 14 -98 8 -94 -6 C-90 -22 -92 -36 -84 -44 C-76 -50 -64 -46 -58 -40 Z" fill="#07090D" />
			{/* ear */}
			<path d="M-66 -82 C-50 -92 -36 -78 -38 -60 C-40 -48 -54 -42 -64 -48 Z" fill="#0D1117" />
			{/* tusk */}
			<path d="M-96 -40 C-104 -30 -114 -28 -122 -32" stroke="#3A3428" strokeWidth={3} fill="none" strokeLinecap="round" />
			{/* legs */}
			{[
				[-44, 0],
				[-24, 1],
				[40, 1],
				[60, 0],
			].map(([lx, k], i) => (
				<path key={i} d={`M${lx - 9} -30 L${lx + 9} -30 L${lx + 8 + leg(k)} 14 L${lx - 8 + leg(k)} 14 Z`} fill="#07090D" />
			))}
			<path d="M78 -60 C90 -52 92 -40 88 -30" stroke="#07090D" strokeWidth={3} fill="none" />
		</g>
	);
};

const Horizon: React.FC<{f: number; o: number}> = ({f, o}) => {
	if (o <= 0.001) return null;
	const mtn = (seed: number, base: number, amp: number) => {
		let d = `M0 ${H}`;
		for (let x = 0; x <= W; x += 40) {
			const y = base - Math.abs(Math.sin(x / 210 + seed) * amp) - Math.abs(Math.sin(x / 83 + seed * 2)) * amp * 0.35;
			d += ` L${x} ${y.toFixed(1)}`;
		}
		return d + ` L${W} ${H} Z`;
	};
	const march = prog(f, s(15.6), s(12), Easing.linear);
	return (
		<AbsoluteFill style={{opacity: o}}>
			<svg width={W} height={H}>
				<defs>
					<linearGradient id="hz" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0%" stopColor="#0A0D12" stopOpacity={0} />
						<stop offset="45%" stopColor="#0A0D12" stopOpacity={0.85} />
						<stop offset="100%" stopColor="#05070A" stopOpacity={1} />
					</linearGradient>
					<linearGradient id="dusk" x1="0" y1="0" x2="0" y2="1">
						<stop offset="0%" stopColor="#7E2A1E" stopOpacity={0} />
						<stop offset="100%" stopColor="#A2442A" stopOpacity={0.55} />
					</linearGradient>
				</defs>
				<rect x={0} y={H - 470} width={W} height={300} fill="url(#dusk)" />
				<rect x={0} y={H - 420} width={W} height={420} fill="url(#hz)" />
				<path d={mtn(1.3, H - 230, 120)} fill="#151A22" />
				<path d={mtn(4.1, H - 175, 70)} fill="#0D1117" />
				{/* dust kicked up behind the column */}
				{new Array(14).fill(0).map((_, i) => {
					const x = 1500 - march * 520 + i * 52;
					return <ellipse key={i} cx={x} cy={H - 140} rx={70} ry={18} fill="#6B4A32" opacity={0.08 + 0.04 * Math.sin(f / 20 + i)} />;
				})}
				{[0, 1, 2, 3, 4].map((i) => {
					const x = 1500 - march * 520 + i * 230;
					const sc = 1.0 - i * 0.1;
					return <Elephant key={i} x={x} y={H - 132 - i * 3} scale={sc} phase={f / 22 + i * 1.3} o={prog(f, s(15.8) + i * 18, 60)} />;
				})}
				<rect x={0} y={H - 120} width={W} height={120} fill="#05070A" />
			</svg>
		</AbsoluteFill>
	);
};

/** "مسار السيرة" mark: an arch with a path rising to a star */
const LOGO = {
	arch: 'M-120 90 V-10 Q-120 -120 0 -165 Q120 -120 120 -10 V90',
	inner: 'M-96 90 V-6 Q-96 -100 0 -138 Q96 -100 96 -6 V90',
	path: 'M-46 90 C-46 40 40 30 22 -10 C6 -48 -28 -62 0 -104',
	base: 'M-150 90 H150',
};
const star = (cx: number, cy: number, r: number) => {
	let d = '';
	for (let i = 0; i < 16; i++) {
		const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
		const rr = i % 2 === 0 ? r : r * 0.45;
		d += `${i === 0 ? 'M' : 'L'}${(cx + Math.cos(a) * rr).toFixed(1)} ${(cy + Math.sin(a) * rr).toFixed(1)}`;
	}
	return d + 'Z';
};

export const Logo: React.FC<{f: number; start: number}> = ({f, start}) => {
	const p = (a: number, d: number) => prog(f, start + a, d, EASE_IO);
	return (
		<div style={{display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
			<svg width={360} height={300} viewBox="-180 -190 360 300" style={{overflow: 'visible'}}>
				<defs>
					<radialGradient id="logoGlow">
						<stop offset="0%" stopColor={C.goldBright} stopOpacity={0.4} />
						<stop offset="100%" stopColor={C.goldBright} stopOpacity={0} />
					</radialGradient>
				</defs>
				<circle cx={0} cy={-40} r={190} fill="url(#logoGlow)" opacity={p(80, 120)} />
				<Draw d={LOGO.base} p={p(0, 60)} stroke={C.gold} width={2} />
				<Draw d={LOGO.arch} p={p(10, 120)} stroke={C.goldBright} width={4} glow />
				<Draw d={LOGO.inner} p={p(40, 110)} stroke={C.gold} width={1.5} />
				<Draw d={LOGO.path} p={p(90, 100)} stroke={C.goldBright} width={5} glow />
				<path d={star(0, -118, 18)} fill={C.goldBright} opacity={p(170, 40)} transform={`rotate(${(f - start) * 0.2} 0 -118)`} />
			</svg>
			<div
				dir="rtl"
				style={{
					fontFamily: AMIRI,
					fontWeight: 700,
					fontSize: 96,
					marginTop: 4,
					backgroundImage: `linear-gradient(90deg, ${C.goldDim}, ${C.goldBright} 40%, #FFF4D6 50%, ${C.goldBright} 60%, ${C.goldDim})`,
					backgroundSize: '200% 100%',
					backgroundPosition: `${120 - p(120, 240) * 140}% 0%`,
					WebkitBackgroundClip: 'text',
					backgroundClip: 'text',
					WebkitTextFillColor: 'transparent',
					opacity: p(120, 60),
					filter: `blur(${(1 - p(120, 60)) * 8}px)`,
				}}
			>
				مسار السيرة
			</div>
		</div>
	);
};

export const Scene7: React.FC = () => {
	const f = useCurrentFrame();
	const endStart = s(25.4);
	const dark = prog(f, endStart, 120, EASE_IO);
	const logoAt = s(26.6);
	return (
		<AbsoluteFill>
			<ChapterTitle n={7} title="الخطر الزاحف من الجنوب" sub="تمهيدٌ لعام الفيل" o={env(f, 60, s(8.6), 50)} />
			<Horizon f={f} o={env(f, s(15.6), s(25.6), 90, 70)} />
			<div
				dir="rtl"
				style={{
					position: 'absolute',
					left: 0,
					right: 0,
					top: 200,
					textAlign: 'center',
					opacity: env(f, s(21.2), s(25.4), 30, 50),
					fontFamily: AMIRI,
					fontWeight: 700,
					fontSize: 58,
					color: '#FFD9C8',
					textShadow: '0 4px 24px #000, 0 0 30px rgba(192,57,43,0.5)',
				}}
			>
				هدفٌ واحد: <span style={{color: '#FF7A66'}}>هدم الكعبة</span>
			</div>
			{dark > 0.001 ? (
				<AbsoluteFill style={{background: C.bg, opacity: dark, alignItems: 'center', justifyContent: 'center'}}>
					<div style={{marginTop: -60}}>
						<Logo f={f} start={logoAt} />
					</div>
					<div style={{display: 'flex', alignItems: 'center', gap: 18, marginTop: 30, opacity: prog(f, logoAt + 260, 60)}}>
						<div style={{height: 1.5, width: 160 * prog(f, logoAt + 260, 80), background: `linear-gradient(90deg, transparent, ${C.gold})`}} />
						<div dir="rtl" style={{fontFamily: NASKH, fontSize: 38, color: C.text}}>
							الحلقة القادمة: <span style={{color: C.goldBright, fontFamily: AMIRI, fontWeight: 700, fontSize: 46}}>عام الفيل</span>
						</div>
						<div style={{height: 1.5, width: 160 * prog(f, logoAt + 260, 80), background: `linear-gradient(270deg, transparent, ${C.gold})`}} />
					</div>
					<LightSweep p={prog(f, logoAt + 200, 180)} opacity={0.7} />
				</AbsoluteFill>
			) : null}
		</AbsoluteFill>
	);
};

export {EASE};
