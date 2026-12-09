"""Report real dependencies and writable workspace; no package installs."""
import argparse
import importlib.util
import json
from pathlib import Path
import re
import shutil
import subprocess
import sys
import tempfile

def main():
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--workdir',required=True)
    args=parser.parse_args()
    root=Path(args.workdir).expanduser().resolve()
    root.mkdir(parents=True,exist_ok=True)
    tools={}
    for name in ('node','npm','ffmpeg','ffprobe'):
        exe=shutil.which(name)
        tools[name]={'available':bool(exe)}
        if exe and name!='npm':
            r=subprocess.run([exe,'--version' if name=='node' else '-version'],capture_output=True,text=True,errors='replace',timeout=10)
            tools[name]['version']=(r.stdout or r.stderr).splitlines()[0]
            if name=='node':
                parsed=re.match(r'v(\d+)\.(\d+)\.(\d+)',tools[name]['version'])
                version=tuple(map(int,parsed.groups())) if parsed else (0,0,0)
                tools[name]['supported']=version>=(24,0,0) or version[0]==22 and version>=(22,13,0) or version[0]==20 and version>=(20,19,0)
    libraries={name:importlib.util.find_spec(name) is not None for name in ('PIL','fontTools')}
    with tempfile.NamedTemporaryFile(dir=root,delete=True):
        writable=True
    ready=all(v['available'] and v.get('supported',True) for v in tools.values()) and all(libraries.values())
    print(json.dumps({'ready':ready,'tools':tools,'pythonLibraries':libraries,'workdir':str(root),'writable':writable,
                      'freeGiB':round(shutil.disk_usage(root).free/1024**3,2),
                      'note':'npm cache and render temp should be on the work volume; API keys are read from environment only.'},ensure_ascii=False,indent=2))
    return 0 if ready else 1

if __name__=='__main__':
    if hasattr(sys.stdout,'reconfigure'):
        sys.stdout.reconfigure(encoding='utf-8');sys.stderr.reconfigure(encoding='utf-8')
    raise SystemExit(main())
