import React from 'react';
import {useCurrentFrame} from 'remotion';
import {World} from '../map/World';
import {projector, toCam3} from './camera3d';
import {cameraAll, envAll} from './story3d';
import {useTerrain} from './terrainData';
import {World3D} from './World3D';

type Pt = [number, number];

/** the full map storyline (overlays from map/World) laid onto the 3D terrain */
export const WorldIn3D: React.FC = () => {
	const f = useCurrentFrame();
	const terrain = useTerrain();
	if (!terrain) return null;
	const c = cameraAll(f);
	const e = envAll(f);
	const cam = toCam3(c, terrain.sample(c.x, c.z));
	const pj = projector(cam);
	const cx = cam.target.x, cz = cam.target.z;
	// same curvature the vertex shaders apply, so overlays sit on the surface
	const pr = (p: Pt): Pt => {
		const y = terrain.sample(p[0], p[1]) - ((p[0] - cx) ** 2 + (p[1] - cz) ** 2) * e.curv + 0.3;
		const [x, yy] = pj(p[0], y, p[1]);
		return [x, yy];
	};
	return <World three={{pr, w: c.w, bg: <World3D env={envAll} camera={cameraAll} />}} />;
};
