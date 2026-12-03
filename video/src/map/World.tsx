import React from 'react';
import {AbsoluteFill, Easing, interpolate, useCurrentFrame} from 'remotion';
import map from '../data/map.json';
import {C, H, W} from '../theme';
import {AMIRI, KUFI, NASKH} from '../fonts';
import {camera, mapEnv, mapLook} from '../story';
import {END, START, T} from '../timeline';
import {clamp, EASE, EASE_IO, env, prog} from '../components/fx';
import {Counter, MapLabel} from '../components/ui';
import {Cam, drift, P, project} from './camera';
import {along, densify, ll, partial, pathOf, screenPath} from './geo';
import {MapLayer} from './MapLayer';

type Pt = [number, number];
const R = map.routes as unknown as Record<string, Pt[]>;
const KM = map.routeKm as Record<string, number>;
const FRONT = map.frontPts as unknown as Pt[];
const EUPH = map.euphratesPts as unknown as Pt[];
const dense = {
	winter: densify(R.winter, 10),
	summer: densify(R.summer, 10),
	abraha: densify(R.abraha, 10),
	ghassan: densify(R.ghassanArc, 10),
	lakhm: densify(R.lakhmArc, 10),
	front: densify(FRONT, 6),
	euph: densify(EUPH, 6),
};

const rand = (i: number) => {
	const s = Math.sin(i * 91.345 + 47.853) * 24634.6345;
	return s - Math.floor(s);
};

/** label scale that grows gently as we zoom in */
const zs = (cam: Cam, base = 1) => base * Math.min(1.35, Math.max(0.8, Math.pow(900 / cam.w, 0.18)));

const Beacon: React.FC<{x: number; y: number; o: number; f: number; color?: string; r?: number; rings?: boolean; core?: string}> = ({
	x, y, o, f, color = C.goldBright, r = 7, rings = true, core = '#FFF6DA',
}) => {
	if (o <= 0.001) return null;
	return (
		<g opacity={o}>
			<circle cx={x} cy={y} r={r * 7} fill={`url(#beaconGlow)`} opacity={0.75} />
			{rings
				? [0, 1, 2].map((i) => {
						const t = ((f / 95 + i / 3) % 1);
						return <circle key={i} cx={x} cy={y} r={r + t * r * 7} fill="none" stroke={color} strokeWidth={1.6} opacity={(1 - t) * 0.7} />;
					})
				: null}
			<circle cx={x} cy={y} r={r * (1 + 0.12 * Math.sin(f / 9))} fill={color} />
			<circle cx={x} cy={y} r={r * 0.45} fill={core} />
		</g>
	);
};

const Dot: React.FC<{x: number; y: number; o: number; color: string; r?: number}> = ({x, y, o, color, r = 6}) =>
	o > 0.001 ? (
		<g opacity={o}>
			<circle cx={x} cy={y} r={r * 3} fill={color} opacity={0.18} />
			<circle cx={x} cy={y} r={r} fill={color} stroke="#0E131A" strokeWidth={1.5} />
		</g>
	) : null;

/** gold or crimson arc drawn progressively, double line like a shield rim */
const ShieldArc: React.FC<{pts: Pt[]; sp: (pts: Pt[], smooth?: boolean) => string; p: number; color: string; o: number; f: number; pulse?: number}> = ({pts, sp, p, color, o, f, pulse = 0}) => {
	if (o <= 0.001 || p <= 0) return null;
	const part = partial(pts, p);
	const d = sp(part, false);
	const glow = 0.25 + 0.2 * pulse * (0.5 + 0.5 * Math.sin(f / 10));
	return (
		<g opacity={o} fill="none" strokeLinecap="round" strokeLinejoin="round">
			<path d={d} stroke={color} strokeWidth={26} opacity={glow * 0.5} />
			<path d={d} stroke={color} strokeWidth={10} opacity={glow} />
			<path d={d} stroke={color} strokeWidth={4} />
			<path d={d} stroke="#FFF3D0" strokeWidth={1.2} opacity={0.7} />
		</g>
	);
};

/** optional 3D mode: points are projected onto the terrain and the 3D canvas replaces the flat map */
export type World3DMode = {pr: (p: Pt) => Pt; w: number; bg: React.ReactNode};

export const World: React.FC<{three?: World3DMode}> = ({three}) => {
	const f = useCurrentFrame();
	const cam: Cam = three ? {x: 0, y: 0, w: three.w} : drift(camera(f), f);
	const e = mapEnv(f);
	const look = mapLook(f);
	const pr = three ? three.pr : (p: Pt) => project(cam, p);
	const sp = (pts: Pt[], smooth = true) => (three ? pathOf(pts.map(pr), smooth) : screenPath(pts, cam, smooth));
	const s = zs(cam);

	if (look.visible <= 0.001) return null;

	// ---------- scene-gated values ----------
	const empLabelB = Math.max(env(f, T(1, 9.2), T(2, 14.8), 50), env(f, T(3, 41), END(3) + 20, 50)) * (1 - 0.6 * env(f, T(2, 6), T(2, 13), 30));
	const empLabelS = Math.max(env(f, T(1, 12.0), T(2, 14.8), 50), env(f, T(3, 1), T(3, 9), 40), env(f, T(3, 41), END(3) + 20, 50));
	const seaO = Math.max(env(f, T(1, 10), T(1, 21), 60), env(f, T(2, 13.8), T(2, 15.6), 40), env(f, T(3, 41), END(3), 50)) * 0.85;
	const front = Math.max(
		env(f, T(1, 14.6), T(1, 21), 40, 60),
		0.45 * env(f, T(2, 26.5), T(2, 31.8), 40),
		env(f, T(3, 40.5), END(3) + 30, 50),
	);
	const meccaO = Math.max(
		env(f, T(1, 29.3), T(2, 2), 50, 60),
		0.55 * env(f, T(2, 2), START[3] + 60, 60, 60),
		env(f, T(4, 55), START[4], 60, 1),
		env(f, START[4], T(5, 8.4), 40, 30),
		env(f, T(5, 24), END(5) + 40, 50),
		env(f, T(7, 1), T(7, 25.5), 60),
	);
	const meccaLabel = Math.max(env(f, T(1, 29.8), T(1, 40.6), 50), env(f, T(5, 3.4), T(5, 8.4), 40), env(f, T(5, 27.4), T(5, 42), 40), env(f, T(7, 1.2), T(7, 9), 40), env(f, T(7, 19), T(7, 25.2), 40));
	const constO = env(f, T(2, 6.2), T(2, 15.2), 50);
	const regionO = env(f, T(2, 11.6), T(2, 15.6), 40);
	const ghassanP = prog(f, T(2, 43.4), 110, EASE_IO);
	const ghassanO = Math.max(env(f, T(2, 43.4), END(3) + 10, 30, 60) * (1 - 0.5 * env(f, T(3, 0), T(3, 38), 50)), 0);
	const lakhmDot = env(f, T(2, 50.0), T(3, 38), 50) * 0.55;
	const lakhmP = prog(f, T(3, 38.0), 100, EASE_IO);
	const lakhmO = env(f, T(3, 38.0), END(3) + 10, 20, 60);
	const pinch = env(f, T(3, 40), END(3) + 10, 60);
	const euphO = env(f, START[2] - 30, T(3, 10), 50);
	const ctesO = env(f, T(3, 8.6), T(3, 41), 40);
	const hiraLbl = env(f, T(3, 38.2), T(3, 47), 40);

	// scene 4
	const s4 = (sec: number) => T(4, sec);
	const tribesO = env(f, s4(25.5), START[4] + 140, 30, 60);
	const scatter = prog(f, s4(46.7), 600, EASE_IO);
	const tribeDim = 1 - 0.55 * prog(f, s4(54.4), 120);
	const basusP = prog(f, s4(41.0), 70, EASE);
	const basusO = env(f, s4(41.0), s4(55), 20, 60);
	const qArrows = env(f, s4(6.4), s4(13.5), 30);

	// scene 5
	const halo = env(f, T(5, 28.2), T(5, 41), 40);
	const ilaf = prog(f, T(5, 35.3), 240);
	const ilafO = env(f, T(5, 35.3), T(5, 43), 30);
	const winterP = prog(f, T(5, 43.2), 230, Easing.bezier(0.45, 0, 0.3, 1));
	const summerP = prog(f, T(5, 47.0), 210, Easing.bezier(0.45, 0, 0.3, 1));
	const routesO = env(f, T(5, 43.0), START[5] + 30, 20, 60);

	// scene 7
	const sanaaO = env(f, T(7, 10.5), T(7, 25.5), 40);
	const armyP = prog(f, T(7, 13.0), Math.round(11.6 * 60), Easing.bezier(0.3, 0, 0.55, 1)) * 0.94;
	const armyO = env(f, T(7, 13.0), T(7, 26), 20, 60);
	const danger = env(f, T(7, 21.0), T(7, 26), 40);

	const tribes: {k: string; n: string}[] = [
		{k: 'quraysh', n: 'قريش'},
		{k: 'thaqif', n: 'ثقيف'},
		{k: 'hawazin', n: 'هوازن'},
		{k: 'ghatafan', n: 'غطفان'},
		{k: 'kinda', n: 'كندة'},
		{k: 'bakr', n: 'بنو بكر'},
		{k: 'taghlib', n: 'بنو تغلب'},
	];
	const tribePos = (i: number, k: string): Pt => {
		const base = P[k];
		const a = i === 0 ? 0 : 3.5 + scatter * 14;
		const out = i === 0 ? 0 : scatter * 18;
		const cx = P.hawazin[0] + 40, cy = P.hawazin[1] - 20;
		const dx = base[0] - cx, dy = base[1] - cy;
		const dl = Math.hypot(dx, dy) || 1;
		return [
			base[0] + Math.sin(f / (47 + i * 5) + i * 2.1) * a + Math.sin(f / (19 + i * 3) + i) * a * 0.35 + (dx / dl) * out,
			base[1] + Math.cos(f / (53 + i * 4) + i * 1.3) * a + Math.cos(f / (23 + i * 2) + i) * a * 0.35 + (dy / dl) * out,
		];
	};

	const mp = pr(P.mecca);
	const spotR = 380 * (520 / cam.w) + 120;

	return (
		<AbsoluteFill style={{opacity: look.visible}}>
			<AbsoluteFill style={{filter: look.blur > 0.05 ? `blur(${look.blur}px)` : undefined}}>
				{three ? three.bg : <MapLayer cam={cam} e={e} />}
				{/* scene-1 spotlight: the world goes dark, one light remains */}
				{!three && look.spot > 0.001 ? (
					<AbsoluteFill
						style={{
							opacity: look.spot,
							background: `radial-gradient(circle at ${mp[0]}px ${mp[1]}px, rgba(6,9,14,0) 0px, rgba(6,9,14,0.28) ${spotR * 0.6}px, rgba(5,7,11,0.8) ${spotR * 1.7}px)`,
						}}
					/>
				) : null}
				<svg width={W} height={H} style={{position: 'absolute', inset: 0}}>
					<defs>
						<radialGradient id="beaconGlow">
							<stop offset="0%" stopColor={C.goldBright} stopOpacity={0.55} />
							<stop offset="100%" stopColor={C.goldBright} stopOpacity={0} />
						</radialGradient>
						<radialGradient id="redGlow">
							<stop offset="0%" stopColor={C.sasBright} stopOpacity={0.6} />
							<stop offset="100%" stopColor={C.sasBright} stopOpacity={0} />
						</radialGradient>
						<linearGradient id="armyGrad" gradientUnits="userSpaceOnUse" x1={pr(P.sanaa)[0]} y1={pr(P.sanaa)[1]} x2={mp[0]} y2={mp[1]}>
							<stop offset="0%" stopColor="#7E1426" />
							<stop offset="70%" stopColor="#C0392B" />
							<stop offset="100%" stopColor={C.goldBright} />
						</linearGradient>
					</defs>

					{/* Euphrates highlight (scene 3 transition) */}
					{euphO > 0.001 ? (
						<g opacity={euphO} fill="none" strokeLinecap="round">
							<path d={sp(dense.euph)} stroke="#7FC4F5" strokeWidth={14} opacity={0.18} />
							<path d={sp(dense.euph)} stroke="#9AD3FF" strokeWidth={3} strokeDasharray="18 14" strokeDashoffset={-f * 1.2} />
						</g>
					) : null}

					{/* contested frontier between Sham and Iraq */}
					{front > 0.001 ? (
						<g opacity={front} fill="none" strokeLinecap="round">
							<path d={sp(dense.front)} stroke="#FF6A3D" strokeWidth={18} opacity={0.12 + 0.1 * Math.sin(f / 7)} />
							<path
								d={sp(dense.front)}
								stroke="#FFB067"
								strokeWidth={3}
								strokeDasharray="14 12"
								strokeDashoffset={f * 0.8}
								opacity={0.65 + 0.35 * Math.sin(f / 4.3) * Math.sin(f / 11.7)}
							/>
							{new Array(9).fill(0).map((_, i) => {
								const t = (i / 9 + f / 400 + rand(i) * 0.1) % 1;
								const {p} = along(dense.front, t);
								const [x, y] = pr(p);
								const fl = Math.max(0, Math.sin(f / (5 + rand(i) * 6) + i * 3));
								return <circle key={i} cx={x} cy={y} r={2 + fl * 6} fill="#FFD08A" opacity={fl * 0.8} />;
							})}
						</g>
					) : null}

					{/* Ghassanid shield and Lakhmid counter-arc */}
					<ShieldArc pts={dense.ghassan} sp={sp} p={ghassanP} color={C.gold} o={ghassanO} f={f} pulse={pinch} />
					<ShieldArc pts={dense.lakhm} sp={sp} p={lakhmP} color={C.sasBright} o={lakhmO} f={f} pulse={pinch} />
					{lakhmDot > 0.001 ? (
						<g opacity={lakhmDot}>
							<circle cx={pr(P.hira)[0]} cy={pr(P.hira)[1]} r={40} fill="url(#redGlow)" />
							<circle cx={pr(P.hira)[0]} cy={pr(P.hira)[1]} r={7} fill={C.sasBright} />
						</g>
					) : null}

					{/* scene 4: empire probes that stop at the desert */}
					{qArrows > 0.001
						? [
								{from: ll(36.3, 31.2), to: ll(39.5, 27.8), col: C.byz},
								{from: ll(46.6, 30.8), to: ll(44.2, 27.4), col: C.sasBright},
							].map((a, i) => {
								const t = prog(f, s4(6.6) + i * 30, 110, EASE);
								const back = prog(f, s4(10.5), 90);
								const tip: Pt = [a.from[0] + (a.to[0] - a.from[0]) * t * (1 - back * 0.4), a.from[1] + (a.to[1] - a.from[1]) * t * (1 - back * 0.4)];
								const p0 = pr(a.from), p1 = pr(tip);
								const ang = Math.atan2(p1[1] - p0[1], p1[0] - p0[0]);
								return (
									<g key={i} opacity={qArrows * (1 - back * 0.5)}>
										<line x1={p0[0]} y1={p0[1]} x2={p1[0]} y2={p1[1]} stroke={a.col} strokeWidth={5} strokeDasharray="12 10" />
										<path
											d={`M${p1[0] + Math.cos(ang) * 16},${p1[1] + Math.sin(ang) * 16} L${p1[0] + Math.cos(ang + 2.5) * 16},${p1[1] + Math.sin(ang + 2.5) * 16} L${p1[0] + Math.cos(ang - 2.5) * 16},${p1[1] + Math.sin(ang - 2.5) * 16}Z`}
											fill={a.col}
										/>
										<circle cx={p1[0]} cy={p1[1]} r={26 + back * 30} fill="none" stroke={a.col} strokeWidth={2} opacity={back * (1 - back)} />
									</g>
								);
							})
						: null}

					{/* scene 4: Basus war */}
					{basusO > 0.001
						? (() => {
								const a = pr(tribePos(6, 'taghlib'));
								const b = pr(tribePos(5, 'bakr'));
								const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.45;
								const q: Pt[] = new Array(41).fill(0).map((_, i) => {
									const t = i / 40;
									return [(1 - t) * (1 - t) * a[0] + 2 * (1 - t) * t * mx + t * t * b[0], (1 - t) * (1 - t) * a[1] + 2 * (1 - t) * t * my + t * t * b[1]];
								});
								const pts = partial(q, basusP);
								const d = 'M' + pts.map((p) => `${p[0]},${p[1]}`).join('L');
								const flick = 0.6 + 0.4 * Math.sin(f / 5) * Math.sin(f / 13);
								return (
									<g opacity={basusO} fill="none" strokeLinecap="round">
										<path d={d} stroke="#E04848" strokeWidth={18} opacity={0.2 * flick} />
										<path d={d} stroke="#FF5A4F" strokeWidth={4} strokeDasharray="16 10" strokeDashoffset={-f * 0.9} opacity={basusP > 0.99 ? 0.55 + 0.45 * flick : 1} />
									</g>
								);
							})()
						: null}

					{/* scene 4: tribes as a scattered constellation */}
					{tribesO > 0.001
						? tribes.map((t, i) => {
								const o = prog(f, s4(26.4) + i * 21, 30) * tribesO * (i === 0 ? 1 : tribeDim) * (1 - (i === 0 ? 0 : prog(f, START[4], 90)));
								const [x, y] = pr(tribePos(i, t.k));
								return <Dot key={t.k} x={x} y={y} o={o} color={i === 0 ? C.goldBright : C.accentSand} r={i === 0 ? 7 : 6} />;
							})
						: null}

					{/* scene 5: haram halo, ilaf threads, the two journeys */}
					{halo > 0.001 ? (
						<g opacity={halo}>
							<circle cx={mp[0]} cy={mp[1]} r={70 * (520 / cam.w) * 3} fill="none" stroke={C.gold} strokeWidth={2} strokeDasharray="4 8" />
							<circle cx={mp[0]} cy={mp[1]} r={70 * (520 / cam.w) * 3} fill={C.gold} opacity={0.06} />
						</g>
					) : null}
					{ilafO > 0.001
						? ['thaqif', 'hawazin', 'ghatafan', 'kinda', 'yathrib', 'najran'].map((k, i) => {
								const p = pr(P[k]);
								const t = Math.min(1, Math.max(0, ilaf * 1.6 - i * 0.12));
								return (
									<g key={k} opacity={ilafO}>
										<line x1={mp[0]} y1={mp[1]} x2={mp[0] + (p[0] - mp[0]) * t} y2={mp[1] + (p[1] - mp[1]) * t} stroke={C.gold} strokeWidth={1.6} strokeDasharray="3 6" />
										<circle cx={p[0]} cy={p[1]} r={4.5} fill={C.accentSand} opacity={t} />
									</g>
								);
							})
						: null}
					{routesO > 0.001
						? (['winter', 'summer'] as const).map((k) => {
								const p = k === 'winter' ? winterP : summerP;
								if (p <= 0) return null;
								const pts = partial(dense[k], p);
								const d = sp(pts, false);
								const head = pr(pts[pts.length - 1]);
								return (
									<g key={k} opacity={routesO} fill="none" strokeLinecap="round" strokeLinejoin="round">
										<path d={d} stroke={C.gold} strokeWidth={14} opacity={0.15} />
										<path d={d} stroke={C.goldBright} strokeWidth={3.5} />
										{/* caravan light running along the finished route */}
										{p >= 1
											? [0, 1, 2].map((i) => {
													const tt = (f / 170 + i / 3) % 1;
													const q = pr(along(dense[k], tt).p);
													return <circle key={i} cx={q[0]} cy={q[1]} r={4.5} fill="#FFF3C4" opacity={Math.sin(tt * Math.PI)} />;
												})
											: null}
										<circle cx={head[0]} cy={head[1]} r={9} fill={C.goldBright} opacity={p < 1 ? 1 : 0.9} />
										<circle cx={head[0]} cy={head[1]} r={22} fill="url(#beaconGlow)" />
									</g>
								);
							})
						: null}

					{/* scene 7: the army crawling north */}
					{armyO > 0.001 && armyP > 0
						? (() => {
								const pts = partial(dense.abraha, armyP);
								const d = sp(pts, false);
								const head = pr(pts[pts.length - 1]);
								const tail = pr(pts[Math.max(0, pts.length - 3)]);
								const ang = Math.atan2(head[1] - tail[1], head[0] - tail[0]);
								const beat = (f - T(7, 13.0)) / 72;
								return (
									<g opacity={armyO} strokeLinecap="round" strokeLinejoin="round">
										<path d={d} stroke="#9E1F33" strokeWidth={46} opacity={0.16} fill="none" />
										<path d={d} stroke="url(#armyGrad)" strokeWidth={18} fill="none" />
										<path d={d} stroke="#FFD48A" strokeWidth={2} fill="none" opacity={0.6} strokeDasharray="2 16" strokeDashoffset={-f * 0.6} />
										{[0, 1, 2].map((i) => {
											const t = ((beat + i / 3) % 1 + 1) % 1;
											return <circle key={i} cx={head[0]} cy={head[1]} r={20 + t * 120} fill="none" stroke="#F08A5D" strokeWidth={2.5 * (1 - t)} opacity={(1 - t) * 0.75} />;
										})}
										<path
											d={`M${head[0] + Math.cos(ang) * 34},${head[1] + Math.sin(ang) * 34} L${head[0] + Math.cos(ang + 2.3) * 30},${head[1] + Math.sin(ang + 2.3) * 30} L${head[0] + Math.cos(ang) * 4},${head[1] + Math.sin(ang) * 4} L${head[0] + Math.cos(ang - 2.3) * 30},${head[1] + Math.sin(ang - 2.3) * 30}Z`}
											fill={C.goldBright}
										/>
									</g>
								);
							})()
						: null}

					{/* markers */}
					{danger > 0.001 ? <circle cx={mp[0]} cy={mp[1]} r={60 + 20 * Math.sin(f / 6)} fill="url(#redGlow)" opacity={danger} /> : null}
					<Beacon x={mp[0]} y={mp[1]} o={meccaO} f={f} r={7 * s} />
					<Beacon x={pr(P.constantinople)[0]} y={pr(P.constantinople)[1]} o={constO} f={f} r={7} />
					<Beacon x={pr(P.ctesiphon)[0]} y={pr(P.ctesiphon)[1]} o={ctesO} f={f} r={7} color={C.sasBright} core="#FFD9DE" />
					<Beacon x={pr(P.sanaa)[0]} y={pr(P.sanaa)[1]} o={sanaaO} f={f} r={7} color="#E0604A" core="#FFE2D6" />
				</svg>

				{/* ---------------- labels (HTML, screen space) ---------------- */}
				<AbsoluteFill>
					<MapLabel {...xy(pr(ll(30.5, 39.4)))} text="الإمبراطورية البيزنطية" sub="الروم" o={empLabelB} size={40 * s} color="#F6CF7A" font={AMIRI} weight={700} glow="rgba(224,164,58,0.5)" />
					<MapLabel {...xy(pr(ll(55.0, 32.2)))} text="الإمبراطورية الساسانية" sub="فارس" o={empLabelS} size={40 * s} color="#F08A9A" font={AMIRI} weight={700} glow="rgba(158,31,51,0.6)" />
					<MapLabel {...xy(pr(ll(23.5, 33.8)))} text="البحر المتوسط" o={Math.max(seaO, regionO)} size={26 * s} color="#86A8C8" font={NASKH} weight={400} />
					<MapLabel {...xy(pr(ll(38.6, 20.3)))} text="البحر الأحمر" o={Math.max(seaO, env(f, START[3], T(4, 24), 60) * 0.8, routesO * 0.7)} size={24 * s} color="#86A8C8" font={NASKH} weight={400} />
					<MapLabel {...xy(pr(ll(51.3, 27.0)))} text="الخليج العربي" o={Math.max(seaO, env(f, START[3], T(4, 24), 60) * 0.8)} size={24 * s} color="#86A8C8" font={NASKH} weight={400} />
					<MapLabel {...xy(pr(ll(37.0, 34.9)))} text="الشام" o={Math.max(regionO, env(f, T(2, 33), T(2, 43), 40))} size={34 * s} color={C.text} font={AMIRI} />
					<MapLabel {...xy(pr(ll(30.6, 27.0)))} text="مصر" o={regionO} size={34 * s} color={C.text} font={AMIRI} />
					<MapLabel {...xy(pr(ll(43.5, 35.2)))} text="العراق" o={Math.max(env(f, T(2, 49.6), T(3, 6), 40), env(f, T(3, 31), T(3, 40), 40)) * 0.9} size={32 * s} color={C.text} font={AMIRI} />
					<MapLabel {...xy(pr(ll(46.5, 22.0)))} text="شبه الجزيرة العربية" o={env(f, T(4, 4.5), T(4, 25), 60)} size={46 * s} color="#F3DDB4" font={AMIRI} weight={700} glow="rgba(217,181,131,0.5)" />
					<MapLabel {...xy(pr(ll(38.9, 25.2)))} text="الحجاز" o={Math.max(env(f, T(4, 8), T(4, 25), 40), env(f, T(7, 1.5), T(7, 9.5), 40)) * 0.9} size={30 * s} color="#EBD3A8" font={AMIRI} />
					<MapLabel {...xy(pr(ll(46.3, 15.6)))} text="اليمن" o={Math.max(env(f, T(4, 8), T(4, 25), 40) * 0.9, routesO, env(f, T(7, 10), T(7, 25), 40))} size={32 * s} color="#EBD3A8" font={AMIRI} />
					{/* city labels */}
					<MapLabel {...xy(mp, 0, -74 * s)} text="مكة المكرمة" sub={f < START[1] ? 'بوادٍ غير ذي زرع' : f > START[6] ? 'الهدف: الكعبة' : undefined} o={meccaLabel} size={36 * s} color={C.goldBright} font={AMIRI} weight={700} glow="rgba(243,213,138,0.55)" />
					<MapLabel {...xy(pr(P.constantinople), 0, -46)} text="القسطنطينية" sub="عاصمة الروم" o={constO} size={36} color={C.goldBright} font={AMIRI} weight={700} />
					<MapLabel {...xy(pr(P.ctesiphon), 0, -46)} text="المدائن" sub="عاصمة الساسانيين" o={ctesO} size={36} color="#FFB2BE" font={AMIRI} weight={700} />
					<MapLabel {...xy(pr(ll(41.2, 34.2)), 0, 0)} text="نهر الفرات" o={euphO} size={26} color="#A8D8FF" font={NASKH} weight={600} />
					<MapLabel {...xy(pr(along(dense.ghassan, 0.55).p), -40 * s, 0)} text="الغساسنة" sub="درع الروم" o={ghassanO * prog(f, T(2, 44), 40)} size={34 * s} color={C.goldBright} font={AMIRI} weight={700} anchor="right" glow="rgba(216,178,90,0.6)" />
					<MapLabel {...xy(pr(P.hira), 0, 34)} text="اللخميون" o={lakhmDot * 1.3} size={22} color="#E88A98" font={NASKH} />
					<MapLabel {...xy(pr(along(dense.lakhm, 0.5).p), 40 * s, 0)} text="المناذرة" sub="الحيرة — حلفاء الفرس" o={Math.min(1, hiraLbl + pinch * 0.9)} size={34 * s} color="#FF9AAA" font={AMIRI} weight={700} anchor="left" glow="rgba(210,56,79,0.6)" />
					{/* tribes */}
					{tribesO > 0.001
						? tribes.map((t, i) => {
								const o = prog(f, s4(26.4) + i * 21, 30) * tribesO * (i === 0 ? 1 : tribeDim) * (1 - (i === 0 ? 0 : prog(f, START[4], 90)));
								const p = pr(tribePos(i, t.k));
								const off = t.k === 'thaqif' ? [46, 30] : t.k === 'quraysh' ? [-40, 30] : [0, 36];
								return <MapLabel key={t.k} x={p[0] + off[0]} y={p[1] + off[1]} text={t.n} o={o} size={34 * s} color={i === 0 ? C.goldBright : '#F0DDBA'} font={AMIRI} weight={700} />;
							})
						: null}
					{basusO > 0.001
						? (() => {
								const a = pr(tribePos(6, 'taghlib'));
								const b = pr(tribePos(5, 'bakr'));
								const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2 - Math.hypot(b[0] - a[0], b[1] - a[1]) * 0.3;
								const n = interpolate(f, [s4(41.6), s4(46.2)], [1, 40], {...clamp, easing: Easing.bezier(0.3, 0, 0.6, 1)});
								return (
									<div dir="rtl" style={{position: 'absolute', left: mx, top: my - 70, transform: 'translate(-50%,-50%)', opacity: basusO * basusP, textAlign: 'center'}}>
										<div style={{fontFamily: AMIRI, fontWeight: 700, fontSize: 40, color: '#FF8A7A', textShadow: '0 0 24px rgba(224,72,72,0.6), 0 2px 10px #000'}}>حرب البسوس</div>
										<div style={{display: 'flex', alignItems: 'baseline', justifyContent: 'center', gap: 10, fontFamily: KUFI, color: C.text, textShadow: '0 2px 10px #000'}}>
											<Counter value={n} style={{fontSize: 64, fontWeight: 700, color: '#FFE0C0', minWidth: 80, display: 'inline-block'}} />
											<span style={{fontSize: 28}}>عامًا</span>
										</div>
									</div>
								);
							})()
						: null}
					{/* ilaf */}
					<MapLabel {...xy(mp, 0, 64)} text="قريش" sub="حُرمة البيت وأمانه" o={halo} size={30} color={C.goldBright} font={AMIRI} weight={700} />
					{ilafO > 0.001 ? (
						<div dir="rtl" style={{position: 'absolute', left: mp[0] + 130, top: mp[1] - 160, opacity: ilafO, translate: `${(1 - ilafO) * 20}px 0px`}}>
							<div style={{fontFamily: AMIRI, fontWeight: 700, fontSize: 44, color: C.goldBright, textShadow: '0 2px 14px #000'}}>عقد الإيلاف</div>
							<div style={{fontFamily: NASKH, fontSize: 25, color: C.text, textShadow: '0 2px 10px #000'}}>مواثيق أمانٍ ومرورٍ مع القبائل والسلطات</div>
						</div>
					) : null}
					{routesO > 0.001
						? (['winter', 'summer'] as const).map((k) => {
								const p = k === 'winter' ? winterP : summerP;
								if (p <= 0) return null;
								const end = pr(R[k][R[k].length - 1]);
								const lab = k === 'winter' ? {t: 'رحلة الشتاء', s: 'إلى اليمن', dx: 230, dy: -10} : {t: 'رحلة الصيف', s: 'إلى الشام', dx: 0, dy: -110};
								return (
									<div key={k} dir="rtl" style={{position: 'absolute', left: end[0] + lab.dx, top: end[1] + lab.dy, transform: 'translate(-50%,-50%)', opacity: routesO * Math.min(1, p * 3), textAlign: 'center', whiteSpace: 'nowrap'}}>
										<div style={{fontFamily: AMIRI, fontWeight: 700, fontSize: 38, color: C.goldBright, textShadow: '0 2px 14px #000, 0 0 20px rgba(243,213,138,0.4)'}}>
											{lab.t} <span style={{fontSize: 28, color: C.text, fontWeight: 400}}>{lab.s}</span>
										</div>
										<div style={{fontFamily: KUFI, fontSize: 26, color: '#F5E6C4', textShadow: '0 2px 10px #000'}}>
											≈ <Counter value={KM[k] * p} style={{fontWeight: 700}} /> كم
										</div>
									</div>
								);
							})
						: null}
					<MapLabel {...xy(pr(P.sanaa), 0, 46)} text="صنعاء" o={sanaaO} size={34} color="#FFB6A0" font={AMIRI} weight={700} />
					{armyO > 0.001 && armyP > 0.05
						? (() => {
								const head = pr(along(dense.abraha, armyP).p);
								return <MapLabel x={head[0] + 150} y={head[1] + 10} text="جيش أبرهة" sub="من اليمن نحو مكة" o={armyO * prog(f, T(7, 14), 40)} size={34} color="#FFB59A" font={AMIRI} weight={700} anchor="left" />;
							})()
						: null}
				</AbsoluteFill>
				{look.dim > 0.001 ? <AbsoluteFill style={{background: '#070A0F', opacity: look.dim}} /> : null}
			</AbsoluteFill>
		</AbsoluteFill>
	);
};

const xy = (p: Pt, dx = 0, dy = 0) => ({x: p[0] + dx, y: p[1] + dy});
