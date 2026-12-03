import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import {C} from '../theme';
import {AMIRI, NASKH, QURAN} from '../fonts';
import {clamp, EASE, EASE_IO, env, prog} from '../components/fx';
import {ChapterTitle, Draw} from '../components/ui';

const s = (sec: number) => Math.round(sec * 60);

// Ka'bah in three-quarter view, drawn as pure geometry (no figures)
const K = {
	front: 'M170 200 L390 232 L390 470 L170 440 Z',
	side: 'M390 232 L530 196 L530 432 L390 470',
	top: 'M170 200 L312 172 L530 196',
	band1: 'M170 258 L390 292 L530 254',
	band2: 'M170 276 L390 311 L530 272',
	door: 'M302 336 L354 343 L354 424 L302 417 Z',
	doorIn: 'M310 348 L346 353 L346 414 L310 409 Z M328 351 V412',
	mataf1: 'M50 470 A300 72 0 1 0 650 470 A300 72 0 1 0 50 470',
	mataf2: 'M0 482 A350 92 0 1 0 700 482 A350 92 0 1 0 0 482',
};
const pattern = new Array(9).fill(0).map((_, i) => {
	const x = 186 + i * 22;
	const y = 263 + ((x - 170) / 220) * 32;
	return `M${x} ${y + 8} l6 -6 l6 6 l-6 6 Z`;
});

const Kaaba: React.FC<{f: number; start: number}> = ({f, start}) => {
	const p = (at: number, dur: number) => prog(f, start + at, dur, EASE_IO);
	const fillIn = p(150, 80);
	return (
		<svg width={700} height={600} viewBox="0 0 700 600" style={{overflow: 'visible'}}>
			<defs>
				<linearGradient id="kFront" x1="0" y1="0" x2="1" y2="1">
					<stop offset="0%" stopColor="#1A1D22" />
					<stop offset="100%" stopColor="#0B0D10" />
				</linearGradient>
				<linearGradient id="kSide" x1="0" y1="0" x2="1" y2="0">
					<stop offset="0%" stopColor="#121418" />
					<stop offset="100%" stopColor="#050607" />
				</linearGradient>
				<radialGradient id="kGlow" cx="50%" cy="55%" r="50%">
					<stop offset="0%" stopColor={C.goldBright} stopOpacity={0.35} />
					<stop offset="100%" stopColor={C.goldBright} stopOpacity={0} />
				</radialGradient>
			</defs>
			<ellipse cx={350} cy={330} rx={360} ry={300} fill="url(#kGlow)" opacity={p(40, 120)} />
			<Draw d={K.mataf2} p={p(0, 120)} stroke={C.goldDim} width={1.2} />
			<Draw d={K.mataf1} p={p(20, 120)} stroke={C.gold} width={1.6} />
			<path d={K.front} fill="url(#kFront)" opacity={fillIn} />
			<path d={`${K.side} Z`} fill="url(#kSide)" opacity={fillIn} />
			<Draw d={K.front} p={p(30, 110)} stroke={C.goldBright} width={2.4} glow />
			<Draw d={K.side} p={p(70, 80)} stroke={C.goldBright} width={2.4} glow />
			<Draw d={K.top} p={p(95, 70)} stroke={C.goldBright} width={2.4} glow />
			<Draw d={K.band1} p={p(140, 70)} stroke={C.goldBright} width={2} />
			<Draw d={K.band2} p={p(150, 70)} stroke={C.goldBright} width={2} />
			<path d={`${K.band1} L530 272 L390 311 L170 276 Z`} fill={C.gold} opacity={0.22 * p(180, 60)} />
			{pattern.map((d, i) => (
				<path key={i} d={d} fill="none" stroke={C.goldBright} strokeWidth={1} opacity={p(200 + i * 4, 30)} />
			))}
			<Draw d={K.door} p={p(190, 60)} stroke={C.goldBright} width={2} fill={C.gold} fillP={0.35 * p(220, 50)} />
			<Draw d={K.doorIn} p={p(220, 50)} stroke="#FFF1C4" width={1} />
		</svg>
	);
};

const Rays: React.FC<{f: number; o: number}> = ({f, o}) => {
	if (o <= 0.001) return null;
	return (
		<svg width={1920} height={1080} style={{position: 'absolute', inset: 0, opacity: o, mixBlendMode: 'screen'}}>
			<defs>
				<linearGradient id="ray" x1="0" y1="1" x2="0" y2="0">
					<stop offset="0%" stopColor={C.goldBright} stopOpacity={0.5} />
					<stop offset="100%" stopColor={C.goldBright} stopOpacity={0} />
				</linearGradient>
			</defs>
			{new Array(17).fill(0).map((_, i) => {
				const a = -Math.PI / 2 + (i - 8) * 0.11 + Math.sin(f / 90 + i) * 0.01;
				const len = 760 + Math.sin(f / 40 + i * 1.3) * 80;
				const wd = 16 + (i % 3) * 14;
				const cx = 960, cy = 560;
				const x2 = cx + Math.cos(a) * len, y2 = cy + Math.sin(a) * len;
				const nx = -Math.sin(a) * wd, ny = Math.cos(a) * wd;
				return (
					<path
						key={i}
						d={`M${cx} ${cy} L${x2 + nx} ${y2 + ny} L${x2 - nx} ${y2 - ny} Z`}
						fill="url(#ray)"
						opacity={(0.18 + 0.14 * Math.sin(f / 23 + i * 2.1)) * (i % 2 ? 1 : 0.7)}
						transform={`rotate(0)`}
					/>
				);
			})}
		</svg>
	);
};

export const Scene5: React.FC = () => {
	const f = useCurrentFrame();
	const kaabaO = env(f, s(8.3), s(23.6), 40, 70);
	const shrink = prog(f, s(23.2), 110, Easing.bezier(0.55, 0, 0.3, 1));
	const scroll = prog(f, s(49.8), 120, Easing.bezier(0.33, 0, 0.15, 1));
	const scrollO = env(f, s(49.6), s(56.9) + 50, 30, 40);
	const verse = prog(f, s(51.0), 90, EASE);
	return (
		<AbsoluteFill>
			<ChapterTitle n={5} title="مكة وقريش" sub="قلب الجزيرة وطريق الإيلاف" o={env(f, 30, s(8.0), 50)} />
			<Rays f={f} o={kaabaO * (1 - shrink) * 0.95} />
			{kaabaO > 0.001 ? (
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center'}}>
					<div
						style={{
							opacity: kaabaO,
							scale: interpolate(shrink, [0, 1], [1, 0.03], clamp),
							translate: `0px ${interpolate(prog(f, s(8.3), s(15), EASE), [0, 1], [30, 0])}px`,
							marginTop: 60,
						}}
					>
						<Kaaba f={f} start={s(8.6)} />
					</div>
					<div
						dir="rtl"
						style={{
							position: 'absolute',
							bottom: 150,
							textAlign: 'center',
							opacity: env(f, s(10.6), s(23.0), 40) * (1 - shrink),
						}}
					>
						<div style={{fontFamily: AMIRI, fontWeight: 700, fontSize: 58, color: C.goldBright, textShadow: '0 4px 24px #000'}}>الكعبة المشرّفة</div>
						<div style={{fontFamily: NASKH, fontSize: 30, color: C.text, opacity: prog(f, s(12.0), 40), textShadow: '0 2px 14px #000'}}>
							البيت الذي رفع إبراهيم وإسماعيل عليهما السلام قواعده
						</div>
						<div style={{fontFamily: NASKH, fontSize: 26, color: C.textDim, marginTop: 6, opacity: env(f, s(17.4), s(23.0), 40)}}>
							قبلةُ العرب ومقصدُ حجّهم
						</div>
					</div>
				</AbsoluteFill>
			) : null}
			{scrollO > 0.001 ? (
				<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: scrollO}}>
					<div style={{position: 'relative', width: 1260, height: 470}}>
						{/* paper */}
						<div
							style={{
								position: 'absolute',
								inset: 0,
								clipPath: `inset(${(1 - scroll) * 50}% 0% ${(1 - scroll) * 50}% 0%)`,
								background: `radial-gradient(ellipse at 50% 45%, #F3E7C9 0%, ${C.parchment} 45%, ${C.parchmentDark} 100%)`,
								boxShadow: 'inset 0 0 90px rgba(120,80,30,0.55), 0 30px 90px rgba(0,0,0,0.7)',
								borderRadius: 6,
							}}
						>
							<div style={{position: 'absolute', inset: 22, border: '2px solid rgba(110,75,30,0.55)', borderRadius: 4}} />
							<div style={{position: 'absolute', inset: 32, border: '1px solid rgba(110,75,30,0.35)', borderRadius: 3}} />
							<div style={{position: 'absolute', inset: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'}}>
								<div style={{fontFamily: NASKH, fontSize: 26, color: '#7A5528', opacity: verse, marginBottom: 6}}>بسم الله الرحمن الرحيم</div>
								<div
									dir="rtl"
									lang="ar"
									style={{
										fontFamily: QURAN,
										fontSize: 70,
										lineHeight: 1.9,
										color: C.ink,
										textAlign: 'center',
										opacity: verse,
										filter: `blur(${(1 - verse) * 5}px)`,
									}}
								>
									<span>﴿لِإِيلَافِ قُرَيْشٍ ۝</span>
									<br />
									<span style={{opacity: prog(f, s(52.4), 80, EASE)}}>إِيلَافِهِمْ رِحْلَةَ الشِّتَاءِ وَالصَّيْفِ﴾</span>
								</div>
								<div style={{fontFamily: NASKH, fontSize: 24, color: '#7A5528', marginTop: 4, opacity: prog(f, s(53.6), 50)}}>سورة قريش — الآيتان ١، ٢</div>
							</div>
						</div>
						{/* rollers */}
						{[0, 1].map((i) => (
							<div
								key={i}
								style={{
									position: 'absolute',
									left: -26,
									right: -26,
									height: 30,
									top: `calc(${i === 0 ? (1 - scroll) * 50 : 50 + scroll * 50}% - 15px)`,
									borderRadius: 15,
									background: 'linear-gradient(180deg, #8A6030, #4A2F12 60%, #2E1C0A)',
									boxShadow: '0 6px 18px rgba(0,0,0,0.6)',
								}}
							/>
						))}
					</div>
				</AbsoluteFill>
			) : null}
		</AbsoluteFill>
	);
};
