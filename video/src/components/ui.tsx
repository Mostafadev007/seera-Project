import React from 'react';
import {getLength} from '@remotion/paths';
import {interpolate} from 'remotion';
import {C} from '../theme';
import {AMIRI, KUFI, NASKH} from '../fonts';
import {clamp, EASE, EASE_IO} from './fx';

const lenCache = new Map<string, number>();
export const pathLen = (d: string) => {
	let l = lenCache.get(d);
	if (l === undefined) {
		l = getLength(d);
		lenCache.set(d, l);
	}
	return l;
};

/** a path drawn on with strokeDashoffset, p in [0,1] */
export const Draw: React.FC<{
	d: string;
	p: number;
	stroke?: string;
	width?: number;
	opacity?: number;
	fill?: string;
	fillP?: number;
	glow?: boolean;
	dash?: string;
	nonScaling?: boolean;
	cap?: 'round' | 'butt';
}> = ({d, p, stroke = C.gold, width = 2, opacity = 1, fill = 'none', fillP = 0, glow = false, dash, nonScaling, cap = 'round'}) => {
	if (p <= 0 && fillP <= 0) return null;
	const L = pathLen(d);
	const common = {
		d,
		fill: 'none',
		stroke,
		strokeLinecap: cap,
		strokeLinejoin: 'round' as const,
		vectorEffect: nonScaling ? ('non-scaling-stroke' as const) : undefined,
	};
	const dashProps = dash
		? {strokeDasharray: dash, style: {opacity}}
		: {strokeDasharray: `${L} ${L}`, strokeDashoffset: L * (1 - Math.min(1, Math.max(0, p)))};
	return (
		<g opacity={dash ? 1 : opacity}>
			{fillP > 0 ? <path d={d} fill={fill} opacity={fillP} stroke="none" /> : null}
			{glow ? <path {...common} {...dashProps} strokeWidth={width * 4} opacity={0.18} /> : null}
			{dash ? (
				<path {...common} strokeWidth={width} strokeDasharray={dash} opacity={opacity} />
			) : (
				<path {...common} {...dashProps} strokeWidth={width} />
			)}
		</g>
	);
};

/** words revealed one by one (keeps Arabic joined: word-level, rtl) */
export const WordReveal: React.FC<{
	text: string;
	f: number;
	start: number;
	per?: number;
	dur?: number;
	style?: React.CSSProperties;
	rise?: number;
}> = ({text, f, start, per = 6, dur = 28, style, rise = 18}) => {
	const words = text.split(' ');
	return (
		<div dir="rtl" lang="ar" style={style}>
			{words.map((w, i) => {
				const t = interpolate(f, [start + i * per, start + i * per + dur], [0, 1], {...clamp, easing: EASE});
				return (
					<span
						key={i}
						style={{
							display: 'inline-block',
							opacity: t,
							translate: `0px ${(1 - t) * rise}px`,
							filter: `blur(${(1 - t) * 6}px)`,
							marginLeft: '0.28em',
						}}
					>
						{w}
					</span>
				);
			})}
		</div>
	);
};

/** small source badge in a corner */
export const SourceBadge: React.FC<{text: string; o: number; style?: React.CSSProperties}> = ({text, o, style}) => {
	if (o <= 0.001) return null;
	return (
		<div
			dir="rtl"
			style={{
				position: 'absolute',
				opacity: o,
				translate: `0px ${(1 - o) * 12}px`,
				display: 'flex',
				alignItems: 'center',
				gap: 14,
				padding: '12px 22px 12px 26px',
				background: 'linear-gradient(90deg, rgba(14,19,26,0.82), rgba(20,26,34,0.9))',
				border: `1px solid ${C.goldDim}`,
				borderRadius: 4,
				fontFamily: KUFI,
				fontSize: 22,
				color: C.text,
				letterSpacing: 0,
				boxShadow: '0 10px 40px rgba(0,0,0,0.45)',
				...style,
			}}
		>
			<svg width={22} height={26} viewBox="0 0 22 26">
				<path d="M2 3 Q11 0 20 3 L20 23 Q11 20 2 23 Z" fill="none" stroke={C.gold} strokeWidth={1.6} />
				<path d="M11 2 L11 22" stroke={C.gold} strokeWidth={1.2} />
			</svg>
			<span style={{color: C.textDim, fontSize: 18}}>المصدر</span>
			<span style={{width: 1, height: 22, background: C.goldDim}} />
			<span>{text}</span>
		</div>
	);
};

/** chapter header that slides in at the start of each scene */
export const ChapterTitle: React.FC<{n: number; title: string; sub: string; o: number}> = ({n, title, sub, o}) => {
	if (o <= 0.001) return null;
	const ar = ['١', '٢', '٣', '٤', '٥', '٦', '٧'][n - 1];
	return (
		<div dir="rtl" style={{position: 'absolute', top: 70, right: 96, opacity: o, translate: `${(1 - o) * -30}px 0px`}}>
			<div style={{display: 'flex', alignItems: 'center', gap: 18}}>
				<div
					style={{
						width: 54,
						height: 54,
						border: `1.5px solid ${C.gold}`,
						rotate: '45deg',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'center',
					}}
				>
					<span style={{rotate: '-45deg', fontFamily: AMIRI, fontSize: 30, color: C.goldBright, marginTop: 4}}>{ar}</span>
				</div>
				<div>
					<div style={{fontFamily: AMIRI, fontWeight: 700, fontSize: 46, color: C.text, lineHeight: 1.2}}>{title}</div>
					<div style={{fontFamily: NASKH, fontSize: 25, color: C.gold, marginTop: 2}}>{sub}</div>
				</div>
			</div>
			<div
				style={{
					marginTop: 16,
					height: 1.5,
					width: 420 * interpolate(o, [0, 1], [0, 1], {...clamp, easing: EASE_IO}),
					background: `linear-gradient(270deg, ${C.gold}, transparent)`,
				}}
			/>
		</div>
	);
};

/** map label, anchored in screen space */
export const MapLabel: React.FC<{
	x: number;
	y: number;
	text: string;
	o: number;
	size?: number;
	color?: string;
	font?: string;
	weight?: number;
	sub?: string;
	anchor?: 'center' | 'right' | 'left';
	glow?: string;
}> = ({x, y, text, o, size = 28, color = C.text, font = KUFI, weight = 600, sub, anchor = 'center', glow}) => {
	if (o <= 0.001) return null;
	const tx = anchor === 'center' ? '-50%' : anchor === 'right' ? '-100%' : '0%';
	return (
		<div
			dir="rtl"
			style={{
				position: 'absolute',
				left: x,
				top: y,
				transform: `translate(${tx}, -50%)`,
				opacity: o,
				fontFamily: font,
				fontWeight: weight,
				fontSize: size,
				color,
				whiteSpace: 'nowrap',
				textAlign: 'center',
				textShadow: `0 2px 12px rgba(0,0,0,0.9), 0 0 2px rgba(0,0,0,0.9)${glow ? `, 0 0 24px ${glow}` : ''}`,
				filter: `blur(${(1 - o) * 4}px)`,
			}}
		>
			{text}
			{sub ? <div style={{fontSize: size * 0.58, fontWeight: 400, color: C.textDim, marginTop: 2}}>{sub}</div> : null}
		</div>
	);
};

/** tabular digit counter */
export const Counter: React.FC<{value: number; style?: React.CSSProperties; arabicDigits?: boolean}> = ({value, style, arabicDigits = true}) => {
	const s = Math.round(value).toLocaleString('en-US');
	const out = arabicDigits ? s.replace(/[0-9]/g, (d) => '٠١٢٣٤٥٦٧٨٩'[+d]).replace(/,/g, '٬') : s;
	return <span style={{fontVariantNumeric: 'tabular-nums', ...style}}>{out}</span>;
};
