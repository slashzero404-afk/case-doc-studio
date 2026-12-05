import React from 'react';
import {Sequence, useCurrentFrame} from 'remotion';
import {Documentary, FPS} from './Documentary';

/** frame k of this composition = Documentary at VO-relative second times[k] (+ disclaimer offset) */
export const Sampler: React.FC<{times: number[]; off: number}> = ({times, off}) => {
  const f = useCurrentFrame();
  const target = Math.round((times[Math.min(f, times.length - 1)] + off) * FPS);
  return (
    <Sequence from={f - target}>
      <Documentary />
    </Sequence>
  );
};
