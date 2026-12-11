// Example only: rewrite the complete timeline for each new video's script.
export type PresenterSegment={start:number;end:number;mode:'full'|'avatar';transitionIn:number};
export type EmojiWindow={identity:string;src:string;start:number;end:number;x:number;y:number;size:number;angle?:number};

export const presenterSegments:PresenterSegment[]=[
 {start:0,end:5.48,mode:'full',transitionIn:0},
 {start:5.48,end:32.76,mode:'avatar',transitionIn:.28}
];
export const emojiWindows:EmojiWindow[]=[
 {identity:'1f911',src:'money-face.gif',start:.8,end:3.8,x:775,y:1360,size:165,angle:8},
 {identity:'1f4c8',src:'chart-increasing.gif',start:6,end:8.7,x:745,y:1220,size:180},
 {identity:'1f4ac',src:'speech-balloon.gif',start:28.5,end:32.5,x:745,y:1190,size:210,angle:-9}
];

export function emojiIdentity(value:unknown):string|null{
 if(typeof value!=='string'||!value.trim())return null;
 const trimmed=value.trim();
 if(Array.from(trimmed).some(c=>(c.codePointAt(0)??0)>127))return Array.from(trimmed).map(c=>c.codePointAt(0)!).filter(c=>c!==0xfe0f).map(c=>c.toString(16)).join('_')||null;
 const code=trimmed.toLowerCase().replace(/u\+|emoji_u/g,'');
 const parts=code.split(/[-_\s]+/);
 if(parts.every(p=>/^[0-9a-f]{4,6}$/.test(p)&&parseInt(p,16)<=0x10ffff))return parts.map(p=>parseInt(p,16)).filter(c=>c!==0xfe0f).map(c=>c.toString(16)).join('_')||null;
 return trimmed.toLowerCase();
}

export function validatePackagingPlan(duration:number,fps:number,segments=presenterSegments,emojis=emojiWindows){
 if(!Number.isFinite(duration)||duration<=0||!Number.isFinite(fps)||fps<=0)throw Error('Invalid video duration or fps');
 if(duration<=5)throw Error('Source is no longer than 5 seconds: a strictly longer-than-5-second presenter hold cannot be satisfied without changing the source');
 if(!segments.length||segments[0].start!==0||Math.abs(segments[segments.length-1].end-duration)>.001)throw Error('Update PackagingPlan.ts for this video: presenter timeline must cover its complete duration');
 for(let i=0;i<segments.length;i++){
  const item=segments[i];
  if(![item.start,item.end,item.transitionIn].every(Number.isFinite)||item.start<0||item.end<=item.start||item.transitionIn<0||!['full','avatar'].includes(item.mode))throw Error('Invalid presenter segment or mode');
  if(i===0&&item.transitionIn!==0)throw Error('Opening presenter segment must start already visible');
  if(item.mode==='full'&&item.transitionIn!==0)throw Error('Avatar to full-screen must cut immediately; transitionIn must be zero');
  if(i>0&&(Math.abs(item.start-segments[i-1].end)>.001||item.mode===segments[i-1].mode))throw Error('Presenter segments must be contiguous and adjacent equal modes must be merged');
  const stableFrames=Math.round(item.end*fps)-Math.round(item.start*fps)-Math.round(item.transitionIn*fps);
  if(stableFrames/fps<=5)throw Error(`Presenter ${item.mode} at ${item.start}s has only ${stableFrames/fps}s stable hold: each full/avatar hold must be strictly longer than 5 seconds, excluding its incoming transition`);
 }
 // Short sources may use one mode when they cannot hold both for >5s plus
 // the finance template's .28s switch. Do not manufacture a rapid final shot.
 const minimumHoldFrames=Math.floor(5*fps)+1;
 const canFitBoth=Math.round(duration*fps)>=minimumHoldFrames*2+Math.round(.28*fps);
 if(canFitBoth&&(!segments.some(s=>s.mode==='full')||!segments.some(s=>s.mode==='avatar')))throw Error('Source is long enough: plan must include full-screen presenter and top-left avatar');
 const identities=new Set<string>();
 const sources=new Set<string>();
 for(const item of emojis){
  // Identity is the semantic Unicode sequence, not filename, position or format.
  const identity=emojiIdentity(item.identity);
  if(!identity||identities.has(identity))throw Error(`Emoji ${item.identity} is repeated: one semantic Emoji may have only one continuous appearance per video`);
  identities.add(identity);
  const src=typeof item.src==='string'?item.src.trim().replace(/\\/g,'/').replace(/^(?:\.\/)+/,'').toLowerCase():'';
  if(!src||sources.has(src))throw Error(`Emoji source ${item.src} is empty or repeated under a different identity`);
  sources.add(src);
  if(!Number.isFinite(item.start)||!Number.isFinite(item.end)||item.start<0||item.end>duration||Math.round(item.end*fps)<=Math.round(item.start*fps))throw Error('Invalid Emoji appearance window');
 }
}
