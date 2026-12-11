import {Composition,Still} from 'remotion';
import {FinanceReel} from './Finance';
import content from '../public/data/content.json';
const fps=content.fps ?? 25;
const durationInFrames=Math.ceil(content.duration*fps);
export const RemotionRoot=()=> <>
 <Composition id="FinanceArabic" component={FinanceReel} width={1080} height={1920} fps={fps} durationInFrames={durationInFrames} defaultProps={{lang:'ar' as const}}/>
 <Composition id="FinanceChinese" component={FinanceReel} width={1080} height={1920} fps={fps} durationInFrames={durationInFrames} defaultProps={{lang:'zh' as const}}/>
 <Still id="FinanceCoverArabic" component={FinanceReel} width={1080} height={1920}  defaultProps={{lang:'ar' as const,cover:true}}/>
 <Still id="FinanceCoverChinese" component={FinanceReel} width={1080} height={1920}  defaultProps={{lang:'zh' as const,cover:true}}/>
 </>;
