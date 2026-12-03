import React from 'react';
import {AbsoluteFill, getInputProps, interpolate, Sequence, staticFile} from 'remotion';
const DBG = getInputProps() as Record<string, boolean>;
import {Audio} from '@remotion/media';
import {C} from './theme';
import {Dust, Grain, Vignette} from './components/fx';
import {EraTimelineBar} from './components/EraTimelineBar';
import {World} from './map/World';
import {WorldIn3D} from './three/WorldIn3D';
import {Scene1Title} from './scenes/Scene1';
import {Scene2} from './scenes/Scene2';
import {Scene3} from './scenes/Scene3';
import {Scene4} from './scenes/Scene4';
import {Scene5} from './scenes/Scene5';
import {Scene6} from './scenes/Scene6';
import {Scene7} from './scenes/Scene7';
import {END, GAP, LEN, START, T, TOTAL} from './timeline';
import {ChapterTitle} from './components/ui';
import {env} from './components/fx';
import {useCurrentFrame} from 'remotion';

const cl = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

/** an ambience/sfx clip between two global frames with fades */
export const Sfx: React.FC<{src: string; from: number; to?: number; vol: number; fadeIn?: number; fadeOut?: number; loop?: boolean}> = ({
	src, from, to, vol, fadeIn = 30, fadeOut = 60, loop = false,
}) => {
	const dur = to === undefined ? undefined : Math.max(2, to - from);
	return (
		<Sequence from={from} durationInFrames={dur} layout="none" name={src}>
			<Audio
				src={staticFile(`sfx/${src}.wav`)}
				loop={loop}
				loopVolumeCurveBehavior="extend"
				volume={(f) =>
					dur === undefined
						? vol * interpolate(f, [0, fadeIn], [0, 1], cl)
						: vol * Math.min(interpolate(f, [0, fadeIn], [0, 1], cl), interpolate(f, [dur - fadeOut, dur], [1, 0], cl))
				}
			/>
		</Sequence>
	);
};

const Scene1Chapter: React.FC = () => {
	const f = useCurrentFrame();
	return <ChapterTitle n={1} title="العالم قبل المولد" sub="الافتتاحية والضغط الجيوسياسي" o={env(f, T(1, 14.0), T(1, 21), 50)} />;
};

const DustLayer: React.FC = () => {
	const f = useCurrentFrame();
	const o = Math.max(
		interpolate(f, [0, 60, T(1, 7), T(1, 10)], [0, 1, 1, 0.35], cl),
		0.35 * env(f, T(1, 10), START[5], 30),
		0.4 * env(f, START[6], TOTAL, 60),
	);
	return <Dust opacity={o} />;
};

export const Episode: React.FC<{three?: boolean}> = ({three = false}) => {
	return (
		<AbsoluteFill style={{background: C.bg}}>
			{DBG.noMap ? null : three ? <WorldIn3D /> : <World />}
			{DBG.noDust ? null : <DustLayer />}

			{/* screen-space scenes */}
			<Sequence from={0} durationInFrames={T(1, 8)} name="1 · Title">
				<Scene1Title />
			</Sequence>
			<Sequence from={0} durationInFrames={END(1) + GAP} name="1 · Chapter" layout="none">
				<Scene1Chapter />
			</Sequence>
			{[Scene2, Scene3, Scene4, Scene5, Scene6, Scene7].map((S, i) => (
				<Sequence key={i} from={START[i + 1]} durationInFrames={i === 5 ? TOTAL - START[6] : LEN[i + 1] + GAP + 60} name={`${i + 2} · Scene`}>
					<S />
				</Sequence>
			))}

			<EraTimelineBar />
			{DBG.noVig || three ? null : <Vignette />}
			{DBG.noGrain ? null : <Grain opacity={three ? 0.035 : 0.06} />}

			{/* ---------------- narration ---------------- */}
			{START.map((s, i) => (
				<Sequence key={i} from={s} durationInFrames={LEN[i] + 10} layout="none" name={`VO ${i + 1}`}>
					<Audio src={staticFile(`audio/scene0${i + 1}.wav`)} volume={1} />
				</Sequence>
			))}

			{/* ---------------- sound design ---------------- */}
			<Sfx src="drone" from={0} to={TOTAL} vol={0.16} fadeIn={120} fadeOut={180} loop />
			<Sfx src="wind" from={0} to={T(1, 12)} vol={0.55} fadeIn={40} fadeOut={240} loop />
			<Sfx src="boom" from={20} to={300} vol={0.35} fadeIn={1} fadeOut={60} />
			<Sfx src="shimmer" from={70} to={300} vol={0.22} fadeIn={1} fadeOut={60} />
			<Sfx src="whoosh" from={T(1, 6.0)} to={T(1, 9)} vol={0.35} fadeIn={1} fadeOut={20} />
			<Sfx src="tension" from={T(1, 14.3)} to={T(1, 23)} vol={0.32} fadeIn={60} fadeOut={150} loop />
			<Sfx src="wind" from={T(1, 20.6)} to={T(1, 41)} vol={0.22} fadeIn={120} fadeOut={120} loop />
			<Sfx src="shimmer" from={T(1, 29.5)} to={T(1, 33)} vol={0.2} fadeIn={1} fadeOut={60} />
			<Sfx src="whoosh" from={T(1, 40.8)} to={T(1, 44)} vol={0.3} fadeIn={1} fadeOut={20} />
			{/* scene 2 */}
			<Sfx src="shimmer" from={T(2, 15.4)} to={T(2, 19)} vol={0.18} fadeIn={1} fadeOut={60} />
			<Sfx src="tension" from={T(2, 25.8)} to={T(2, 32.5)} vol={0.22} fadeIn={60} fadeOut={90} loop />
			<Sfx src="shimmer" from={T(2, 43.4)} to={T(2, 47)} vol={0.2} fadeIn={1} fadeOut={60} />
			{/* scene 3 */}
			<Sfx src="whoosh" from={START[2] - 20} to={START[2] + 160} vol={0.3} fadeIn={1} fadeOut={20} />
			<Sfx src="shimmer" from={T(3, 10)} to={T(3, 14)} vol={0.18} fadeIn={1} fadeOut={60} />
			<Sfx src="fire" from={T(3, 24.4)} to={T(3, 31.4)} vol={0.3} fadeIn={60} fadeOut={90} />
			<Sfx src="tension" from={T(3, 40)} to={END(3) + 40} vol={0.32} fadeIn={90} fadeOut={90} loop />
			{/* scene 4 */}
			<Sfx src="whoosh" from={START[3] - 20} to={START[3] + 160} vol={0.3} fadeIn={1} fadeOut={20} />
			<Sfx src="wind" from={START[3] - 30} to={END(4) + 40} vol={0.32} fadeIn={150} fadeOut={150} loop />
			<Sfx src="tension" from={T(4, 41)} to={T(4, 47)} vol={0.22} fadeIn={40} fadeOut={90} loop />
			{/* scene 5 */}
			<Sfx src="riser" from={T(5, 6.2)} to={T(5, 8.8)} vol={0.16} fadeIn={1} fadeOut={10} />
			<Sfx src="shimmer" from={T(5, 8.6)} to={T(5, 12)} vol={0.24} fadeIn={1} fadeOut={60} />
			<Sfx src="dawn" from={T(5, 8.4)} to={T(5, 24.5)} vol={0.22} fadeIn={120} fadeOut={120} />
			<Sfx src="shimmer" from={T(5, 43.2)} to={T(5, 46.5)} vol={0.14} fadeIn={1} fadeOut={60} />
			<Sfx src="page-turn" from={T(5, 49.7)} to={T(5, 51)} vol={0.6} fadeIn={1} fadeOut={10} />
			{/* scene 6: wind stills completely before the hadith */}
			<Sfx src="wind" from={START[5]} to={T(6, 23.6)} vol={0.26} fadeIn={150} fadeOut={110} loop />
			<Sfx src="dawn" from={T(6, 42.4)} to={START[6] + 120} vol={0.32} fadeIn={150} fadeOut={120} />
			{/* scene 7 */}
			<Sfx src="whoosh" from={T(7, 9.0)} to={T(7, 12)} vol={0.35} fadeIn={1} fadeOut={20} />
			<Sfx src="tension" from={T(7, 9)} to={T(7, 26)} vol={0.34} fadeIn={90} fadeOut={90} loop />
			<Sfx src="footsteps" from={T(7, 15.4)} to={T(7, 26.2)} vol={0.75} fadeIn={60} fadeOut={90} />
			<Sfx src="boom" from={T(7, 23.2)} to={T(7, 27)} vol={0.32} fadeIn={1} fadeOut={60} />
			<Sfx src="boom" from={T(7, 26.6)} to={T(7, 31)} vol={0.3} fadeIn={1} fadeOut={60} />
			<Sfx src="shimmer" from={T(7, 26.8)} to={T(7, 31)} vol={0.26} fadeIn={1} fadeOut={60} />
		</AbsoluteFill>
	);
};
