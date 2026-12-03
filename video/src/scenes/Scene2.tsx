import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {C} from '../theme';
import {AMIRI, NASKH} from '../fonts';
import {clamp, EASE, EASE_IO, env, prog} from '../components/fx';
import {ChapterTitle, Draw} from '../components/ui';

const s = (sec: number) => Math.round(sec * 60);

/** Hagia-Sophia-era Constantinople skyline (no later additions) as ordered stroke paths */
const arcade = new Array(6).fill(0).map((_, i) => {
	const x = 215 + i * 56;
	return `M${x} 440 V385 A22 22 0 0 1 ${x + 44} 385 V440`;
});
const drumWin = new Array(8).fill(0).map((_, i) => {
	const x = 300 + i * 21;
	return `M${x} 297 V283 A6 6 0 0 1 ${x + 12} 283 V297`;
});
const ribs = new Array(9).fill(0).map((_, i) => {
	const a = Math.PI * (0.1 + (i / 8) * 0.8);
	return `M380 262 L${(380 - Math.cos(a) * 100).toFixed(1)} ${(262 - Math.sin(a) * 100).toFixed(1)}`;
});
export const CONST_PATHS: {d: string; at: number; dur: number; w?: number}[] = [
	{d: 'M10 500 H750', at: 0, dur: 50, w: 2.5},
	{d: 'M30 500 V440 H95 V412 H130 V440 H225 V412 H260 V440 H500 V412 H535 V440 H630 V412 H665 V440 H730 V500', at: 15, dur: 120},
	{d: 'M200 440 V300 H560 V440', at: 60, dur: 70},
	{d: 'M210 300 Q212 246 290 240', at: 95, dur: 45},
	{d: 'M550 300 Q548 246 470 240', at: 95, dur: 45},
	{d: 'M290 300 V262 H470 V300', at: 110, dur: 40},
	{d: 'M280 262 A100 100 0 0 1 480 262', at: 135, dur: 70, w: 3},
	{d: 'M380 162 V138 M372 146 H388', at: 190, dur: 25},
	{d: 'M140 440 V382 H200 M140 382 A30 30 0 0 1 200 382', at: 150, dur: 50},
	{d: 'M560 382 H620 V440 M560 382 A30 30 0 0 1 620 382', at: 150, dur: 50},
	...arcade.map((d, i) => ({d, at: 170 + i * 8, dur: 40, w: 1.6})),
	...drumWin.map((d, i) => ({d, at: 200 + i * 5, dur: 25, w: 1.3})),
	...ribs.map((d, i) => ({d, at: 215 + i * 4, dur: 30, w: 0.9})),
];

export const Skyline: React.FC<{f: number; start: number; color?: string; scale?: number}> = ({f, start, color = C.gold, scale = 1}) => (
	<svg width={760 * scale} height={540 * scale} viewBox="0 0 760 540" style={{overflow: 'visible'}}>
		<defs>
			<linearGradient id="skyFade" x1="0" y1="0" x2="0" y2="1">
				<stop offset="0%" stopColor={C.gold} stopOpacity={0.14} />
				<stop offset="100%" stopColor={C.gold} stopOpacity={0} />
			</linearGradient>
		</defs>
		<path d="M280 262 A100 100 0 0 1 480 262 Z" fill="url(#skyFade)" opacity={prog(f, start + 200, 60)} />
		{CONST_PATHS.map((p, i) => (
			<Draw key={i} d={p.d} p={prog(f, start + p.at, p.dur, EASE_IO)} stroke={color} width={p.w ?? 2} glow />
		))}
	</svg>
);

const Card: React.FC<{o: number; title: string; sub: string; children: React.ReactNode; y: number}> = ({o, title, sub, children, y}) => {
	if (o <= 0.001) return null;
	return (
		<div
			dir="rtl"
			style={{
				position: 'absolute',
				left: 110,
				top: y,
				width: 620,
				height: 168,
				opacity: o,
				translate: `${(1 - o) * -60}px 0px`,
				display: 'flex',
				alignItems: 'center',
				gap: 26,
				padding: '0 30px',
				background: 'linear-gradient(270deg, rgba(20,27,36,0.92), rgba(14,19,26,0.75))',
				borderRight: `3px solid ${C.gold}`,
				borderTop: '1px solid rgba(216,178,90,0.25)',
				borderBottom: '1px solid rgba(216,178,90,0.12)',
				boxShadow: '0 20px 60px rgba(0,0,0,0.5)',
				borderRadius: 6,
			}}
		>
			<div style={{width: 150, height: 124, flexShrink: 0}}>{children}</div>
			<div>
				<div style={{fontFamily: AMIRI, fontWeight: 700, fontSize: 44, color: C.text, lineHeight: 1.25}}>{title}</div>
				<div style={{fontFamily: NASKH, fontSize: 24, color: C.textDim}}>{sub}</div>
			</div>
		</div>
	);
};

export const Scene2: React.FC = () => {
	const f = useCurrentFrame();
	const crisis = env(f, s(15.2), s(31.3), 40);
	const c1 = env(f, s(19.6), s(31.3), 30);
	const c2 = env(f, s(21.5), s(31.3), 30);
	const c3 = env(f, s(25.8), s(31.3), 30);
	// card 1: tax weight presses the treasury down
	const press = prog(f, s(20.4), 140, Easing.bezier(0.5, 0, 0.2, 1));
	const shake = press > 0 && press < 1 ? Math.sin(f * 1.7) * 1.2 : 0;
	// card 2: the form cracks in two
	const crack = prog(f, s(22.6), 50, EASE_IO);
	const split = prog(f, s(23.4), 90, EASE);
	// card 3: attrition arrow stretches east
	const arrow = prog(f, s(26.4), 150, Easing.bezier(0.4, 0, 0.2, 1));

	return (
		<AbsoluteFill>
			<ChapterTitle n={2} title="الإمبراطورية البيزنطية" sub="العملاق المُنهَك من الداخل" o={env(f, 20, s(12), 50)} />
			{crisis > 0.001 ? (
				<>
					<div style={{position: 'absolute', right: 70, top: 230, opacity: crisis}}>
						<Skyline f={f} start={s(15.4)} />
						<div dir="rtl" style={{textAlign: 'center', fontFamily: AMIRI, fontSize: 34, color: C.goldBright, marginTop: 14, opacity: prog(f, s(17), 50)}}>
							القسطنطينية
						</div>
					</div>
					<div dir="rtl" style={{position: 'absolute', left: 110, top: 170, opacity: env(f, s(17.6), s(31.3), 40), fontFamily: AMIRI, fontSize: 48, fontWeight: 700, color: C.goldBright}}>
						أزمةٌ حادّة من الداخل
						<div style={{height: 1.5, width: 330 * prog(f, s(18), 60), background: `linear-gradient(270deg, ${C.gold}, transparent)`, marginTop: 6}} />
					</div>
				</>
			) : null}
			<Card o={c1} y={280} title="ضرائب مُرهِقة" sub="خزينةٌ تُعصَر وشعوبٌ تَئنّ">
				<svg viewBox="0 0 150 124" width={150} height={124}>
					<line x1={20} y1={114} x2={130} y2={114} stroke={C.goldDim} strokeWidth={2} />
					{/* treasury column */}
					<rect x={52} y={114 - (86 - press * 52)} width={46} height={86 - press * 52} fill={C.gold} opacity={0.25} stroke={C.gold} strokeWidth={2} />
					{new Array(5).fill(0).map((_, i) => (
						<line key={i} x1={52} x2={98} y1={114 - (i + 1) * ((86 - press * 52) / 6)} y2={114 - (i + 1) * ((86 - press * 52) / 6)} stroke={C.gold} strokeWidth={1} opacity={0.5} />
					))}
					{/* weight */}
					<g transform={`translate(${shake} ${114 - (86 - press * 52) - 30})`}>
						<path d="M45 30 L52 4 H98 L105 30 Z" fill="#3A2A14" stroke={C.goldBright} strokeWidth={2} />
						<text x={75} y={24} textAnchor="middle" fontFamily={NASKH} fontSize={14} fill={C.goldBright}>ضرائب</text>
					</g>
					<path d={`M128 ${30 + press * 30} V${70 + press * 30} M120 ${60 + press * 30} L128 ${72 + press * 30} L136 ${60 + press * 30}`} stroke="#E8735A" strokeWidth={3} fill="none" strokeLinecap="round" opacity={press > 0 ? 1 : 0} />
				</svg>
			</Card>
			<Card o={c2} y={472} title="صراعات مذهبية" sub="انقسامٌ عنيف حول طبيعة العقيدة">
				<svg viewBox="0 0 150 124" width={150} height={124}>
					<g transform={`translate(${-split * 16} ${split * 4}) rotate(${-split * 8} 75 62)`}>
						<path d="M75 10 L36 32 L36 92 L75 114 Z" fill="rgba(216,178,90,0.18)" stroke={C.gold} strokeWidth={2.2} strokeLinejoin="round" />
						<path d="M75 36 L56 47 L56 77 L75 88" fill="none" stroke={C.gold} strokeWidth={1.2} opacity={0.7} />
					</g>
					<g transform={`translate(${split * 16} ${-split * 4}) rotate(${split * 8} 75 62)`}>
						<path d="M75 10 L114 32 L114 92 L75 114 Z" fill="rgba(216,178,90,0.18)" stroke={C.gold} strokeWidth={2.2} strokeLinejoin="round" />
						<path d="M75 36 L94 47 L94 77 L75 88" fill="none" stroke={C.gold} strokeWidth={1.2} opacity={0.7} />
					</g>
					<Draw d="M75 8 L70 30 L80 46 L69 62 L81 80 L72 98 L75 116" p={crack} stroke="#FF8A65" width={2.4} glow />
				</svg>
			</Card>
			<Card o={c3} y={664} title="حرب استنزاف" sub="خزائن تنزف شرقًا في مواجهة فارس">
				<svg viewBox="0 0 150 124" width={150} height={124} style={{overflow: 'visible'}}>
					<circle cx={18} cy={62} r={9} fill={C.byz} />
					<circle cx={18} cy={62} r={16} fill="none" stroke={C.byz} strokeWidth={1.5} opacity={0.5} />
					<line x1={30} y1={62} x2={30 + arrow * 92} y2={62} stroke={C.gold} strokeWidth={6} strokeLinecap="round" />
					<line x1={30} y1={62} x2={30 + arrow * 92} y2={62} stroke="#FFF1C9" strokeWidth={2} strokeDasharray="4 10" strokeDashoffset={-f} />
					<path d={`M${30 + arrow * 92 + 18} 62 L${30 + arrow * 92 - 2} 48 L${30 + arrow * 92 - 2} 76 Z`} fill={C.gold} opacity={arrow} />
					<circle cx={140} cy={62} r={10} fill={C.sas} opacity={arrow} />
					<text x={140} y={100} textAnchor="middle" fontFamily={NASKH} fontSize={16} fill="#F0A0AA" opacity={arrow}>فارس</text>
					{new Array(6).fill(0).map((_, i) => {
						const t = ((f / 40 + i / 6) % 1);
						return <circle key={i} cx={30 + t * arrow * 92} cy={62 + 14 + t * 18} r={2.2} fill={C.goldBright} opacity={(1 - t) * arrow * 0.8} />;
					})}
				</svg>
			</Card>
			{/* Ghassanid emphasis caption */}
			<div
				dir="rtl"
				style={{
					position: 'absolute',
					left: 110,
					bottom: 170,
					opacity: env(f, s(44.2), s(50.0), 40),
					fontFamily: NASKH,
					fontSize: 30,
					color: C.text,
					textShadow: '0 2px 12px #000',
					translate: `0px ${interpolate(env(f, s(44.2), s(50), 40), [0, 1], [12, 0], clamp)}px`,
				}}
			>
				<span style={{color: C.goldBright, fontFamily: AMIRI, fontWeight: 700, fontSize: 40}}>الغساسنة</span> — مملكة عربية حليفة،
				<br />
				درعُ بيزنطة الأول في مواجهة الصحراء والفرس
			</div>
		</AbsoluteFill>
	);
};
