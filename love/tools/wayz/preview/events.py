"""Install Love controller adapters in Agent Wayz pages without touching upstream files."""
def replace(text, a, b):
    if text.count(a) != 1:
        raise ValueError('Unexpected Wayz source at ' + a[:60])
    return text.replace(a,b,1)

def cut(text, start, stop, body):
    i=text.index(start)
    j=text.index(stop,i+len(start))
    return text[:i]+body+text[j:]

def journal(s):
    s=cut(s,"      if (e.n <= this.last)","      this.last = e.n;", """      const action=LoveDrive.interaction.record(this,e),kind=action&255;
      if(!kind)continue;
      if(action&256)this.connected=true;
      if(action&512)backfill=true;
""")
    for old,new in [
        ("o.op==='layer'||o.op==='layer_move'","action&1024"),
        ("e.kind === 'landmark' && e.asset","action&4096"),
        ("o.yes === 0 && o.op !== 'yes'","action&2048"),
        ("o.op === 'said' && o.part?.[0] > 1 && this.messages.length","kind===1"),
        ("} else if (o.op === 'said') {","} else if (kind===2) {"),
        ("his = e.by === 'you' && !o.direct","his = !!(action&8192)"),
        ("if (i && his) this.halts","if (action&16384) this.halts"),
        ("['drive', 'step', 'wait', 'arrive', 'block', 'back'].includes(o.op)","kind===3"),
        ("['ask', 'answer', 'yes', 'no', 'upgrade'].includes(o.op)","kind===9"),
        ("o.op === 'map' && o.replay","action&524288"),
        ("if (o.op === 'drop') { this.sign","if(action&163840)LoveDrive.interaction.assigned(this,this.ops.at(-1));\n        if (action&32768) { this.sign"),
        ("o.no && ['place', 'change'].includes(o.op)","action&65536"),
        ("(o.op === 'place' || o.op === 'area' || o.op === 'way')","(action&262144)"),
        ("      this.graphs.clear();","      LoveDrive.interaction.reordered(this);\n      this.graphs.clear();")
    ]:
        s=replace(s,old,new)
    for op,kind in [('crew',4),('state',5),('wake',6),('told',7),('gear',8),('calm',10),('note',11)]:
        s=replace(s,"else if (o.op === '"+op+"')","else if (kind==="+str(kind)+")")
    s=replace(s,"    let words = false, backfill = false;", "    LoveDrive.interaction.reset(this);\n    let words = false, backfill = false;")
    s=cut(s,'  gearOf(name, t)', '  now() {', "  gearOf(name,t){return LoveDrive.interaction.gear(this,name,t)}\n")
    s=cut(s,'  mood(name, t)', '  place(', """  mood(name,t){return LoveDrive.interaction.stateAt(this,name,t)}
  closed(name,t){return LoveDrive.interaction.stateAt(this,name,t,1)?.t??-1e9}
  stood(name,from,to){return LoveDrive.interaction.paused(this,name,from,to)}

""")
    s=cut(s,'  people(t, pulse) {','  meters(t) {',"""  people(t,pulse){return LoveDrive.interaction.people(this,t,pulse)}
  rests(name,t){return LoveDrive.interaction.rests(this,name,t)}
  agent(name,t,pulse){return LoveDrive.interaction.agent(this,name,t,pulse)}

""")
    s=cut(s,'  signs(id, t) {','  /* The person said no',"  signs(id,t){return LoveDrive.interaction.signs(this.asks.get(id),t)}\n")
    s=cut(s,'  driver(id, t) {','  /* what a step says',"  driver(id,t){return LoveDrive.interaction.driver(this,id,t)}\n")
    return s

def motion(s):
    s=cut(s,'  let queued=', '  const fingersOnMap=', """  const io=LoveDrive.interaction;
  let travel=null;
""")
    s=cut(s,'  const stop=', '  let full=',"""  const stop=()=>{io.gesture(0);travel=null};
  const point=()=>({x:io.row()[4],y:io.row()[5]});
  const engaged=()=>{const s=io.row();return !!(fingersOnMap.size||travel||s[8]||s[0]||s[1]||s[2])};
""")
    s=cut(s,'  function push(', '  function fly(', """  function input(op,flags,x,y,a,b,c,d,immersive=true){
    travel=null;manual(immersive);
    io.gesture(op,flags,x,y,a,b,c,d);
    app.touched=performance.now();
  }
  function push(log,px,py,mx=0,my=0,immersive=true){
    input(1,0,px,py,log,mx,my,0,immersive);
  }
  function applyMotion(S){
    const s=io.row();
    apply(S,s[14],s[4],s[5],s[15],s[16]);
  }
  function tick(S){
    if(!engaged())return;
    const mode=io.tick(S.dt,travel,reduced.matches,fingersOnMap.size);
    if(mode===3){
      const fn=travel.fn,s=io.row();
      if(s[17])travel=null;
      fn(s[14],S);
    }else if(mode===2)applyMotion(S);
    S.gliding=true;
  }
""")
    s=cut(s,'    const unit=e.deltaMode','  },{passive:false,capture:true});',"""    const pin=e.deltaY<0&&!e.ctrlKey&&e.target.closest?.('.geo-name')?geography.anchor(e.target):null;
    const flags=(e.deltaMode&3)|(e.ctrlKey?4:0)|(pin?8:0);
    input(2,flags,e.clientX,e.clientY,e.deltaX,e.deltaY,pin?.sx??e.clientX,pin?.sy??e.clientY);
""")
    s=cut(s,'    stop();swallow=false;', '    fingersOnMap.set(e.pointerId',"""    travel=null;
    io.gesture(5,fingersOnMap.size,e.clientX,e.clientY,0,0,0,0,performance.now());
""")
    s=cut(s,'    const t=performance.now(),dt=',"  addEventListener('pointerdown',down,true);","""    const t=performance.now(),count=fingersOnMap.size;
    const op=io.gesture(10,count,e.clientX,e.clientY);
    if(!op)return;
    e.stopImmediatePropagation();
    if(op===2){
      try{(active()?document.querySelector('.geo-scene'):canvas).setPointerCapture(e.pointerId);}catch{}
    }
    const other=count===2?[...fingersOnMap].find(([k])=>k!==e.pointerId)[1]:null;
    io.gesture(6,count,e.clientX,e.clientY,p[0],p[1],other?.[0],other?.[1],t);
    manual();document.body.classList.add('map-dragging');
    applyMotion(app.last);
    fingersOnMap.set(e.pointerId,[e.clientX,e.clientY]);
  }
  function up(e){
    if(!fingersOnMap.delete(e.pointerId))return;
    const flags=(fingersOnMap.size?1:0)|(reduced.matches?2:0)|(e.type==='pointerup'?0:4);
    if(io.gesture(7,flags,0,0,0,0,0,0,performance.now())){
      e.stopImmediatePropagation();fingers.delete(e.pointerId);held=null;
      if(!fingersOnMap.size){document.body.classList.remove('map-dragging');canvas.classList.remove('drag')}
    }
  }
""")
    for old,new in [
        ('dragging=false;velocity=null;','io.gesture(8);'),
        ('if(swallow&&e.detail&&surface(e)){e.preventDefault();e.stopImmediatePropagation();swallow=false;}','if(e.detail&&surface(e)&&io.gesture(9,1)){e.preventDefault();e.stopImmediatePropagation();}'),
        ('push(Math.log(2)*(e.shiftKey?-1:1),e.clientX,e.clientY);','input(4,Number(e.shiftKey),e.clientX,e.clientY);'),
        ('const k=e.key,d=115;', 'const command=io.keys[e.key];if(!command)return false;'),
        ('approaching:()=>zooming,dragging:()=>dragging,', 'approaching:()=>!!io.row()[3],dragging:()=>!!io.row()[9],')
    ]:
        s=replace(s,old,new)
    return cut(s,"    if(['+','=','-'].includes(k))",'    e.preventDefault();e.stopImmediatePropagation();return true;',"""    input(3,command,cx,cy);
""")

def timeline_data(s):
    s=cut(s,'  function floorIndex(', '  function view(', '  const scale=LoveDrive.interaction.scale;\n')
    return cut(s,'  function windowAt(', '  const steps =','  const windowAt=LoveDrive.interaction.windowAt;\n')

def timeline(s):
    s=cut(s,'    if(skip){','  play.onclick=',"""    const io=LoveDrive.interaction;
    const decision=io.advance(t,axis,v,loop,skip);
    if(decision===3)jump(v.a);
    else if(decision===4)toEnd();
    else{
      app.t=io.row()[18];
      if(decision===2)windowAt(app.t,.08,v.span);
    }
  }
""")
    s=replace(s,"if(g.kind==='tap' && Math.hypot(dx,dy)>4) g.kind=Math.abs(dy)>Math.abs(dx) && lanes.scrollHeight>lanes.clientHeight?'scroll':'scrub';","if(g.kind==='tap')g.kind=['tap','scroll','scrub'][LoveDrive.interaction.drag(dx,dy,+(lanes.scrollHeight>lanes.clientHeight))];")
    return cut(s,"    if(ev.target.lane && lanes.scrollHeight", "  },{passive:false});", """    const io=LoveDrive.interaction,decision=io.wheel(ev,lanes.scrollHeight>lanes.clientHeight,width,v);
    if(!decision){hideTip();return}
    ev.preventDefault();hideTip();
    const amount=io.row()[18];
    if(decision===1){pause();windowAt(axis.time(amount),0,v.span)}
    else zoom(amount,fraction(ev.clientX));
""")


def timeline_model(s):
    s=timeline_data(s)
    s=cut(s,'  function category(op)', '  function example(s)', """  const lanesByCode=['','layer','drive','step','wait','arrive','block','tool','reply','landmark','chapter','change','request','decision','state','plan'];
  const spanKinds=['','drive','wait','block'];
""")
    s=replace(s,'progress = [], open = new Map(), titles','progress = [], titles')
    s=replace(s,'    const placed = new Set(), reached = new Set(), started = new Map();',"""    const dataView=LoveDrive.interaction.tracks(data,base),references=[],toolPoints=[];""")
    s=cut(s,'    let t = 0;\n    for (const item of data)', '      const title = o.title',"""    for(let index=0;index<data.length;index++){
      const p=8*index,item=data[index],o=item.o,op=item.kind||o.op,kind=lanesByCode[dataView[p]],id=o.id||'';
      if(!kind){
        events.at(-1).text+=(o.gap||'')+(o.text||'');
        continue;
      }
      const t=dataView[p+1],flags=dataView[p+4];
      const who=item.commit?'':(flags&8?o.name:o.who)||item.by||'';
      if(id&&o.title&&(flags&4))titles.set(id,o.title);
""")
    s=replace(s,"if (who && ['state','crew'].includes(op))", "if (who && (flags&2))")
    return cut(s,"      if(item.commit && ['arrive','note'].includes(op))","    if(story.routes){","""      if(flags&16)add(row('git','Git history','plan',9),e);
      if(flags&1)progress.push({t,scope:dataView[p+2],done:dataView[p+3]});
      if(flags&128){
        const a=dataView[p+5];
        e.cycle={a,b:t,d:t-a};
      }
      if(who&&(flags&2)&&!(flags&8))add(agent(who),e);
      if(flags&32){
        const prior=references[dataView[p+6]-1];
        prior.b=t;e.before=prior;
      }
      if(flags&64){
        const span={a:t,b:null,kind:spanKinds[dataView[p+7]],who,id,title,e};
        references[index]=span;intervals.push(span);route.spans.push(span);
        if(who)agent(who).spans.push(span);
        e.span=span;
      }
      if((flags&256)&&who&&who!=='you')toolPoints.push(e);
    }
    for(const e of toolPoints)add(agent(e.who),e);
""")

def app_controls(s):
    s=cut(s,'function under(x, y) {','let held = null;',"""function under(x,y){return LoveDrive.interaction.under(app.last,x,y)}
""")
    s=cut(s,'    if (fingers.size === 2) {','    fingers.set(e.pointerId',"""    LoveDrive.interaction.moveCanvas(e,was,fingers,held,cam,app,canvas);
""")
    s=cut(s,'function whoUnder(x, y)',"canvas.addEventListener('wheel'", """function whoUnder(x,y){return LoveDrive.interaction.whoUnder(app.last,x,y)}
canvas.onpointerup=canvas.onpointercancel=e=>{
  fingers.delete(e.pointerId);canvas.classList.remove('drag');
  const up=LoveDrive.interaction.up;
  if(!up(held&&e.type==='pointerup'?1:0,held?.moved))return;
  const bird=app.story.board&&guideUnder(e.clientX,e.clientY),who=whoUnder(e.clientX,e.clientY);
  switch(up(1|(bird?2:0)|(who?4:0),held.moved)){
    case 1:visit(bird);break;
    case 2:meet(who.name,who.run);break;
    case 3:pick(under(e.clientX,e.clientY));break;
  }
};
""")
    return cut(s,"  if(app.story?.routes)return;\n  if (e.target.closest('textarea", "/* ── live:", """  const blocked=app.story?.routes||e.target.closest('textarea, input, select, [contenteditable=true]')||$('dialog[open]');
  const action=LoveDrive.interaction.shortcut(e,blocked?1:(e.target.matches('button')?2:0),0);
  switch(action){
    case 1:e.preventDefault();$('#play').click();break;
    case 2:case 3:case 4:setWorld(WORLDS[action-2].id);break;
    case 5:openIndex();break;
    case 6:openIndex(false);shut();break;
    case 7:$('#center').click();break;
  }
});

""")

def paint_tracks(s):
    s=cut(s, '    const spans=r.spans.filter(', '      const yy=3+(s.row%bands)*bh', """    const {out,bands,bh,y,bar,clusters,traces}=LoveDrive.interaction.lane(r,axis,v,width,w,h);
    for(let i=0;i<r.spans.length;i++){
      const p=4+i*4;
      if(out[p+2]<0)continue;
      const s=r.spans[i],a=out[p],b=out[p+1],len=Math.max(1,b-a);
      s.row=out[p+2];
""")
    s=replace(s,'tracks.length<=bands','out[0]<=bands')
    s=cut(s, '    // Aggregate by projected pixel,', '      const count=points.length, ink=',"""    for(const {x,e,points} of clusters){
""")
    return cut(s,'    const [c,w,h]=surface(canvas), prior=data.progress', '  function drawTrend()', """    const [c,w,h]=surface(canvas);
    const points=LoveDrive.interaction.progress(data.progress,axis,v,w,h);
    for(let k=1;k<=2;k++){
      const co=k===1?shade.plan:shade.arrive;
      let prev=points[k];c.beginPath();c.moveTo(0,prev);
      for(let i=3;i<points.length;i+=3){
        const x=points[i];c.lineTo(x,prev);prev=points[i+k];c.lineTo(x,prev);
      }
      c.lineTo(w,prev);c.strokeStyle=co;c.lineWidth=2;c.stroke();c.lineTo(w,h);c.lineTo(0,h);c.fillStyle=co+'1a';c.fill();
    }
  }

""")

def tape_controls(s):
    s=paint_tracks(timeline(s))
    s=cut(s,'    const isHere=chosen', '    if(e) seek(e.t,e);',"""    const e=LoveDrive.interaction.neighbor(list,app.t,chosen,dir);
""")
    s=replace(s,'return r.hits.findLast(h=>x>=h.a && x<=h.b && y>=h.y && y<=h.y+h.h);','return LoveDrive.interaction.cell(r.hits,x,y);')
    return cut(s,"    if(key==='Escape'){", "    ev.preventDefault();ev.stopImmediatePropagation();","""    const flags=(ev.target.closest('button')?2:0)|(popup?16:0)|(!detail.hidden?32:0)|(tabs?64:0);
    switch(LoveDrive.interaction.shortcut(ev,flags,1)){
      case 1:play.click();break;
      case 8:step(-1);break;
      case 9:step(1);break;
      case 10:seek(0);break;
      case 11:toEnd();break;
      case 12:openPanel('events');break;
      case 13:dismiss();break;
      case 14:closeDetail();break;
      case 15:openPanel('');break;
      case 16:zoom(.5);break;
      case 17:zoom(2);break;
      case 18:fitAll();break;
      default:return;
    }
""")


def runtime(s):
    s=app_controls(s)
    s=cut(s,'function jump(t) {','function setPlaying(v)',"""function jump(t) {
  const {at,earlier}=LoveDrive.interaction.jumpTime(t,app.story);
  app.t=at;
  if(app.story.board){app.pinned=false;app.pos.clear();app.flyers.clear();flock.n=null;flock.out.clear();speed()}
  app.flown.clear();
  for(let i=0;i<app.story.ops.length;i++)if(earlier[i])app.flown.add(app.story.ops[i]);
  app.scrolled=0;
}
""")
    s=cut(s,"  const b = $('#speed'), live", "  b.ariaLabel = b.title", """  const b=$('#speed'),live=LoveDrive.interaction.transport(7,app,app.story);
  b.classList.toggle('now',live===2);
  b.textContent=['End','Go live','Live'][live];
""")
    s=cut(s,'  const b_ = app.story.board && app.pinned, calm =','  if (app.live?.busy && app.live.t0)', """  const io=LoveDrive.interaction;
  switch(io.frameGate(app,at,before,window.wayzHome?.active())){
    case 0:return;
    case 1:before=at;wayzHome.tick(app.last);return;
  }
  const dt=io.frameDt(at-before);before=at;app.now+=dt;
""")
    s=cut(s,"    const s = app.story, paused = app.tracking === 'Paused';", '    if (s.chapters[0])',"""    const s=app.story;
    if(io.frameClock(app,s))setPlaying(false);
""")
    return s

def transport(s):
    s=tape_controls(s)
    s=cut(s,'  function viewport(){','    v=DriveTime.view(axis,',"""  const command=(n,e)=>LoveDrive.interaction.transport(n,app,story,axis,v,loop,e);
  function viewport(){
    if(range)range=LoveDrive.interaction.viewport(range[0],range[1],axis.end);
""")
    s=replace(s,'if (axis.project(b)-axis.project(a)<.035)','if (LoveDrive.interaction.narrow(axis.project(a),axis.project(b)))')
    s=replace(s,'if(pinned() && v.b<axis.end-.001) pause();','if(command(6))pause();')
    s=cut(s,'    if(app.t<v.a || app.t>v.b) windowAt','  function replayRange(', """    const mode=command(5,e);
    if(mode&1)windowAt(app.t,.48,v.span);
    if(mode&2)waypointLayers.open(e.layer,true);
    else if(mode&4)inspect(e);
  }
""")
    s=replace(s,'if(!pinned()||story.ended||story.routes)return seek(e.t,e);','if(!command(4))return seek(e.t,e);')
    s=cut(s,'  function toEnd(){','  function step(dir)',"""  function toEnd(){
    const mode=command(3);
    if(mode&1)fitAll();
    seek(axis.end);
    if(mode&2){app.pinned=true;setPlaying(!!(mode&4));speed()}
    loop=false;
  }
""")
    s=cut(s,'  play.onclick=()=>{','    chosen=null;closeDetail();dirty=true;setPlaying(true);',"""  play.onclick=()=>{
    switch(command(1)){
      case 0:return;
      case 1:return pause();
      case 3:seek(v.a);break;
    }
""")
    s=replace(s,"loop=!loop;if(loop && (pinned() || app.t<v.a || app.t>=v.b))seek(v.a);","const mode=command(2);loop=!!mode;if(mode===3)seek(v.a);")
    return s


def tape_input(s):
    s=transport(s)
    s=cut(s,"    dock.style.setProperty('--dt-depth',", "    const isBig=", """    dock.style.setProperty('--dt-depth',LoveDrive.interaction.tapeResize(next,mobile(),innerHeight,customHeight)+'px');
""")
    s=cut(s,'    const bins=new Array(Math.ceil(w/3))', '    const a=v.left/axis.total*w',"""    const bins=LoveDrive.interaction.tapeDensity(data.times,axis,w,h);
    bins.forEach((high,i)=>{if(high)rect(c,i*3,h-2-high,2.2,high,1,palette.soft+'90');});
""")
    s=cut(s,'  function pinch(){', '  tape.onpointerleave=',"""  function gestureInput(command,e,g,x){
    const u=(command===1&&e.target===overview||command===2&&g?.kind==='over')?fraction(e.clientX,overview):0;
    return LoveDrive.interaction.tapeInput(command,e,g,fingers,axis,v,ruler,overview,lanes,x,u,range,pinned(),chosen);
  }
  tape.onpointerdown=ev=>{
    if(!axis||ev.button!==0||!ev.target.matches('canvas'))return;
    hideTip();ev.preventDefault();
    const x=ev.clientX,y=ev.clientY;
    fingers.set(ev.pointerId,x);tape.setPointerCapture(ev.pointerId);
    const [action,a,b,c]=gestureInput(1,ev,null,0);
    switch(action){
      case 3:gesture={kind:'pinch',start:b,t:v.t(a),span:v.span};pause();return;
      case 4:gesture={kind:'over',edge:['pan','left','right'][b],v,x,y,u:a,offset:c};pause();return;
      default:gesture={kind:action===2?'brush':'tap',hit:hit(ev),x,y,start:fraction(x),top:lanes.scrollTop,v};
    }
  };
  tape.onpointermove=ev=>{
    if(!gesture||!fingers.has(ev.pointerId))return hover(ev);
    fingers.set(ev.pointerId,ev.clientX);
    const g=gesture,x=fraction(ev.clientX),[action,a,b,c]=gestureInput(2,ev,g,x);
    switch(action){
      case 7:windowAt(g.t,a,b);break;
      case 8:setRange(axis.time(a),g.v.b);break;
      case 9:setRange(g.v.a,axis.time(a));break;
      case 10:windowAt(axis.time(a),b,c);break;
      case 11:{
        const brush=$('#dt-brush');brush.hidden=false;brush.style.left=a+'%';brush.style.width=b+'%';
        tip.textContent=duration(Math.abs(g.v.t(x)-g.v.t(g.start)),true);tip.hidden=false;
        place(tip,ev.clientX,ev.clientY);break;
      }
      case 12:g.kind='scroll';lanes.scrollTop=a;break;
      case 13:g.kind='scrub';seek(g.v.t(x));break;
    }
  };
  tape.onpointerup=tape.onpointercancel=ev=>{
    if(!fingers.delete(ev.pointerId))return;
    const g=gesture;
    if(!fingers.size)gesture=null;
    $('#dt-brush').hidden=true;hideTip();
    if(!g)return;
    const x=fraction(ev.clientX),[action,a,b]=gestureInput(3,ev,g,x);
    switch(action){
      case 14:preview(a<0?g.hit.e:g.hit.points[a]);break;
      case 15:preview(g.hit.e);break;
      case 16:seek(g.v.t(x));inspect(g.hit.e);break;
      case 17:seek(g.v.t(x));break;
      case 18:pause();setRange(g.v.t(a),g.v.t(b));break;
      case 19:windowAt(axis.time(a),.5,g.v.span);break;
      case 20:seek(axis.time(a));break;
    }
  };
""")
    s=replace(s,'customHeight=clamp(h+y-e.clientY,30,Math.max(50,innerHeight-185))','customHeight=LoveDrive.interaction.tapeResize(size,false,innerHeight,h+y-e.clientY,1)')
    s=cut(s,"  $('#dt-expand').onclick=", "  addEventListener('keydown',ev=>{","""  $('#dt-expand').onclick=()=>{const next=LoveDrive.interaction.tapeExpand(size,2);openPanel('');sizeDock(next)};
  $('#dt-more').onclick=()=>{const next=LoveDrive.interaction.tapeExpand(size,3);openPanel('');sizeDock(next)};
""")
    return s


def stop_input(s):
    s=cut(s,'function standing(s) {','/* ── choosing',"""function standing(s){
  if(picks.read?.s===s&&picks.read.n===s.last)return picks.read.m;
  const m=LoveDrive.interaction.stand(s);
  picks.read={s,n:s.last,m};return m;
}
function groups(s){
  return LoveDrive.interaction.groupStops(s,standing(s),s.graph(1e12),Date.now()/1000,picks.lying[s.id],UNTOUCHED);
}

""")
    s=replace(s,'const i = picks.list.indexOf(id); if (i < 0) picks.list.push(id); else picks.list.splice(i, 1);','LoveDrive.interaction.select(picks.list,[id],true);')
    s=replace(s,'for (const id of ids) if (!picks.list.includes(id)) picks.list.push(id);','LoveDrive.interaction.select(picks.list,ids);')
    s=cut(s,'const mineNow = e =>', '/* place -> its number',"""const mineNow=e=>LoveDrive.interaction.stopGesture(1,picks,e,app,board_()&&able('stops'));
canvas.addEventListener('pointerdown',e=>{
  const action=mineNow(e);if(!action)return;
  e.stopImmediatePropagation();e.preventDefault();canvas.setPointerCapture(e.pointerId);
  picks.touch.set(e.pointerId,[e.clientX,e.clientY]);hold();
  if(action===2){picks.box=null;picks.down=null;return}
  const [wx,wy]=app.last.cam.world(e.clientX,e.clientY,app.last.view);
  picks.down={id:under(e.clientX,e.clientY),x:e.clientX,y:e.clientY,wx,wy,pointer:e.pointerId};
},true);
canvas.addEventListener('pointermove',e=>{
  const action=LoveDrive.interaction.stopGesture(2,picks,e,app);
  if(!action)return;
  if(action===3){app.hover=under(e.clientX,e.clientY);return}
  picks.touch.set(e.pointerId,[e.clientX,e.clientY]);
},true);
for(const kind of ['pointerup','pointercancel'])canvas.addEventListener(kind,e=>{
  const action=LoveDrive.interaction.stopGesture(kind==='pointercancel'?4:3,picks,e,app);
  if(!action)return;
  e.stopImmediatePropagation();picks.touch.delete(e.pointerId);
  const d=picks.down,b=picks.box;picks.down=picks.box=null;
  if(action===9){
    const got=inside(b);LoveDrive.interaction.select(picks.list,got);
    picks.says=got.length?'':'No waypoint is in that box.';return bar();
  }
  if(action===8)toggle(d.id||under(e.clientX,e.clientY));
},true);
const inside=b=>LoveDrive.interaction.boxStops(app.last,b);
addEventListener('keydown',e=>{
  if(e.key==='Escape'&&LoveDrive.interaction.choice($('#sheet').open,picks.on,picks.list.length))choosing(false);
});

""")
    s=cut(s,'  if (picks.fit) {', '  const gone = picks.list.filter',"""  if(picks.fit){
    const target=LoveDrive.interaction.stopFit(picks.fit,S.cam,app.now);
    if(!target)picks.fit=null;else S.cam.toward(target,S.view,.035);
  }
""")
    s=cut(s,'room = roomAt(S, id), wide =','    for (const [color, w]',"""room=roomAt(S,id);
    const [rx,ry,r,bx,by]=LoveDrive.interaction.stopRing(x,y,room,k,n);
""")
    s=replace(s,'const r = n > 9 ? 12 : 11, bx = x + rx * .74, by = y - ry * .74; ','')
    s=cut(s,"off = life.state === 'arrived'",", has = picks.rows.find", "off=!LoveDrive.interaction.eligible(p,life,sign)")
    return s


def report_input(s):
    s=timeline_model(s)
    return cut(s,'  function union(spans) {','  return {scale, view, windowAt, ticks, model, report};','  const report=LoveDrive.interaction.review;\n')


def map_input(s):
    s=live_input(s)
    s=cut(s,'  for (const [id, to] of S.L.spots)', '  S.places = [...g.places.values()];',"""  const drops=LoveDrive.interaction.waypointMotion(app,story,t,dt,S.L.spots);
""")
    s=cut(s,"  const wide = innerWidth > 760, left = wide ?", "  if(story.board&&!story.routes&&window.wayzNav)", """  const wide=innerWidth>760;
  const wordsRect=$('#words').getBoundingClientRect(),signRect=wide&&!$('#sign').hidden?$('#sign').getBoundingClientRect():null;
  const flags=(signRect?1:0)|(!wide&&story.board&&window.director&&!document.body.classList.contains('av-unfold')?2:0)|
    (story.again&&t>=story.again.s?4:0)|(!$('#card').hidden?8:0)|(!$('#index').hidden?16:0)|
    (!$('#pace').hidden?32:0)|(!$('#paces').hidden?64:0);
  S.view=LoveDrive.interaction.mapView(flags,innerWidth,wordsRect,signRect,$('#time').getBoundingClientRect().top);
""")
    s=cut(s, ", pad = { streets: [110, 84, 130, 96]", "    S.full=b;", """;
    const b=LoveDrive.interaction.mapBounds(S,pts,!seen.length);
""")
    s=cut(s,'      const [W, H] = [S.view.w / Math.min(.98, whole * 1.75)', '    } else S.cam.toward(b, S.view, dt * (story.live ?', """      S.cam.toward(LoveDrive.interaction.focus(S,b,whole,busy,3),S.view,dt*.55);
""")
    s=replace(s,'const READABLE = .6, ROOM = { left: 120, right: 130, top: 150, bottom: 74 };','const READABLE=.6;')
    s=cut(s,"      const point = S.at(focus.id), k = clamp(S.view.w / 1150", "    }\n  }\n  const pts = [];", """      return LoveDrive.interaction.focus(S,b,whole,[S.at(focus.id)],1);
""")
    return cut(s,"  if (!pts.length) return null; const xs = pts.map(p => p.x)", "/* every road there is now", """  return LoveDrive.interaction.focus(S,b,whole,pts,2);
}

""")


def playback_input(s):
    s=tape_input(s)
    s=cut(s,'    const rateValue=+rate.value;', '    if(decision===3)', """    const io=LoveDrive.interaction;
    const decision=io.playback(axis,v,app.t,+rate.value,dt,loop,skip);
""")
    s=cut(s,'    if(!lastEnd || s.end<lastEnd', '    if(rebuilt)buildRows();',"""    const io=LoveDrive.interaction;
    const resizeClock=io.tapeResizeClock(s.end,lastEnd,range,pinned());
    if(resizeClock){
      const end=io.row()[18];
      if(resizeClock===2)range=[io.row()[19],end];
      axis=DriveTime.scale(data.times,end,mode,+weight.value/100);lastEnd=end;viewport();
    }
""")
    s=cut(s,'    const t=Math.min(s.end,S.t), x=v.x(t);', "    cursor.setAttribute('aria-valuemax'", """    const state=io.tapeCursor(axis,v,s,app,S.t),t=io.row()[18];
    cursor.style.left=io.row()[19]+'%';cursor.classList.toggle('outside',!!(state&1));
""")
    s=replace(s,'back.hidden=!(s.board&&!s.ended&&!app.pinned);','back.hidden=!(state&2);')
    s=cut(s,'    const atEnd=story.ended && pinned();',"    play.title=play.ariaLabel", """    if(state&4){app.pinned=false;setPlaying(false);speed()}
    if(state&8)play.ariaLabel='Replay';
""")
    s=replace(s,'const visibleEvents=()=>data.events.filter(e=>e.rows.some(id=>solo?id===solo:!hidden.has(id)));','const visibleEvents=()=>LoveDrive.interaction.tapeEvents(data.events,solo,hidden);')
    s=cut(s,'    listItems=visibleEvents().filter(', '    if(reset)listCount=60;',"""    listItems=LoveDrive.interaction.tapeEvents(data.events,solo,hidden,tabs==='saved',bookmarks,kind,q);
""")
    return cut(s,'    if(name && !tabs &&', "  for(const b of $('#dt-tabs').querySelectorAll('[data-panel]')) b.onclick=", """    const mode=LoveDrive.interaction.tapePanel(name,tabs,size,priorSize);
    if(mode&1){priorSize=size;sizeDock('large')}
    if(mode&2){sizeDock(priorSize);priorSize=''}
    tabs=name;panel.hidden=!(mode&4);dismiss();closeDetail();dirty=true;reportKey='';
    for(const b of $('#dt-tabs').querySelectorAll('[data-panel]'))pressed(b,b.dataset.panel===tabs);
    pressed($('#dt-review'),!!(mode&8));pressed($('#dt-search'),!!(mode&16));
    $('#dt-report').hidden=!(mode&8);
    $('#dt-find').hidden=results.hidden=!!(mode&8);
    if(mode&32)updateList();
    if(mode&64)find.focus({preventScroll:true});
  }
""")


def shared_input(s):
    s=cut(s,"    const start=routes.map(r=>r.ordered.find(", "  function camera(action)", """    const [a,b]=LoveDrive.interaction.routeReplay(routes,app.story);
    driveTimeline.replayRange(a,b);camera('overview');
  }
""")
    s=cut(s,"  function snapshot(r,at){", "  const reduced=matchMedia(", """  const snapshot=LoveDrive.interaction.routeSnapshot;

""")
    s=cut(s,'  function sample(r,at){', '    const line=app.pinned&&r.caption', """  const sample=LoveDrive.interaction.routeSample;
  function position(r,at,dt,S){
    const {points,actors}=sample(r,at),n=points.length;
    const {done,current}=LoveDrive.interaction.routePosition(r,at,dt,S,flyers,app.playing,reduced.matches,points,actors);
""")
    s=cut(s,'        const xs=group.map(p=>p.x),ys=group.map(p=>p.y);', '      }\n    }\n    S.gliding=cam.toward',"""        bounds=LoveDrive.interaction.cameraLens(view,group,4);
""")
    return cut(s,'  function hit(e){','  // mapMotion owns gestures',"""  function hit(e){return LoveDrive.interaction.routeHit(hits,e)}
""")


def plan_input(s):
    return cut(s,"    const rows=[];","  return {rank,next,bounds,frame,tiers,dwell};","""    return LoveDrive.interaction.cameraRank(S,cfg,agent,requests,crew,recent,tiers);
  }
  const next=LoveDrive.interaction.cameraNext;
  function bounds(S,id,lens='street'){
    const point=S.at(id);
    return point?LoveDrive.interaction.cameraLens(S.view,[point],lens==='detail'?1:lens==='wide'?2:0):S.full;
  }
  function frame(S,points){return LoveDrive.interaction.cameraLens(S.view,points,3)}
""")


def history_input(s):
    s=cut(s,'  function scaled(from, to, busy, fold) {','  const piece =',"""  const historyIO=LoveDrive.interaction;
  const scaled=historyIO.historyScale;
""")
    s=cut(s,'  function reach(a, k) {','  function show_(a, b)',"""  function reach(a,k){historyIO.historyRange(V,width(),EDGE_,U(V.from),end(),a,k)}
  function zoom(f,x=width()-EDGE_){
    historyIO.historyRange(V,width(),EDGE_,U(V.from),end(),x,f,true);
    glide(null);closerLook();
  }
""")
    s=cut(s,'  function gliding(at) {', '  /* ── from the server', """  function gliding(at){
    if(!way)return;
    const [action,a,k]=historyIO.historyGlide(way,at,width());
    reach(a,k);
    if(action===2){reach(way.a,way.k);way=null;closerLook()}
  }

""")
    s=cut(s,'  function under(x, y) { let best = null;', '  function build() {',"""  function under(x,y){return historyIO.historyHit(V,x,y,TOP,box.rows.scrollTop)}
""")
    s=cut(s,'      if (fingers.has(e.pointerId) && held)', '      const what = under(e.offsetX, e.offsetY)',"""      if(fingers.has(e.pointerId)&&held){
        const was=fingers.get(e.pointerId);
        fingers.set(e.pointerId,e.offsetX);
        const twin=fingers.size===2;
        const other=twin?[...fingers].find(([id])=>id!==e.pointerId)[1]:0;
        const [action,a,b,moved]=historyIO.historyInput(V,1,+twin,0,twin?e.offsetX:e.clientX-held.x,twin?other:e.clientY-held.y,twin?was:held.moved,held.a,held.top);
        held.moved=moved;
        if(action===1)zoom(a,b);
        if(action===2){way=null;cv.classList.add('drag');reach(a,V.k);$$.rows.scrollTop=b;closerLook()}
        return;
      }
""")
    s=replace(s,"if (held && held.moved <= 4 && e.type === 'pointerup')","if (historyIO.historyInput(V,5,+(!!held&&e.type==='pointerup'),0,held?.moved)[0])")
    s=cut(s, "    $$.rows.addEventListener('wheel', e => {", "    new ResizeObserver(() => { if (V?.k)", """    $$.rows.addEventListener('wheel',e=>{
      const r=cv.getBoundingClientRect(),x=e.clientX-r.left,y=e.clientY-r.top;
      const flags=(e.ctrlKey?1:0)|(e.metaKey?2:0)|(y<TOP?4:0)|($$.rows.scrollHeight<=$$.rows.clientHeight+2?8:0);
      way=null;
      const [action,a,b]=historyIO.historyInput(V,2,flags,width(),e.deltaX,e.deltaY,x);
      if(!action)return;
      e.preventDefault();
      if(action===1)zoom(a,b);
      else{reach(a,V.k);closerLook()}
    },{passive:false});
    const ov=$$.over;let grip=null;
    ov.onpointerdown=e=>{
      ov.setPointerCapture(e.pointerId);
      const [mode,anchor]=historyIO.historyInput(V,3,0,width(),e.offsetX,V.over.a,V.over.k);
      grip={mode,anchor};ov.onpointermove(e);
    };
    ov.onpointermove=e=>{
      if(!grip)return;
      way=null;
      const [,a,k]=historyIO.historyInput(V,4,grip.mode,width(),e.offsetX,V.over.a,V.over.k,grip.anchor);
      reach(a,k);closerLook();
    };
    ov.onpointerup=ov.onpointercancel=()=>{grip=null};
    $$.sheet.addEventListener('keydown',e=>{
      if(e.key!=='Escape')e.stopPropagation();
      const field=e.target.matches('input,select'),n=field?V.hits?.length||0:V.rows.length;
      const i=field?(V.hits?.indexOf(V.hit)??-1):V.rows.findIndex(r=>r.id===V.pick?.row);
      const flags=(V.mode==='project'?0:1)|(field?64:0)|(e.target===$$.find?32:0);
      const action=historyIO.navigate(8,e,flags,i,n);
      if(!action)return;
      if(action>=21){V.hit=V.hits[action-21];near(V.hit.t);return}
      e.preventDefault();way=null;
      switch(action){
        case 8:case 9:reach(historyIO.historyInput(V,6,action,width())[1],V.k);break;
        case 16:zoom(1.5,width()/2);break;
        case 17:zoom(1/1.5,width()/2);break;
        case 7:last_(0);break;
        case 12:$$.find.focus();break;
        case 19:case 20:choose({kind:'session',row:V.rows[i+(action===19?-1:1)].id});break;
      }
      closerLook();
      const r=V.rows.find(r=>r.id===V.pick?.row);
      if(r&&action>=18)$$.rows.scrollTo({top:r.y-TOP-40});
    });
""")
    return cut(s,"  addEventListener('keydown', e => { if (V && e.key === 'Escape')", "  addEventListener('click', e => { const b =", """  addEventListener('keydown',e=>{
    if(!V)return;
    const flags=(box.list.hidden?0:32)|(e.target===box.find&&box.find.value?64:0)|(V.pick?128:0);
    const action=historyIO.navigate(9,e,flags);
    if(!action)return;
    e.preventDefault();e.stopPropagation();
    switch(action){
      case 1:box.list.hidden=true;break;
      case 2:box.find.value='';seek();break;
      case 3:choose(null);break;
      case 4:close();break;
    }
  },true);
""")


def map_keys(s):
    s=motion(s)
    s=cut(s, "    if(app.story?.routes){app.last.cam.free=true;return;}", "  function apply(S,scale", """    const flags=(app.story?.routes?1:0)|(immersive?2:0)|(panels?4:0)|(full?8:0)|
      (window.wayzNav?.enabled()&&!$('#card').hidden?16:0)|(active()?32:0);
    const effects=io.manual(1,flags,0,0);
    if(effects&1){app.last.cam.free=true;return}
    app.goto='';director.explore(prefix());
    if(effects&2)setFull(true);
    if(effects&4)shut();
    if(effects&8)app.last.cam.free=true;
  }
""")
    s=replace(s,'if(scale>1&&c.k>=3.2&&!S.story.routes)','if(io.manual(3,S.story.routes?1:0,scale,c.k))')
    s=cut(s,'    if(e.ctrlKey||e.altKey||e.metaKey||!ready())return false;', '    const v=app.last.view,cx=',"""    const command=io.navigate(5,e,ready()?0:1);
    if(!command)return false;
""")
    return s

def viewer_keys(s):
    s=map_input(s)
    s=replace(s,'Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016))', 'LoveDrive.interaction.manual(4,e.ctrlKey?1:0,e.deltaY,0)')
    s=cut(s,"$('#center').onclick = () => { if (app.goto)", "addEventListener('keydown', e => {", """$('#center').onclick=()=>{
  const mode=LoveDrive.interaction.manual(2,(app.goto?1:0)|(app.last.cam.free?2:0),0,0);
  if(mode===1)app.goto='';
  if(mode!==3)app.last.cam.free=false;else app.follow=!app.follow;
  $('#center').title=app.follow?'Following the drivers':'The whole map';
};
""")
    return replace(s,"e.key === 'Enter' && !e.shiftKey && !e.isComposing","LoveDrive.interaction.navigate(7,e,e.isComposing?1:0)")

def director_keys(s):
    s=cut(s,'    if(app.story?.routes){sharedRoutes.camera(action);return;}', '    window.mapMotion?.setFull(false);\n    const id=picked()',"""    const control=LoveDrive.interaction.cameraAction(app,action,hold,manual),mode=control&15;
    if(mode===10){sharedRoutes.camera(action);return}
    if(!mode)return;
    const S=app.last;
    window.wayzNav?.panel('');
    if(mode===6)return panel();
    if(control&16)driveTimeline.toEnd();
    window.mapMotion?.stop();
    if(mode===7){
      hold=!(control&32);
      if(control&64)explore('free');
      if(!hold){prefs.mode=prefs.mode==='manual'?'smart':prefs.mode;save();go('auto')}
      return;
    }
    if(mode===5){
      popup.hidden=true;explore('places');window.geography?.open('drives',S,true);return;
    }
""")
    s=replace(s,"app.follow=action!=='overview';returning=0;", "app.follow=mode!==2;returning=0;")
    for word,n in [('auto',1),('detail',4),('center',8)]:
        s=replace(s,"if(action==='"+word+"')","if(mode==="+str(n)+")")
    s=cut(s,'  function timeout(){','  function north(S)',"""  function timeout(){return LoveDrive.interaction.cameraIdle(app,hold,prefs,manual,story,rows,cfg)}
""")
    s=cut(s,'    const x=bounds.x+bounds.w/2,y=bounds.y+bounds.h/2;', '    S.gliding=cam.toward(bounds',"""    const retreat=LoveDrive.interaction.crossing(cam,bounds,S.view.w,motion.matches);
    if(retreat){bounds=retreat;approach=.85}
""")
    return cut(s,"    if(window.wayzHome?.active()||!app.story.board||e.target.closest('input", "  });\n\n  function panel(", """    const blocked=window.wayzHome?.active()||!app.story.board||e.target.closest('input,textarea,select,[contenteditable=true]')||$('dialog[open]');
    const action=LoveDrive.interaction.navigate(1,e,(blocked?1:0)|(popup.hidden?0:32));
    if(action===6)popup.hidden=true;
    else if(action)go(LoveDrive.interaction.cameraNames[action]);
""")

def route_keys(s):
    return cut(s,"    if(!enabled()||wayzHome.active()||e.key!=='Escape'", "    e.preventDefault();e.stopImmediatePropagation();", """    const blocked=!enabled()||wayzHome.active()||$('dialog[open]');
    const action=LoveDrive.interaction.navigate(2,e,(blocked?1:0)|(opened?32:0)|(card.hidden?0:64));
    if(action===1){panel('');route.focus()}
    else if(action===2)shut();
    else return;
""")

def label_keys(s):
    return cut(s,"    if(e.key==='Escape'){e.preventDefault();", "    select(next);buttons.get(next).focus();", """    const at=options.findIndex(o=>o[0]===mode);
    const action=LoveDrive.interaction.navigate(3,e,panel.contains(e.target)?0:1,at,options.length);
    if(!action)return;
    e.preventDefault();e.stopPropagation();
    if(action===1){close();return}
    const next=options[action-2][0];
""")

def menu_keys(s):
    return cut(s,"    const all = rows(), i = all.indexOf(document.activeElement);", "  });\n  document.addEventListener('pointerdown'", """    const all=rows(),at=all.indexOf(document.activeElement);
    const action=LoveDrive.interaction.navigate(4,e,0,at,all.length);
    if(action>1){e.preventDefault();all[action-2]?.focus()}
    if(action===1){open(false);knob.focus()}
    e.stopPropagation();
""")

def geography_keys(s):
    return cut(s,"    if(e.key==='Escape')up();","  },true);\n  addEventListener('resize'", """    // Escape closes one level before checking the editor and key owner.
    const io=LoveDrive.interaction;
    if(io.navigate(6,e,64)&1)up();
    const flags=e.target.matches('input,select,textarea')?64:(editing()?32:0);
    const action=io.navigate(6,e,flags|(e.key==='A'?128:0));
    if((action&2)&&mapMotion.key(e))return;
    if(action&4)director.go('auto');
""")


def live_input(s):
    s=runtime(s)
    s=cut(s,'const QUIET = new Set(', 'if (window.LIVE) {','')
    s=cut(s,'      if(d.version&&parent!==window){', "  addEventListener('DOMContentLoaded', listen);", """      const io=LoveDrive.interaction;
      for(const effect of io.delivery(app,d,parent!==window)){
        switch(effect){
          case 1:try{parent.wayzVersion?.(window,d.version)}catch{}break;
          case 2:{
            const s=app.boards.get(d.map)||app.boards.set(d.map,new Live(d.map)).get(d.map);
            const update=io.ingest(app,d,s,s.take(d.events));
            if(update&1)app.news=performance.now();
            if(update&2){
              const held=app.pick;begin(s,app.t,true);app.pick=held;
              if(update&4)$('#talk').scrollTo({top:1e6,behavior:'smooth'});
            }
            if(update&8)s.graphs.clear();
            if(update&16)listMaps();
            break;
          }
          case 3:app.tracking=d.tracking;app.projectUrl=d.project||'';break;
          case 4:setPlaying(true);break;
          case 5:speed();break;
          case 6:refreshActivity();break;
          case 7:{
            const w=app.waiting;
            const status=io.planning(app,d,!!w&&$('#words').classList.contains('asked'));
            app.pulse=d.now;app.planning=d.planning;
            if(status&1)app.news=performance.now();
            if(status&14){
              $('#status').textContent=status&2?d.planning[w]:status&4?'Say more, and this map changes.':'';
              app.waiting='';app.marked='';
            }
            break;
          }
          case 8:window.hearVoice?.(d.voice);break;
          case 9:takeBlocks(d);break;
          case 10:takeParts(d);break;
          case 11:takePace(d);break;
          case 12:hearLaunch(d.launch);break;
          case 13:picks.lying=d.lying;break;
          case 14:
            document.body.classList.add('following');
            $('#say').placeholder='Add a change. The agent gets it';
            $('#send').textContent='Add to map';break;
          case 15:hearServer(d);break;
          case 16:app.opened=true;listMaps();app.first?.();break;
        }
      }
    };
    from.onerror=()=>{
      app.streamOffline=true;
      if(from.readyState===2){from.close();setTimeout(listen,LoveDrive.interaction.reconnect(++lost))}
    };
  };
""")
    return s

def card_input(s):
    s=replace(s,"const by = (a, b) => a.t - b.t, gates = [], asks = [], needs =", "const gates=[],asks=[],needs=")
    s=replace(s,"return [...needs.sort(by), ...gates.sort(by), ...asks.sort(by)];","return LoveDrive.interaction.questions([...needs,...gates,...asks]);")
    s=cut(s,"function pick(id, n) {","function placing(S)", """function pick(id,n){
  const card=$('#card'),action=LoveDrive.interaction.cardMove(app,1,id,n);
  if(action&2)openIndex(false);
  app.hot.clear();card.hidden=!(action&4);
  if(!(action&8))return;
  const p=app.story.graph(app.t).places.get(id);
  if(!p)return pick('');
  for(const k of action&64?[n]:[...p.said,...p.meant])app.hot.add(k);
  if(action&16)placing(app.last);
  card.scrollTop=0;app.touched=performance.now();
  app.spans.get(n||p.said[0]||p.meant[0])?.scrollIntoView({block:'center',behavior:'smooth'});
}
""")
    s=replace(s,"[...plan].filter(([o, r]) => o !== id && r.s < me.e - .01 && r.e > me.s + .01).map(([o]) => o)","LoveDrive.interaction.beside(plan,id,me)")
    s=cut(s,"function meet(name, part = '')","function activityRows(work)", """function meet(name,part=''){
  const action=LoveDrive.interaction.cardMove(app,2,name,part);
  app.hot.clear();
  if(action&2)openIndex(false);
  $('#card').hidden=!(action&4);$('#card').scrollTop=0;app.touched=performance.now();
  if(action&16)meeting(app.last);
  if(action&32)$('#card [data-part="run'+CSS.escape(part)+'"]')?.scrollIntoView({block:'start'});
}
""")
    s=cut(s,"function visit(id)","function visiting(S)", """function visit(id){
  const action=LoveDrive.interaction.cardMove(app,3,id);
  app.hot.clear();
  if(action&2)openIndex(false);
  $('#card').hidden=!(action&4);$('#card').scrollTop=0;app.touched=performance.now();
  if(action&16)visiting(app.last);
}
""")
    s=replace(s,"if (app.pick) placing(S); else if (app.who) meeting(S); else if (app.guide) visiting(S); if (S.story.board) asking(S);", """const action=LoveDrive.interaction.cardAction(app,S);
  switch(action&3){case 1:placing(S);break;case 2:meeting(S);break;case 3:visiting(S);break}
  if(action&8)asking(S);""")
    return s


def patch(assets,page):
    result=dict(assets)
    for name,proc in [('live.js',journal),('map-motion.js',map_keys),('timeline-data.js',report_input),('timeline.js',playback_input),('app.js',viewer_keys),('shared-routes.js',shared_input),('camera-plan.js',plan_input),('history.js',history_input),('director.js',director_keys),('navigation.js',route_keys),('menu.js',menu_keys),('label-views.js',label_keys),('geography.js',geography_keys),('cards.js',card_input),('pick.js',stop_input)]:
        key='/'+name
        source=assets[key].decode() if key in assets else (page/name).read_text()
        result[key]=proc(source).encode()
    return result
