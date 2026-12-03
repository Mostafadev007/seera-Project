import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C, H, W} from '../theme';
import {AMIRI, KUFI, NASKH} from '../fonts';
import {env, prog, EASE} from '../components/fx';
import {ChapterTitle, SourceBadge, WordReveal} from '../components/ui';

const s = (sec: number) => Math.round(sec * 60);

/** top-down sand ripples drifting at three depths (parallax), masked to the desert centre */
export const DuneRipples: React.FC<{o: number; f: number}> = ({o, f}) => {
	if (o <= 0.001) return null;
	const layer = (k: number) => {
		const spacing = 34 + k * 22;
		const amp = 9 + k * 6;
		const speed = 0.12 + k * 0.16;
		const off = (f * speed) % (spacing * 2);
		const rows = Math.ceil(H / spacing) + 3;
		let d = '';
		for (let r = -1; r < rows; r++) {
			const y0 = r * spacing + off * 0.35;
			d += `M-40 ${y0.toFixed(1)}`;
			for (let x = -40; x <= W + 40; x += 40) {
				const y = y0 + Math.sin(x / (140 + k * 60) + r * 0.9 + f / (400 - k * 80)) * amp + Math.sin(x / 57 + r) * amp * 0.25;
				d += `L${(x - off).toFixed(1)} ${y.toFixed(1)}`;
			}
		}
		return d;
	};
	return (
		<AbsoluteFill style={{opacity: o, maskImage: 'radial-gradient(ellipse 55% 60% at 55% 58%, black 20%, transparent 75%)', WebkitMaskImage: 'radial-gradient(ellipse 55% 60% at 55% 58%, black 20%, transparent 75%)'}}>
			<svg width={W} height={H}>
				{[0, 1, 2].map((k) => (
					<path key={k} d={layer(k)} fill="none" stroke={k === 2 ? '#F6DDB0' : '#D9B583'} strokeWidth={0.9 + k * 0.5} opacity={0.1 + k * 0.06} />
				))}
			</svg>
		</AbsoluteFill>
	);
};

const Pill: React.FC<{o: number; text: string; icon: React.ReactNode}> = ({o, text, icon}) => (
	<div
		dir="rtl"
		style={{
			opacity: o,
			translate: `0px ${(1 - o) * 18}px`,
			display: 'flex',
			alignItems: 'center',
			gap: 14,
			padding: '12px 24px',
			background: 'rgba(30,24,16,0.78)',
			border: `1px solid ${C.sandDeep}`,
			borderRadius: 40,
			fontFamily: AMIRI,
			fontWeight: 700,
			fontSize: 34,
			color: '#F2DFBC',
			boxShadow: '0 10px 30px rgba(0,0,0,0.4)',
		}}
	>
		<svg width={34} height={34} viewBox="0 0 34 34">
			{icon}
		</svg>
		{text}
	</div>
);

export const Scene4: React.FC = () => {
	const f = useCurrentFrame();
	const q = env(f, s(6.4), s(13.2), 40);
	const tags = env(f, s(15.2), s(24.6), 30);
	const virtues = env(f, s(51.2), s(61.3) + 50, 40);
	const lack = prog(f, s(54.3), 50, EASE);
	return (
		<AbsoluteFill>
			<DuneRipples o={env(f, s(2), s(61) + 54, 90) * 0.9} f={f} />
			<ChapterTitle n={4} title="شبه الجزيرة العربية" sub="التِّيه والقبيلة" o={env(f, 30, s(12), 50)} />
			{q > 0.001 ? (
				<div style={{position: 'absolute', left: 0, right: 0, top: 160, height: 200, paddingTop: 50, textAlign: 'center', opacity: q, background: 'radial-gradient(ellipse 45% 50% at 50% 45%, rgba(10,12,16,0.7), rgba(10,12,16,0))'}}>
					<WordReveal
						text="لماذا لم تتحول إلى ساحة احتلالٍ مباشر؟"
						f={f}
						start={s(6.5)}
						per={6}
						style={{fontFamily: AMIRI, fontWeight: 700, fontSize: 56, color: '#F6E3BF', textShadow: '0 4px 20px #000'}}
					/>
				</div>
			) : null}
			{tags > 0.001 ? (
				<div style={{position: 'absolute', left: 110, bottom: 160, display: 'flex', flexDirection: 'column', gap: 18, alignItems: 'flex-start'}}>
					<Pill
						o={tags * prog(f, s(15.3), 30)}
						text="صحراء شاسعة"
						icon={<path d="M2 26 Q10 14 18 22 T32 18 V32 H2 Z" fill="#D9B583" />}
					/>
					<Pill
						o={tags * prog(f, s(17.1), 30)}
						text="مناخ قاسٍ"
						icon={
							<g stroke="#FFB45E" strokeWidth={2.2} strokeLinecap="round">
								<circle cx={17} cy={17} r={6} fill="#FFB45E" />
								{new Array(8).fill(0).map((_, i) => (
									<line key={i} x1={17 + Math.cos((i * Math.PI) / 4) * 10} y1={17 + Math.sin((i * Math.PI) / 4) * 10} x2={17 + Math.cos((i * Math.PI) / 4) * 15} y2={17 + Math.sin((i * Math.PI) / 4) * 15} />
								))}
							</g>
						}
					/>
					<Pill
						o={tags * prog(f, s(18.6), 30)}
						text="موارد زراعية محدودة"
						icon={<path d="M17 32 V12 M17 18 Q9 16 8 8 Q16 9 17 16 M17 22 Q25 20 26 12 Q18 13 17 20" stroke="#9DBF6A" strokeWidth={2.2} fill="none" strokeLinecap="round" opacity={0.75} />}
					/>
				</div>
			) : null}
			<SourceBadge text="الرحيق المختوم — المباركفوري" o={env(f, s(42.2), s(53.5), 40)} style={{left: 110, bottom: 160}} />
			{virtues > 0.001 ? (
				<div style={{position: 'absolute', left: 0, right: 0, top: 150, height: 300, paddingTop: 50, textAlign: 'center', opacity: virtues, background: 'radial-gradient(ellipse 45% 50% at 50% 45%, rgba(10,12,16,0.72), rgba(10,12,16,0))'}}>
					<div dir="rtl" style={{display: 'flex', justifyContent: 'center', gap: 46, fontFamily: AMIRI, fontWeight: 700, fontSize: 60, color: C.goldBright, textShadow: '0 4px 24px #000, 0 0 30px rgba(216,178,90,0.3)'}}>
						{[
							['شجاعة', 51.5],
							['كرم', 52.8],
							['إباء', 53.6],
						].map(([w, t], i) => {
							const o = prog(f, s(t as number), 30, EASE);
							return (
								<span key={i} style={{opacity: o * (1 - lack * 0.45), translate: `0px ${(1 - o) * 16}px`, filter: `blur(${(1 - o) * 6}px)`}}>
									{w}
								</span>
							);
						})}
					</div>
					<div dir="rtl" style={{marginTop: 18, fontFamily: NASKH, fontSize: 34, color: C.text, opacity: lack, textShadow: '0 2px 14px #000'}}>
						لكن <span style={{color: '#E9B37E'}}>بلا مشروعٍ جامع</span>
						<span style={{opacity: prog(f, s(56.9), 40)}}>
							{' '}
							— ولا رايةٍ تجمعهم في <span style={{fontFamily: KUFI, fontWeight: 700, color: C.text}}>أمةٍ واحدة</span>
						</span>
					</div>
				</div>
			) : null}
		</AbsoluteFill>
	);
};
