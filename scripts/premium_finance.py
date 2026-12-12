#!/usr/bin/env python3
"""Premium Finance (高级财经风) project tool: init / add-locale / audit / sfx.

The style keeps ONE timeline and several locales inside one project.json so the
source-language and Chinese versions share timing, layout and media.
"""
from __future__ import annotations

import argparse
import hashlib
import importlib.util
import json
import math
import random
import re
import shutil
import struct
import subprocess
import sys
import wave
from pathlib import Path

SKILL = Path(__file__).resolve().parents[1]
TEMPLATE = SKILL / 'assets' / 'premium-finance'
ALEXANDRIA = SKILL / 'assets' / 'starter' / 'public' / 'assets' / 'fonts' / 'Alexandria-Variable.ttf'
RTL = {'ar', 'fa', 'ur', 'he'}
PATH_OK = re.compile(r'^assets/[A-Za-z0-9._\-/]+$')
KINDS = {'hook', 'stack', 'chain', 'lineChart', 'barChart', 'footage', 'pair', 'cta'}
MODES = {'full', 'card', 'circle', 'none'}


def _captions():
    spec = importlib.util.spec_from_file_location('reel_captions', SKILL / 'scripts' / 'captions.py')
    module = importlib.util.module_from_spec(spec)
    sys.modules[spec.name] = module
    spec.loader.exec_module(module)
    return module


def probe(path: Path) -> dict:
    exe = shutil.which('ffprobe')
    if not exe:
        raise ValueError('ffprobe is missing. Install FFmpeg and put ffprobe on PATH.')
    out = subprocess.run([exe, '-v', 'error', '-show_format', '-show_streams', '-of', 'json', str(path)],
                         capture_output=True, text=True, encoding='utf-8', errors='replace', check=True)
    return json.loads(out.stdout)


def sha256(path: Path) -> str:
    h = hashlib.sha256()
    with path.open('rb') as f:
        for chunk in iter(lambda: f.read(1 << 20), b''):
            h.update(chunk)
    return h.hexdigest()


def load_srt(path: Path, duration: float) -> list:
    caps = _captions()
    items = caps.parse_srt(path.read_text(encoding='utf-8-sig'))
    caps.validate(items, duration_ms=duration * 1000)
    return items


def copy_font(src: Path, public: Path, name: str) -> str:
    if not src.is_file():
        raise ValueError(f'Font not found: {src}')
    target = public / 'assets' / 'fonts' / (name + src.suffix.lower())
    target.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(src, target)
    for lic in ('OFL.txt', 'LICENSE', 'LICENSE.txt', src.stem.split('-')[0] + '-OFL.txt'):
        cand = src.parent / lic
        if cand.is_file():
            shutil.copy2(cand, target.with_name(name + '-' + lic))
    return target.relative_to(public).as_posix()


def font_spec(public_rel: str, family: str, weight: str = '100 900') -> dict:
    return {'family': family, 'src': public_rel, 'weight': weight}


# ---------------------------------------------------------------- init

def cmd_init(a) -> dict:
    video = Path(a.video).resolve()
    srt = Path(a.srt).resolve()
    dest = Path(a.destination).resolve()
    if dest.exists():
        raise ValueError('Destination must not exist; existing work is never overwritten.')
    for f in (video, srt):
        if not f.is_file():
            raise ValueError(f'Input does not exist: {f}')
    data = probe(video)
    vs = next((s for s in data['streams'] if s.get('codec_type') == 'video'), None)
    if vs is None:
        raise ValueError('Input has no video stream.')
    if not any(s.get('codec_type') == 'audio' for s in data['streams']):
        raise ValueError('Video has no audio; this style keeps the original voice from the presenter track.')
    duration = float(data['format']['duration'])
    captions = load_srt(srt, duration)
    speech = _captions().load_speech(Path(a.speech).resolve(), duration * 1000) if getattr(a, 'speech', None) else None
    lang = a.language
    rtl = lang.split('-')[0] in RTL
    display = Path(a.display_font).resolve() if a.display_font else (ALEXANDRIA if rtl or lang.startswith('en') else None)
    body = Path(a.body_font).resolve() if a.body_font else display
    if display is None or body is None:
        raise ValueError('Supply --display-font and --body-font that fully cover this language.')
    shutil.copytree(TEMPLATE, dest, ignore=shutil.ignore_patterns('node_modules', '.cache', 'out'))
    public = dest / 'public'
    talk = public / 'assets' / 'input' / ('talk' + video.suffix.lower())
    talk.parent.mkdir(parents=True, exist_ok=True)
    shutil.copy2(video, talk)
    shutil.copy2(srt, public / 'assets' / 'input' / f'captions.{lang}.srt')
    latin_src = copy_font(ALEXANDRIA, public, 'Latin-Alexandria')
    d_src = copy_font(display, public, f'{lang}-display')
    b_src = d_src if body == display else copy_font(body, public, f'{lang}-body')
    project = json.loads((TEMPLATE / 'project.json').read_text(encoding='utf-8'))
    project.update({
        'status': 'draft',
        'durationSeconds': round(duration, 3),
        'fps': a.fps,
        'sourceLocale': lang,
        'latin': font_spec(latin_src, 'PFLatin'),
        'speaker': {'src': talk.relative_to(public).as_posix(), 'sourceWidth': int(vs['width']),
                    'sourceHeight': int(vs['height']), 'faceX': a.face_x, 'faceY': a.face_y},
        'locales': {lang: {'direction': 'rtl' if rtl else 'ltr',
                           'display': font_spec(d_src, f'PFDisplay-{lang}'),
                           'body': font_spec(b_src, f'PFBody-{lang}'),
                           'displayScale': 0.88 if rtl else 1,
                           'captions': captions, 'outputName': f'premium-finance-{lang}-v1'}},
        'scenes': [{'id': 'hook', 'start': 0, 'end': round(duration, 3), 'kind': 'hook', 'presenter': 'full',
                    'title': 'TODO', 'kicker': 'TODO'}],
        'sounds': [],
        **({'speech': speech} if speech else {}),
        'cover': {'title': 'TODO', 'kicker': 'TODO', 'frameSeconds': round(min(1.0, duration / 2), 2)},
    })
    (dest / 'project.json').write_text(json.dumps(project, ensure_ascii=False, indent=2), encoding='utf-8')
    record = {'video': {'file': talk.relative_to(public).as_posix(), 'sha256': sha256(video)},
              'subtitles': {lang: sha256(srt)}, 'durationSeconds': duration,
              'source': {'width': vs['width'], 'height': vs['height'], 'r_frame_rate': vs.get('r_frame_rate')},
              'stage': 'draft: write the storyboard (scenes), media, Chinese locale, then audit'}
    (dest / 'input-record.json').write_text(json.dumps(record, ensure_ascii=False, indent=2), encoding='utf-8')
    return {'status': 'draft_created', 'project': str(dest), 'captions': len(captions), 'durationSeconds': duration}


# ---------------------------------------------------------------- add-locale

def cmd_add_locale(a) -> dict:
    root = Path(a.project).resolve()
    pj = root / 'project.json'
    project = json.loads(pj.read_text(encoding='utf-8-sig'))
    if a.locale in project['locales'] and not a.replace:
        raise ValueError(f'Locale {a.locale} exists; pass --replace to update it.')
    captions = load_srt(Path(a.srt).resolve(), float(project['durationSeconds']))
    public = root / 'public'
    d_src = copy_font(Path(a.display_font).resolve(), public, f'{a.locale}-display')
    b_src = copy_font(Path(a.body_font).resolve(), public, f'{a.locale}-body') if a.body_font else d_src
    rtl = a.locale.split('-')[0] in RTL
    project['locales'][a.locale] = {
        'direction': 'rtl' if rtl else 'ltr',
        'display': font_spec(d_src, f'PFDisplay-{a.locale}'),
        'body': font_spec(b_src, f'PFBody-{a.locale}'),
        'displayScale': a.display_scale,
        'captions': captions,
        'outputName': f'premium-finance-{a.locale}-v1',
    }
    shutil.copy2(Path(a.srt).resolve(), public / 'assets' / 'input' / f'captions.{a.locale}.srt')
    pj.write_text(json.dumps(project, ensure_ascii=False, indent=2), encoding='utf-8')
    return {'status': 'locale_added', 'locale': a.locale, 'captions': len(captions),
            'next': 'Fill every Localized text value for this locale, then run audit.'}


# ---------------------------------------------------------------- audit

def localized(project: dict):
    """Yield (path, role, value) for every Localized field, mirroring src/types.ts."""
    c = project.get('cover', {})
    for k in ('title', 'accent'):
        if k in c:
            yield f'cover.{k}', 'display', c[k]
    if 'kicker' in c:
        yield 'cover.kicker', 'latin', c['kicker']
    for i, s in enumerate(project.get('scenes', [])):
        b = f'scenes.{i}({s.get("id")})'
        if 'title' in s:
            yield f'{b}.title', 'display', s['title']
        if 'kicker' in s:
            yield f'{b}.kicker', 'latin', s['kicker']
        for k in ('note', 'unit'):
            if k in s:
                yield f'{b}.{k}', 'body', s[k]
        for j, x in enumerate(s.get('cards', [])):
            yield f'{b}.cards.{j}.title', 'display', x['title']
            if 'kicker' in x:
                yield f'{b}.cards.{j}.kicker', 'latin', x['kicker']
        for j, x in enumerate(s.get('series', [])):
            yield f'{b}.series.{j}.label', 'body', x['label']
        for j, x in enumerate(s.get('xLabels', [])):
            yield f'{b}.xLabels.{j}', 'body', x
        if s.get('highlight', {}).get('label') is not None:
            yield f'{b}.highlight.label', 'body', s['highlight']['label']
        for j, x in enumerate(s.get('bars', [])):
            yield f'{b}.bars.{j}.label', 'body', x['label']
        for j, x in enumerate(s.get('legend', [])):
            yield f'{b}.legend.{j}.label', 'body', x['label']
        if 'callout' in s:
            yield f'{b}.callout.text', 'body', s['callout']['text']
        for j, x in enumerate(s.get('rows', [])):
            yield f'{b}.rows.{j}.label', 'display', x['label']
            if 'kicker' in x:
                yield f'{b}.rows.{j}.kicker', 'latin', x['kicker']
        if 'keyword' in s:
            yield f'{b}.keyword.text', 'display', s['keyword']['text']
            yield f'{b}.keyword.label', 'body', s['keyword']['label']
        if 'badge' in s:
            yield f'{b}.badge.label', 'body', s['badge']['label']


def text_for(value, locale):
    if isinstance(value, str):
        return value
    if isinstance(value, dict):
        return value.get(locale)
    return None


def cmap(path: Path) -> set:
    from fontTools.ttLib import TTFont
    f = TTFont(str(path), fontNumber=0)
    try:
        return set(f.getBestCmap() or {})
    finally:
        f.close()


def media_paths(p: dict) -> list:
    out = [p['speaker']['src'], p['latin']['src']]
    for l in p['locales'].values():
        out += [l['display']['src'], l['body']['src']]
    for s in p['scenes']:
        out += [c['image'] for c in s.get('cards', []) if c.get('image')]
        out += [c['src'] for c in s.get('clips', [])]
        if s.get('badge'):
            out.append(s['badge']['src'])
    out += [s['src'] for s in p.get('sounds', [])]
    return list(dict.fromkeys(out))


def presenter_layout_runs(scenes, duration, fps, errors):
    """Match Stage.tsx's circle morph and full-screen cut, merging unchanged layouts."""
    if not all(isinstance(v, (int, float)) and math.isfinite(v) and v > 0 for v in (duration, fps)):
        errors.append('invalid presenter timeline duration or fps')
        return []
    frame = lambda sec: math.floor(sec * fps + .5)
    cursor, runs = 0, []
    for s in scenes:
        mode = s.get('presenter')
        if mode not in ('full', 'circle'):
            errors.append(f'{s.get("id")}: presenter must be full or top-left circle; card/none are not permitted')
            continue
        a, b = s.get('start'), s.get('end')
        if not all(isinstance(v, (int, float)) and math.isfinite(v) for v in (a, b)) or a < 0 or b <= a:
            errors.append('invalid presenter scene interval')
            continue
        box = s.get('presenterBox') or {'x': 110, 'y': 290, 'w': 260, 'h': 260}
        if mode == 'circle':
            values = [box.get(k) for k in ('x', 'y', 'w', 'h')]
            if not all(isinstance(v, (int, float)) and math.isfinite(v) for v in values):
                errors.append(f'{s.get("id")}: invalid circle presenterBox')
                box = {'x': 110, 'y': 290, 'w': 260, 'h': 260}
            elif not (100 <= box['x'] <= 300 and 270 <= box['y'] <= 500 and 220 <= min(box['w'], box['h']) <= 420 and box['x'] + min(box['w'], box['h']) <= 930 and box['y'] + min(box['w'], box['h']) <= 1650):
                errors.append(f'{s.get("id")}: circle must remain readable at the top-left')
        start, end = frame(a), frame(b)
        if start != cursor:
            errors.append(f'presenter timeline gap or overlap at frame {cursor}')
        key = (mode, tuple(box.get(k) for k in ('x', 'y')) + (min(box.get('w', 0), box.get('h', 0)),) if mode == 'circle' else '')
        if runs and runs[-1]['key'] == key and runs[-1]['endFrame'] == start:
            runs[-1]['endFrame'] = end
        else:
            runs.append({'mode': mode, 'key': key, 'startFrame': start, 'endFrame': end})
        cursor = end
    if cursor != math.ceil(duration * fps):
        errors.append('presenter timeline must cover the full ending')
    for run in runs:
        incoming = 0 if run['mode'] == 'full' else 16
        stable = run['endFrame'] - run['startFrame'] - incoming
        run.update(transitionFrames=incoming, stableFrames=stable, stableSeconds=stable / fps)
        del run['key']
        if stable <= 5 * fps:
            errors.append(f'presenter {run["mode"]}: stable hold must be strictly greater than 5 seconds after the {incoming}-frame transition')
    minimum = math.floor(5 * fps) + 1
    if math.ceil(duration * fps) >= minimum * 2 + 16 and not {'full', 'circle'}.issubset({r['mode'] for r in runs}):
        errors.append('video is long enough to include both full-screen and circle presenter layouts')
    return runs


def audit(root: Path) -> dict:
    p = json.loads((root / 'project.json').read_text(encoding='utf-8-sig'))
    errors, warnings = [], []
    if p.get('style') != 'premium-finance':
        errors.append('project.json is not a premium-finance project')
        return {'errors': errors, 'warnings': warnings}
    dur = float(p['durationSeconds'])
    runs = presenter_layout_runs(p.get('scenes', []), dur, p.get('fps'), errors)
    locales = list(p['locales'])
    if p.get('sourceLocale') not in locales:
        errors.append('sourceLocale missing from locales')
    public = root / 'public'
    for src in media_paths(p):
        if not PATH_OK.match(src) or '..' in src:
            errors.append(f'non-portable media path: {src}')
        elif not (public / src).is_file():
            errors.append(f'missing media: public/{src}')
    # scenes
    last, ids = 0.0, set()
    for s in p['scenes']:
        sid = s.get('id')
        if sid in ids:
            errors.append(f'duplicate scene id {sid}')
        ids.add(sid)
        if s.get('kind') not in KINDS:
            errors.append(f'{sid}: unknown kind {s.get("kind")}')
        if s.get('presenter') not in MODES:
            errors.append(f'{sid}: unknown presenter mode')
        if s['start'] < last - 1e-6 or s['end'] <= s['start'] or s['end'] > dur + 1e-6:
            errors.append(f'{sid}: overlaps, reversed or beyond duration')
        last = s['end']
        length = s['end'] - s['start']
        for j, c in enumerate(s.get('cards', [])):
            for k in ('at', 'dimAt', 'activeAt', 'strikeAt'):
                if c.get(k) is not None and not (0 <= c[k] < length):
                    errors.append(f'{sid}: card {j} {k}={c[k]} outside scene ({length:.2f}s)')
        if s.get('kind') in ('lineChart', 'barChart', 'chain') and s.get('presenter') == 'full':
            warnings.append(f'{sid}: full-screen presenter would cover the infographic')
    hidden = sum(s['end'] - s['start'] for s in p['scenes'] if s.get('presenter') == 'none')
    if hidden > dur * 0.45:
        warnings.append(f'presenter hidden for {hidden:.1f}s of {dur:.1f}s; keep the speaker on screen for most of the reel')
    # locales: text completeness + glyphs + captions
    caps = _captions()
    fonts_cache = {}
    def cov(src):
        if src not in fonts_cache:
            fonts_cache[src] = cmap(public / src) if (public / src).is_file() else set()
        return fonts_cache[src]
    latin = cov(p['latin']['src'])
    if not p.get('speech'):
        warnings.append('no project.speech word timings: captions reveal word-by-word on proportional timing; init with --speech speech-timing.json for speech-synced reveal')
    report = {}
    for code, l in p['locales'].items():
        if not any(c.get('emphasis') for c in l['captions']):
            warnings.append(f'{code}: no caption has emphasis keywords; mark 1 key word in most captions so it pops in the accent colour')
        try:
            caps.validate(l['captions'], duration_ms=dur * 1000)
        except ValueError as e:
            errors.append(f'{code} captions: {e}')
        need = {'display': set(), 'body': set(), 'latin': set()}
        for path, role, value in localized(p):
            text = text_for(value, code)
            if text is None or not str(text).strip():
                errors.append(f'{path}: no {code} text')
                continue
            if 'TODO' in text:
                errors.append(f'{path}: placeholder TODO left in {code}')
            need[role] |= set(text)
        for c in l['captions']:
            need['body'] |= set(c['text'])
            lines = c['text'].split('\n')
            limit = 18 if code.startswith('zh') else 34
            if len(lines) > 2:
                warnings.append(f'{code} caption "{c["text"][:20]}…" has {len(lines)} lines (max 2)')
            for line in lines:
                if len(line) > limit:
                    warnings.append(f'{code} caption line {len(line)} chars > {limit}: {line[:24]}…')
        need['display'] |= set('0123456789')
        missing = {}
        for role, src in (('display', l['display']['src']), ('body', l['body']['src']), ('latin', p['latin']['src'])):
            have = latin if role == 'latin' else cov(src)
            miss = sorted(ch for ch in need[role] if not ch.isspace() and ord(ch) not in have
                          and ch not in '‎‏⁦⁧⁨⁩')
            if miss:
                missing[role] = ''.join(miss[:60])
                errors.append(f'{code}: {role} font lacks glyphs {"".join(miss[:30])}')
        report[code] = {'captions': len(l['captions']), 'missingGlyphs': missing}
    names = [l['outputName'] for l in p['locales'].values()]
    if len(set(names)) != len(names):
        errors.append('outputName must differ per locale')
    if len(locales) < 2:
        warnings.append('only one locale configured; the default delivery is source language + Chinese')
    return {'errors': errors, 'warnings': warnings, 'locales': report,
            'scenes': len(p['scenes']), 'presenterHiddenSeconds': round(hidden, 2), 'presenterRuns': runs, 'status': p.get('status')}


def cmd_audit(a) -> dict:
    result = audit(Path(a.project).resolve())
    result['ok'] = not result['errors']
    return result


# ---------------------------------------------------------------- sfx

RATE = 48000


def _write(path: Path, samples: list):
    peak = max(1e-9, max(abs(x) for x in samples))
    gain = 0.7 / peak
    with wave.open(str(path), 'wb') as w:
        w.setnchannels(1)
        w.setsampwidth(2)
        w.setframerate(RATE)
        w.writeframes(b''.join(struct.pack('<h', int(max(-1, min(1, x * gain)) * 32767)) for x in samples))


def synth(kind: str) -> list:
    rnd = random.Random(7)
    if kind == 'whoosh':
        n = int(RATE * 0.7)
        out, lp = [], 0.0
        for i in range(n):
            t = i / n
            cutoff = 0.02 + 0.25 * math.sin(math.pi * t) ** 2
            lp += cutoff * (rnd.uniform(-1, 1) - lp)
            out.append(lp * math.sin(math.pi * t) ** 1.6)
        return out
    if kind == 'tick':
        n = int(RATE * 0.12)
        return [math.sin(2 * math.pi * 1850 * i / RATE) * math.exp(-i / (RATE * 0.012)) * 0.6
                + math.sin(2 * math.pi * 3700 * i / RATE) * math.exp(-i / (RATE * 0.006)) * 0.3 for i in range(n)]
    if kind == 'hit':
        n = int(RATE * 1.1)
        out, lp = [], 0.0
        for i in range(n):
            t = i / RATE
            f = 48 + 40 * math.exp(-t * 9)
            lp += 0.05 * (rnd.uniform(-1, 1) - lp)
            out.append(math.sin(2 * math.pi * f * t) * math.exp(-t * 3.2) + lp * math.exp(-t * 14) * 2)
        return out
    if kind == 'shimmer':
        n = int(RATE * 1.4)
        parts = [(880, 1.0), (1320, 0.6), (1760, 0.45), (2640, 0.25)]
        return [sum(a * math.sin(2 * math.pi * f * i / RATE) for f, a in parts)
                * (1 - math.exp(-i / (RATE * 0.01))) * math.exp(-i / (RATE * 0.45)) for i in range(n)]
    raise ValueError(kind)


def cmd_sfx(a) -> dict:
    out = Path(a.out).resolve()
    out.mkdir(parents=True, exist_ok=True)
    made = {}
    for kind in ('whoosh', 'tick', 'hit', 'shimmer'):
        path = out / f'pf-{kind}.wav'
        _write(path, synth(kind))
        made[kind] = {'file': path.name, 'sha256': sha256(path)}
    (out / 'sfx-sources.json').write_text(json.dumps({'generator': 'scripts/premium_finance.py sfx (deterministic synthesis, no third-party audio)', 'files': made}, indent=2), encoding='utf-8')
    return {'status': 'sfx_written', 'files': made}


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    sub = ap.add_subparsers(dest='cmd', required=True)
    i = sub.add_parser('init')
    i.add_argument('--video', required=True)
    i.add_argument('--srt', required=True, help='AI-corrected source-language SRT')
    i.add_argument('--language', required=True)
    i.add_argument('--destination', required=True)
    i.add_argument('--display-font')
    i.add_argument('--body-font')
    i.add_argument('--fps', type=int, choices=[25, 30, 50, 60], default=30)
    i.add_argument('--face-x', type=float, default=0.5)
    i.add_argument('--face-y', type=float, default=0.38)
    i.add_argument('--speech', help='speech-timing.json from transcribe_video.py (word-by-word captions)')
    l = sub.add_parser('add-locale')
    l.add_argument('--project', required=True)
    l.add_argument('--locale', required=True)
    l.add_argument('--srt', required=True)
    l.add_argument('--display-font', required=True)
    l.add_argument('--body-font')
    l.add_argument('--display-scale', type=float, default=1.0)
    l.add_argument('--replace', action='store_true')
    au = sub.add_parser('audit')
    au.add_argument('--project', required=True)
    s = sub.add_parser('sfx')
    s.add_argument('--out', required=True)
    a = ap.parse_args()
    result = {'init': cmd_init, 'add-locale': cmd_add_locale, 'audit': cmd_audit, 'sfx': cmd_sfx}[a.cmd](a)
    print(json.dumps(result, ensure_ascii=False, indent=2))
    if a.cmd == 'audit' and not result['ok']:
        raise SystemExit(2)


if __name__ == '__main__':
    if hasattr(sys.stdout, 'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8')
        sys.stderr.reconfigure(encoding='utf-8')
    try:
        main()
    except (ValueError, OSError, KeyError, json.JSONDecodeError) as e:
        print(json.dumps({'status': 'error', 'error': str(e)}, ensure_ascii=False), file=sys.stderr)
        raise SystemExit(1)
