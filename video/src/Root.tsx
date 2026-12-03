import React from 'react';
import {Composition} from 'remotion';
import {Episode} from './Episode';
import {FPS, H, W} from './theme';
import {TOTAL} from './timeline';

export const RemotionRoot: React.FC = () => (
	<Composition id="WorldBeforeMawlid" component={Episode} durationInFrames={TOTAL} fps={FPS} width={W} height={H} />
);
