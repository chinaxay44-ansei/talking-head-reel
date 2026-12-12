import React from 'react';
import {Composition} from 'remotion';
import {CollageReel} from './reel';
import data from './data.json';
export const Root:React.FC=()=> <>
 <Composition id="CollageArabic" component={CollageReel} width={1080} height={1920} fps={data.fps} durationInFrames={Math.ceil(data.duration*data.fps)} defaultProps={{lang:'ar' as const}}/>
 <Composition id="CollageChinese" component={CollageReel} width={1080} height={1920} fps={data.fps} durationInFrames={Math.ceil(data.duration*data.fps)} defaultProps={{lang:'zh' as const}}/>
</>;
