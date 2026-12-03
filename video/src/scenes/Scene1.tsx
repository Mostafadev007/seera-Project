import React from 'react';
import {AbsoluteFill, interpolate, useCurrentFrame} from 'remotion';
import {C} from '../theme';
import {AMIRI, NASKH} from '../fonts';
import {clamp, EASE, EASE_IO, env, LightSweep, prog} from '../components/fx';
import {PRE} from '../timeline';

/** Opening title. Local frame 0 = start of the composition (includes the lead-in). */
export const Scene1Title: React.FC = () => {
	const f = useCurrentFrame();
	const s = (sec: number) => PRE + sec * 60; // seconds of narration → local frame
	const titleIn = prog(f, 20, 110, EASE);
	const out = 1 - prog(f, s(5.6), 50, EASE_IO);
	const line = prog(f, 70, 120, EASE_IO);
	const sub = env(f, s(0.4), s(5.4), 40);
	if (out <= 0.001) return null;
	return (
		<AbsoluteFill style={{alignItems: 'center', justifyContent: 'center', opacity: out}}>
			<div
				style={{
					position: 'absolute',
					width: 1100,
					height: 520,
					background: 'radial-gradient(ellipse at center, rgba(216,178,90,0.10), rgba(216,178,90,0) 65%)',
					opacity: titleIn,
				}}
			/>
			<div style={{textAlign: 'center', scale: interpolate(f, [0, s(6)], [1.04, 1.0], clamp) * (1 + (1 - out) * 0.06)}}>
				<div
					dir="rtl"
					style={{
						fontFamily: AMIRI,
						fontWeight: 700,
						fontSize: 150,
						lineHeight: 1.3,
						color: C.text,
						backgroundImage: `linear-gradient(90deg, ${C.goldDim} 0%, ${C.goldBright} 35%, #FFF4D6 50%, ${C.goldBright} 65%, ${C.goldDim} 100%)`,
						backgroundSize: '200% 100%',
						backgroundPosition: `${interpolate(f, [0, s(6)], [120, -20])}% 0%`,
						WebkitBackgroundClip: 'text',
						backgroundClip: 'text',
						WebkitTextFillColor: 'transparent',
						clipPath: `inset(-20% ${(1 - titleIn) * 100}% -20% 0%)`,
						filter: `blur(${(1 - titleIn) * 10}px) drop-shadow(0 0 30px rgba(216,178,90,0.25))`,
					}}
				>
					العالم قبل المولد
				</div>
				<div style={{display: 'flex', justifyContent: 'center', alignItems: 'center', gap: 18, marginTop: 6}}>
					<div style={{height: 1.5, width: 360 * line, background: `linear-gradient(90deg, transparent, ${C.gold})`}} />
					<div style={{width: 12, height: 12, rotate: '45deg', border: `1.5px solid ${C.gold}`, opacity: line}} />
					<div style={{height: 1.5, width: 360 * line, background: `linear-gradient(270deg, transparent, ${C.gold})`}} />
				</div>
				<div dir="rtl" style={{fontFamily: NASKH, fontSize: 34, color: C.textDim, marginTop: 26, opacity: sub, translate: `0px ${(1 - sub) * 10}px`}}>
					النصف الثاني من القرن السادس الميلادي
				</div>
			</div>
			<LightSweep p={prog(f, 60, 200)} opacity={0.8} />
		</AbsoluteFill>
	);
};
