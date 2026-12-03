import {interpolateZoom} from 'd3-interpolate';
import {Easing} from 'remotion';
import * as THREE from 'three';

export type Cam3Key = {f: number; x: number; z: number; w: number; pitch: number; yaw: number; ease?: (t: number) => number};
export type Cam3 = {pos: THREE.Vector3; target: THREE.Vector3; fov: number; up: THREE.Vector3};

export const FOV = 36;
const ASPECT = 16 / 9;
const defaultEase = Easing.bezier(0.65, 0, 0.35, 1);
const D2R = Math.PI / 180;

/** visible width at the target → camera distance */
export const distFor = (w: number) => w / (2 * Math.tan((FOV * D2R) / 2) * ASPECT);

export const makeCamera3 = (keys: Cam3Key[]) => {
	const k = [...keys].sort((a, b) => a.f - b.f);
	const zi = k.slice(1).map((b, i) => interpolateZoom([k[i].x, k[i].z, k[i].w], [b.x, b.z, b.w]));
	return (frame: number) => {
		let x = k[0].x, z = k[0].z, w = k[0].w, pitch = k[0].pitch, yaw = k[0].yaw;
		if (frame >= k[k.length - 1].f) {
			const l = k[k.length - 1];
			({x, z, w, pitch, yaw} = l);
		} else if (frame > k[0].f) {
			for (let i = 1; i < k.length; i++) {
				if (frame <= k[i].f) {
					const a = k[i - 1], b = k[i];
					const t = (b.ease ?? defaultEase)((frame - a.f) / Math.max(1, b.f - a.f));
					[x, z, w] = zi[i - 1](t);
					pitch = a.pitch + (b.pitch - a.pitch) * t;
					yaw = a.yaw + (b.yaw - a.yaw) * t;
					break;
				}
			}
		}
		// hand-held drift
		x += Math.sin(frame / 517) * w * 0.004;
		z += Math.cos(frame / 643) * w * 0.003;
		yaw += Math.sin(frame / 400) * 1.2;
		pitch += Math.sin(frame / 300) * 0.8;
		return {x, z, w, pitch, yaw};
	};
};

export const toCam3 = (c: {x: number; z: number; w: number; pitch: number; yaw: number}, groundY = 0): Cam3 => {
	const d = distFor(c.w);
	const p = c.pitch * D2R, y = c.yaw * D2R;
	const target = new THREE.Vector3(c.x, groundY, c.z);
	const pos = new THREE.Vector3(c.x + d * Math.cos(p) * Math.sin(y), groundY + d * Math.sin(p), c.z + d * Math.cos(p) * Math.cos(y));
	return {pos, target, fov: FOV, up: new THREE.Vector3(0, 1, 0)};
};

/** a THREE camera for projecting HTML labels with exactly the same view */
const tmpCam = new THREE.PerspectiveCamera(FOV, ASPECT, 0.5, 20000);
export const projector = (c: Cam3) => {
	tmpCam.fov = c.fov;
	tmpCam.position.copy(c.pos);
	tmpCam.up.copy(c.up);
	tmpCam.lookAt(c.target);
	tmpCam.updateProjectionMatrix();
	tmpCam.updateMatrixWorld();
	const v = new THREE.Vector3();
	return (x: number, y: number, z: number): [number, number, boolean] => {
		v.set(x, y, z).project(tmpCam);
		return [(v.x * 0.5 + 0.5) * 1920, (-v.y * 0.5 + 0.5) * 1080, v.z < 1];
	};
};
