"""Local Love engine experiment for one already followed Agent Wayz drive."""
import re,os,json
from pathlib import Path
HERE=Path(__file__).resolve().parent
WAY=Path(os.getenv('WAYZ_DIR',Path.home()/'Creations/agentwayz')).resolve()
PAGE=WAY/'agentwayz/page'
def swap(text,start,end,body):
    i=text.index(start);j=text.index(end,i+len(start))
    return text[:i]+body+text[j:]
def source_table():
    table={}
    for file in sorted((HERE/'drive').glob('*.blood')):
        s=file.read_text()
        for m in re.finditer(r'@export\("([a-z0-9_]+)"\)',s):
            pos=m.start()
            end=s.find('\n}',pos)
            table[m[1]]={'file':file.name,'line':1+s[:pos].count('\n'),'code':s[pos:end+2]}
    return table

def sources():
    import events,drawing
    js=(HERE/'love.js').read_text()
    pieces='\n'.join((HERE/name).read_text() for name in ['schedule.js','drawing.js','events.js','caption.js'])
    js=js.replace(' return {log,routes',pieces+'\n return {caption,draw,interaction,log,schedule,routes')
    observer=(HERE/'runtime.js').read_text()+'\n'+(HERE/'observer.js').read_text().replace('__TRACE_SOURCE__','parent.loveSources')
    js=js.replace(' const core=new WebAssembly.Instance(parent.loveModule,{}).exports',observer+'\n const core=observeLove(new WebAssembly.Instance(parent.loveModule,{}).exports)')
    js+=';\n'+(HERE/'probe.js').read_text().replace('__ATLAS__',studio)
    story=(PAGE/'story.js').read_text()
    story=swap(story,'  for (const p of g.places.values()) p.needs =','  return g;','  LoveDrive.routes(g)\n')
    story=swap(story,'  count(t) {','  graph(t) {','  count(t) { return LoveDrive.seek(this.ops,t); }\n')
    story=swap(story,'function schedule(g, minutes,','/* ── the story', 'function schedule(g, minutes, opts){return LoveDrive.schedule(g,minutes,opts)}\n')
    live=(PAGE/'live.js').read_text()
    live=swap(live,'  latest(id, t) {','  over(id, t)', '  latest(id, t) {return LoveDrive.latest(this.trips.get(id),t)}\n')
    live=swap(live,'  halted(t) {','  /* how one of the crew','  halted(t) {return LoveDrive.halted(this.halts,t)}\n\n')
    live=swap(live,'  place(id, t) {','  /* where each of the crew','  place(id, t) {return LoveDrive.place(this,id,t)}\n\n')
    world=(PAGE/'world.js').read_text()
    start=world.index('class Camera {')
    world=world[:start]+(HERE/'camera.js').read_text()+world[world.index('\n}',start)+2:]
    live=swap(live,'), on = (b, x0, y0, x1, y1) =>','  if (leaning.size >',');\n  const best=LoveDrive.caption(all,read,vx,vy,wx,wy,x,low,w,h,size,was)\n')
    world=world.replace('function say(',(HERE/'layout.js').read_text()+'function say(')
    world=world.replace('const rows = width ? lines(c, text, width, most) : [String(text)]','const run=wayzLayout(c,text,width,most),rows=run.rows').replace('Math.max(...rows.map(r => c.measureText(r).width))','run.width')
    assets={'/world.js':world.encode(),'/story.js':("'use strict';\n"+js+'\n'+story).encode(),'/live.js':live.encode()}

    return events.patch(drawing.patch(assets,PAGE),PAGE)
