import React, {useEffect, useMemo, useState} from 'react';
import {useThree} from '@react-three/fiber';
import {continueRender, delayRender, Easing, interpolate} from 'remotion';
import * as THREE from 'three';
import {fontsReady} from './textures';

// ─── book geometry (world units) ───
export const PW = 1; // page width (spine → fore-edge)
export const PH = 1.4; // page height (head → tail along z)
export const T = 0.05; // page block thickness
export const COVER = 0.018;

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
export const ease = Easing.bezier(0.65, 0, 0.35, 1);
export const k = (f: number, a: number, b: number, e = ease) => interpolate(f, [a, b], [0, 1], {...cl, easing: e});
/** spring-ish rise with a small overshoot (pop-up paper snapping upright) */
export const pop = (f: number, a: number, dur = 50) => {
	const t = Math.min(1, Math.max(0, (f - a) / dur));
	if (t <= 0) return 0;
	return 1 - Math.exp(-6 * t) * Math.cos(t * 9.5) * (1 - t * 0.2);
};

/** wait for the canvas fonts before any texture is drawn */
export const useFontsReady = () => {
	const [ok, setOk] = useState(false);
	const [h] = useState(() => delayRender('book fonts'));
	useEffect(() => {
		fontsReady().then(() => {
			setOk(true);
			continueRender(h);
		});
	}, [h]);
	return ok;
};

// ─── camera ───
export type BookCamKey = {f: number; pos: number[]; tgt: number[]; e?: (t: number) => number};
export const bookCamera = (keys: BookCamKey[]) => (f: number) => {
	let a = keys[0], b = keys[0], t = 0;
	if (f >= keys[keys.length - 1].f) a = b = keys[keys.length - 1];
	else
		for (let i = 1; i < keys.length; i++) {
			if (f <= keys[i].f) {
				a = keys[i - 1];
				b = keys[i];
				t = (b.e ?? ease)((f - a.f) / Math.max(1, b.f - a.f));
				break;
			}
		}
	const L = (u: number[], v: number[]) => u.map((x, i) => x + (v[i] - x) * t);
	const pos = L(a.pos, b.pos), tgt = L(a.tgt, b.tgt);
	// breathing hand-held drift
	pos[0] += Math.sin(f / 210) * 0.025;
	pos[1] += Math.sin(f / 167) * 0.015;
	tgt[0] += Math.sin(f / 260) * 0.01;
	return {pos: new THREE.Vector3(...pos), target: new THREE.Vector3(...tgt), fov: 36, up: new THREE.Vector3(0, 1, 0)};
};
export type BookCam = ReturnType<ReturnType<typeof bookCamera>>;

export const CamRig: React.FC<{cam: BookCam}> = ({cam}) => {
	const {camera} = useThree();
	const c = camera as THREE.PerspectiveCamera;
	c.fov = cam.fov;
	c.near = 0.02;
	c.far = 60;
	c.position.copy(cam.pos);
	c.up.copy(cam.up);
	c.lookAt(cam.target);
	c.updateProjectionMatrix();
	return null;
};

// ─── a turning leaf (also used for the cover) ───
const N = 48;
const leafGeo = (flipU: boolean) => {
	const g = new THREE.BufferGeometry();
	const pos = new Float32Array((N + 1) * 2 * 3);
	const uv = new Float32Array((N + 1) * 2 * 2);
	const idx: number[] = [];
	for (let i = 0; i <= N; i++) {
		for (let j = 0; j < 2; j++) {
			const v = i * 2 + j;
			uv[v * 2] = flipU ? 1 - i / N : i / N;
			uv[v * 2 + 1] = 1 - j; // j=0 → head (z<0) → v=1
		}
		if (i < N) {
			const a = i * 2;
			idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
		}
	}
	g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	g.setIndex(idx);
	return g;
};
/** bend: turn 0 = lying on the right, 1 = lying on the left */
const bendLeaf = (g: THREE.BufferGeometry, turn: number, w: number, h: number, y0: number, curl: number) => {
	const p = g.getAttribute('position') as THREE.BufferAttribute;
	const th = turn * Math.PI;
	const bend = -Math.sin(th) * curl;
	let x = 0, y = 0;
	for (let i = 0; i <= N; i++) {
		if (i > 0) {
			const a = th + bend * (i / N) * (i / N) * 1.6;
			x += Math.cos(a) * (w / N);
			y += Math.sin(a) * (w / N);
		}
		p.setXYZ(i * 2, x, y0 + y, -h / 2);
		p.setXYZ(i * 2 + 1, x, y0 + y, h / 2);
	}
	p.needsUpdate = true;
	g.computeVertexNormals();
	g.computeBoundingSphere();
};

export const Leaf: React.FC<{turn: number; front: THREE.Texture; back: THREE.Texture; y0: number; w?: number; h?: number; curl?: number; rough?: number}> = ({
	turn, front, back, y0, w = PW, h = PH, curl = 0.9, rough = 0.85,
}) => {
	const gf = useMemo(() => leafGeo(false), []);
	const gb = useMemo(() => leafGeo(true), []);
	bendLeaf(gf, turn, w, h, y0, curl);
	bendLeaf(gb, turn, w, h, y0, curl);
	return (
		<>
			<mesh geometry={gf} castShadow receiveShadow>
				<meshStandardMaterial map={front} side={THREE.FrontSide} roughness={rough} />
			</mesh>
			<mesh geometry={gb} castShadow receiveShadow>
				<meshStandardMaterial map={back} side={THREE.BackSide} roughness={rough} />
			</mesh>
		</>
	);
};

/** flat static page on the left (x<0) or right (x>0) */
export const Page: React.FC<{side: 'L' | 'R'; tex: THREE.Texture; y?: number}> = ({side, tex, y = T}) => (
	<mesh position={[side === 'R' ? PW / 2 : -PW / 2, y, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
		<planeGeometry args={[PW, PH]} />
		<meshStandardMaterial map={tex} roughness={0.88} />
	</mesh>
);

// ─── pop-up paper layer, hinged on the page ───
const depthMats = new Map<THREE.Texture, THREE.MeshDepthMaterial>();
const depthFor = (t: THREE.Texture) => {
	if (!depthMats.has(t)) depthMats.set(t, new THREE.MeshDepthMaterial({depthPacking: THREE.RGBADepthPacking, map: t, alphaTest: 0.5}));
	return depthMats.get(t)!;
};
export const Popup: React.FC<{tex: THREE.Texture; x: number; z: number; w: number; h: number; t: number; y?: number; ry?: number; emissive?: number}> = ({
	tex, x, z, w, h, t, y = T, ry = 0, emissive = 0,
}) => {
	if (t <= 0.001) return null;
	return (
		<group position={[x, y + 0.001, z]} rotation={[0, ry, 0]}>
			<group rotation={[-(Math.PI / 2) * (1 - t), 0, 0]}>
				<mesh position={[0, h / 2, 0]} castShadow receiveShadow customDepthMaterial={depthFor(tex)}>
					<planeGeometry args={[w, h]} />
					<meshStandardMaterial map={tex} alphaTest={0.5} side={THREE.DoubleSide} roughness={0.75} metalness={0.05} emissive="#FFC46A" emissiveMap={tex} emissiveIntensity={emissive} />
				</mesh>
			</group>
		</group>
	);
};

// ─── wax seal dropping onto the page ───
export const Seal: React.FC<{tex: THREE.Texture; x: number; z: number; f: number; at: number; r?: number}> = ({tex, x, z, f, at, r = 0.085}) => {
	const t = (f - at) / 26;
	if (t <= 0) return null;
	const fall = Math.min(1, t);
	const y = T + 0.011 + (1 - fall * fall) * 0.7;
	const land = t > 1 ? Math.exp(-(t - 1) * 3) * Math.sin((t - 1) * 12) : 0;
	const sq = 1 - land * 0.25;
	const mats = useMemo(
		() => [
			new THREE.MeshStandardMaterial({color: '#7A1220', roughness: 0.7, metalness: 0.05}),
			new THREE.MeshStandardMaterial({map: tex, roughness: 0.72, metalness: 0.05}),
			new THREE.MeshStandardMaterial({color: '#5E0E18'}),
		],
		[tex],
	);
	return (
		<mesh position={[x, y, z]} scale={[1 + land * 0.12, sq, 1 + land * 0.12]} rotation={[0, (1 - fall) * 2.4, 0]} material={mats} castShadow receiveShadow>
			<cylinderGeometry args={[r, r * 1.08, 0.022, 48]} />
		</mesh>
	);
};

// ─── table + candle ───
export const Candle: React.FC<{f: number; on: number; pos?: [number, number, number]}> = ({f, on, pos = [-1.55, 0, -0.75]}) => {
	const flick = 1 + 0.12 * Math.sin(f / 3.1) * Math.sin(f / 7.3) + 0.06 * Math.sin(f / 1.7);
	const fy = pos[1] + 0.46;
	return (
		<group>
			<mesh position={[pos[0], pos[1] + 0.2, pos[2]]} castShadow receiveShadow>
				<cylinderGeometry args={[0.055, 0.06, 0.4, 32]} />
				<meshStandardMaterial color="#E9DCC0" roughness={0.6} emissive="#FF9A40" emissiveIntensity={0.12 * on} />
			</mesh>
			<mesh position={[pos[0], pos[1] + 0.005, pos[2]]} receiveShadow>
				<cylinderGeometry args={[0.13, 0.15, 0.02, 32]} />
				<meshStandardMaterial color="#8C6A2E" metalness={0.8} roughness={0.35} />
			</mesh>
			{on > 0.01 ? (
				<mesh position={[pos[0] + Math.sin(f / 5) * 0.004, fy, pos[2]]} scale={[0.018 * on, 0.05 * on * flick, 0.018 * on]}>
					<sphereGeometry args={[1, 16, 16]} />
					<meshBasicMaterial color={new THREE.Color(4, 2.4, 0.9)} toneMapped={false} />
				</mesh>
			) : null}
			<pointLight position={[pos[0], fy + 0.05, pos[2]]} color="#FFB060" intensity={2.6 * on * flick} distance={7} decay={1.4} />
		</group>
	);
};

export const Table: React.FC<{tex: THREE.Texture}> = ({tex}) => (
	<mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.03, 0]} receiveShadow>
		<planeGeometry args={[12, 8]} />
		<meshStandardMaterial map={tex} roughness={0.7} />
	</mesh>
);

/** leather boards + page blocks under the open spread */
export const BookBody: React.FC<{leftBlock: boolean}> = ({leftBlock}) => (
	<group>
		<mesh position={[PW / 2 + 0.01, -0.012, 0]} castShadow receiveShadow>
			<boxGeometry args={[PW + 0.04, COVER, PH + 0.06]} />
			<meshStandardMaterial color="#3C1F12" roughness={0.6} />
		</mesh>
		<mesh position={[PW / 2, T / 2 - 0.004, 0]} castShadow receiveShadow>
			<boxGeometry args={[PW - 0.005, T - 0.002, PH - 0.01]} />
			<meshStandardMaterial color="#D8C49A" roughness={0.95} />
		</mesh>
		{leftBlock ? (
			<mesh position={[-PW / 2, T / 2 - 0.004, 0]} castShadow receiveShadow>
				<boxGeometry args={[PW - 0.005, T - 0.002, PH - 0.01]} />
				<meshStandardMaterial color="#D8C49A" roughness={0.95} />
			</mesh>
		) : null}
	</group>
);
