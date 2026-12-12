import React,{useEffect,useMemo,useState} from 'react';
import {AbsoluteFill,Img,OffthreadVideo,Sequence,staticFile,useCurrentFrame,useVideoConfig,interpolate,useDelayRender} from 'remotion';
import {loadFont} from '@remotion/fonts';
import {Gif} from '@remotion/gif';
import {Audio} from '@remotion/media';
import {WordCaption,Vignette,cameraScale,gradeFilter,kenBurns,musicVolume,planCamera,runsWhere,voiceSpans} from './fx/reelfx';
import type {CameraSpec,FxCaption,MusicSpec,WordTiming} from './fx/reelfx';
import rawData from './data.json';

type ReelData={fps:number;duration:number;status:string;presenter:string;presenterSegments:{start:number;end:number;mode:string}[];shots:{start:number;end:number;ar:string;zh:string;photo:string;assets:string[]}[];captions:Record<'ar'|'zh',Caption[]>;footageWindows:{start:number;end:number;file:string}[];emojiWindows:{start:number;end:number;file:string}[];
 /** Optional: ASR word timings (speech-timing.json), presenter camera, music bed — see src/fx/reelfx.tsx. */
 speech?:WordTiming[];camera?:CameraSpec;music?:MusicSpec;faceY?:number;
 /** public/-relative font files bundled with the project (recommended: Alexandria for ar, Noto Sans SC for zh). */
 fonts?:Partial<Record<'ar'|'zh',string>>};
const data=rawData as ReelData;

type Lang='ar'|'zh';
type Caption=FxCaption;
const clamp={extrapolateLeft:'clamp' as const,extrapolateRight:'clamp' as const};
const inRange=(f:number,a:number,b:number)=>interpolate(f,[a,b],[0,1],clamp);
const ink='#191714',paper='#eae0ca',red='#bd2729';

// The source video is mounted once; only its container interpolates. The hold
// schedule is separate from text/image scene boundaries in data.json.
function layout(sec:number,fps:number){
 const segs=data.presenterSegments;let index=segs.findIndex(s=>sec>=s.start&&sec<s.end);if(index<0)index=segs.length-1;
 const current=segs[index];const target=current.mode==='full'?0:1;
 const prev=index?segs[index-1].mode==='full'?0:1:target;
 const u=inRange(sec*fps,Math.round(current.start*fps),Math.round(current.start*fps)+9);
 // Expand instantly on avatar→full; shrink only for full→avatar.
 const v=target===0?0:prev+(target-prev)*u;
 return {x:120*v,y:300*v,w:1080+(220-1080)*v,h:1920+(220-1920)*v,r:110*v,v,full:current.mode==='full'};
}

function Torn({children,style}:{children:React.ReactNode;style?:React.CSSProperties}){
 return <div style={{clipPath:'polygon(0% 3%,4% 2%,7% 0%,11% 2%,16% 0%,21% 2%,27% 0%,32% 2%,38% 0%,44% 2%,49% 0%,54% 2%,60% 0%,66% 2%,72% 0%,78% 2%,84% 0%,90% 2%,95% 0%,100% 3%,99% 96%,94% 100%,89% 98%,83% 100%,77% 98%,71% 100%,65% 98%,59% 100%,53% 98%,47% 100%,41% 98%,35% 100%,29% 98%,23% 100%,17% 98%,11% 100%,5% 98%,0% 100%)',...style}}>{children}</div>;
}

function Poster({index,lang,local,fps}:{index:number;lang:Lang;local:number;fps:number}){
 const shot=data.shots[index];const step=Math.floor(local*12/fps)*fps/12;
 const hit=inRange(step,1,fps);const title=shot[lang];
 return <>
  <div style={{position:'absolute',left:160,top:485,width:620,height:620,borderRadius:'50%',background:red,transform:`scale(${.6+.4*hit})`,opacity:.96}}/>
  <Torn style={{position:'absolute',top:320,left:-70,width:450,height:420,rotate:'-10deg',opacity:.78,background:paper,boxShadow:'0 12px 16px #2c1e1850'}}><div style={{margin:32,height:350,background:'repeating-linear-gradient(0deg,#524b3e 0 2px,transparent 2px 9px)',opacity:.45}}/></Torn>
  <Torn style={{position:'absolute',top:920,right:-40,width:405,height:330,rotate:'9deg',opacity:.8,background:paper}}><div style={{margin:30,height:270,background:'repeating-linear-gradient(0deg,#524b3e 0 2px,transparent 2px 9px)',opacity:.45}}/></Torn>
  <div style={{position:'absolute',left:145,top:1150,width:300,height:190,padding:9,background:paper,rotate:'-3deg',boxShadow:'0 12px 18px #20191266',opacity:inRange(step,10,35)}}>{shot.photo&&<div style={{width:'100%',height:'100%',overflow:'hidden'}}><Img src={staticFile(shot.photo)} style={{width:'100%',height:'100%',objectFit:'cover',filter:'saturate(.45) sepia(.24) contrast(1.06)',transform:kenBurns(step-10,fps,shot.photo)}}/></div>}</div>
  {data.footageWindows.filter(v=>v.file&&v.end>shot.start&&v.start<shot.end).map(v=><Sequence key={v.file} from={Math.round(Math.max(v.start,shot.start)*fps)} durationInFrames={Math.max(1,Math.round((Math.min(v.end,shot.end)-Math.max(v.start,shot.start))*fps))} layout="none"><div style={{position:'absolute',left:530,top:1150,width:305,height:190,background:paper,padding:9,rotate:'3deg',boxShadow:'0 12px 20px #20191277'}}><OffthreadVideo muted src={staticFile(v.file)} style={{width:'100%',height:'100%',objectFit:'cover',filter:'saturate(.5) sepia(.15)'}}/></div></Sequence>)}
  {shot.assets.map((asset,i)=>{const duration=(shot.end-shot.start)*fps;const start=Math.round(duration*i/shot.assets.length);const end=Math.round(duration*(i+1)/shot.assets.length);const fade=i<shot.assets.length-1?1-inRange(step,Math.max(start,end-Math.round(fps*.64)),end):1;const reveal=inRange(step,start,start+Math.min(fps,Math.max(1,end-start))); return <div key={asset+'-'+i} style={{position:'absolute',left:135,top:535,width:750,height:570,opacity:reveal*fade,rotate:`${i===0?-2:2}deg`,transform:`translateY(${(1-reveal)*45}px)`,filter:'drop-shadow(4px 9px 1px #f6efdf) drop-shadow(0px 17px 12px #22180c77)'}}><Img src={staticFile(asset)} style={{width:'100%',height:'100%',objectFit:'contain'}}/></div>})}
  <div style={{position:'absolute',left:380,top:330,width:540,transform:'rotate(-2deg)',opacity:hit,filter:'drop-shadow(0 10px 10px #22180c4c)'}}><Torn style={{background:ink,padding:'18px 24px 20px',textAlign:'center'}}><div dir={lang==='ar'?'rtl':'ltr'} style={{fontSize:lang==='ar'?60:74,lineHeight:1.25,fontWeight:900,color:paper}}>{title}</div></Torn></div>
  <div style={{position:'absolute',top:510,left:790,width:70,height:70,border:`6px double ${red}`,color:red,rotate:'12deg',display:'grid',placeItems:'center',fontSize:40,fontWeight:900,opacity:.85}}>✦</div>
  <div style={{position:'absolute',top:1375,left:115,width:245,height:42,background:'#e9d6a1b8',rotate:'-14deg',boxShadow:'0 2px 2px #3c302f33'}}/>
 </>;
}

// Word-by-word caption look: ink torn-paper slip, cream words, red pill on the spoken word, mustard keywords.
const fontFamily=(lang:Lang)=>data.fonts?.[lang]?(lang==='ar'?'CollageAR':'CollageZH'):(lang==='ar'?'Arial, sans-serif':'Microsoft YaHei, sans-serif');
const captionLook=(lang:Lang)=>({fontFamily:fontFamily(lang),fontSize:lang==='ar'?60:66,fontWeight:900,color:paper,upcoming:'#eae0ca80',accent:'#f0bf4c',pill:red,pillText:'#fff6e6',panel:'#191714eb',lineHeight:1.42,maxWidth:820});

// Bundled fonts load before the first frame renders; without data.fonts the system fallback is used (draft only).
function FontsReady({lang,children}:{lang:Lang;children:React.ReactNode}){
 const {delayRender,continueRender,cancelRender}=useDelayRender();
 const src=data.fonts?.[lang];
 const [handle]=useState(()=>src?delayRender('Loading collage font'):null);
 useEffect(()=>{if(!src||handle===null)return;loadFont({family:lang==='ar'?'CollageAR':'CollageZH',url:staticFile(src),weight:'100 900'}).then(()=>continueRender(handle)).catch(cancelRender);},[src,handle,lang,continueRender,cancelRender]);
 return <>{children}</>;
}

function MusicBed({total}:{total:number}){
 const {fps}=useVideoConfig();
 const spans=useMemo(()=>voiceSpans(data.speech,data.captions.ar.length?data.captions.ar:data.captions.zh),[]);
 const m=data.music;if(!m)return null;
 return <Audio name="Music bed (constant low level)" src={staticFile(m.src)} loop={m.loop??true} trimBefore={m.trimBefore?Math.round(m.trimBefore*fps):undefined} volume={(f)=>musicVolume(f,fps,total,spans,m)}/>;
}

export const CollageReel:React.FC<{lang:Lang}>=({lang})=>{
 const frame=useCurrentFrame(),{fps,durationInFrames}=useVideoConfig(),sec=frame/fps;
 // Punch-in shots over full-screen frames, cued by source-language sentence starts so both versions match.
 const shots=useMemo(()=>planCamera({fps,fullRuns:runsWhere(durationInFrames,f=>layout(f/fps,fps).full),cueMs:(data.captions.ar.length?data.captions.ar:data.captions.zh).map(c=>c.startMs),camera:data.camera}),[fps,durationInFrames]);
 const p=layout(sec,fps);let index=data.shots.findIndex(s=>sec>=s.start&&sec<s.end);if(index<0)index=data.shots.length-1;
 const shot=data.shots[index];const local=frame-Math.round(shot.start*fps);
 const zoom=1+(cameraScale(shots,frame,data.camera)-1)*(1-p.v);const faceY=data.faceY??.35;
 const captions=data.captions[lang] as Caption[];const cap=captions.find(c=>sec*1000>=c.startMs&&sec*1000<c.endMs);
 return <FontsReady lang={lang}><AbsoluteFill style={{fontFamily:fontFamily(lang),background:'#ae9070',overflow:'hidden'}}>
  <AbsoluteFill style={{background:'radial-gradient(ellipse at 60% 30%,#d2b998 0%,#a08468 72%,#745e4c 100%)'}}/>
  <AbsoluteFill style={{opacity:.13,backgroundImage:'repeating-radial-gradient(#392819 0 0.7px,transparent 1px 3px)',backgroundSize:'5px 5px'}}/>
  {!p.full&&<Poster index={index} lang={lang} local={local} fps={fps}/>}
  <div style={{position:'absolute',left:p.x,top:p.y,width:p.w,height:p.h,borderRadius:p.r,overflow:'hidden',zIndex:4,border:p.v>.05?'7px solid #f3ead9':'0px solid transparent',boxSizing:'border-box',boxShadow:p.v>.05?'7px 13px 0 #211d1a44':'none'}}>{data.presenter?<><div style={{position:'absolute',inset:0,transform:`scale(${zoom})`,transformOrigin:`50% ${faceY*100}%`}}><OffthreadVideo src={staticFile(data.presenter)} volume={.7} style={{width:'100%',height:'100%',objectFit:'cover',objectPosition:`50% ${faceY*100}%`,filter:gradeFilter(data.camera)}}/></div><Vignette camera={data.camera} amount={1-p.v}/></>:<div style={{width:'100%',height:'100%',display:'grid',placeItems:'center',background:'#3c342b',color:'#fff',fontSize:34,textAlign:'center'}}>DRAFT · 人物视频占位</div>}</div>
  {p.full&&<AbsoluteFill style={{zIndex:5,background:'linear-gradient(0deg,#100b09aa,transparent 50%)',pointerEvents:'none'}}/>}
  {data.emojiWindows.map(e=><Sequence key={e.file} from={Math.round(e.start*fps)} durationInFrames={Math.round((e.end-e.start)*fps)} layout="none"><div style={{position:'absolute',left:800,top:1360,width:100,height:100,zIndex:6,filter:'drop-shadow(0 8px 5px #211a1477)'}}><Gif src={staticFile(e.file)} width={100} height={100}/></div></Sequence>)}
  {cap&&<div style={{position:'absolute',left:110,right:160,top:1450,zIndex:8,height:190,display:'flex',alignItems:'center',justifyContent:'center'}}><div style={{rotate:'-1.2deg',filter:'drop-shadow(5px 9px 0 #21180f55)'}}><WordCaption caption={cap} timeMs={sec*1000} fps={fps} dir={lang==='ar'?'rtl':'ltr'} lang={lang==='ar'?'ar':'zh-CN'} speech={data.speech} look={captionLook(lang)}/></div></div>}
  <MusicBed total={durationInFrames}/>
 </AbsoluteFill></FontsReady>;
};
