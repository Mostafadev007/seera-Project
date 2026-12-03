import React, {useMemo} from 'react';
import {AbsoluteFill, useCurrentFrame} from 'remotion';
import {ThreeCanvas} from '@remotion/three';
import * as THREE from 'three';
import {Effects} from '../three/World3D';
import {Dust, Grain} from '../components/fx';
import {ChapterTitle} from '../components/ui';
import {TAQ} from '../scenes/Scene3';
import {
	byzLeft, byzRight, elephantTex, hagiaTex, persiaLeft, persiaRight, sealTex, shieldTex, skylineTex, taqTex, threatLeft, threatRight, titleRight, wallsTex, wavesTex,
} from './art';
import {BookBody, Candle, CamRig, Leaf, Page, PH, PW, Popup, Seal, T, Table, useFontsReady} from './engine';
import {leatherTex, rnd, woodTex} from './textures';
import {canvasTex} from './textures';

/** marbled endpaper inside the cover */
const pageTexInner = () =>
	canvasTex('endpaper', 1024, 1434, (ctx, w, h) => {
		ctx.fillStyle = '#2C1A2A';
		ctx.fillRect(0, 0, w, h);
		for (let i = 0; i < 160; i++) {
			ctx.strokeStyle = ['#C9973F', '#7A2A3A', '#3E5A6E', '#E8D6AE'][i % 4];
			ctx.globalAlpha = 0.25;
			ctx.lineWidth = 4 + rnd(i) * 18;
			ctx.beginPath();
			const y = rnd(i * 3) * h;
			for (let x = 0; x <= w; x += 20) ctx.lineTo(x, y + Math.sin(x * 0.01 + i) * 40 + Math.sin(x * 0.033 + i * 3) * 14);
			ctx.stroke();
		}
		ctx.globalAlpha = 1;
	});

export type Shot = 'cover' | 'turn' | 'byz' | 'persia' | 'threat';

const CAMS: Record<Shot, {pos: number[]; tgt: number[]}> = {
	cover: {pos: [1.25, 1.05, 1.55], tgt: [0.42, 0.02, 0.02]},
	turn: {pos: [0.05, 1.75, 1.95], tgt: [0, 0.12, -0.02]},
	byz: {pos: [0.95, 0.62, 1.45], tgt: [0.18, 0.16, -0.12]},
	persia: {pos: [0.35, 0.78, 1.62], tgt: [0.08, 0.16, -0.12]},
	threat: {pos: [0.7, 0.82, 1.55], tgt: [0.1, 0.08, -0.12]},
};

const Lights: React.FC<{night?: boolean}> = ({night}) => (
	<>
		<ambientLight color={night ? '#4A3A44' : '#5E6E90'} intensity={night ? 0.4 : 0.32} />
		<directionalLight
			position={[2.2, 3.2, 2.4]}
			color={night ? '#FFB08A' : '#FFE2B8'}
			intensity={night ? 0.7 : 1.25}
			castShadow
			shadow-mapSize-width={2048}
			shadow-mapSize-height={2048}
			shadow-camera-left={-2}
			shadow-camera-right={2}
			shadow-camera-top={2}
			shadow-camera-bottom={-2}
			shadow-bias={-0.0004}
		/>
	</>
);

const Pyramid: React.FC<{x: number; z: number}> = ({x, z}) => (
	<group position={[x, T, z]}>
		{[
			[0.34, 0.05, '#4A2A22', 0],
			[0.24, 0.05, '#9A5A3A', 0.05],
			[0.13, 0.06, '#E2B25A', 0.1],
		].map(([w, h, c, y], i) => (
			<mesh key={i} position={[0, (y as number) + (h as number) / 2, 0]} castShadow receiveShadow>
				<boxGeometry args={[w as number, h as number, (w as number) * 0.7]} />
				<meshStandardMaterial color={c as string} roughness={0.6} metalness={i === 2 ? 0.6 : 0.1} emissive={i === 2 ? '#7A4A10' : '#000'} emissiveIntensity={0.4} />
			</mesh>
		))}
	</group>
);

const Fire: React.FC<{x: number; z: number; f: number}> = ({x, z, f}) => (
	<group position={[x, T, z]}>
		<mesh position={[0, 0.02, 0]} castShadow>
			<cylinderGeometry args={[0.05, 0.07, 0.04, 24]} />
			<meshStandardMaterial color="#6B4A1E" metalness={0.8} roughness={0.35} />
		</mesh>
		{[0, 1, 2].map((i) => (
			<mesh key={i} position={[Math.sin(f / 4 + i * 2) * 0.008, 0.08 + i * 0.012, 0]} scale={[0.035 - i * 0.008, 0.075 + i * 0.02, 0.035 - i * 0.008]}>
				<sphereGeometry args={[1, 16, 16]} />
				<meshBasicMaterial color={new THREE.Color(...[[4, 1.4, 0.3], [5, 2.6, 0.6], [6, 4.5, 2]][i])} toneMapped={false} transparent opacity={0.85} />
			</mesh>
		))}
		<pointLight position={[0, 0.15, 0]} color="#FF7A2A" intensity={1.6} distance={2.5} decay={1.5} />
	</group>
);

const Scene: React.FC<{shot: Shot; f: number}> = ({shot, f}) => {
	const c = CAMS[shot];
	const cam = {pos: new THREE.Vector3(...c.pos), target: new THREE.Vector3(...c.tgt), fov: 36, up: new THREE.Vector3(0, 1, 0)};
	const wood = woodTex();
	const leather = leatherTex('مسار السيرة');
	const seals = useMemo(
		() => [
			sealTex('seal-coin', (ctx) => {
				ctx.beginPath();
				ctx.arc(0, 0, 44, 0, Math.PI * 2);
				ctx.stroke();
				ctx.beginPath();
				ctx.moveTo(-10, -44);
				ctx.lineTo(6, -6);
				ctx.lineTo(-6, 10);
				ctx.lineTo(10, 44);
				ctx.stroke();
			}),
			sealTex('seal-split', (ctx) => {
				ctx.beginPath();
				ctx.moveTo(-50, -40);
				ctx.lineTo(-8, 0);
				ctx.lineTo(-30, 10);
				ctx.lineTo(50, 44);
				ctx.stroke();
			}),
			sealTex('seal-sword', (ctx) => {
				ctx.rotate(-0.7);
				ctx.fillRect(-6, -60, 12, 82);
				ctx.fillRect(-26, 22, 52, 10);
				ctx.fillRect(-5, 32, 10, 26);
			}),
		],
		[],
	);
	const night = shot === 'threat';
	const open = shot !== 'cover';
	return (
		<>
			<CamRig cam={cam} />
			<color attach="background" args={['#050403']} />
			<fog attach="fog" args={['#050403', 3.2, 7]} />
			<Lights night={night} />
			<Table tex={wood} />
			<Candle f={f} on={night ? 0.5 : 1} pos={[-1.45, 0, -0.95]} />
			<group position={[0, 0, 0]}>
				<BookBody leftBlock={open} />
				{open ? (
					<mesh position={[-PW / 2 - 0.01, -0.012, 0]} castShadow receiveShadow>
						<boxGeometry args={[PW + 0.04, 0.018, PH + 0.06]} />
						<meshStandardMaterial color="#3C1F12" roughness={0.6} />
					</mesh>
				) : null}
				{shot === 'cover' ? <Leaf turn={0} front={leather} back={pageTexInner()} y0={T + 0.006} w={PW + 0.03} h={PH + 0.05} curl={0} rough={0.55} /> : null}
				{shot === 'turn' ? (
					<>
						<Page side="L" tex={pageTexInner()} />
						<Page side="R" tex={byzRight()} />
						<Leaf turn={0.42} front={titleRight()} back={byzLeft()} y0={T + 0.003} />
					</>
				) : null}
				{shot === 'byz' ? (
					<>
						<Page side="L" tex={byzLeft()} />
						<Page side="R" tex={byzRight()} />
						<Popup tex={skylineTex()} x={0.5} z={-0.5} w={0.92} h={0.65} t={1} />
						<Popup tex={hagiaTex()} x={0.5} z={-0.25} w={0.86} h={0.61} t={1} emissive={0.05} />
						<Popup tex={wallsTex()} x={0.5} z={0.02} w={0.94} h={0.67} t={1} />
						<Popup tex={wavesTex()} x={0.5} z={0.22} w={0.96} h={0.68} t={1} />
						<Seal tex={seals[0]} x={-0.2} z={-0.017} f={100} at={0} />
						<Seal tex={seals[1]} x={-0.2} z={0.149} f={100} at={0} />
						<Seal tex={seals[2]} x={-0.2} z={0.315} f={100} at={0} />
						<Popup tex={shieldTex('sh-ghassan', '#B07A2A', '#F2CF7A', 'الغساسنة')} x={-0.8} z={0.48} w={0.2} h={0.235} t={1} ry={0.3} emissive={0.15} />
					</>
				) : null}
				{shot === 'persia' ? (
					<>
						<Page side="L" tex={persiaLeft()} />
						<Page side="R" tex={persiaRight()} />
						<Popup tex={taqTex(TAQ.map((p) => ({d: p.d, w: (p.w ?? 2) * 0.9})))} x={0.5} z={-0.25} w={0.92} h={0.65} t={1} emissive={0.04} />
						<Pyramid x={-0.62} z={0.12} />
						<Fire x={-0.3} z={0.3} f={f} />
						<Popup tex={shieldTex('sh-lakhm', '#8E1C2A', '#F09A9A', 'المناذرة')} x={0.15} z={0.45} w={0.18} h={0.21} t={1} ry={-0.2} emissive={0.1} />
					</>
				) : null}
				{shot === 'threat' ? (
					<>
						<Page side="L" tex={threatLeft()} />
						<Page side="R" tex={threatRight()} />
						{[0.2, 0.44, 0.67, 0.88].map((x, i) => (
							<Popup key={i} tex={elephantTex()} x={x} z={-0.3 + i * 0.06} w={0.3 - i * 0.02} h={0.173 - i * 0.012} t={1} ry={0.05} emissive={0.04} />
						))}
						<pointLight position={[0.5, 0.35, -1.0]} color="#FF3B2A" intensity={1.1} distance={2.2} decay={1.6} />
					</>
				) : null}
			</group>
			<Effects bloom={night ? 1.1 : 0.85} frame={f} />
		</>
	);
};

export const BookShots: React.FC<{shot: Shot}> = ({shot}) => {
	const f = useCurrentFrame();
	const ok = useFontsReady();
	return (
		<AbsoluteFill style={{background: '#050403'}}>
			{ok ? (
				<ThreeCanvas width={1920} height={1080} shadows gl={{antialias: true}}>
					<Scene shot={shot} f={f} />
				</ThreeCanvas>
			) : null}
			<Dust opacity={0.5} />
			{shot === 'byz' ? <ChapterTitle n={2} title="الإمبراطورية البيزنطية" sub="العملاق المنهك من الداخل" o={1} /> : null}
			{shot === 'persia' ? <ChapterTitle n={3} title="الإمبراطورية الساسانية" sub="العرش والنار" o={1} /> : null}
			{shot === 'threat' ? <ChapterTitle n={7} title="الخطر الزاحف من الجنوب" sub="تمهيد لعام الفيل" o={1} /> : null}
			<Grain opacity={0.04} />
		</AbsoluteFill>
	);
};
