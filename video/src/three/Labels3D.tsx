import React from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {C} from '../theme';
import {AMIRI, NASKH} from '../fonts';
import {env} from '../components/fx';
import {MapLabel} from '../components/ui';
import {P} from '../map/camera';
import {ll} from '../map/geo';
import {START, T} from '../timeline';
import {projector, toCam3} from './camera3d';
import {camera1} from './story3d';

/** HTML labels pinned to 3D positions (same camera maths as the WebGL view) */
export const Labels1: React.FC = () => {
	const f = useCurrentFrame();
	const cam = toCam3(camera1(f), 0);
	const pj = projector(cam);
	const L = (p: [number, number], h = 3) => {
		const [x, y, ok] = pj(p[0], h, p[1]);
		return {x, y, ok};
	};
	const lab = (p: [number, number], props: Omit<React.ComponentProps<typeof MapLabel>, 'x' | 'y'>, dy = 0, h = 3) => {
		const q = L(p, h);
		if (!q.ok || props.o <= 0.001) return null;
		return <MapLabel {...props} x={q.x} y={q.y + dy} />;
	};
	const byzO = env(f, T(1, 9.6), T(1, 21), 50);
	const sasO = env(f, T(1, 12.4), T(1, 21), 50);
	const seaO = env(f, T(1, 12.5), T(1, 21), 60) * 0.85;
	const mecO = env(f, T(1, 30.0), START[1] - 30, 50);
	return (
		<AbsoluteFill>
			{lab(ll(31.5, 37.4), {text: 'الإمبراطورية البيزنطية', sub: 'الروم', o: byzO, size: 44, color: '#FFD98A', font: AMIRI, weight: 700, glow: 'rgba(224,164,58,0.7)'})}
			{lab(ll(56.5, 30.2), {text: 'الإمبراطورية الساسانية', sub: 'فارس', o: sasO, size: 44, color: '#FF9DAA', font: AMIRI, weight: 700, glow: 'rgba(210,56,79,0.7)'})}
			{lab(P.constantinople, {text: 'القسطنطينية', o: byzO * 0.9, size: 26, color: C.goldBright, font: AMIRI, weight: 700}, -40)}
			{lab(P.ctesiphon, {text: 'المدائن', o: sasO * 0.9, size: 26, color: '#FFB2BE', font: AMIRI, weight: 700}, -40)}
			{lab(ll(23.5, 33.8), {text: 'البحر المتوسط', o: seaO, size: 26, color: '#A9C6DE', font: NASKH, weight: 400}, 0, 0)}
			{lab(ll(38.6, 20.3), {text: 'البحر الأحمر', o: seaO, size: 24, color: '#A9C6DE', font: NASKH, weight: 400}, 0, 0)}
			{lab(ll(51.3, 27.0), {text: 'الخليج العربي', o: seaO, size: 24, color: '#A9C6DE', font: NASKH, weight: 400}, 0, 0)}
			{lab(P.mecca, {text: 'مكة المكرمة', sub: 'بوادٍ غير ذي زرع', o: mecO, size: 46, color: C.goldBright, font: AMIRI, weight: 700, glow: 'rgba(243,213,138,0.7)'}, -90, 2)}
		</AbsoluteFill>
	);
};
