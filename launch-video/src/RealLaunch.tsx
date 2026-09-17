import {AbsoluteFill, Audio, interpolate, Sequence, staticFile, useCurrentFrame, Video} from 'remotion';

const FPS = 30;
const source = staticFile('captures/walkthrough-cfr.mp4');

type ShotProps = {
  startSeconds: number;
  playbackRate?: number;
  scaleFrom?: number;
  scaleTo?: number;
  xFrom?: number;
  xTo?: number;
  yFrom?: number;
  yTo?: number;
};

const Shot = ({
  startSeconds,
  playbackRate = 1,
  scaleFrom = 1,
  scaleTo = scaleFrom,
  xFrom = 0,
  xTo = xFrom,
  yFrom = 0,
  yTo = yFrom,
}: ShotProps) => {
  const frame = useCurrentFrame();
  const progress = interpolate(frame, [0, 90], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  const scale = scaleFrom + (scaleTo - scaleFrom) * progress;
  const x = xFrom + (xTo - xFrom) * progress;
  const y = yFrom + (yTo - yFrom) * progress;
  return <AbsoluteFill style={{overflow: 'hidden', background: '#0b0f0d'}}>
    <Video
      src={source}
      startFrom={Math.round(startSeconds * FPS)}
      playbackRate={playbackRate}
      muted
      style={{width: '100%', height: '100%', objectFit: 'cover', transform: `translate3d(${x}px, ${y}px, 0) scale(${scale})`}}
    />
  </AbsoluteFill>;
};

export const ShotBrief = () => <Shot startSeconds={1.5} />;
export const ShotBuild = () => <Shot startSeconds={6.5} scaleFrom={1.02} scaleTo={1.08} xTo={-30} yTo={10} />;
export const ShotInspect = () => <Shot startSeconds={10.0} playbackRate={4} scaleFrom={1.06} scaleTo={1.11} xFrom={-24} xTo={-54} yFrom={4} yTo={18} />;
export const ShotKiCad = () => <Shot startSeconds={24.4} scaleFrom={1.02} scaleTo={1.06} xTo={-22} yTo={8} />;

export const ShotExport = () => {
  const frame = useCurrentFrame();
  const showUrl = interpolate(frame, [62, 74], [0, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'});
  return <AbsoluteFill>
    <Shot startSeconds={26.5} scaleFrom={1.01} scaleTo={1.04} xTo={-12} yTo={5} />
    <div style={{
      position: 'absolute', left: 34, bottom: 30, padding: '12px 17px',
      borderRadius: 7, background: 'rgba(8,12,10,.90)', border: '1px solid rgba(111,222,153,.45)',
      color: '#ecf4ee', fontFamily: 'Cascadia Mono, Consolas, monospace', fontSize: 18,
      opacity: showUrl, transform: `translateY(${(1-showUrl)*8}px)`,
    }}>github.com/FreakStudioCN/blockless-pcb-studio</div>
  </AbsoluteFill>;
};

export const RealLaunch = () => <AbsoluteFill style={{background: '#0b0f0d'}}>
  <Audio src={staticFile('sound-v2.wav')} volume={0.82} />
  <Sequence from={0} durationInFrames={30}><ShotBrief /></Sequence>
  <Sequence from={30} durationInFrames={90}><ShotBuild /></Sequence>
  <Sequence from={120} durationInFrames={90}><ShotInspect /></Sequence>
  <Sequence from={210} durationInFrames={75}><ShotKiCad /></Sequence>
  <Sequence from={285} durationInFrames={105}><ShotExport /></Sequence>
</AbsoluteFill>;
