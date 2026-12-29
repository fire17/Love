"""Offline assembler. The running site contains no Python handlers."""
from pathlib import Path
import json,sys,shutil,os
from generate import PAGE, HERE, sources, source_table
from urllib.parse import urlparse
def assemble(site,studio):
    import generate
    generate.studio=studio
    site=site.resolve()
    site.mkdir(exist_ok=True,parents=True)
    base=site/'original'
    base.mkdir(exist_ok=True)
    for dst in (site,base):
        shutil.copytree(PAGE,dst,dirs_exist_ok=True,ignore=shutil.ignore_patterns('.*','*.pyc'))
        app=(dst/'app.html').read_text()
        app=app.replace('<head>', '<head><script src="/mirror.js"></script>')
        app=app.replace('</body>','<script src="/meter.js"></script></body>')
        (dst/'app.html').write_text(app)
    table=source_table()
    import re
    graph_path=HERE/'drive.wasm.love-map.json'
    units=json.loads(graph_path.read_text())['units'] if graph_path.exists() else []
    for i,u in enumerate(units):
        f=HERE/'drive'/Path(u['file']).name
        if not f.is_file() or not u['line']: continue
        lines=f.read_text().splitlines()
        at=u['line']-1
        stop=next((k+1 for k in range(at,len(lines)) if lines[k].startswith('}') or (k==at and lines[k].rstrip().endswith('}'))),min(at+60,len(lines)))
        u['code']='\n'.join(lines[at:stop])
        for name,r in table.items():
            if r['file']==u['file'] and r['line']==u['line']: r['unit']=i
    if units:
        for r in table.values():
            if 'unit' not in r:
                m=re.search(r'fn (\w+)\(',r['code'])
                if m:
                    ix=[i for i,u in enumerate(units) if u['name']=='drive.'+m[1] and u['file']==r['file']]
                    if len(ix)==1:r['unit']=ix[0]
        assert all('unit' in r for r in table.values()),'Rebuild the Love map for this drive'
    (site/'source.json').write_text(json.dumps({'table':table,'units':units}))
    for f in ('meter.js','mirror.js','twin.html','drive.wasm'):
        shutil.copy2(HERE/f,site/f)
    for name,body in sources().items():
        (site/name[1:]).write_bytes(body)
    shell=(site/'index.html').read_text()
    shell=shell.replace('function open_(first) {','''async function open_(first) {
  const compiling=WebAssembly.compileStreaming(fetch("drive.wasm",{cache:"no-store"}))
  const source=parent===top&&top===window?Promise.resolve({}):fetch("source.json",{cache:"no-store"}).then(r=>r.json())
  const [drive,refs]=await Promise.all([compiling,source])
  window.loveModule=drive
  window.loveSources=refs.table||{}
  window.loveGraph=refs.units||[]
''').replace('<title>Agent Wayz</title>','<title>Agent Wayz · Love</title>')
    (site/'index.html').write_text(shell)
    print('Prepared',len(table),'Love operations in',site.name)
if __name__=='__main__':
    port=int(sys.argv[2])
    if not 0<port<65536:raise ValueError('Expected a loopback port')
    assemble(Path(sys.argv[1]),'http://127.0.0.1:'+str(port))
