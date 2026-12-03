import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {C} from '../theme';
import {AMIRI, NASKH} from '../fonts';
import {clamp, EASE, EASE_IO, env, prog} from '../components/fx';
import {ChapterTitle, Draw, WordReveal} from '../components/ui';

const s = (sec: number) => Math.round(sec * 60);

const wingArches: string[] = [];
for (const [x0, rows] of [[100, 5], [510, 5]] as const) {
	for (let r = 0; r < 4; r++) {
		const yb = 470 - r * 80;
		for (let i = 0; i < rows; i++) {
			const x = x0 + i * 30;
			wingArches.push(`M${x + 3} ${yb} V${yb - 40} A12 12 0 0 1 ${x + 27} ${yb - 40} V${yb}`);
		}
	}
}
export const TAQ: {d: string; at: number; dur: number; w?: number}[] = [
	{d: 'M10 500 H750', at: 0, dur: 50, w: 2.5},
	{d: 'M90 500 V150 H262 M498 150 H670 V500', at: 20, dur: 90},
	{d: 'M258 500 V320 Q260 36 380 30 Q500 36 502 320 V500', at: 50, dur: 130, w: 3.2},
	{d: 'M286 500 V326 Q290 72 380 66 Q470 72 474 326 V500', at: 80, dur: 120, w: 1.6},
	{d: 'M90 430 H258 M502 430 H670 M90 350 H258 M502 350 H670 M90 270 H258 M502 270 H670 M90 190 H258 M502 190 H670', at: 110, dur: 80, w: 1},
	...wingArches.map((d, i) => ({d, at: 140 + (i % 20) * 4, dur: 30, w: 1.2})),
];

const Flame: React.FC<{f: number; o: number}> = ({f, o}) => {
	if (o <= 0.001) return null;
	const w = (k: number, a: number) => Math.sin(f / (7 + k) + k * 1.7) * a + Math.sin(f / (13 + k * 2) + k) * a * 0.6;
	const flame = (h: number, wd: number, k: number) =>
		`M${100 - wd} 170 C${100 - wd - 6 + w(k, 4)} ${150 - h * 0.25} ${100 - wd * 0.4 + w(k + 1, 6)} ${170 - h * 0.6} ${100 + w(k + 2, 9)} ${170 - h} C${100 + wd * 0.5 + w(k + 3, 6)} ${170 - h * 0.62} ${100 + wd + 6 + w(k + 4, 4)} ${150 - h * 0.25} ${100 + wd} 170 Z`;
	return (
		<svg width={200} height={260} viewBox="0 0 200 260" style={{opacity: o, overflow: 'visible'}}>
			<defs>
				<radialGradient id="fireGlow" cx="50%" cy="60%" r="50%">
					<stop offset="0%" stopColor="#FFB347" stopOpacity={0.55} />
					<stop offset="100%" stopColor="#FF6A00" stopOpacity={0} />
				</radialGradient>
			</defs>
			<circle cx={100} cy={120} r={110 + Math.sin(f / 6) * 6} fill="url(#fireGlow)" />
			<path d={flame(150, 46, 0)} fill="#B8321E" opacity={0.85} />
			<path d={flame(118, 34, 3)} fill="#E8742A" />
			<path d={flame(82, 22, 6)} fill="#FFC15E" />
			<path d={flame(44, 11, 9)} fill="#FFF0C2" />
			{/* stepped fire altar */}
			<path d="M58 170 H142 V182 H58 Z M70 182 H130 V214 H70 Z M50 214 H150 V230 H50 Z" fill="none" stroke={C.gold} strokeWidth={2} />
			{new Array(5).fill(0).map((_, i) => {
				const t = ((f / 55 + i / 5) % 1);
				return <circle key={i} cx={100 + Math.sin(i * 2.4 + f / 20) * 30 * t} cy={150 - t * 150} r={2.4 * (1 - t)} fill="#FFD48A" opacity={1 - t} />;
			})}
		</svg>
	);
};

export const Scene3: React.FC = () => {
	const f = useCurrentFrame();
	const panel = env(f, s(9.8), s(29.8), 40);
	const pyr = env(f, s(14.0), s(29.8), 40);
	const top = prog(f, s(17.2), 70, EASE);
	const pressOn = prog(f, s(18.4), 120, Easing.bezier(0.5, 0, 0.2, 1));
	const base = prog(f, s(19.6), 60, EASE);
	const fire = env(f, s(24.6), s(31.0), 50);
	const tierLbl = (o: number, y: number, title: string, sub: string, color: string) => (
		<div dir="rtl" style={{position: 'absolute', left: 640, top: y, opacity: o, translate: `${(1 - o) * 20}px 0px`, whiteSpace: 'nowrap'}}>
			<div style={{fontFamily: AMIRI, fontWeight: 700, fontSize: 38, color}}>{title}</div>
			<div style={{fontFamily: NASKH, fontSize: 22, color: C.textDim}}>{sub}</div>
		</div>
	);
	return (
		<AbsoluteFill>
			<ChapterTitle n={3} title="الإمبراطورية الساسانية" sub="الثراء والطبقة والنار" o={env(f, 20, s(9.4), 50)} />
			{panel > 0.001 ? (
				<div style={{position: 'absolute', right: 70, top: 180, opacity: panel}}>
					<svg width={760} height={520} viewBox="0 0 760 520">
						<defs>
							<linearGradient id="taqFill" x1="0" y1="0" x2="0" y2="1">
								<stop offset="0%" stopColor="#3A0E18" stopOpacity={0.0} />
								<stop offset="100%" stopColor="#D2384F" stopOpacity={0.16} />
							</linearGradient>
						</defs>
						<path d="M286 500 V326 Q290 72 380 66 Q470 72 474 326 V500 Z" fill="url(#taqFill)" opacity={prog(f, s(12), 60)} />
						{TAQ.map((p, i) => (
							<Draw key={i} d={p.d} p={prog(f, s(10.0) + p.at, p.dur, EASE_IO)} stroke={i < 4 ? C.goldBright : C.gold} width={p.w ?? 2} glow={i < 4} />
						))}
					</svg>
					<div dir="rtl" style={{textAlign: 'center', fontFamily: AMIRI, fontSize: 34, color: C.goldBright, opacity: prog(f, s(12.5), 50) * (1 - fire)}}>
						إيوان كسرى — المدائن
					</div>
				</div>
			) : null}
			{pyr > 0.001 ? (
				<div style={{position: 'absolute', left: 80, top: 250, width: 900, height: 520, opacity: pyr}}>
					<div dir="rtl" style={{position: 'absolute', left: 30, top: -70, fontFamily: AMIRI, fontWeight: 700, fontSize: 46, color: C.text}}>
						نظامٌ طبقيٌّ صارم
					</div>
					<svg width={620} height={460} viewBox="0 0 620 460" style={{position: 'absolute', left: 0, top: 10, overflow: 'visible'}}>
						<defs>
							<linearGradient id="topG" x1="0" y1="0" x2="0" y2="1">
								<stop offset="0%" stopColor="#FFF0B8" />
								<stop offset="100%" stopColor={C.gold} />
							</linearGradient>
						</defs>
						{/* base: the common people, squeezed */}
						<g transform={`translate(0 ${pressOn * 24}) translate(310 430) scale(1 ${1 - pressOn * 0.16}) translate(-310 -430)`} opacity={0.35 + base * 0.65}>
							<path d="M140 300 L480 300 L590 430 L30 430 Z" fill="#2B323C" stroke="#59636F" strokeWidth={2} />
							{new Array(18).fill(0).map((_, i) => (
								<circle key={i} cx={80 + i * 27} cy={400 - (i % 2) * 14} r={5} fill="#6B7684" opacity={0.7} />
							))}
						</g>
						<g transform={`translate(0 ${pressOn * 18})`}>
							<path d="M215 170 L405 170 L475 290 L145 290 Z" fill="#4A3B22" stroke={C.goldDim} strokeWidth={2} opacity={0.9} />
						</g>
						{/* apex: kings & priests, swelling and bearing down */}
						<g transform={`translate(310 160) scale(${1 + pressOn * 0.22}) translate(-310 -160) translate(0 ${pressOn * 14})`} opacity={top}>
							<path d="M310 20 L395 160 L225 160 Z" fill="url(#topG)" stroke="#FFF3CF" strokeWidth={2} />
							<path d="M310 20 L395 160 L225 160 Z" fill="none" stroke={C.goldBright} strokeWidth={10} opacity={0.2 + 0.15 * Math.sin(f / 8)} />
						</g>
						{pressOn > 0
							? [180, 310, 440].map((x, i) => (
									<path key={i} d={`M${x} ${268 + pressOn * 20} v26 m-8 -10 l8 12 l8 -12`} stroke="#E8735A" strokeWidth={3} fill="none" strokeLinecap="round" opacity={pressOn * (0.6 + 0.4 * Math.sin(f / 6 + i))} />
								))
							: null}
					</svg>
					{tierLbl(top, 70, 'الملوك والكهنة', 'السلطة والامتيازات', C.goldBright)}
					{tierLbl(prog(f, s(18.6), 50), 200, 'النبلاء والقادة', 'طبقةٌ وسيطة', '#D8C49A')}
					{tierLbl(base, 350, 'عامة الناس', 'تحت وطأة الضرائب والامتيازات', '#A9B3BF')}
				</div>
			) : null}
			{fire > 0.001 ? (
				<div style={{position: 'absolute', right: 120, bottom: 70, display: 'flex', alignItems: 'flex-end', gap: 26}}>
					<div dir="rtl" style={{opacity: fire, marginBottom: 40}}>
						<div style={{fontFamily: AMIRI, fontWeight: 700, fontSize: 44, color: '#FFC27A'}}>الزرادشتية</div>
						<div style={{fontFamily: NASKH, fontSize: 24, color: C.text}}>عبادة النار — دين الدولة الرسمي</div>
					</div>
					<Flame f={f} o={fire} />
				</div>
			) : null}
			{/* the pincers */}
			<div style={{position: 'absolute', left: 0, right: 0, bottom: 190, textAlign: 'center', opacity: env(f, s(42.2), s(53.4), 50)}}>
				<WordReveal
					text="عالمٌ منقسمٌ بين عملاقين متناحرين"
					f={f}
					start={s(42.3)}
					per={7}
					style={{fontFamily: AMIRI, fontWeight: 700, fontSize: 52, color: C.text, textShadow: '0 4px 20px #000'}}
				/>
				<div
					dir="rtl"
					style={{
						fontFamily: NASKH,
						fontSize: 30,
						color: C.gold,
						marginTop: 6,
						opacity: prog(f, s(49.6), 50),
						translate: `0px ${interpolate(prog(f, s(49.6), 50), [0, 1], [10, 0], clamp)}px`,
						textShadow: '0 2px 12px #000',
					}}
				>
					حروبٌ دامت عقودًا طويلة
				</div>
			</div>
		</AbsoluteFill>
	);
};
