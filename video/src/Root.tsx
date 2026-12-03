import React from 'react';
import {Composition} from 'remotion';
import {Episode} from './Episode';
import {FPS, H, W} from './theme';
import {TOTAL} from './timeline';
import {Scene1_3D, SCENE1_LEN} from './Scene1_3D';

export const RemotionRoot: React.FC = () => (
	<>
		<Composition id="WorldBeforeMawlid" component={Episode} durationInFrames={TOTAL} fps={FPS} width={W} height={H} />
		<Composition id="WorldBeforeMawlid-3D" component={Episode} defaultProps={{three: true}} durationInFrames={TOTAL} fps={FPS} width={W} height={H} />
		<Composition id="Scene1-3D" component={Scene1_3D} durationInFrames={SCENE1_LEN} fps={FPS} width={W} height={H} />
	</>
);
