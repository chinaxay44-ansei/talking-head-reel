"""Prepare a separate Chinese draft for the break-boundaries starter; AI supplies translations."""
from __future__ import annotations
import argparse
import copy
import importlib.util
import json
from pathlib import Path
import shutil
import sys

BASE=Path(__file__).resolve().parent
spec=importlib.util.spec_from_file_location('reel_captions',BASE/'captions.py')
captions=importlib.util.module_from_spec(spec); sys.modules[spec.name]=captions; spec.loader.exec_module(captions)

def text_fields(project):
    fields=[]
    def add(parent,key,path):
        v=parent.get(key)
        if isinstance(v,str) and v.strip(): fields.append((path,parent,key))
    cover=project.get('cover',{})
    for k in ('title','accent'): add(cover,k,'cover.'+k)
    for i,scene in enumerate(project.get('scenes',[])):
        for k in ('title','accent','subtitle'): add(scene,k,f'scenes.{i}.{k}')
        for j,item in enumerate(scene.get('items',[])): add(item,'label',f'scenes.{i}.items.{j}.label')
        for j,photo in enumerate(scene.get('photos',[])): add(photo,'label',f'scenes.{i}.photos.{j}.label')
    return fields

def create(project, mapping, translated, duration):
    p=copy.deepcopy(project)
    fields=text_fields(p)
    missing=[path for path,_,_ in fields if not isinstance(mapping.get(path),str) or not mapping[path].strip()]
    extra=sorted(set(mapping)-{path for path,_,_ in fields})
    if missing or extra: raise ValueError(f'Translation mapping incomplete or stale; missing={missing}, extra={extra}')
    for path,parent,key in fields: parent[key]=mapping[path]
    captions.validate(translated,duration_ms=duration*1000)
    p.update({'captions':translated,'language':'zh-CN','direction':'ltr','status':'draft','outputName':f"{project.get('outputName','reel')}_中文"})
    return p

def main():
    parser=argparse.ArgumentParser(description=__doc__); sub=parser.add_subparsers(dest='command',required=True)
    e=sub.add_parser('extract'); e.add_argument('--project',required=True); e.add_argument('--out',required=True)
    c=sub.add_parser('create'); c.add_argument('--project',required=True); c.add_argument('--mapping',required=True); c.add_argument('--srt',required=True); c.add_argument('--font',default=str(BASE.parent/'styles'/'premium-finance'/'fonts'/'NotoSansSC.ttf'),help='Chinese font (default: bundled Noto Sans SC variable, OFL)'); c.add_argument('--font-index',type=int,default=0); c.add_argument('--destination',required=True)
    args=parser.parse_args(); root=Path(args.project).resolve(); project=json.loads((root/'project.json').read_text(encoding='utf-8-sig'))
    if args.command=='extract':
        out=Path(args.out).resolve()
        if out.exists(): raise ValueError('Output mapping already exists')
        out.parent.mkdir(parents=True,exist_ok=True)
        out.write_text(json.dumps({path:parent[key] for path,parent,key in text_fields(project)},ensure_ascii=False,indent=2),encoding='utf-8')
        print(json.dumps({'status':'source_text_extracted','mapping':str(out)},ensure_ascii=False)); return
    mapping=json.loads(Path(args.mapping).read_text(encoding='utf-8-sig'))
    if not isinstance(mapping,dict): raise ValueError('Mapping must be a JSON object keyed by field path')
    srt=Path(args.srt).resolve(); translated=captions.parse_srt(srt.read_text(encoding='utf-8-sig'))
    updated=create(project,mapping,translated,float(project['durationSeconds']))
    font=Path(args.font).resolve(); destination=Path(args.destination).resolve()
    if destination.exists() or destination==root or root in destination.parents: raise ValueError('Use a new destination outside the source project')
    if not font.is_file(): raise ValueError('Chinese font file not found')
    from fontTools.ttLib import TTFont
    face=TTFont(str(font),fontNumber=args.font_index); covered=set(face.getBestCmap() or {})
    strings=[parent[key] for _,parent,key in text_fields(updated)]+[x['text'] for x in translated]
    missing=sorted({ch for ch in ''.join(strings) if not ch.isspace() and ord(ch) not in covered})
    if missing: face.close(); raise ValueError('Font lacks text glyphs: '+''.join(missing[:40]))
    shutil.copytree(root,destination,ignore=shutil.ignore_patterns('node_modules','.cache','out','__pycache__','*.pyc'))
    fontpath=destination/'public/assets/fonts/chinese-input.ttf'; fontpath.parent.mkdir(parents=True,exist_ok=True)
    face.save(str(fontpath)); face.close()
    updated['font']={'family':'ReelChinese','src':'assets/fonts/chinese-input.ttf','weight':'400 900'}
    (destination/'project.json').write_text(json.dumps(updated,ensure_ascii=False,indent=2),encoding='utf-8')
    (destination/'translated-zh.srt').write_bytes(srt.read_bytes())
    (destination/'translation-mapping.json').write_text(json.dumps(mapping,ensure_ascii=False,indent=2),encoding='utf-8')
    print(json.dumps({'status':'draft_created','project':str(destination),'note':'Review source code, assets, embedded text, translations and visuals; then render both versions separately.'},ensure_ascii=False))

if __name__=='__main__':
    if hasattr(sys.stdout,'reconfigure'): sys.stdout.reconfigure(encoding='utf-8'); sys.stderr.reconfigure(encoding='utf-8')
    try: main()
    except (ValueError,OSError,ImportError,KeyError,json.JSONDecodeError) as error:
        print(json.dumps({'status':'error','error':str(error)},ensure_ascii=False),file=sys.stderr); raise SystemExit(1)
