import React from 'react';
import {AbsoluteFill, Sequence, staticFile, useCurrentFrame, interpolate} from 'remotion';
import {Audio} from '@remotion/media';
import {C} from './theme';
import {Dust, env} from './components/fx';
import {EraTimelineBar} from './components/EraTimelineBar';
import {ChapterTitle} from './components/ui';
import {Scene1Title} from './scenes/Scene1';
import {World3D} from './three/World3D';
import {Labels1} from './three/Labels3D';
import {camera1, env1} from './three/story3d';
import {Sfx} from './Episode';
import {END, GAP, LEN, START, T} from './timeline';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

const Chapter: React.FC = () => {
	const f = useCurrentFrame();
	return <ChapterTitle n={1} title="العالم قبل المولد" sub="الافتتاحية والضغط الجيوسياسي" o={env(f, T(1, 14.0), T(1, 21), 50)} />;
};
const DustL: React.FC = () => {
	const f = useCurrentFrame();
	return <Dust opacity={interpolate(f, [0, 60, T(1, 7), T(1, 10)], [0, 1, 1, 0.3], cl)} />;
};
const Fade: React.FC = () => {
	const f = useCurrentFrame();
	return <AbsoluteFill style={{background: C.bg, opacity: interpolate(f, [0, 50, START[1] - 40, START[1]], [1, 0, 0, 1], cl)}} />;
};

export const SCENE1_LEN = START[1];

export const Scene1_3D: React.FC = () => (
	<AbsoluteFill style={{background: C.bg}}>
		<World3D env={env1} camera={camera1} />
		<Labels1 />
		<DustL />
		<Sequence from={0} durationInFrames={T(1, 8)} name="Title">
			<Scene1Title />
		</Sequence>
		<Chapter />
		<EraTimelineBar />
		<Fade />
		<Sequence from={START[0]} durationInFrames={LEN[0] + 10} layout="none">
			<Audio src={staticFile('audio/scene01.wav')} />
		</Sequence>
		<Sfx src="drone" from={0} to={SCENE1_LEN} vol={0.16} fadeIn={120} fadeOut={60} loop />
		<Sfx src="wind" from={0} to={T(1, 14)} vol={0.55} fadeIn={40} fadeOut={240} loop />
		<Sfx src="boom" from={20} to={300} vol={0.35} fadeIn={1} fadeOut={60} />
		<Sfx src="shimmer" from={70} to={300} vol={0.22} fadeIn={1} fadeOut={60} />
		<Sfx src="riser" from={T(1, 3.6)} to={T(1, 6.1)} vol={0.18} fadeIn={1} fadeOut={10} />
		<Sfx src="whoosh" from={T(1, 6.0)} to={T(1, 9)} vol={0.4} fadeIn={1} fadeOut={20} />
		<Sfx src="boom" from={T(1, 8.8)} to={T(1, 12)} vol={0.2} fadeIn={1} fadeOut={60} />
		<Sfx src="boom" from={T(1, 11.5)} to={T(1, 14)} vol={0.2} fadeIn={1} fadeOut={60} />
		<Sfx src="tension" from={T(1, 14.3)} to={T(1, 23)} vol={0.32} fadeIn={60} fadeOut={150} loop />
		<Sfx src="fire" from={T(1, 14.6)} to={T(1, 22)} vol={0.18} fadeIn={60} fadeOut={90} />
		<Sfx src="wind" from={T(1, 20.6)} to={T(1, 41)} vol={0.22} fadeIn={120} fadeOut={120} loop />
		<Sfx src="shimmer" from={T(1, 29.5)} to={T(1, 33)} vol={0.24} fadeIn={1} fadeOut={60} />
		<Sfx src="dawn" from={T(1, 29.5)} to={T(1, 41)} vol={0.18} fadeIn={120} fadeOut={120} />
		<Sfx src="whoosh" from={T(1, 40.8)} to={T(1, 44)} vol={0.3} fadeIn={1} fadeOut={20} />
	</AbsoluteFill>
);
export {END, GAP};
