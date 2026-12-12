"""Create an isolated, portable Remotion project from real footage + SRT."""
from __future__ import annotations
import argparse
import hashlib
import importlib.util
import json
from pathlib import Path
import shutil
import subprocess
import sys

BASE = Path(__file__).resolve().parents[1]

def probe(path: Path) -> dict:
    exe = shutil.which('ffprobe')
    if not exe:
        raise ValueError('ffprobe is missing. Install FFmpeg and put ffprobe on PATH.')
    result = subprocess.run([exe, '-v', 'error', '-show_format', '-show_streams', '-of', 'json', str(path)], capture_output=True, text=True, encoding='utf-8', errors='replace', check=True)
    return json.loads(result.stdout)

def copy_input(source: Path, public: Path, stem: str) -> str:
    target = public / 'assets' / 'input' / (stem + source.suffix.lower())
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(source, target)
    return target.relative_to(public).as_posix()

def sha256(path: Path) -> str:
    digest=hashlib.sha256()
    with path.open('rb') as stream:
        for chunk in iter(lambda: stream.read(1024*1024), b''):
            digest.update(chunk)
    return digest.hexdigest()

def prepare(args) -> Path:
    video=Path(args.video).expanduser().resolve()
    srt=Path(args.srt).expanduser().resolve()
    target=Path(args.destination).expanduser().resolve()
    for file in (video,srt):
        if not file.is_file():
            raise ValueError(f'Input does not exist: {file}')
    if target.exists():
        raise ValueError('Destination must not exist; use a new project directory. Existing work will not be overwritten.')
    if not args.language:
        raise ValueError('Specify --language, for example ar, zh-CN or en.')
    data=probe(video)
    stream=next((x for x in data['streams'] if x.get('codec_type')=='video'),None)
    if stream is None:
        raise ValueError('Input has no video stream.')
    duration=float(data['format']['duration'])
    if duration <= 0:
        raise ValueError('Video duration must be positive.')
    # Import the bundled parser, not an installed skill or a workspace file.
    spec=importlib.util.spec_from_file_location('reel_captions',BASE/'scripts'/'captions.py')
    module=importlib.util.module_from_spec(spec)
    sys.modules[spec.name]=module
    spec.loader.exec_module(module)
    captions=module.parse_srt(srt.read_text(encoding='utf-8-sig'))
    if isinstance(captions,dict):
        captions=captions.get('captions',[])
    if not captions:
        raise ValueError('SRT contains no usable captions.')
    if max(c['endMs'] for c in captions) > duration*1000+100:
        raise ValueError('SRT extends beyond the source video. Check offsets before packaging.')
    speech=module.load_speech(Path(args.speech).expanduser().resolve(),duration*1000) if args.speech else None
    font=Path(args.font).expanduser().resolve() if args.font else BASE/'assets'/'starter'/'public'/'assets'/'fonts'/'Alexandria-Variable.ttf'
    if not font.is_file():
        raise ValueError('Font file missing. Supply --font <full-font.ttf|otf|woff2>.')
    # New Chinese text must never silently reuse the 110-glyph example subset.
    from fontTools.ttLib import TTFont
    loaded=TTFont(str(font),fontNumber=args.font_index)
    covered=set(loaded.getBestCmap() or {})
    chars=set(''.join(c['text'] for c in captions))
    missing=sorted(c for c in chars if not c.isspace() and ord(c) not in covered)
    loaded.close()
    if missing:
        raise ValueError(f'Font lacks {len(missing)} subtitle characters: '+''.join(missing[:30])+'. Supply a complete font for this language.')
    audio=Path(args.voice).expanduser().resolve() if args.voice else None
    if audio:
        if not audio.is_file():
            raise ValueError('Voice file not found.')
        adata=probe(audio)
        if not any(x.get('codec_type')=='audio' for x in adata['streams']):
            raise ValueError('Voice file has no audio stream.')
        if float(adata['format']['duration']) < duration-.15:
            raise ValueError('Voice ends before the source video. Confirm the intended timing.')
    elif not any(x.get('codec_type')=='audio' for x in data['streams']):
        raise ValueError('Source video has no audio. Provide --voice.')
    shutil.copytree(BASE/'assets'/'starter',target)
    public=target/'public'
    speaker_src=copy_input(video,public,'presenter')
    subtitle_src=copy_input(srt,public,'captions')
    font_name='input-font'+font.suffix.lower()
    font_target=public/'assets'/'fonts'/font_name
    if font.suffix.lower()=='.ttc':
        # Convert the requested TTC face into a standalone TTF for the browser.
        font_name='input-font.ttf';font_target=font_target.with_suffix('.ttf')
        face=TTFont(str(font),fontNumber=args.font_index);face.save(font_target);face.close()
    else:
        shutil.copy2(font,font_target)
    speaker={'src':speaker_src,'sourceWidth':int(stream['width']),'sourceHeight':int(stream['height']),
             'avatar':{'x':110,'y':290,'size':260,'focusX':.5,'focusY':.40}}
    if audio:
        speaker['voiceSrc']=copy_input(audio,public,'voice')
    direction='rtl' if args.language.split('-')[0] in ('ar','fa','ur','he') else 'ltr'
    # Draft is deliberately full presenter: content-specific scene design comes next.
    scenes=[{'id':f'beat-{i+1:03}','start':round(c['startMs']/1000,3),
             'end':round(min(c['endMs']/1000,duration),3),'presenter':'full','kind':'title','title':''}
            for i,c in enumerate(captions)]
    project={'schemaVersion':1,'status':'draft','durationSeconds':duration,'fps':args.fps,'width':1080,'height':1920,
             'language':args.language,'direction':direction,'font':{'family':'ReelInput','src':'assets/fonts/'+font_name,'weight':'100 900'},
             'speaker':speaker,'captions':captions,'scenes':scenes,'paperBreaks':[],'sounds':[],
             'cover':{'title':'','accent':'','frameSeconds':min(1,duration/2)},'outputName':f'{video.stem}_包装后'}
    if speech:
        project['speech']=speech
    (target/'project.json').write_text(json.dumps(project,ensure_ascii=False,indent=2),encoding='utf-8')
    input_record={'video':{'file':speaker_src,'sha256':sha256(video)},'subtitles':{'file':subtitle_src,'sha256':sha256(srt)},
                  'durationSeconds':duration,'sourceWidth':stream['width'],'sourceHeight':stream['height'],
                  'captionTiming':'original SRT sentence times'+('; ASR word timings in project.speech drive word-by-word reveal (approximate after AI correction)' if speech else '; no word timings (proportional reveal)'),'stage':'draft; scene design and media selection required'}
    (target/'input-record.json').write_text(json.dumps(input_record,ensure_ascii=False,indent=2),encoding='utf-8')
    return target

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--video',required=True)
    parser.add_argument('--srt',required=True)
    parser.add_argument('--destination',required=True)
    parser.add_argument('--language',required=True)
    parser.add_argument('--voice')
    parser.add_argument('--speech',help='speech-timing.json from transcribe_video.py (word-by-word captions)')
    parser.add_argument('--font')
    parser.add_argument('--font-index',type=int,default=0)
    parser.add_argument('--fps',type=int,choices=[25,30,50,60],default=30)
    args=parser.parse_args()
    try:
        dest=prepare(args)
        print(json.dumps({'status':'draft_created','project':str(dest),'next':'Design scenes and select media, then npm ci; npm run dev. Do not export as finished until QA passes.'},ensure_ascii=False))
    except (ValueError,OSError,ImportError,subprocess.CalledProcessError) as error:
        print(json.dumps({'status':'error','error':str(error)},ensure_ascii=False),file=sys.stderr)
        return 1
    return 0

if __name__=='__main__':
    if hasattr(sys.stdout,'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8');sys.stderr.reconfigure(encoding='utf-8')
    raise SystemExit(main())
