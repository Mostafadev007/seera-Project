import React from 'react';
import {useCurrentFrame} from 'remotion';
import {C} from '../theme';
import {AMIRI, KUFI, NASKH} from '../fonts';
import {EASE_IO, env, prog} from './fx';
import {START, T} from '../timeline';

const AR = '٠١٢٣٤٥٦٧٨٩';

/** one rolling digit (odometer) */
const Roll: React.FC<{value: number; size: number}> = ({value, size}) => (
	<span style={{display: 'inline-block', height: size * 1.25, overflow: 'hidden', verticalAlign: 'bottom'}}>
		<span style={{display: 'flex', flexDirection: 'column', translate: `0px ${-value * size * 1.25}px`}}>
			{AR.split('').map((d, i) => (
				<span key={i} style={{height: size * 1.25, lineHeight: `${size * 1.25}px`, fontVariantNumeric: 'tabular-nums'}}>
					{d}
				</span>
			))}
		</span>
	</span>
);

export const EraTimelineBar: React.FC = () => {
	const f = useCurrentFrame();
	const o =
		Math.max(env(f, T(1, 9.5), START[5] - 20, 60, 50), env(f, T(7, 0.3), T(7, 25.0), 50, 50)) *
		0.95 *
		(1 - env(f, T(5, 8.0), T(5, 23.4), 40)) *
		(1 - env(f, T(5, 49.4), START[5], 40)) *
		(1 - env(f, T(3, 42), START[3], 40) * 0.6);
	if (o <= 0.001) return null;
	const flip = prog(f, T(7, 1.0), 150, EASE_IO);
	const year = 570 + flip;
	const W = 860;
	const x = ((year - 560) / 20) * W;
	const lastDigit = flip; // 0 → 1
	const size = 34;
	return (
		<div style={{position: 'absolute', left: '50%', bottom: 46, translate: '-50% 0px', width: W, height: 90, opacity: o}}>
			<svg width={W} height={40} style={{position: 'absolute', left: 0, bottom: 0, overflow: 'visible'}}>
				<line x1={0} y1={20} x2={W} y2={20} stroke="rgba(216,178,90,0.45)" strokeWidth={1.2} />
				{new Array(21).fill(0).map((_, i) => (
					<line key={i} x1={(i / 20) * W} x2={(i / 20) * W} y1={i % 5 === 0 ? 10 : 15} y2={i % 5 === 0 ? 30 : 25} stroke={C.goldDim} strokeWidth={i % 5 === 0 ? 1.6 : 1} />
				))}
				{[560, 565, 575, 580].map((y) => (
					<text key={y} x={((y - 560) / 20) * W} y={46} textAnchor="middle" fontFamily={KUFI} fontSize={14} fill={C.textDim}>
						{String(y).replace(/[0-9]/g, (d) => AR[+d])}
					</text>
				))}
				<line x1={0} y1={20} x2={x} y2={20} stroke={C.gold} strokeWidth={2.2} />
				<rect x={x - 7} y={13} width={14} height={14} transform={`rotate(45 ${x} 20)`} fill={flip > 0.5 ? '#E0604A' : C.goldBright} />
			</svg>
			<div
				dir="rtl"
				style={{
					position: 'absolute',
					left: x,
					bottom: 40,
					translate: '-50% 0px',
					display: 'flex',
					alignItems: 'center',
					gap: 12,
					whiteSpace: 'nowrap',
					padding: '4px 16px',
					background: 'rgba(10,14,20,0.7)',
					border: `1px solid ${flip > 0.5 ? '#B5483A' : C.goldDim}`,
					borderRadius: 4,
				}}
			>
				<span style={{fontFamily: KUFI, fontWeight: 700, fontSize: size, color: C.goldBright, direction: 'ltr', display: 'inline-flex'}}>
					<Roll value={5} size={size} />
					<Roll value={7} size={size} />
					<Roll value={lastDigit} size={size} />
				</span>
				<span style={{fontFamily: NASKH, fontSize: 22, color: C.text}}>م</span>
				<span style={{width: 1, height: 26, background: C.goldDim}} />
				<span style={{position: 'relative', fontFamily: AMIRI, fontWeight: 700, fontSize: 26, minWidth: 150, textAlign: 'center'}}>
					<span style={{position: 'absolute', inset: 0, opacity: 1 - flip, color: C.text}}>ما قبل البعثة</span>
					<span style={{opacity: flip, color: '#FF9A84'}}>عام الفيل</span>
				</span>
			</div>
		</div>
	);
};
