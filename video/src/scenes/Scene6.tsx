import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {C} from '../theme';
import {AMIRI, NASKH} from '../fonts';
import {clamp, Dust, EASE, EASE_IO, env, prog} from '../components/fx';
import {ChapterTitle, Draw, SourceBadge} from '../components/ui';

const s = (sec: number) => Math.round(sec * 60);
const COPPER = '#C88A4E';
const COPPER_HI = '#F2BE85';

const ticks = (() => {
	let d = '';
	for (let i = 0; i < 72; i++) {
		const a = (i / 72) * Math.PI * 2;
		const r0 = i % 18 === 0 ? 196 : i % 6 === 0 ? 204 : 210;
		d += `M${(250 + Math.cos(a) * r0).toFixed(1)} ${(250 + Math.sin(a) * r0).toFixed(1)} L${(250 + Math.cos(a) * 218).toFixed(1)} ${(250 + Math.sin(a) * 218).toFixed(1)}`;
	}
	return d;
})();
const rose = (() => {
	let d = '';
	for (let i = 0; i < 16; i++) {
		const a = (i / 16) * Math.PI * 2 - Math.PI / 2;
		const r = i % 4 === 0 ? 170 : i % 2 === 0 ? 120 : 80;
		const a1 = a - Math.PI / 16, a2 = a + Math.PI / 16;
		d += `M250 250 L${(250 + Math.cos(a1) * 34).toFixed(1)} ${(250 + Math.sin(a1) * 34).toFixed(1)} L${(250 + Math.cos(a) * r).toFixed(1)} ${(250 + Math.sin(a) * r).toFixed(1)} L${(250 + Math.cos(a2) * 34).toFixed(1)} ${(250 + Math.sin(a2) * 34).toFixed(1)} Z`;
	}
	return d;
})();

/** lost needle wandering, then snapping north with a damped spring */
const needleAngle = (f: number, lockAt: number) => {
	const wander = (t: number) => 160 * Math.sin(t / 41) + 95 * Math.sin(t / 23 + 1) + 22 * Math.sin(t / 6.1) + 9 * Math.sin(t / 2.3) + t * 0.9;
	if (f < lockAt) return wander(f);
	const a0 = wander(lockAt);
	const from = ((a0 % 360) + 540) % 360 - 180; // nearest representation around 0
	const t = (f - lockAt) / 60;
	return from * Math.exp(-4.2 * t) * Math.cos(9 * t);
};

const Compass: React.FC<{f: number; o: number; lockAt: number}> = ({f, o, lockAt}) => {
	const p = (a: number, d: number) => prog(f, a, d, EASE_IO);
	const ang = needleAngle(f, lockAt);
	const locked = prog(f, lockAt, 50);
	return (
		<svg width={500} height={500} viewBox="0 0 500 500" style={{opacity: o, overflow: 'visible'}}>
			<defs>
				<radialGradient id="cmpFace" cx="50%" cy="45%" r="55%">
					<stop offset="0%" stopColor="#1C2430" />
					<stop offset="100%" stopColor="#0C1117" />
				</radialGradient>
				<linearGradient id="ndlN" x1="0" y1="0" x2="1" y2="0">
					<stop offset="0%" stopColor="#F7D9A0" />
					<stop offset="100%" stopColor={COPPER} />
				</linearGradient>
			</defs>
			<circle cx={250} cy={250} r={232} fill="url(#cmpFace)" opacity={p(10, 60)} />
			<circle cx={250} cy={250} r={260 + 20 * locked} fill="none" stroke={C.goldBright} strokeWidth={24} opacity={locked * 0.12} />
			<Draw d="M250 18 A232 232 0 1 1 249.9 18" p={p(0, 110)} stroke={COPPER} width={4} glow />
			<Draw d="M250 30 A220 220 0 1 1 249.9 30" p={p(20, 110)} stroke={COPPER} width={1.4} />
			<path d={ticks} stroke={COPPER} strokeWidth={1.4} opacity={p(60, 60)} />
			<path d={rose} fill={COPPER} fillOpacity={0.12} stroke={COPPER} strokeWidth={1.2} opacity={p(90, 70)} />
			{[
				['ش', 250, 78],
				['ج', 250, 438],
				['ق', 432, 260],
				['غ', 68, 260],
			].map(([t, x, y], i) => (
				<text key={i} x={x as number} y={y as number} textAnchor="middle" fontFamily={AMIRI} fontWeight={700} fontSize={30} fill={i === 0 ? interpolateColor(locked) : COPPER_HI} opacity={p(100 + i * 8, 40)}>
					{t}
				</text>
			))}
			<g transform={`rotate(${ang} 250 250)`} opacity={p(120, 40)}>
				<path d="M250 70 L266 250 L234 250 Z" fill="url(#ndlN)" />
				<path d="M250 430 L266 250 L234 250 Z" fill="#3A4452" stroke="#55606E" strokeWidth={1} />
				<path d="M250 70 L250 250" stroke="#FFF3D6" strokeWidth={1.2} opacity={0.7} />
			</g>
			<circle cx={250} cy={250} r={13} fill={COPPER} stroke={COPPER_HI} strokeWidth={2} opacity={p(120, 40)} />
		</svg>
	);
};
const interpolateColor = (t: number) => (t > 0.5 ? C.goldBright : COPPER_HI);

const KEYWORDS: {w: string; at: number; x: number; y: number}[] = [
	{w: 'عبادة الأوثان', at: 7.9, x: 560, y: 330},
	{w: 'ظلم الضعفاء', at: 12.6, x: 1360, y: 330},
	{w: 'وأد البنات', at: 15.4, x: 560, y: 760},
	{w: 'انحراف الرسالات', at: 18.7, x: 1360, y: 760},
];

const HADITH = ['«إِنَّ اللَّهَ نَظَرَ إِلَى أَهْلِ الأَرْضِ', 'فَمَقَتَهُمْ عَرَبَهُمْ وَعَجَمَهُمْ', 'إِلَّا بَقَايَا مِنْ أَهْلِ الكِتَابِ»'];
const LINE_AT = [33.3, 36.4, 39.6];

export const Scene6: React.FC = () => {
	const f = useCurrentFrame();
	const lockAt = s(46.9);
	const card = env(f, s(31.6), s(43.4), 50);
	const compassO = env(f, s(1.2), s(49.3) + 50, 60) * (1 - 0.8 * card);
	const kw = 1 - prog(f, s(22.4), 60) * 0.55 - card * 0.45;
	const dawn = prog(f, s(47.4), 150, EASE);
	return (
		<AbsoluteFill>
			<AbsoluteFill style={{background: 'radial-gradient(ellipse at 50% 50%, #111A26 0%, #0A0F16 60%, #05070B 100%)', opacity: env(f, -20, s(49.3) + 60, 120, 40)}} />
			<Dust opacity={env(f, 0, s(49.3) + 60, 100) * 0.55} count={45} color="#C9D6E6" />
			<ChapterTitle n={6} title="الظلام الروحي" sub="لحظة السكون قبل الفجر" o={env(f, 40, s(7.4), 50)} />
			{/* dawn */}
			{dawn > 0.001 ? (
				<AbsoluteFill style={{pointerEvents: 'none'}}>
					<div
						style={{
							position: 'absolute',
							left: 0,
							right: 0,
							bottom: 0,
							height: 1080,
							background: `radial-gradient(ellipse 70% ${18 + dawn * 50}% at 50% 100%, rgba(243,213,138,${0.38 * dawn}) 0%, rgba(216,140,70,${0.16 * dawn}) 45%, transparent 75%)`,
						}}
					/>
					<div
						style={{
							position: 'absolute',
							left: '50%',
							bottom: 0,
							width: 3,
							height: 1080 * dawn,
							translate: '-50% 0px',
							background: `linear-gradient(0deg, ${C.goldBright}, rgba(243,213,138,0))`,
							boxShadow: `0 0 30px 8px rgba(243,213,138,0.35)`,
						}}
					/>
					<div style={{position: 'absolute', left: `${50 - dawn * 50}%`, right: `${50 - dawn * 50}%`, bottom: 96, height: 2, background: `linear-gradient(90deg, transparent, ${C.goldBright}, transparent)`, boxShadow: '0 0 24px 4px rgba(243,213,138,0.5)'}} />
				</AbsoluteFill>
			) : null}
			<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
				<div style={{scale: interpolate(card, [0, 1], [1, 0.9], clamp) * (1 + prog(f, lockAt, 120, EASE) * 0.05)}}>
					<Compass f={f} o={compassO} lockAt={lockAt} />
				</div>
			</AbsoluteFill>
			{KEYWORDS.map((k, i) => {
				const o = prog(f, s(k.at), 45, EASE) * kw * env(f, 0, s(45.5), 1, 60);
				if (o <= 0.001) return null;
				return (
					<div
						key={i}
						dir="rtl"
						style={{
							position: 'absolute',
							left: k.x,
							top: k.y,
							transform: 'translate(-50%,-50%)',
							opacity: o,
							filter: `blur(${(1 - Math.min(1, o / Math.max(kw, 0.01))) * 8}px)`,
							fontFamily: AMIRI,
							fontWeight: 700,
							fontSize: 48,
							color: '#D9DEE6',
							textShadow: '0 0 30px rgba(120,140,170,0.4)',
							whiteSpace: 'nowrap',
						}}
					>
						{k.w}
					</div>
				);
			})}
			{card > 0.001 ? (
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
					<div
						style={{
							opacity: card,
							scale: interpolate(card, [0, 1], [0.96, 1], clamp),
							width: 1240,
							padding: '56px 70px 48px',
							background: 'linear-gradient(180deg, rgba(14,19,26,0.97), rgba(9,12,17,0.97))',
							border: `1.5px solid ${C.gold}`,
							borderRadius: 8,
							boxShadow: '0 40px 120px rgba(0,0,0,0.8), inset 0 0 60px rgba(216,178,90,0.06)',
							position: 'relative',
						}}
					>
						<div style={{position: 'absolute', inset: 10, border: `1px solid rgba(216,178,90,0.3)`, borderRadius: 4}} />
						<div dir="rtl" style={{textAlign: 'center', fontFamily: NASKH, fontSize: 28, color: C.gold, marginBottom: 18}}>
							قال رسول الله ﷺ
						</div>
						{HADITH.map((l, i) => {
							const o = prog(f, s(LINE_AT[i]), 55, EASE);
							return (
								<div
									key={i}
									dir="rtl"
									lang="ar"
									style={{
										textAlign: 'center',
										fontFamily: AMIRI,
										fontSize: 58,
										lineHeight: 1.85,
										color: C.text,
										opacity: o,
										translate: `0px ${(1 - o) * 14}px`,
										filter: `blur(${(1 - o) * 5}px)`,
									}}
								>
									{l}
								</div>
							);
						})}
						<div style={{display: 'flex', justifyContent: 'center', marginTop: 26, height: 56, position: 'relative'}}>
							<SourceBadge text="صحيح مسلم — السيرة النبوية الصحيحة" o={prog(f, s(34.2), 50)} style={{position: 'relative'}} />
						</div>
					</div>
				</AbsoluteFill>
			) : null}
			<div style={{position: 'absolute', left: 0, right: 0, top: 120, textAlign: 'center', opacity: env(f, s(44.0), s(49.3) + 50, 50)}}>
				<div dir="rtl" style={{fontFamily: AMIRI, fontWeight: 700, fontSize: 50, color: C.text, textShadow: '0 4px 24px #000'}}>
					البشرية كلها تنتظر <span style={{color: C.goldBright}}>نورًا</span> يعيد لها البوصلة
				</div>
			</div>
		</AbsoluteFill>
	);
};
