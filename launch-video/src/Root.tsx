import {Composition} from 'remotion';
import {RealLaunch, ShotBrief, ShotBuild, ShotExport, ShotInspect, ShotKiCad} from './RealLaunch';

const config = {width: 1920, height: 1080, fps: 30} as const;

export const RemotionRoot = () => <>
  <Composition id="Blockless-Real-Launch" component={RealLaunch} durationInFrames={390} {...config} />
  <Composition id="Shot-Brief" component={ShotBrief} durationInFrames={30} {...config} />
  <Composition id="Shot-Build" component={ShotBuild} durationInFrames={90} {...config} />
  <Composition id="Shot-Inspect" component={ShotInspect} durationInFrames={90} {...config} />
  <Composition id="Shot-KiCad" component={ShotKiCad} durationInFrames={75} {...config} />
  <Composition id="Shot-Export" component={ShotExport} durationInFrames={105} {...config} />
</>;
