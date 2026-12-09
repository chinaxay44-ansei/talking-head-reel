"""Static packaging audit. It does not replace rendered-frame/voice inspection."""
from __future__ import annotations
import argparse
import hashlib
import json
import math
from pathlib import Path
import subprocess
import sys

def audit(path: Path,allow_draft=False) -> dict:
    project=json.loads(path.read_text(encoding='utf-8-sig'))
    public=(path.parent/'public').resolve()
    errors=[];warnings=[];media={}
    def error(message): errors.append(message)
    def asset(src,kind):
        if not isinstance(src,str) or not src:
            error(f'{kind}: missing asset path');return None
        p=(public/src).resolve()
        if not p.is_relative_to(public):
            error(f'{kind}: path escapes public: {src}');return None
        if not p.is_file() or p.stat().st_size==0:
            error(f'{kind}: missing or empty file: {src}');return None
        if src not in media:
            h=hashlib.sha256()
            with p.open('rb') as f:
                for chunk in iter(lambda:f.read(1024*1024),b''): h.update(chunk)
            item={'file':src,'sha256':h.hexdigest(),'bytes':p.stat().st_size}
            try:
                if kind in ('photo','emoji','cover'):
                    from PIL import Image
                    with Image.open(p) as im:
                        im.verify()
                    with Image.open(p) as im:
                        item.update(width=im.width,height=im.height,format=im.format)
                elif kind in ('video','speaker','voice','sound'):
                    result=subprocess.run(['ffprobe','-v','error','-show_streams','-show_format','-of','json',str(p)],capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=30,check=True)
                    info=json.loads(result.stdout);item['durationSeconds']=float(info['format']['duration'])
                    item['hasVideo']=any(s['codec_type']=='video' for s in info['streams'])
                    item['hasAudio']=any(s['codec_type']=='audio' for s in info['streams'])
                    if kind in ('video','speaker') and not item['hasVideo']: error(f'{kind}: no video stream: {src}')
                    if kind in ('voice','sound') and not item['hasAudio']: error(f'{kind}: no audio stream: {src}')
            except Exception as exc: error(f'{kind}: invalid media {src}: {exc}')
            media[src]=item
        return media[src]
    duration=float(project.get('durationSeconds',0))
    fps=project.get('fps',0)
    if not math.isfinite(duration) or duration<=0:error('durationSeconds must be finite and positive')
    if not isinstance(fps,(int,float)) or fps<=0:error('fps must be positive')
    if (project.get('width'),project.get('height'))!=(1080,1920):error('Output must be 1080x1920 (9:16)')
    if project.get('status')!='ready' and not allow_draft:error('Project is draft; design and visual QA must be completed before status=ready')
    speaker=project.get('speaker',{})
    source=asset(speaker.get('src'),'speaker')
    if source:
        if source.get('durationSeconds',duration)<duration-.1:error('Presenter source ends before the composition')
        if not speaker.get('voiceSrc') and not source.get('hasAudio'):error('No source audio and no voiceSrc; output would be silent')
    if speaker.get('voiceSrc'):
        voice=asset(speaker['voiceSrc'],'voice')
        if voice and voice.get('durationSeconds',duration)<duration-.15:error('Voice ends before the composition')
    avatar=speaker.get('avatar',{})
    if any(k in avatar for k in ('x','y','size')):
        x=avatar.get('x',64);y=avatar.get('y',112);size=avatar.get('size',300)
        if size<220 or x<0 or y<0 or x+size>1080 or y+size>650:error('Avatar must be visible and readable near the top-left; inspect crop')
    captions=project.get('captions',[])
    if not captions:error('Missing captions')
    last_end=0
    for i,c in enumerate(captions):
        start=c.get('startMs',-1);end=c.get('endMs',-1)
        if not isinstance(start,(int,float)) or not isinstance(end,(int,float)) or not math.isfinite(start) or not math.isfinite(end) or start<0 or end<=start or end>duration*1000+100:error(f'Caption {i+1}: invalid time range')
        if start<last_end:error(f'Caption {i+1}: overlap or non-chronological order')
        last_end=end
        if not isinstance(c.get('text'),str) or not c['text'].strip():error(f'Caption {i+1}: empty text')
        lines=c.get('text','').splitlines()
        if len(lines)>2:warnings.append(f'Caption {i+1}: more than two lines; repaginate by meaning')
    scenes=project.get('scenes',[])
    if not scenes:error('No designed scenes')
    intervals=[];ids=set();photo_events=[];video_events=[];text=[]
    for scene in scenes:
        sid=scene.get('id','')
        if not sid or sid in ids:error(f'Scene ID missing or duplicate: {sid}')
        ids.add(sid)
        start=scene.get('start',-1);end=scene.get('end',-1)
        if not isinstance(start,(int,float)) or not isinstance(end,(int,float)) or not math.isfinite(start) or not math.isfinite(end) or start<0 or end<=start or end>duration+.05:
            error(f'Scene {sid}: invalid range');continue
        intervals.append((start,end,sid))
        if scene.get('presenter') not in ('full','avatar'):error(f'Scene {sid}: presenter must remain full or avatar')
        if scene.get('presenter')=='full' and (scene.get('photos') or scene.get('footage')):warnings.append(f'Scene {sid}: full presenter may hide supporting assets; verify on render')
        text.extend(str(scene.get(k,'')) for k in ('title','accent','subtitle','operator'))
        for item in scene.get('items',[]):text.append(str(item.get('label','')))
        for photo in scene.get('photos',[]):
            meta=asset(photo.get('src'),'photo')
            at=max(0,float(photo.get('at',0)))
            p_start=start+at
            if end-p_start<.8:warnings.append(f'Scene {sid}: photo {photo.get("src")} is visible less than 0.8s')
            if meta and scene.get('presenter')=='avatar':photo_events.append((p_start,end,meta['sha256'],photo['src']))
            text.append(str(photo.get('label','')))
            x=photo.get('x',0);y=photo.get('y',0);w=photo.get('width',0);h=photo.get('height',0)
            if w<=0 or h<=0:error(f'Scene {sid}: photo dimensions must be positive')
            if x<0 or x+w>1080 or y<0 or y+h>1580:warnings.append(f'Scene {sid}: photo may leave safe area or cover captions')
            ax=avatar.get('x',64);ay=avatar.get('y',112);sz=avatar.get('size',300)
            if x<ax+sz and x+w>ax and y<ay+sz and y+h>ay:warnings.append(f'Scene {sid}: photo intersects avatar area')
        footage=scene.get('footage')
        if footage:
            meta=asset(footage.get('src'),'video')
            opacity=float(footage.get('opacity',1))
            if opacity<.08:warnings.append(f'Scene {sid}: footage opacity too low to count as readable supporting footage')
            if meta and scene.get('presenter')=='avatar' and opacity>=.08:
                video_events.append((start,end,meta['sha256'],footage['src']))
                trim=float(footage.get('trimBeforeSeconds',0))
                if trim<0:error(f'Scene {sid}: negative footage source trim')
                if not footage.get('loop',False) and meta.get('durationSeconds',end-start)-trim<end-start-.1:warnings.append(f'Scene {sid}: footage too short; explicitly loop or trim the scene')
        for emoji in scene.get('emoji',[]):asset(emoji.get('src'),'emoji')
    intervals.sort()
    for previous,current in zip(intervals,intervals[1:]):
        if current[0]<previous[1]-.001:error(f'Scenes overlap: {previous[2]} / {current[2]}')
    for c in captions:text.append(c.get('text',''))
    for key in ('title','accent'):text.append(str(project.get('cover',{}).get(key,'')))
    if not project.get('cover',{}).get('title'):error('Cover title missing')
    font=project.get('font',{})
    fm=asset(font.get('src'),'font') if font.get('src') else None
    if fm:
        try:
            from fontTools.ttLib import TTFont
            tt=TTFont(str(public/font['src']));covered=set(tt.getBestCmap() or {});tt.close()
            missing=sorted({c for c in ''.join(text) if not c.isspace() and ord(c) not in covered})
            if missing:error('Font missing characters: '+''.join(missing[:50]))
        except Exception as exc:error('Font inspection failed: '+str(exc))
    else:error('Explicit local font required for portable rendering')
    if project.get('language','').startswith(('ar','fa','ur','he')) and project.get('direction')!='rtl':error('RTL language needs direction=rtl')
    if project.get('language','').startswith('zh') and any('\u0600'<=c<='\u06ff' for c in ''.join(text)):error('Chinese version still contains Arabic display text')
    for sound in project.get('sounds',[]):
        asset(sound.get('src'),'sound')
        if not 0<=sound.get('start',-1)<duration:error('Sound event outside composition')
    for at in project.get('paperBreaks',[]):
        if not 0<=at<duration:error('Paper-break time outside composition')
    if not project.get('paperBreaks'):error('Missing a semantic paper expansion/tear event')
    windows=[]
    if duration>0 and math.isfinite(duration):
        for start in range(0,math.ceil(duration),30):
            end=min(start+30,duration)
            photos={h for a,b,h,_ in photo_events if min(b,end)-max(a,start)>=.8}
            videos={h for a,b,h,_ in video_events if min(b,end)-max(a,start)>=1}
            target=max(1,math.ceil(5*(end-start)/30))
            windows.append({'start':start,'end':end,'uniquePhotos':len(photos),'uniqueVideos':len(videos),'targetPhotos':target,'targetVideos':1})
            if len(photos)<target:error(f'{start:g}–{end:g}s: {len(photos)} distinct readable photos; requires {target}')
            if len(videos)<1:error(f'{start:g}–{end:g}s: no readable real-footage candidate of at least 1s')
    return {'pass':not errors,'errors':errors,'warnings':warnings,'windows':windows,'assets':list(media.values()),
            'limits':['Static visibility candidates only; check actual z-order/cropping and watch rendered output.','Footage authenticity and semantic relevance require manual source/frame review.','No claim of full playback or voice review is made.']}

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--project',required=True)
    parser.add_argument('--out',required=True)
    parser.add_argument('--allow-draft',action='store_true')
    args=parser.parse_args()
    try:result=audit(Path(args.project).resolve(),args.allow_draft)
    except (OSError,ValueError,KeyError,TypeError) as exc:result={'pass':False,'errors':[str(exc)],'warnings':[]}
    dest=Path(args.out);dest.parent.mkdir(parents=True,exist_ok=True)
    dest.write_text(json.dumps(result,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({k:v for k,v in result.items() if k!='assets'},ensure_ascii=False,indent=2))
    return 0 if result['pass'] else 1

if __name__=='__main__':
    if hasattr(sys.stdout,'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8');sys.stderr.reconfigure(encoding='utf-8')
    raise SystemExit(main())
