"""Prepare a draft premium-finance Remotion project from corrected Arabic and Chinese SRT."""
from __future__ import annotations
import argparse
import importlib.util
import json
from fractions import Fraction
from pathlib import Path
import shutil
import subprocess
import sys

BASE=Path(__file__).resolve().parents[1]
def module(name,path):
    spec=importlib.util.spec_from_file_location(name,path); result=importlib.util.module_from_spec(spec); sys.modules[name]=result; spec.loader.exec_module(result); return result
project_helpers=module('finance_prepare_helpers',BASE/'scripts/prepare_project.py')
captions=module('finance_caption_helpers',BASE/'scripts/captions.py')

def font_check(file,text,index=0):
    from fontTools.ttLib import TTFont
    font=TTFont(str(file),fontNumber=index)
    try:
        covered=set(font.getBestCmap() or {})
        missing=sorted({c for c in text if not c.isspace() and ord(c) not in covered})
        if missing: raise ValueError('Font lacks subtitle characters: '+''.join(missing[:40]))
    finally: font.close()

def prepare(args):
    video=Path(args.video).expanduser().resolve(); ar=Path(args.srt).expanduser().resolve(); zh=Path(args.zh_srt).expanduser().resolve(); font=Path(args.font).expanduser().resolve(); target=Path(args.destination).expanduser().resolve()
    for file in (video,ar,zh,font):
        if not file.is_file():raise ValueError('Input not found: '+str(file))
    if target.exists():raise ValueError('Destination already exists; use a new directory')
    probe=project_helpers.probe(video)
    if not any(x.get('codec_type')=='video' for x in probe['streams']):raise ValueError('Source contains no video')
    if not any(x.get('codec_type')=='audio' for x in probe['streams']):raise ValueError('Source contains no audio')
    duration=float(probe['format']['duration'])
    vstream=next(x for x in probe['streams'] if x.get('codec_type')=='video')
    source_fps=vstream.get('avg_frame_rate')
    if not source_fps or source_fps in ('0/0','0/1'):
        source_fps=vstream.get('r_frame_rate') or '25/1'
    fps=float(Fraction(source_fps))
    if fps<=0:raise ValueError('Invalid source frame rate')
    if duration<=0:raise ValueError('Invalid source duration')
    source=captions.parse_srt(ar.read_text(encoding='utf-8-sig')); chinese=captions.parse_srt(zh.read_text(encoding='utf-8-sig'))
    for track in (source,chinese):captions.validate(track,duration_ms=duration*1000)
    starter=BASE/'assets/finance-starter'
    font_check(starter/'public/assets/fonts/Alexandria-Variable.ttf',''.join(c['text'] for c in source))
    font_check(font,''.join(c['text'] for c in chinese),args.font_index)
    shutil.copytree(starter,target)
    public=target/'public'; presenter=public/'assets/presenter';presenter.mkdir(parents=True,exist_ok=True)
    # Source extension is preserved in content and code to support non-MP4 input containers.
    destination=presenter/('talk'+video.suffix.lower());shutil.copy2(video,destination)
    code=target/'src/Finance.tsx'; code.write_text(code.read_text(encoding='utf-8').replace('assets/presenter/talk.mp4',destination.relative_to(public).as_posix()),encoding='utf-8')
    requirements=json.loads((target/'asset-requirements.json').read_text(encoding='utf-8'))
    requirements['presenter']=destination.relative_to(public).as_posix()
    (target/'asset-requirements.json').write_text(json.dumps(requirements,ensure_ascii=False,indent=2),encoding='utf-8')
    export=target/'scripts/export.mjs';export.write_text(export.read_text(encoding='utf-8').replace("'assets/presenter/talk.mp4'",json.dumps(destination.relative_to(public).as_posix())),encoding='utf-8')
    from fontTools.ttLib import TTFont
    face=TTFont(str(font),fontNumber=args.font_index)
    try:face.save(str(public/'assets/fonts/chinese-input.ttf'))
    finally:face.close()
    shutil.copy2(ar,target/'original-corrected.srt');shutil.copy2(zh,target/'translated-zh.srt')
    (public/'data/content.json').write_text(json.dumps({'duration':duration,'fps':fps,'captions':{'ar':source,'zh':chinese}},ensure_ascii=False,indent=2),encoding='utf-8')
    state={'status':'draft','style':'premium-finance','durationSeconds':duration,
           'sourceFrameRate':source_fps,'compositionFps':fps,'sourceTimeBase':vstream.get('time_base'),'sourceFrameCount':vstream.get('nb_frames'),
           'inputs':{'videoSha256':project_helpers.sha256(video),'originalSrtSha256':project_helpers.sha256(ar),'chineseSrtSha256':project_helpers.sha256(zh)},
           'needs':['Update FinancePlan.ts titles, labels and all shot timings for the new script','Rewrite PackagingPlan.ts: stable full/avatar holds >5s and each Emoji identity appears once','Select topic-relevant media; update Finance.tsx paths and asset-requirements.json','Check all source-code and graphic text glyphs in both languages','Review face position, transitions, subtitles and audio before setting ready'],
           'missingAssets':requirements['required'],'note':'This is a draft based on an Arabic/Chinese wealth example, not a completed new video. No models are downloaded.'}
    (target/'finance-project.json').write_text(json.dumps(state,ensure_ascii=False,indent=2),encoding='utf-8')
    return target

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    for arg in ('video','srt','zh-srt','destination','font'):parser.add_argument('--'+arg,required=True)
    parser.add_argument('--font-index',type=int,default=0)
    args=parser.parse_args()
    target=prepare(args)
    print(json.dumps({'status':'draft_created','project':str(target),'next':'Update the topic-specific FinancePlan and missing media, then npm ci and npm run check; this is not a finished reel.'},ensure_ascii=False))

if __name__=='__main__':
    if hasattr(sys.stdout,'reconfigure'):sys.stdout.reconfigure(encoding='utf-8');sys.stderr.reconfigure(encoding='utf-8')
    try:main()
    except (ValueError,OSError,ImportError,KeyError,subprocess.CalledProcessError) as error:
        print(json.dumps({'status':'error','error':str(error)},ensure_ascii=False),file=sys.stderr);raise SystemExit(1)
