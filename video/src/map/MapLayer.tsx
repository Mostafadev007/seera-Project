import React from 'react';
import map from '../data/map.json';
import {C} from '../theme';
import {Cam, viewBox} from './camera';
import {ll} from './geo';

export type MapEnv = {
	byz: number; // Byzantine tint 0..1
	sas: number; // Sasanian tint
	byzHi: number; // extra highlight on Byzantine core (scene 2)
	sasHi: number;
	sand: number; // warm desert grade of Arabia
	relief: number; // contour lines
	rivers: number;
	graticule: number;
};

const contours = map.contours as {level: number; d: string}[];
const [rx0, ry0, rx1, ry1] = map.reliefBox as number[];
const arabia = ll(45, 23);

// graticule every 5 degrees, as world paths (straight in Mercator)
const grat = (() => {
	let d = '';
	for (let lon = -25; lon <= 95; lon += 5) {
		const a = ll(lon, 62), b = ll(lon, -12);
		d += `M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}`;
	}
	for (let lat = -10; lat <= 60; lat += 5) {
		const a = ll(-25, lat), b = ll(95, lat);
		d += `M${a[0].toFixed(1)},${a[1].toFixed(1)}L${b[0].toFixed(1)},${b[1].toFixed(1)}`;
	}
	return d;
})();
const seaA = ll(-25, 62), seaB = ll(95, -12);

/** The whole base map, fixed in world space; the camera moves only the viewBox. */
export const MapLayer: React.FC<{cam: Cam; e: MapEnv; width?: number; height?: number}> = ({cam, e, width = 1920, height = 1080}) => {
	const k = width / cam.w; // screen px per world px
	return (
		<svg width={width} height={height} viewBox={viewBox(cam)} style={{position: 'absolute', inset: 0}} preserveAspectRatio="xMidYMid slice">
			<defs>
				<radialGradient id="sea" gradientUnits="userSpaceOnUse" cx={0} cy={-60} r={1500}>
					<stop offset="0%" stopColor="#152131" />
					<stop offset="60%" stopColor={C.sea} />
					<stop offset="100%" stopColor="#0A0F16" />
				</radialGradient>
				<radialGradient id="landShade" gradientUnits="userSpaceOnUse" cx={0} cy={-80} r={1300}>
					<stop offset="0%" stopColor="#2E3743" />
					<stop offset="100%" stopColor="#1E252E" />
				</radialGradient>
				<radialGradient id="sand" gradientUnits="userSpaceOnUse" cx={arabia[0]} cy={arabia[1]} r={520}>
					<stop offset="0%" stopColor={C.accentSand} stopOpacity={0.62} />
					<stop offset="55%" stopColor="#B48A55" stopOpacity={0.42} />
					<stop offset="100%" stopColor="#6E5230" stopOpacity={0} />
				</radialGradient>
				<linearGradient id="byzFill" gradientUnits="userSpaceOnUse" x1={-500} y1={-400} x2={-50} y2={0}>
					<stop offset="0%" stopColor="#F0C060" />
					<stop offset="100%" stopColor={C.byz} />
				</linearGradient>
				<linearGradient id="sasFill" gradientUnits="userSpaceOnUse" x1={100} y1={-300} x2={500} y2={50}>
					<stop offset="0%" stopColor="#B8283E" />
					<stop offset="100%" stopColor="#6E1222" />
				</linearGradient>
			</defs>
			<rect x={seaA[0]} y={seaA[1]} width={seaB[0] - seaA[0]} height={seaB[1] - seaA[1]} fill="url(#sea)" />
			{e.graticule > 0 ? (
				<path d={grat} stroke="#4A6178" strokeWidth={1 / k} opacity={0.22 * e.graticule} fill="none" />
			) : null}
			<path d={map.land} fill="url(#landShade)" stroke={C.landEdge} strokeWidth={1.1 / k} strokeLinejoin="round" />
			{e.sand > 0.001 ? <path d={map.land} fill="url(#sand)" opacity={e.sand} stroke="none" /> : null}
			{e.relief > 0.001 ? (
				<g opacity={e.relief} fill="none" strokeLinejoin="round">
					{contours.map((c, i) => (
						<path
							key={i}
							d={c.d}
							stroke={i < 3 ? '#B8925E' : i < 6 ? '#D9B583' : '#F0D6A6'}
							strokeWidth={(0.7 + i * 0.12) / k}
							opacity={0.28 + i * 0.07}
						/>
					))}
				</g>
			) : null}
			{e.rivers > 0.001 ? (
				<g opacity={e.rivers} fill="none" strokeLinecap="round" strokeLinejoin="round">
					{map.rivers.map((d, i) => (
						<g key={i}>
							<path d={d ?? ''} stroke="#3D78A8" strokeWidth={6 / k} opacity={0.25} />
							<path d={d ?? ''} stroke="#69A6D6" strokeWidth={1.8 / k} opacity={0.9} />
						</g>
					))}
				</g>
			) : null}
			{e.byz > 0.001 ? (
				<g>
					<path d={map.byz} fill="url(#byzFill)" opacity={e.byz * (0.24 + 0.08 * e.byzHi)} />
					<path d={map.byz} fill="none" stroke="#F3C76A" strokeWidth={1.8 / k} opacity={e.byz * 0.9} strokeLinejoin="round" />
				</g>
			) : null}
			{e.sas > 0.001 ? (
				<g>
					<path d={map.sas} fill="url(#sasFill)" opacity={e.sas * (0.34 + 0.1 * e.sasHi)} />
					<path d={map.sas} fill="none" stroke={C.sasBright} strokeWidth={1.8 / k} opacity={e.sas * 0.9} strokeLinejoin="round" />
				</g>
			) : null}
			<rect x={rx0} y={ry0} width={rx1 - rx0} height={ry1 - ry0} fill="none" />
		</svg>
	);
};
