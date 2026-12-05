import React from 'react';
import {Composition} from 'remotion';
import {Documentary, DOC_FRAMES, FPS} from './doc/Documentary';
import {Sampler} from './doc/Sampler';

export const Root: React.FC = () => (
  <>
    <Composition id="Documentary" component={Documentary} durationInFrames={DOC_FRAMES} fps={FPS} width={1920} height={1080} />
    {/* renders chosen moments as single frames, for contact sheets: props {times: [voiceover seconds...], off: voOff} */}
    <Composition id="Sampler" component={Sampler as React.FC<any>} durationInFrames={1} fps={FPS} width={1920} height={1080} defaultProps={{times: [0], off: 4}} calculateMetadata={({props}) => ({durationInFrames: (props as {times: number[]}).times.length})} />
  </>
);
