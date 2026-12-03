import React, {useEffect, useMemo, useState} from 'react';
import {ThreeCanvas} from '@remotion/three';
import {useFrame, useThree} from '@react-three/fiber';
import {BlendFunction, BloomEffect, ChromaticAberrationEffect, EffectComposer, EffectPass, NoiseEffect, RenderPass, ToneMappingEffect, ToneMappingMode, VignetteEffect} from 'postprocessing';
import * as THREE from 'three';
import {continueRender, delayRender, getInputProps, staticFile, useCurrentFrame} from 'remotion';
const DBG3 = getInputProps() as Record<string, boolean>;
import {Cam3, toCam3} from './camera3d';
import {Env3} from './story3d';
import {basicUvVert, curtainFrag, curtainVert, pillarFrag, ringFrag, skyFrag, skyVert, terrainFrag, terrainVert, waterFrag, waterVert} from './shaders';
import {META, Terrain, useTerrain} from './terrainData';
import {densify} from '../map/geo';

const STEP = 2; // terrain mesh = height grid / STEP

const texLoader = new THREE.TextureLoader();
const textures: Record<string, THREE.Texture> = {};
const texPromise: Record<string, Promise<THREE.Texture>> = {};
const loadTex = (name: string, srgb: boolean) => {
	if (!texPromise[name]) {
		texPromise[name] = texLoader.loadAsync(staticFile(`terrain/${name}`)).then((t) => {
			t.flipY = false;
			t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
			t.anisotropy = 8;
			t.generateMipmaps = true;
			t.minFilter = THREE.LinearMipmapLinearFilter;
			t.needsUpdate = true;
			textures[name] = t;
			return t;
		});
	}
	return texPromise[name];
};
const tex = (name: string, _srgb: boolean) => textures[name];
const useTextures = () => {
	const [ok, setOk] = useState(false);
	const [h] = useState(() => delayRender('terrain textures'));
	useEffect(() => {
		Promise.all([loadTex('color.jpg', true), loadTex('masks.png', false)])
			.then(() => {
				setOk(true);
				continueRender(h);
			})
			.catch((err) => {
				console.error(err);
				continueRender(h);
			});
	}, [h]);
	return ok;
};

const buildTerrain = (t: Terrain) => {
	const gw = Math.floor((t.w - 1) / STEP) + 1;
	const gh = Math.floor((t.h - 1) / STEP) + 1;
	const pos = new Float32Array(gw * gh * 3);
	const uv = new Float32Array(gw * gh * 2);
	for (let j = 0; j < gh; j++) {
		for (let i = 0; i < gw; i++) {
			const k = j * gw + i;
			const u = i / (gw - 1), v = j / (gh - 1);
			pos[k * 3] = META.x0 + u * (META.x1 - META.x0);
			pos[k * 3 + 1] = t.heights[Math.min(t.h - 1, j * STEP) * t.w + Math.min(t.w - 1, i * STEP)];
			pos[k * 3 + 2] = META.y0 + v * (META.y1 - META.y0);
			uv[k * 2] = u;
			uv[k * 2 + 1] = v;
		}
	}
	const idx = new Uint32Array((gw - 1) * (gh - 1) * 6);
	let n = 0;
	for (let j = 0; j < gh - 1; j++) {
		for (let i = 0; i < gw - 1; i++) {
			const a = j * gw + i, b = a + 1, c = a + gw, d = c + 1;
			idx[n++] = a; idx[n++] = c; idx[n++] = b;
			idx[n++] = b; idx[n++] = c; idx[n++] = d;
		}
	}
	const g = new THREE.BufferGeometry();
	g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
	g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
	g.setIndex(new THREE.BufferAttribute(idx, 1));
	g.computeVertexNormals();
	return g;
};

const CameraRig: React.FC<{cam: Cam3}> = ({cam}) => {
	const {camera} = useThree();
	const c = camera as THREE.PerspectiveCamera;
	c.fov = cam.fov;
	c.near = 0.5;
	c.far = 20000;
	c.position.copy(cam.pos);
	c.up.copy(cam.up);
	c.lookAt(cam.target);
	c.updateProjectionMatrix();
	return null;
};

const v3 = (a: number[]) => new THREE.Vector3(a[0], a[1], a[2]);
const col = (h: string) => new THREE.Color(h);

const Scene: React.FC<{e: Env3; cam: Cam3; terrain: Terrain; frame: number}> = ({e, cam, terrain, frame}) => {
	const geo = useMemo(() => buildTerrain(terrain), [terrain]);
	const terrainMat = useMemo(
		() =>
			new THREE.ShaderMaterial({
				vertexShader: terrainVert,
				fragmentShader: terrainFrag,
				uniforms: {
					uColor: {value: tex('color.jpg', true)},
					uMasks: {value: tex('masks.png', false)},
					uSunDir: {value: new THREE.Vector3()},
					uSunCol: {value: new THREE.Color()},
					uAmb: {value: new THREE.Color()},
					uByz: {value: 0}, uSas: {value: 0}, uByzR: {value: 0}, uSasR: {value: 0},
					uByzC: {value: new THREE.Vector2()}, uSasC: {value: new THREE.Vector2()},
					uNight: {value: 0}, uSpotPos: {value: new THREE.Vector2()}, uSpot: {value: 0}, uSpotR: {value: 60},
					uFogCol: {value: new THREE.Color()}, uFogD: {value: 0.0004},
					uTime: {value: 0}, uSand: {value: 0}, uFront: {value: 0},
					uCurveC: {value: new THREE.Vector2()}, uCurv: {value: 0},
				},
			}),
		[],
	);
	const waterGeo = useMemo(() => {
		const g = new THREE.PlaneGeometry(META.x1 - META.x0, META.y1 - META.y0, 200, 140);
		g.rotateX(-Math.PI / 2);
		g.translate((META.x0 + META.x1) / 2, 0.02, (META.y0 + META.y1) / 2);
		// plane uv v runs bottom→top after rotation; flip to match flipY=false textures (v=0 north)
		const uv = g.getAttribute('uv') as THREE.BufferAttribute;
		for (let i = 0; i < uv.count; i++) uv.setY(i, 1 - uv.getY(i));
		return g;
	}, []);
	const waterMat = useMemo(
		() =>
			new THREE.ShaderMaterial({
				vertexShader: waterVert,
				fragmentShader: waterFrag,
				transparent: true,
				depthWrite: false,
				uniforms: {
					uMasks: {value: tex('masks.png', false)},
					uSunDir: {value: new THREE.Vector3()}, uSunCol: {value: new THREE.Color()}, uSky: {value: new THREE.Color()},
					uCamPos: {value: new THREE.Vector3()}, uTime: {value: 0}, uNight: {value: 0},
					uFogCol: {value: new THREE.Color()}, uFogD: {value: 0.0004},
					uCurveC: {value: new THREE.Vector2()}, uCurv: {value: 0},
				},
			}),
		[],
	);
	const skyMat = useMemo(
		() =>
			new THREE.ShaderMaterial({
				vertexShader: skyVert,
				fragmentShader: skyFrag,
				side: THREE.BackSide,
				depthWrite: false,
				uniforms: {uTop: {value: new THREE.Color()}, uHorizon: {value: new THREE.Color()}, uSunDir: {value: new THREE.Vector3()}, uSunCol: {value: new THREE.Color()}},
			}),
		[],
	);

	// frontier curtain ribbon
	const curtain = useMemo(() => {
		const pts = densify(e.frontPts as [number, number][], 16);
		const pos: number[] = [], uv: number[] = [], at: number[] = [], ag: number[] = [], idx: number[] = [];
		pts.forEach((p, i) => {
			const t = i / (pts.length - 1);
			const g = terrain.sample(p[0], p[1]);
			pos.push(p[0], 0, p[1], p[0], 0, p[1]);
			ag.push(g, g);
			uv.push(t, 0, t, 1);
			at.push(t, t);
			if (i < pts.length - 1) {
				const a = i * 2;
				idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
			}
		});
		const g = new THREE.BufferGeometry();
		g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
		g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
		g.setAttribute('aT', new THREE.Float32BufferAttribute(at, 1));
		g.setAttribute('aG', new THREE.Float32BufferAttribute(ag, 1));
		g.setIndex(idx);
		return g;
	}, [terrain, e.frontPts]);
	const curtainMat = useMemo(
		() =>
			new THREE.ShaderMaterial({
				vertexShader: curtainVert,
				fragmentShader: curtainFrag,
				transparent: true,
				depthWrite: false,
				side: THREE.DoubleSide,
				blending: THREE.AdditiveBlending,
				uniforms: {uCol: {value: col('#FF6A1F')}, uCol2: {value: col('#FF2A10')}, uAmt: {value: 0}, uTime: {value: 0}, uH: {value: 10}, uCurveC: {value: new THREE.Vector2()}, uCurv: {value: 0}},
			}),
		[],
	);
	const ringMat = useMemo(
		() =>
			new THREE.ShaderMaterial({
				vertexShader: basicUvVert,
				fragmentShader: ringFrag,
				transparent: true,
				depthWrite: false,
				blending: THREE.AdditiveBlending,
				uniforms: {uCol: {value: col('#FFD27A')}, uAmt: {value: 0}, uPhase: {value: 0}},
			}),
		[],
	);
	const pillarMat = useMemo(
		() =>
			new THREE.ShaderMaterial({
				vertexShader: basicUvVert,
				fragmentShader: pillarFrag,
				transparent: true,
				depthWrite: false,
				side: THREE.DoubleSide,
				blending: THREE.AdditiveBlending,
				uniforms: {uCol: {value: col('#FFD58A')}, uAmt: {value: 0}, uTime: {value: 0}},
			}),
		[],
	);
	const capMats = useMemo(
		() => [col('#FFD27A'), col('#FF4E5E')].map((c) => {
			const m = ringMat.clone();
			m.uniforms.uCol = {value: c};
			return m;
		}),
		[ringMat],
	);

	// ---- per-frame uniforms ----
	const sun = v3(e.sunDir);
	const curveC = new THREE.Vector2(cam.target.x, cam.target.z);
	const u = terrainMat.uniforms;
	u.uSunDir.value.copy(sun);
	u.uSunCol.value.set(e.sunCol).multiplyScalar(e.sunI);
	u.uAmb.value.set(e.amb).multiplyScalar(e.ambI);
	u.uByz.value = e.byz; u.uSas.value = e.sas; u.uByzR.value = e.byzR; u.uSasR.value = e.sasR;
	u.uByzC.value.set(e.byzC[0], e.byzC[1]); u.uSasC.value.set(e.sasC[0], e.sasC[1]);
	u.uNight.value = e.night; u.uSpotPos.value.set(e.spotPos[0], e.spotPos[1]); u.uSpot.value = e.spot; u.uSpotR.value = e.spotR;
	u.uFogCol.value.set(e.fog); u.uFogD.value = e.fogD; u.uTime.value = frame; u.uSand.value = e.sand; u.uFront.value = e.front;
	u.uCurveC.value.copy(curveC); u.uCurv.value = e.curv;
	const w = waterMat.uniforms;
	w.uSunDir.value.copy(sun); w.uSunCol.value.set(e.sunCol).multiplyScalar(e.sunI); w.uSky.value.set(e.skyHorizon);
	w.uCamPos.value.copy(cam.pos); w.uTime.value = frame; w.uNight.value = e.night; w.uFogCol.value.set(e.fog); w.uFogD.value = e.fogD;
	w.uCurveC.value.copy(curveC); w.uCurv.value = e.curv;
	skyMat.uniforms.uTop.value.set(e.skyTop);
	skyMat.uniforms.uHorizon.value.set(e.fog).lerp(new THREE.Color(e.skyHorizon), 0.35);
	skyMat.uniforms.uSunDir.value.copy(sun);
	skyMat.uniforms.uSunCol.value.set(e.sunCol).multiplyScalar(e.sunI * 0.6);
	curtainMat.uniforms.uAmt.value = e.front; curtainMat.uniforms.uTime.value = frame;
	curtainMat.uniforms.uH.value = 4 + 26 * e.front; curtainMat.uniforms.uCurveC.value.copy(curveC); curtainMat.uniforms.uCurv.value = e.curv;
	ringMat.uniforms.uAmt.value = e.spot; ringMat.uniforms.uPhase.value = frame / 110;
	pillarMat.uniforms.uAmt.value = e.pillar; pillarMat.uniforms.uTime.value = frame;
	capMats[0].uniforms.uAmt.value = e.byzCap; capMats[0].uniforms.uPhase.value = frame / 120;
	capMats[1].uniforms.uAmt.value = e.sasCap; capMats[1].uniforms.uPhase.value = frame / 120 + 0.3;

	const mecca = e.meccaPos;
	const mg = terrain.sample(mecca[0], mecca[1]);
	const cap = (p: number[], m: THREE.ShaderMaterial, s: number) => (
		<mesh position={[p[0], terrain.sample(p[0], p[1]) + 0.4, p[1]]} rotation={[-Math.PI / 2, 0, 0]} material={m}>
			<planeGeometry args={[s, s]} />
		</mesh>
	);
	return (
		<>
			<CameraRig cam={cam} />
			<mesh material={skyMat} position={[cam.pos.x, 0, cam.pos.z]} renderOrder={-2}>
				<sphereGeometry args={[9000, 32, 16]} />
			</mesh>
			<mesh position={[cam.target.x, -40, cam.target.z]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={-1}>
				<planeGeometry args={[40000, 40000]} />
				<meshBasicMaterial color={e.fog} toneMapped={false} depthTest={false} depthWrite={false} />
			</mesh>
			<mesh geometry={geo} material={terrainMat} />
			<mesh geometry={waterGeo} material={waterMat} />
			{e.front > 0.001 ? <mesh geometry={curtain} material={curtainMat} frustumCulled={false} /> : null}
			{e.spot > 0.001 ? (
				<mesh position={[mecca[0], mg + 0.5, mecca[1]]} rotation={[-Math.PI / 2, 0, 0]} material={ringMat}>
					<planeGeometry args={[e.spotR * 2.2, e.spotR * 2.2]} />
				</mesh>
			) : null}
			{e.pillar > 0.001 ? (
				<>
					<mesh position={[mecca[0], mg + 110, mecca[1]]} material={pillarMat}>
						<cylinderGeometry args={[1.1, 1.6, 220, 24, 1, true]} />
					</mesh>
					<mesh position={[mecca[0], mg + 60, mecca[1]]} material={pillarMat}>
						<cylinderGeometry args={[4, 7, 120, 24, 1, true]} />
					</mesh>
				</>
			) : null}
			{e.byzCap > 0.001 ? cap(e.byzC, capMats[0], 70) : null}
			{e.sasCap > 0.001 ? cap(e.sasC, capMats[1], 70) : null}
		</>
	);
};

/** post stack, rendered synchronously for the current frame (no clock — Remotion drives everything) */
export const Effects: React.FC<{bloom: number; frame: number}> = ({bloom, frame}) => {
	const {gl, scene, camera, size} = useThree();
	const fx = useMemo(() => {
		const composer = new EffectComposer(gl, {frameBufferType: THREE.HalfFloatType, multisampling: 0});
		composer.addPass(new RenderPass(scene, camera));
		const bloomFx = new BloomEffect({mipmapBlur: true, intensity: 1, luminanceThreshold: 0.55, luminanceSmoothing: 0.25, radius: 0.75});
		const ca = new ChromaticAberrationEffect({offset: new THREE.Vector2(0.0007, 0.0005), radialModulation: false, modulationOffset: 0});
		const tone = new ToneMappingEffect({mode: ToneMappingMode.ACES_FILMIC});
		const vig = new VignetteEffect({offset: 0.25, darkness: 0.75});
		const noise = new NoiseEffect({blendFunction: BlendFunction.SCREEN, premultiply: true});
		noise.blendMode.opacity.value = 0.035;
		composer.addPass(new EffectPass(camera, bloomFx, tone));
		composer.addPass(new EffectPass(camera, ca, vig, noise));
		return {composer, bloomFx, noise};
	}, [gl, scene, camera]);
	useEffect(() => () => fx.composer.dispose(), [fx]);
	fx.composer.setSize(size.width, size.height);
	fx.bloomFx.intensity = bloom;
	// take over rendering (priority 1 disables r3f's own render); deltaTime fixed so noise seeds from the frame
	useFrame(() => {
		(fx.noise as unknown as {blendMode: {opacity: {value: number}}}).blendMode.opacity.value = 0.035;
		fx.composer.render(1 / 60);
	}, 1);
	void frame;
	return null;
};

export const World3D: React.FC<{env: (f: number) => Env3; camera: (f: number) => Parameters<typeof toCam3>[0]}> = ({env, camera}) => {
	const frame = useCurrentFrame();
	const terrain = useTerrain();
	const texOk = useTextures();
	const e = env(frame);
	const c = camera(frame);
	const ground = terrain ? terrain.sample(c.x, c.z) : 0;
	const cam = toCam3(c, ground);
	return (
		<ThreeCanvas width={1920} height={1080} gl={{antialias: false, powerPreference: 'high-performance'}} style={{position: 'absolute', inset: 0}}>
			{terrain && texOk ? <Scene e={e} cam={cam} terrain={terrain} frame={frame} /> : null}
			{DBG3.noFx ? null : <Effects bloom={e.bloom} frame={frame} />}
		</ThreeCanvas>
	);
};
