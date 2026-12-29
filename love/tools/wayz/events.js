// These adapters translate DOM input to Love and project decisions onto the
// existing accessible UI. No history or pointer state leaves this instance.
const interaction=(()=>{
 const wire=Object.create(null), keys=Object.assign(Object.create(null),{'+':1,'=':1,'-':2,ArrowLeft:3,ArrowRight:4,ArrowUp:5,ArrowDown:6})
 'unknown layer layer_move said drive step wait arrive block back crew state wake told gear ask answer yes no upgrade calm note drop place change area way map void tool reply landmark chapter take message page delegated'.split(' ').forEach((s,i)=>wire[s]=i)
 const memory=core.blood_alloc(192,16), motion=memory, temp=motion+144, answer=temp+16
 let u, columns=0, width=0, activeScale=null
 const operators=new WeakMap()
 Object.assign(log,{gestures:0,records:0,timelines:0})
 function row(){
  if(!u||u.buffer!==core.memory.buffer)u=new Float64Array(core.memory.buffer,motion,20)
  return u
 }
 function gesture(op,flags=0,x=0,y=0,a=0,b=0,c=0,d=0,t=0){
  log.gestures++
  return core.wayz_gesture(motion,18,op,flags,x,y,a,b,c,d,t)
 }
 function tick(dt,flight,reduced,fingers){
  const flags=Number(reduced)|(flight?2:0)|(fingers?4:0)
  return core.wayz_motion(motion,18,flags,dt,flight?(performance.now()-flight.at)/flight.ms:0)
 }
 function record(story,e){
  log.records++
  const o=e.o
  const flags=(e.restored||e.continuation?1:0)|(o.yes===0?2:0)|(e.kind==='landmark'&&e.asset?4:0)|
   (o.part?.[0]>1?8:0)|(story.messages.length?16:0)|(e.by==='you'&&!o.direct?32:0)|
   (o.no?64:0)|(o.who!=null?128:0)|(o.replay?256:0)
  return core.wayz_event(wire[o.op]||0,flags,e.n,story.last,e.t,story.events.at(-1)?.t??NaN)
 }
 function assignments(story){
  let index=operators.get(story)
  if(!index){index=new Map();operators.set(story,index)}
  return index
 }
 function assigned(story,item){
  const index=assignments(story)
  let list=index.get(item.o.id)
  if(!list)index.set(item.o.id,list=[])
  list.push(item)
 }
 function reordered(story){
  if(operators.has(story))for(const list of operators.get(story).values())list.sort((a,b)=>a.t-b.t)
 }
 function driver(story,id,t){
  const item=operators.get(story)?.get(id)?.findLast(r=>r.t<=t)
  const at=story.latest(id,t)
  if(!item)return at?.who||''
  const owner=core.wayz_assignee(at?.n??-Infinity,item.n,wire[item.o.op])
  return (owner===1?at?.who:owner===2?item.o.who:'')||''
 }
 let decisionArea=0,decisionLength=0
 function signs(list,t){
  if(!list?.length||list[0].t>t)return {question:null,answered:null,yes:0,no:'',upgrades:0,upgraded:null}
  const n=list.length
  if(n>decisionLength){
   if(decisionArea)core.blood_free(decisionArea,decisionLength)
   decisionLength=Math.max(n,decisionLength*2,128)
   decisionArea=core.blood_alloc(decisionLength,16)
  }
  const bytes=new Uint8Array(core.memory.buffer,decisionArea,n)
  let count=0
  while(count<n&&list[count].t<=t){bytes[count]=wire[list[count].op]||0;count++}
  core.wayz_decisions(decisionArea,count,answer,7)
  const r=new Uint32Array(core.memory.buffer,answer,7)
  return {question:list[r[0]-1]||null,answered:r[1]?{...list[r[1]-1],question:list[r[2]-1]||null}:null,
   yes:r[3]?list[r[3]-1].t||.01:0,no:r[4]?list[r[4]-1].text||'no':'',upgrades:r[5],upgraded:list[r[6]-1]||null}
 }
 // A scale is immutable once projected. Keep one growable Wasm work area
 // and restore older axes from JS if the user opens another history.
 function scale(times,finish,mode,spread=.45){
  const n=times.length+2,curved=mode==='parabolic'?2:0
  if(n>width){
   if(columns)core.blood_free(columns,width*24)
   width=Math.max(n,2*width,256)
   columns=core.blood_alloc(width*24,16)
  }
  log.timelines++
  const table=new Float64Array(core.memory.buffer,columns,n*3)
  table.set(times,1)
  const count=core.wayz_timescale(columns,n*3,finish,curved,spread)
  const end=table[count-1],total=table[n+count-1],gaps=[]
  for(let i=1;i<=table[2*n];i++){
   const j=table[2*n+i],a=table[j-1],b=table[j]
   gaps.push({a,b,d:b-a})
  }
  const saved=activeScale=table.slice(0,n*2)
  function restore(){
   if(saved!==activeScale){new Float64Array(core.memory.buffer,columns,n*2).set(saved);activeScale=saved}
  }
  function convert(t,flag){
   restore()
   return core.wayz_project_time(columns,n*3,count,curved|flag,t)
  }
  const axis={end,total,gaps,project:t=>convert(t,0),time:x=>convert(x,1)}
  axes.set(axis,{size:n*3,count,curved,restore})
  return axis
 }
 function windowAt(axis,anchor,fraction,width){
  core.wayz_time_window(temp,2,axis.project(anchor),fraction,width,axis.total)
  const s=row()
  return [axis.time(s[18]),axis.time(s[19])]
 }
 function advance(t,axis,v,loop,skip){
  const gap=skip&&axis.gaps.find(g=>g.a+.75<t&&t<g.b-.75)
  return core.wayz_replay(temp,1,(loop?1:0)|(skip?2:0),t,v.a,v.b,axis.end,gap?.a||0,gap?.b||0)
 }
 function wheel(ev,scrollable,width,v){
  const flags=(ev.target.lane&&scrollable?1:0)|(ev.shiftKey?2:0)|(ev.ctrlKey?4:0)|(ev.metaKey?8:0)
  return core.wayz_time_wheel(temp,1,flags,ev.deltaX,ev.deltaY,width,v.left,v.span)
 }
 // Build a single numeric index per live drive. We invalidate when new rows
 // arrive. Remaining strings and DOM-facing objects stay in the journal.
 const cue=core.blood_alloc(24,16),codesByName=new WeakMap()
 const labels={caption:'Codex · Live',status:'Live status',task:'Active task',title:'Live tool',action:'Recent activity',desktop:'Codex · On screen',codex:'Codex CLI · Live',claude:'Claude Code · Live',stream:'Harness · Live'}
 let block=0,capacity=0,current=null
 function reset(story){
  removedByStory.delete(story)
  codesByName.delete(story)
  if(current?.story===story)current=null
 }
 function index(story){
  if(current?.story===story)return current
  let data=codesByName.get(story)
  if(!data){
   const ids=[...story.trips.keys()],trips=[...story.trips.values()],rows=[],by=new Map()
   function lookup(name){
    let agent=by.get(name)
    if(!agent){agent={id:by.size,notes:[],name};by.set(name,agent)}
    return agent
   }
   for(const name of story.crew)lookup(name)
   for(const name of story.states.keys())lookup(name)
   for(const name of story.gears.keys())lookup(name)
   for(const r of story.notes)lookup(r.who).notes.push(r)
   for(const trip of trips){
    rows.push(trip.length)
    for(const r of trip)rows.push(r.t,lookup(r.who).id,wire[r.op]||0,r.text?1:0)
   }
   const end=rows.length,start=end+7*by.size
   rows.length=start
   for(const t of story.halts)rows.push(t)
   const statuses=rows.length
   for(const agent of by.values()){
    agent.pos=end+agent.id*7;agent.state=rows.length
    for(const r of story.states.get(agent.name)||[])rows.push(r.t,r.is==='works'?1:r.is==='gone'?2:0)
    agent.gear=rows.length
    for(const r of story.gears.get(agent.name)||[])rows.push(r.t,0)
    agent.note=rows.length
    for(const r of agent.notes)rows.push(r.t,(r.kind?1:0)|(r.text?2:0))
    agent.end=rows.length
   }
   data={story,ids,trips,by,end,start,statuses,array:new Float64Array(rows)}
   codesByName.set(story,data)
  }
  if(!block||capacity<data.array.length){
   if(block)core.blood_free(block,capacity*8)
   capacity=Math.max(capacity*2,256,data.array.length)
   block=core.blood_alloc(capacity*8,16)
  }
  new Float64Array(core.memory.buffer,block,data.array.length).set(data.array)
  data.t=NaN
  return current=data
 }
 function positions(data,t){
  if(data.t===t)return
  if(!core.wayz_crew(block,data.end,t,block+data.end*8,data.start-data.end))throw Error('Invalid crew history')
  data.t=t
 }
 function stateAt(story,name,t,closed=0){
  const a=index(story).by.get(name)
  if(!a||a.state===a.gear)return null
  const i=core.wayz_presence(block+a.state*8,a.gear-a.state,t,closed)
  return i?story.states.get(name)[i-1]:null
 }
 function gear(story,name,t){
  const a=index(story).by.get(name)
  if(!a||a.gear===a.note)return 'high'
  const i=core.wayz_presence(block+a.gear*8,a.note-a.gear,t,0)
  return i&&story.gears.get(name)[i-1].gear||'high'
 }
 function paused(story,name,start,end){
  const data=index(story),a=data.by.get(name)
  return core.wayz_paused(block+(a?a.state*8:0),a?a.gear-a.state:0,block+data.start*8,data.statuses-data.start,start,end)
 }
 function rests(story,name,t){
  const data=index(story),a=data.by.get(name)
  if(!a)return ''
  positions(data,t)
  const id=new Float64Array(core.memory.buffer,block+(a.pos+2)*8,1)[0]
  return id?data.ids[id-1]:''
 }
 function people(story,t,pulse){
  const data=index(story)
  positions(data,t)
  const now=Date.now()/1000
  return story.crew.map((name,i)=>{
   const a=data.by.get(name),live=pulse?.[name],m=stateAt(story,name,t)
   const flags=(pulse?1:0)|(story.ended==null?2:0)|(m&&m.is!=='works'?4:0)|(live?.text?8:0)|
     (live?.work?16:0)|(live?.source==='work'?32:0)|(live?.source==='action'?64:0)|(live?.source==='caption'?128:0)
   core.wayz_caption(block+a.note*8,a.end-a.note,block+a.pos*8,7,now,t,story.t0,live?.t,live?.until??(live?.t+120),live?.work?.since,flags,cue,6)
   const result=new Uint32Array(core.memory.buffer,cue,6),pos=new Float64Array(core.memory.buffer,block+a.pos*8,7)
   let place=data.ids[pos[0]-1]||'',rest=data.ids[pos[2]-1]||''
   const note=a.notes[result[0]-1],action=a.notes[result[1]-1]
   let text=pos[0]?data.trips[pos[0]-1][pos[1]-1].text:'',at=pos[3]
   if(note){text=note.text;at=note.t}
   if(result[3]){text=m.text||text;at=m.t}
   const fresh=!!result[2],kind=result[4],source=live&&fresh&&!result[3]&&kind?live.source||'activity':'',work=result[5]?live.work:null
   let label=''
   if(kind===1)label='Current step'
   else if(kind===2)label='Step · '+live.text
   else if(kind>=3){
    text=live.text;at=live.t-story.t0
    label=kind===4?'Codex · '+Math.floor((now-live.t)/60)+'m ago':labels[source]||'Activity'
   }
   // Access the graph only on note redirects. It may grow the Wasm memory.
   if(action?.target&&story.graph(t).places.has(action.target)&&!story.over(action.target,t))place=action.target
   return {name,place,text,at,fresh,source,label,work,tier:i%3,own:i%6,on:m?.on||[],gear:gear(story,name,t),is:m?.is||(source||story.about?.[name]?.session?'works':''),rests:rest}
  })
 }
 function agent(story,name,t,pulse){
  const g=story.graph(t),p=people(story,t,pulse).find(r=>r.name===name)
  const out={...p,about:story.about?.[name]?.does||'',since:story.mood(name,t)?.t,on:[],next:[],gates:[],held:[],refused:[],got:[],asks:[],stuck:[],
   calm:!!story.calm.get(name),wakes:story.wakes.get(name)?.length||0,notes:story.notes.filter(r=>r.who===name&&r.t<=t&&r.text).slice(-7).reverse()}
  for(const q of g.places.values()){
   const signs=story.signs(q.id,t),ask=signs.question
   if(ask&&(ask.by===name||q.who===name))out.asks.push(q)
   if((driver(story,q.id,t)||q.who)!==name)continue
   const op=wire[story.latest(q.id,t)?.op]||0
   const flags=(signs.no?1:0)|((op===0||op===9)&&q.needs.every(id=>story.over(id,t))?2:0)|(q.oneway&&!signs.yes?4:0)
   const bits=core.wayz_assignment(op,flags)
   if(bits&1)out.on.push(q)
   if(bits&2)out.next.push(q)
   if(bits&4)out.gates.push(q)
   if(bits&8)out.held.push(q)
   if(bits&16)out.got.push(q)
   if(bits&32)out.stuck.push(q)
   if(bits&64)out.refused.push(q)
  }
  return out
 }


 // Reuse a single Love allocation across dispatches. Views are transient and
 // rebuilt after memory growth. DOM objects never cross this boundary.
 let slab=0, words=0, stage, packedCells
 function workspace(size){
  packedCells=null
  if(words<size||!slab){
   if(slab)core.blood_free(slab,words*8)
   words=Math.max(size,2*words,256)
   slab=core.blood_alloc(words*8,16)
   stage=null
  }
  if(!stage||stage.buffer!==core.memory.buffer)stage=new Float64Array(core.memory.buffer,slab,words)
  return stage
 }
 function intern(map,value){
  const i=map.get(value)
  if(i!==undefined)return i
  const j=map.size
  map.set(value,j)
  return j
 }
 function tracks(data,base){
  const stops=new Map(), drivers=new Map(), n=data.length*8, out=workspace(13*data.length)
  for(let i=0;i<data.length;i++){
   const item=data[i],o=item.o,p=i*8
   out[p]=wire[item.kind||o.op]||0
   out[p+1]=item.t
   out[p+2]=intern(stops,o.id||'')
   out[p+3]=intern(drivers,item.commit?'':o.who||item.by||'')
   out[p+4]=(o.part?.[0]>1?1:0)|(item.commit?2:0)|(o.id?4:0)
  }
  if(!core.wayz_tracks(slab,n,slab+n*8,5*stops.size,base))throw Error('Invalid timeline buffer')
  return out
 }
 function under(S,x,y){
  if(!S)return ''
  const [wx,wy]=S.cam.world(x,y,S.view),list=S.marks,places=S.places
  const out=workspace(Math.max(list.length,places.length)*6)
  for(let i=0;i<list.length;i++){
   const m=list[i],k=i*6
   out[k]=m[0];out[k+1]=m[1];out[k+2]=m[3]
  }
  const mark=core.wayz_pick(slab,list.length*6,0,wx,wy,S.cam.k)
  if(mark)return list[mark-1][2]
  for(let i=0;i<places.length;i++){
   const a=S.at(places[i].id),k=i*6
   out[k]=a.x;out[k+1]=a.y;out[k+2]=S.birth(places[i].id)
  }
  const found=core.wayz_pick(slab,places.length*6,S.base==='nest'?2:1,wx,wy,S.cam.k)
  return found?places[found-1].id:''
 }
 function whoUnder(S,x,y){
  if(!S?.hits.length)return null
  const [wx,wy]=S.cam.world(x,y,S.view),list=S.hits,out=workspace(list.length*6)
  for(let i=0;i<list.length;i++){
   const h=list[i],box=h[4],k=i*6
   out[k]=h[0];out[k+1]=h[1];out[k+2]=h[3]
   out[k+5]=box?(box.small?2:1):0
   if(box){out[k+3]=box.w;out[k+4]=box.h}
  }
  const hit=core.wayz_pick(slab,list.length*6,3,wx,wy,S.cam.k)
  if(!hit)return null
  const h=list[hit-1]
  return {name:h[2],run:h[4]?.run||''}
 }
 // Each completed lane owns an immutable hit array until drawLane replaces
 // it. Preserve the last packed lane during pointer movement within a lane.
 function cell(list,x,y){
  if(packedCells!==list){
   const out=workspace(list.length*6)
   for(let i=0;i<list.length;i++){
    const h=list[i],k=i*6
    out[k]=h.a;out[k+1]=h.y;out[k+2]=h.b;out[k+3]=h.h
   }
   packedCells=list
  }
  return list[core.wayz_pick(slab,list.length*6,4,x,y,1)-1]
 }
 function moveCanvas(e,was,fingers,held,cam,app,canvas){
  const other=fingers.size===2?[...fingers].find(([id])=>id!==e.pointerId)[1]:null
  const out=workspace(4)
  const mode=core.wayz_canvas_move(slab,4,fingers.size,held.moved,e.clientX,e.clientY,was[0],was[1],other?.[0],other?.[1])
  held.moved=out[0]
  if(mode===2)cam.zoom(out[1],out[2],out[3],app.last.view)
  else if(mode===1){
   cam.x-=out[2]/cam.k;cam.y-=out[3]/cam.k;cam.free=true
   app.goto='';canvas.classList.add('drag')
  }
 }
 const keyCodes=Object.assign(Object.create(null),{' ':1,'1':2,'2':3,'3':4,i:5,Escape:6,'0':7,ArrowLeft:8,ArrowRight:9,Home:10,End:11,'/':12,'+':16,'=':16,'-':17,f:18,F:18})
 function shortcut(e,flags,timeline){
  return core.wayz_shortcut(keyCodes[e.key]||0,flags|(e.metaKey?4:0)|(e.ctrlKey?8:0)|(e.shiftKey?128:0),timeline)
 }
 function neighbor(list,t,chosen,dir){
  const out=workspace(list.length*2)
  for(let i=0;i<list.length;i++){
   out[i*2]=list[i].t;out[i*2+1]=list[i].i
  }
  return list[core.wayz_neighbor(slab,list.length*2,t,chosen?.t,chosen?.i,dir)-1]
 }

 const axes=new WeakMap()
 const laneIds=Object.create(null)
 'none layer drive step wait arrive block tool reply landmark chapter change request decision state plan agent'.split(' ').forEach((k,i)=>laneIds[k]=i)
 // Commands from drive/draw3_timeline.blood. Canvas, theme colors, glyph
 // paths, measured text and references to the actual event objects stay here.
 const tapeAlpha=['','36','55','9d','ef','cd','89','90','b5','19']
 let layerPath
 function paintTape(c,data,i,count,rect,palette,line,shade,r,clusters,traces,color,Path){
  if(!count)throw Error('Invalid Love timeline paint stream')
  const end=i+count-1,colors=[null,palette.grid,palette.ink,palette.bg,null,palette.soft,palette.key]
  const mark=id=>id<clusters.length?clusters[id]:traces[id-clusters.length]
  function ink(id){
   if(id===8)return color(r)
   if(id>=10)return shade[r.spans[id-10].kind]
   if(id<0){
    const idx=-1-id,s=shade[mark(idx).e.kind]
    return idx<clusters.length?s||color(r):s
   }
   return colors[id]
  }
  while(i<end)switch(data[i++]){
   case 1:line(c,data[i++],data[i++],data[i++],data[i++],palette.grid);break
   case 2:c.save();c.beginPath();c.rect(data[i++],data[i++],data[i++],data[i++]);c.clip();break
   case 3:c.restore();break
   case 4:{
    const x=data[i++],y=data[i++],w=data[i++],h=data[i++],radius=data[i++],style=ink(data[i++]),alpha=data[i++]
    rect(c,x,y,w,h,radius,alpha?style+tapeAlpha[alpha]:style);break
   }
   case 5:c.save();c.translate(data[i++],data[i++]);break
   case 6:c.rotate(data[i++]);break
   case 7:c.beginPath();c.arc(data[i++],data[i++],data[i++],0,Math.PI*2);break
   case 8:c.fillStyle=ink(data[i++]);c.fill();break
   case 9:c.strokeStyle=ink(data[i++]);c.lineWidth=data[i++];c.stroke();break
   case 10:{
    const style=ink(data[i++])
    c.lineWidth=data[i++];c.strokeStyle=style;c.lineJoin='round'
    c.stroke(layerPath||=new Path('M-5 -1 L0 -4 L5 -1 L0 2 Z M-5 2 L0 5 L5 2'));break
   }
   case 11:{
    let title=r.spans[data[i++]].title
    const x=data[i++],y=data[i++],width=data[i++],max=data[i++]
    if(c.measureText(title).width>width){
     title=title.slice(0,max)
     while(title&&c.measureText(title+'…').width>width)title=title.slice(0,-1)
     title+='…'
    }
    c.fillStyle=palette.ink;c.fillText(title,x,y);break
   }
   case 12:c.fillStyle=shade.landmark;c.font='bold 11px sans-serif';c.fillText('★',data[i++],data[i++]);break
   case 13:{
    const a=data[i++],b=data[i++],y=data[i++],h=data[i++],span=r.spans[data[i++]]
    span.row=data[i++];r.hits.push({a,b,y,h,e:span.e,span});break
   }
   case 14:{
    const a=data[i++],b=data[i++],y=data[i++],h=data[i++],{e,points}=mark(data[i++])
    r.hits.push({a,b,y,h,e,points});break
   }
   case 15:c.fillRect(data[i++],data[i++],data[i++],data[i++]);break
   case 16:c.fillStyle=ink(data[i++])+tapeAlpha[data[i++]];break
   case 17:line(c,data[i++],data[i++],data[i++],data[i++],palette.line);break
   case 18:{
    const label=r[data[i++]],x=data[i++],y=data[i++]
    c.fillStyle=palette.soft;c.textAlign=data[i++]?'center':'left';c.fillText(label,x,y);break
   }
   default:throw Error('Invalid timeline paint opcode '+data[i-1])
  }
 }
 function paintLane(c,r,axis,v,width,w,h,ticks,gaps,bookmarks,chosen,palette,shade,color,rect,line,Path){
  const {out,bar,clusters,traces}=lane(r,axis,v,width,w,h)
  const n=r.spans.length,m=clusters.length,k=traces.length,head=4+4*n,at=head+4*m+2*k+ticks.length+2*gaps.length
  // Reuse the lane projection in place. Only copy across high-water growth.
  let size=at+5*(ticks.length+1)+36*m+14*k
  for(let j=0;j<n;j++)if(out[6+4*j]>=0)size+=36
  for(const g of gaps)size+=6+5*(2+Math.ceil(Math.min(w+2*h,g.end-g.x+h)/7))
  let data=out
  if(size>words){
   const copy=out.slice(0,head)
   data=workspace(size);data.set(copy)
  }
  for(let j=0;j<n;j++)data[7+j*4]=laneIds[r.spans[j].kind]||0
  let i=head
  for(const g of clusters){
   data[i++]=g.x;data[i++]=laneIds[g.e.kind]||0;data[i++]=g.points.length
   data[i++]=(g.points.some(e=>bookmarks.has(e.n))?1:0)|(g.points.includes(chosen)?2:0)
  }
  for(const g of traces){data[i++]=g.x;data[i++]=g.points.length}
  for(const t of ticks)data[i++]=t.x
  for(const g of gaps){data[i++]=g.x;data[i++]=g.end}
  const flags=(bar?1:0)|(r.kind==='agent'?2:0)
  const count=core.wayz_timeline_paint(slab,at,slab+8*at,words-at,w,h,flags,n,m,k,ticks.length)
  paintTape(c,data,at,count,rect,palette,line,shade,r,clusters,traces,color,Path)
 }
 function paintOverview(c,times,axis,v,w,h,palette,rect){
  const n=times.length,bins=Math.ceil(w/3),at=n+bins
  const data=workspace(at+48+8*bins)
  tapeDensity(times,axis,w,h)
  const count=core.wayz_timeline_overview(slab+8*n,bins,slab+8*at,words-at,w,h,v.left,v.right,axis.total)
  paintTape(c,data,at,count,rect,palette)
 }

 function paintRuler(c,w,h,gaps,ticks,small,caption,stamp,palette,line){
  const n=gaps.length,m=ticks.length,k=small.length,at=n*7+m*2+k
  const data=workspace(at+n*5+m*10+k*5),labels=[]
  let i=0
  for(const g of gaps){
   const body=caption(g.d),short=g.d>=3600?(g.d/3600).toFixed(1)+'h':Math.floor(g.d/60)+'m'
   const full='//  '+body
   labels.push(full,short,'//')
   data[i++]=g.mid;data[i++]=g.end-g.x;data[i++]=g.d
   data[i++]=c.measureText(body).width;data[i++]=c.measureText(short).width
   data[i++]=c.measureText(full).width;data[i++]=c.measureText('//').width
  }
  for(const q of ticks){
   const val=stamp(q);labels.push(val)
   data[i++]=q.x;data[i++]=c.measureText(val).width
  }
  for(const q of small)data[i++]=q.x
  const count=core.wayz_timeline_ruler(slab,at,slab+8*at,words-at,n,m,w,h)
  paintTape(c,data,at,count,null,palette,line,null,labels)
 }

 function lane(r,axis,v,width,w,h){
  const table=axes.get(axis),spans=r.spans,points=r.points
  const off=4+spans.length*4,n=off+2*points.length,out=workspace(n)
  table.restore()
  for(let i=0;i<spans.length;i++){
   const p=4+i*4,s=spans[i]
   out[p]=s.a;out[p+1]=s.b??axis.end
  }
  for(let i=0;i<points.length;i++){
   const p=off+2*i,e=points[i]
   out[p]=e.t;out[p+1]=laneIds[e.kind]||0
  }
  const mode=core.wayz_lane(columns,table.size,table.count,table.curved,slab,n,spans.length,laneIds[r.kind]||0,v.a,v.b,v.left,v.span,width,w,h)
  if(!mode)throw Error('Invalid track viewport')
  const clusters=[],traces=[]
  let group,trace
  for(let i=0;i<points.length;i++){
   const p=off+2*i,e=points[i]
   switch(out[p+1]){
    case 1:clusters.push(group={x:out[p],e,points:[e]});break
    case 2:traces.push(trace={x:out[p],e,points:[e]});break
    case 3:group.points.push(e);break
    case 4:trace.points.push(e);break
    case 5:group.e=e;group.points.push(e);break
   }
  }
  return {out,bands:out[1],bh:out[2],y:out[3],bar:mode===2,clusters,traces}
 }
 function progress(data,axis,v,w,h){
  const table=axes.get(axis),n=(data.length+1)*3,out=workspace(n)
  table.restore()
  for(let i=0;i<data.length;i++){
   const p=3*(i+1),e=data[i]
   out[p]=e.t;out[p+1]=e.scope;out[p+2]=e.done
  }
  const used=core.wayz_track_progress(columns,table.size,table.count,table.curved,slab,n,v.a,v.b,v.left,v.span,w,h)
  return out.subarray(0,3*used)
 }
 function frameGate(app,at,before,home){
  const prev=app.last
  const flags=(prev?1:0)|(app.story.board&&app.pinned?2:0)|(prev?.moving||prev?.gliding?4:0)|
   (home&&prev&&app.story===prev.story?8:0)|(app.playing?16:0)|(app.live?.busy?32:0)|(prev?.hits?.length?64:0)
  const dt=at-before,idle=at-app.touched,news=at-(app.news||-1e9)
  const first=core.wayz_frame_gate(flags,dt,idle,news)
  return first!==3?first:core.wayz_frame_gate(flags|256|(prev?.people?.some(p=>p.is==='works')?128:0),dt,idle,news)
 }
 function frameClock(app,s){
  const paused=app.tracking==='Paused'
  const t=paused&&s.events.length?s.events.at(-1).t-s.t0:s.now()
  const flag=(app.pinned?1:0)|(paused?2:0)|(app.playing?4:0)
  const mode=core.wayz_frame_clock(temp,2,flag,app.t,t),r=row()
  s.end=r[18];app.t=r[19]
  return mode===2
 }
 function jumpTime(t,story){
  const ops=story.ops,out=workspace(ops.length)
  for(let i=0;i<ops.length;i++)out[i]=ops[i].t
  const at=core.wayz_jump(slab,ops.length,t,story.end)
  return {at,earlier:out}
 }
 function transport(cmd,app,story,axis,v,loop,e){
  const flags=(app.playing?1:0)|(app.story?.board&&app.pinned?2:0)|(story?.board?4:0)|
   (story?.ended?8:0)|(story?.routes?16:0)|(app.tracking==='Paused'?32:0)|
   (e?64:0)|(e?.layer?128:0)|(loop?256:0)|(axis?512:0)
  return core.wayz_transport(cmd,flags,app.t,v?.a,v?.b,axis?.end)
 }
 function viewport(a,b,end){
  if(!core.wayz_range(temp,2,1,a,b,end))return null
  const r=row()
  return [r[18],r[19]]
 }
 function narrow(a,b){return core.wayz_range(temp,2,2,a,b,0)}

 const tapeModes=['','tap','brush','pinch','over','scroll','scrub'],dockSizes=['normal','small','large','full','custom']
 function tapeInput(cmd,ev,g,fingers,axis,v,ruler,overview,lanes,x,overX,range,pinned,chosen){
  const multi=fingers.size>1,points=g?.hit?.points,view=g?.v||v
  const flags=(multi?1:0)|(ev.target===overview?2:0)|(ev.shiftKey?4:0)|
   (cmd===2&&g?.kind==='tap'&&lanes.scrollHeight>lanes.clientHeight?8:0)|
   (range?16:0)|(pinned?32:0)|(points?64:0)|(g?.hit?.span?128:0)|(ev.type==='pointercancel'?256:0)
  const out=workspace(21)
  out[0]=ev.clientX;out[1]=ev.clientY;out[2]=x;out[3]=overX;out[4]=axis.total
  if(ev.target===overview||g?.kind==='over')out[5]=overview.clientWidth
  if(multi){
   const [a,b]=fingers.values()
   out[6]=a;out[7]=b
   out[19]=ruler.getBoundingClientRect().left;out[20]=ruler.clientWidth
  }
  out[8]=g?.x;out[9]=g?.y;out[10]=g?.start;out[11]=g?.top;out[12]=g?.offset
  out[13]=view.left;out[14]=view.right;out[15]=g?.span??view.span
  out[16]=g?.u
  if(cmd===3&&points){out[17]=points.length;out[18]=points.indexOf(chosen)}
  const action=core.wayz_tape_input(slab,21,cmd,tapeModes.indexOf(g?.kind),g?.edge==='left'?1:g?.edge==='right'?2:0,flags)
  return [action,out[0],out[1],out[2]]
 }
 function tapeResize(size,mobile,h,value,grip=0){return core.wayz_dock(grip,dockSizes.indexOf(size),+mobile,h,value)}
 function tapeExpand(size,command){return dockSizes[core.wayz_dock(command,dockSizes.indexOf(size),0,0,0)]}
 function tapeDensity(times,axis,w,h){
  const axisInfo=axes.get(axis),m=times.length,bins=Math.ceil(w/3)
  const out=workspace(m+bins)
  out.set(times);axisInfo.restore()
  core.wayz_density(columns,axisInfo.size,axisInfo.count,axisInfo.curved,slab,m,slab+8*m,bins,axis.total,w,h)
  return out.subarray(m,m+bins)
 }

 const stopLabels=['open','driving','waiting','arrived','blocked']
 function stand(s){
  const ids=new Map(),events=s.events,n=events.length,off=3*n,out=workspace(8*n)
  for(let i=0;i<n;i++){
   const o=events[i].o,j=3*i
   out[j]=o.id?intern(ids,o.id):-1
   out[j+1]=wire[o.op]||0
   out[j+2]=(o.rest!=null?1:0)|(o.who?2:0)
  }
  if(!core.wayz_standing(slab,off,slab+off*8,5*ids.size))throw Error('Invalid stop history')
  const entries=new Map()
  for(const [id,i] of ids){
   const p=off+5*i,latest=events[out[p+1]-1],rest=out[p+2],who=out[p+3],on=out[p+4]
   const owner=events[Math.abs(who)-1]
   entries.set(id,{state:stopLabels[out[p]],at:latest.t,rest:rest?events[rest-1].o.rest:false,who:owner?owner.o.who||owner.by:'',on:on?events[on-1].o.on||[]:[]})
  }
  return entries
 }
 function eligible(p,q,sign,age=0,cutoff=0,source=0){
  const who=q?.who||p.who
  const flags=source|(sign.no?1:0)|(who==='you'||who==='user'?2:0)|(p.oneway?4:0)|(sign.yes?8:0)|(q?.rest?64:0)
  return core.wayz_stop_group(q?stopLabels.indexOf(q.state):0,flags,age,cutoff)
 }
 function groupStops(s,m,g,now,told,cutoff){
  const waits=[],quiet=[],lying=told&&new Set(told.flatMap(r=>r.ids))
  for(const p of g.places.values()){
   const q=m.get(p.id),sign=s.signs(p.id,1e12),source=lying?(lying.has(p.id)?48:16):0
   const decision=eligible(p,q,sign,now-(q?q.at:0),cutoff,source)
   if(decision&2)quiet.push(p.id)
   if((decision&1)||((decision&4)&&p.needs.some(d=>m.get(d)?.state!=='arrived'&&!s.signs(d,1e12).no)))waits.push(p.id)
  }
  return {waits,quiet}
 }
 function boxStops(S,b){
  const list=S.places,out=workspace(list.length*3)
  for(let i=0;i<list.length;i++){
   const p=list[i],a=S.at(p.id),k=i*3
   out[k]=a?.x;out[k+1]=a?.y;out[k+2]=+S.g.places.has(p.id)
  }
  const n=core.wayz_stop_box(slab,list.length*3,b.x0,b.y0,b.x1,b.y1),ids=[]
  for(let i=0;i<n;i++)ids.push(list[out[i]].id)
  return ids
 }
 function select(list,ids,toggle=false){
  if(toggle){
   const id=ids[0],idx=list.indexOf(id)
   if(core.wayz_stop_choice(idx,1)===2)list.splice(idx,1);else list.push(id)
  }else{
   const set=new Set(list)
   for(const id of ids)if(core.wayz_stop_choice(set.has(id)?0:-1,0)){list.push(id);set.add(id)}
  }
 }
 function stopFit(fit,cam,now){
  const pts=fit.at,n=4+pts.length*2,out=workspace(n)
  for(let i=0;i<pts.length;i++){out[4+2*i]=pts[i].x;out[5+2*i]=pts[i].y}
  if(!core.wayz_stop_fit(slab,n,cam.k,now,fit.until))return null
  return {x:out[0],y:out[1],w:out[2],h:out[3]}
 }
 function stopRing(x,y,room,k,n){
  const out=workspace(5)
  core.wayz_stop_ring(slab,5,x,y,room.rx,room.ry,k,n)
  return out
 }
 function stopGesture(command,picks,e,app,allow=false){
  const fingers=picks.touch,was=fingers.get(e.pointerId),d=picks.down
  const n=fingers.size,flags=command===1?
   (allow?1:0)|(picks.on?2:0)|(e.shiftKey||e.metaKey?4:0)|(e.pointerType==='mouse'&&e.button?8:0):
   (app.story?.routes?1:0)|(picks.on?2:0)|(was?4:0)|(d?8:0)|(picks.box?16:0)
  const count=command===1&&!was?n+1:n
  const other=command===2&&was&&n===2?[...fingers].find(([id])=>id!==e.pointerId)[1]:null
  const cam=app.last?.cam,out=workspace(5)
  const move=core.wayz_stop_input(slab,5,command,flags,count,cam?.k,e.clientX,e.clientY,was?.[0],was?.[1],other?.[0],other?.[1],d?.x,d?.y)
  if(command===2&&move)e.stopImmediatePropagation()
  if(move===5){
   cam.x-=out[0];cam.y-=out[1]
   cam.zoom(out[2],out[3],out[4],app.last.view)
  }else if(move===6){
   const [x,y]=cam.world(e.clientX,e.clientY,app.last.view)
   picks.box={x0:d.wx,y0:d.wy,x1:x,y1:y}
  }
  return move
 }
 function choice(open,active,selected){
  return core.wayz_stop_input(temp,0,5,(open?1:0)|(active?2:0)|(selected?4:0),0,1,0,0,0,0,0,0,0,0)
 }

 function review(m,a,b){
  const events=m.events,spans=m.intervals,agents=m.agents,n=events.length,k=spans.length,r=agents.length
  const routes=new Map(),names=new Map(),stops=new Map(),people=new Map()
  let actions=0
  for(let i=0;i<r;i++){
   const row=agents[i]
   names.set(row.label,i+1);routes.set(row.id,i+1)
   actions+=row.points.length
  }
  const intervals=17+5*n,items=intervals+5*k,summary=items+3*actions,cycles=summary+6*r+n
  const active=cycles+5*n+10*k,size=active+7*k+1,out=workspace(size)
  for(let i=0;i<n;i++){
   const e=events[i],p=17+5*i
   out[p]=e.t;out[p+1]=wire[e.op]||0;out[p+2]=intern(stops,e.id);out[p+3]=e.cycle?.d??-1
  }
  for(let i=0;i<k;i++){
   const s=spans[i],p=intervals+5*i
   out[p]=s.a;out[p+1]=s.b??b;out[p+2]=s.kind==='drive'?1:s.kind==='wait'||s.kind==='block'?2:3
   out[p+3]=s.who?1+intern(people,s.who):0
   out[p+4]=(s.route?routes.get(s.route):names.get(s.who))||0
  }
  let q=items
  for(let i=0;i<r;i++){
   for(const e of agents[i].points){
    out[q++]=e.t;out[q++]=+(e.kind==='arrive');out[q++]=i
   }
  }
  if(!core.wayz_review(slab,size,n,k,actions,r,a,b))throw Error('Invalid timeline review data')
  const points=[],waits=[],contributors=[],activity=[],timed=[]
  for(let i=0;i<n;i++)if(out[21+5*i])points.push(events[i])
  for(let i=0;i<k;i++){
   const p=intervals+i*5
   if(out[p+2]===2)waits.push({...spans[i],a:out[p],b:out[p+1]})
  }
  for(let i=0;i<r;i++){
   const p=summary+6*i
   if(out[p+5])contributors.push({row:agents[i],driving:out[p],arrivals:out[p+1],events:out[p+2],first:out[p+3]})
  }
  for(let i=0;i<out[14];i++){
   const p=active+3*i
   activity.push({a:out[p],b:out[p+1],count:out[p+2]})
  }
  for(let i=0;i<out[15];i++)timed.push(events[out[cycles+i]])
  return {points,end:m.progress.findLast(p=>p.t<=b)||{scope:0,done:0},longest:{a:out[7],b:out[8],d:out[9]},
    waits,held:out[10],peak:out[11],peakAt:out[12],parallel:out[13],contributors,activity,timed,median:timed.length?out[16]:null,
    arrivals:out[0],reopened:out[1],blocks:out[2],changes:out[3],calls:out[4],files:out[5],distinct:out[6]}
 }

 const removedByStory=new WeakMap()
 function waypointMotion(app,story,t,dt,spots){
  let drops=removedByStory.get(story)
  if(!drops||drops.ops!==story.ops||drops.n!==story.ops.length){
   drops={ops:story.ops,n:story.ops.length,rows:story.ops.filter(q=>q.o.op==='drop')}
   removedByStory.set(story,drops)
  }
  const removed=drops.rows,off=spots.size*8,n=off+removed.length,out=workspace(n)
  let p=0
  for(const [id,to] of spots){
   const at=app.pos.get(id)
   out[p]=at?.x;out[p+1]=at?.y;out[p+2]=at?.from??to.from
   out[p+3]=to.x;out[p+4]=to.y;out[p+5]=to.from
   out[p+6]=at?story.born(id):0;out[p+7]=at?1:0
   p+=8
  }
  for(let i=0;i<removed.length;i++)out[off+i]=removed[i].t
  core.wayz_waypoint_motion(slab,n,spots.size,dt,t)
  p=0
  for(const [id,to] of spots){
   if(!out[p+7])app.pos.set(id,{...to})
   else{
    const at=app.pos.get(id)
    at.x=out[p];at.y=out[p+1];at.flip=to.flip;at.from=to.from==null?undefined:out[p+2]
   }
   p+=8
  }
  const fading=new Map()
  for(let i=0;i<removed.length;i++)if(out[off+i]>0)fading.set(removed[i].o.id,out[off+i])
  return fading
 }
 function viewRect(r){return {x:r[0],y:r[1],w:r[2],h:r[3]}}
 function mapView(flags,width,words,sign,dock){
  const out=workspace(4)
  core.wayz_map_view(slab,4,flags,width,words.right,words.bottom,sign?.bottom,dock)
  return viewRect(out)
 }
 function writePairs(points){
  const out=workspace(4+2*points.length)
  for(let i=0;i<points.length;i++){
   out[4+2*i]=points[i].x;out[5+2*i]=points[i].y
  }
  return out
 }
 function mapBounds(S,pts,empty){
  const style=S.base==='streets'?1:S.base==='nest'?2:3
  const out=writePairs(pts)
  if(!core.wayz_map_bounds(slab,4+pts.length*2,style,(S.story.board?1:0)|(empty?2:0),S.L.left,S.L.right))return null
  return viewRect(out)
 }
 function focus(S,b,whole,pts,mode){
  if(!pts.length)return null
  const out=writePairs(pts)
  return core.wayz_focus(slab,4+pts.length*2,mode,whole,S.view.w,S.view.h,b.x,b.y,b.w,b.h)?viewRect(out):null
 }

 function playback(axis,v,t,rate,dt,loop,skip){
  const table=axes.get(axis)
  table.restore()
  return core.wayz_playback(columns,table.size,table.count,table.curved,temp,1,(loop?1:0)|(skip?2:0),t,rate||0,dt,v.span,v.a,v.b)
 }
 function tapeResizeClock(end,previous,range,pinned){
  return core.wayz_timeline_resize(temp,2,end,previous,range?.[0],range?.[1],range&&pinned?1:0)
 }
 function tapeCursor(axis,v,s,app,t){
  const table=axes.get(axis)
  table.restore()
  const mask=(s.board?1:0)|(s.ended?2:0)|(app.pinned?4:0)|(app.playing?8:0)
  return core.wayz_timeline_cursor(columns,table.size,table.count,table.curved,temp,2,mask,t,s.end,v.left,v.span)
 }
 function tapePanel(name,tabs,size,previous){
  const code=!name?0:name==='review'?1:name==='events'?2:name==='saved'?3:4
  return core.wayz_timeline_panel(code,(tabs?1:0)|(size==='normal'||size==='small'?2:0)|(previous?4:0))
 }
 function tapeEvents(events,solo,hidden,saved=false,bookmarks=null,kind='',query=''){
  const out=workspace(2*events.length)
  for(let i=0;i<events.length;i++){
   const e=events[i]
   out[2*i]=laneIds[e.kind]||0
   out[2*i+1]=(e.rows.some(id=>solo?id===solo:!hidden.has(id))?1:0)|(saved&&bookmarks.has(e.n)?2:0)
  }
  const n=core.wayz_timeline_filter(slab,events.length*2,kind?(laneIds[kind]||0xffffffff):0,+saved),matches=[]
  for(let i=0;i<n;i++){
   const e=events[out[i]]
   if(!query||[e.title,e.who,e.text,e.label,e.id].join(' ').toLocaleLowerCase().includes(query))matches.push(e)
  }
  return matches
 }

 const routeOps=['open','','','','drive','step','wait','arrive','block']
 function routeSnapshot(r,at,count){
  const rows=r.ordered||[],n=rows.length
  if(count===undefined){
   const stamps=workspace(n)
   for(let i=0;i<n;i++)stamps[i]=rows[i].t
   count=core.wayz_seek(slab,n,at)
  }
  if(!count)return {points:[],actors:[],stops:new Map()}
  const keys=new Map(),layers=new Map(),owners=new Map()
  for(let i=0;i<count;i++){
   const e=rows[i]
   intern(keys,e.id);intern(owners,e.actor||r.label)
   if(e.detail)intern(layers,e.detail)
  }
  const head=6*count,people=head+11*keys.size+2*layers.size,order=people+3*owners.size,size=order+5*keys.size
  const data=workspace(size)
  for(let i=0;i<count;i++){
   const e=rows[i],p=i*6
   data[p]=e.t;data[p+1]=wire[e.op]||0;data[p+2]=keys.get(e.id);data[p+3]=owners.get(e.actor||r.label)
   data[p+4]=e.detail?layers.get(e.detail)+1:0;data[p+5]=e.title?1:0
  }
  const used=core.wayz_route_snapshot(slab,size,count,keys.size,layers.size,owners.size)-1
  if(used<0)throw Error('Invalid route snapshot')
  const active=[],ordinal=[],stops=new Map(),points=[]
  for(const [id,i] of keys){
   const p=head+11*i,born=data[p],title=data[p+1],latest=data[p+2],visited=data[p+4]
   if(!born)continue
   const item={id:r.key+'/'+id,born:data[p+8],op:routeOps[data[p+5]],title:title?rows[title-1].title:'Waypoint'}
   if(latest){
    const e=rows[latest-1]
    item.at=e.t;item.text=e.text||'';item.actor=e.actor||r.label;item.since=data[p+3]
    if(visited)item.visited=rows[visited-1].t
   }
   if(data[p+7])item.layers=data[p+7]
   active[i]=item;ordinal[data[p+10]]=i
  }
  for(let i=0;i<used;i++){
   const key=rows[data[head+11*ordinal[i]]-1].id
   stops.set(key,active[ordinal[i]]);points.push(active[data[order+i]])
  }
  const actors=[]
  for(const [name,i] of owners){
   const p=people+3*i
   if(data[p+1])actors[data[p]-1]={name,p:active[data[p+1]-1]}
  }
  return {points,actors:actors.filter(Boolean),stops}
 }
 function routeSample(r,at){
  const rows=r.ordered||[],sample=r.sample
  if(sample&&sample.version===r.version&&(!sample.count||rows[sample.count-1]?.t<=at)&&
    (sample.count===rows.length||rows[sample.count]?.t>at))return sample
  const out=workspace(rows.length)
  for(let i=0;i<rows.length;i++)out[i]=rows[i].t
  const count=core.wayz_seek(slab,rows.length,at)
  return r.sample={...routeSnapshot(r,at,count),count,version:r.version}
 }
 function routeReplay(routes,story){
  const n=routes.length*2+2,out=workspace(n)
  routes.forEach((r,i)=>{
   out[2+2*i]=r.ordered.find(e=>e.op==='drive'||e.op==='step')?.t
   out[3+2*i]=r.ordered.findLast(e=>e.op==='drive'||e.op==='step'||e.op==='arrive')?.t
  })
  core.wayz_route_replay(slab,n,story.t0,story.events.at(-1).t)
  return [out[0],out[1]]
 }
 function routePosition(r,at,dt,S,flyers,playing,reduced,points,actors){
  const n=points.length,offset=4+3*n,size=offset+5*actors.length,out=workspace(size)
  const positions=new Map()
  for(let i=0;i<n;i++){
   const p=points[i]
   positions.set(p,i);out[4+3*i]=wire[p.op]||0;out[5+3*i]=p.at
  }
  for(let i=0;i<actors.length;i++){
   const {name,p}=actors[i],old=flyers.get(r.key+'|'+name),q=offset+5*i
   out[q]=positions.get(p);out[q+1]=p.since;out[q+2]=old?.k;out[q+3]=old?.t
  }
  core.wayz_route_position(slab,size,n,(playing?1:0)|(reduced?2:0),at,dt)
  const done=out[0],current=points[out[3]-1]
  r.progress=out[1];if(out[2])S.moving=true
  for(let i=0;i<n;i++){
   const p=points[i]
   p.k=out[6+i*3];Object.assign(p,r.road.point(p.k))
  }
  for(let i=0;i<actors.length;i++){
   const {name,p}=actors[i],key=r.key+'|'+name,k=out[offset+5*i+4],spot=r.road.point(k)
   flyers.set(key,{k,t:at})
   S.people.push({...spot,name,p,r,is:p.op==='drive'||p.op==='step'?'works':'rest'})
  }
  return {done,current}
 }
 function routeHit(hits,e){
  const out=workspace(6*hits.length)
  for(let i=0;i<hits.length;i++){
   const h=hits[i],p=6*i
   out[p]=h.x;out[p+1]=h.y;out[p+2]=h.agent?28:14;out[p+5]=0
  }
  return hits[core.wayz_pick(slab,hits.length*6,3,e.clientX,e.clientY,2)-1]||null
 }

 const shotReasons=['Planned','Needs you','Blocked','Waiting','Driving','Last active','New landmark','Reached','Ready','Earlier request','Session closed']
 function cameraRank(S,cfg,agent,requests,crew,recent,tiers){
  // Resolve graph lookups outside the Wasm work area. Life/approval queries
  // can allocate their own buffers and grow memory during a cold rebuild.
  const data=new Float64Array(S.places.length*10),rows=[],places=[]
  for(const p of S.places){
   if(!S.g.places.has(p.id))continue
   const id=p.id,life=S.life(id),hit=S.story.latest(id,S.t),who=hit?.who||p.who||'',person=crew.get(who),file=recent.get(id)
   const assigned=Object.hasOwn(cfg.ranks,id)?tiers.indexOf(cfg.ranks[id]):-1
   const j=rows.length*10
   data[j]=(person?.place===id&&person.is!=='gone'?1:0)|(hit?.op==='arrive'?2:0)|(requests.has(id)?4:0)|
     (life.state==='blocked'?8:0)|(life.waits?16:0)|(life.state==='driving'?32:0)|(file!=null?64:0)|
     (person?.is==='gone'?256:0)|(agent&&agent===who?512:0)|(hit?.t!=null?1024:0)|(p.incoming?0:2048)
   data[j+1]=hit?.t??-Infinity;data[j+2]=file??-1;data[j+3]=assigned
   places.push(p);rows.push({id,title:p.title,who,tier:0,reason:"",score:0,at:0,assigned,eligible:false})
  }
  const count=rows.length*10
  const run=()=>{
   const out=workspace(count)
   out.set(data.subarray(0,count))
   core.wayz_camera_rank(slab,count,S.t)
   data.set(out.subarray(0,count))
  }
  run()
  let ready=false
  for(let i=0;i<rows.length;i++){
   if(data[10*i+9]&&places[i].needs.every(id=>S.story.over(id,S.t))){data[10*i]|=128;ready=true}
  }
  if(ready)run()
  for(let i=0;i<rows.length;i++){
   const r=rows[i],j=i*10
   r.tier=data[j+4];r.reason=shotReasons[data[j+5]];r.score=data[j+6];r.at=data[j+7]
   r.eligible=data[j+8]?true:agent?false:agent
  }
  return rows.sort((a,b)=>b.score-a.score||b.at-a.at||a.id.localeCompare(b.id))
 }
 function cameraNext(rows,last,seen,now,pace=1){
  const n=rows.length,out=workspace(5*n)
  for(let i=0;i<n;i++){
   const r=rows[i],p=5*i
   out[p]=r.eligible?1:0;out[p+1]=r.tier;out[p+2]=seen.get(r.id)??(now-20);out[p+3]=r.score;out[p+4]=+(last?.id===r.id)
  }
  return rows[core.wayz_camera_next(slab,n*5,now,pace,last?.since,last?.top??-1)-1]||null
 }
 function cameraLens(view,points,mode){
  const out=writePairs(points)
  if(!core.wayz_camera_lens(slab,4+2*points.length,mode,view.w,view.h))return {x:Infinity,y:Infinity,w:-Infinity,h:-Infinity}
  return viewRect(out)
 }

 function historyScale(from,to,busy,fold){
  if(!fold||!busy.length)return [{t:from,u:0,k:1}]
  const n=busy.length,words=n*16+12,out=workspace(words)
  for(let i=0;i<n;i++){out[2*i]=busy[i][0];out[2*i+1]=busy[i][1]}
  const count=core.wayz_history_scale(slab,words,n,from,to),pieces=[]
  for(let i=0;i<count;i++){
   const k=n*6+i*4,p={t:out[k],u:out[k+1],k:out[k+2]}
   if(out[k+3])p.quiet=out[k+3]
   pieces.push(p)
  }
  return pieces
 }
 function historyRange(V,w,edge,from,end,x,value,zoom=false){
  const flags=(V.curve?1:0)|(zoom?2:0)|(V.pinned?4:0),out=workspace(4)
  core.wayz_history_range(slab,4,flags,w,edge,from,end,V.a,V.k,x,value)
  V.a=out[0];V.k=out[1];V.pinned=!!out[2];V.all=!!out[3];V.dirty=true
 }
 function historyGlide(way,at,w){
  const out=workspace(2)
  const action=core.wayz_history_glide(slab,2,at-way.t,way.a0,way.k0,way.a,way.k,w)
  return [action,out[0],out[1]]
 }
 function historyHit(V,x,y,top,scroll){
  const {spots,rows}=V,n=spots.length,words=n*5+rows.length*2,out=workspace(words)
  for(let i=0;i<n;i++){
   const s=spots[i],p=5*i;out[p]=s.x;out[p+1]=s.y;out[p+2]=s.w;out[p+3]=s.h;out[p+4]=s.low?1:0
  }
  for(let i=0;i<rows.length;i++){
   const p=n*5+2*i;out[p]=rows[i].y;out[p+1]=rows[i].h
  }
  const hit=core.wayz_history_hit(slab,words,n,x,y,top,scroll,+(V.mode==='project'))-1
  return hit<0?null:hit<n?spots[hit].what:{kind:'session',row:rows[hit-n].id}
 }
 function historyInput(V,cmd,flags,w,x,y,z,a,b){
  const out=workspace(8)
  out[0]=x;out[1]=y;out[2]=z;out[3]=a;out[4]=b
  const mode=core.wayz_history_input(slab,8,cmd,flags,V.a,V.k,w)
  return [mode,out[0],out[1],out[2]]
 }

 const extraKeys=Object.assign(Object.create(null),{ArrowUp:19,ArrowDown:20,a:21,A:21,o:22,O:22,n:23,N:23,z:24,Z:24,g:25,G:25,Enter:26})
 const cameraNames=['','auto','overview','north','detail','places','settings','hold','center']
 function navigate(area,e,flags=0,index=-1,count=0){
  const key=keyCodes[e.key]||extraKeys[e.key]||0
  const modifier=(e.ctrlKey||e.metaKey?2:0)|(e.altKey?4:0)|(e.shiftKey?8:0)|(e.repeat?16:0)
  return core.wayz_navigate(area,key,flags|modifier,index,count)
 }
 function cameraAction(app,action,hold,manual){
  const bits=(app.story?.routes?1:0)|(app.last?.story.board?2:0)|(app.pinned?4:0)|
   (app.last?.story.ended?8:0)|(hold?16:0)|(manual?32:0)
  return core.wayz_camera_action(Math.max(0,cameraNames.indexOf(action)),bits)
 }
 function cameraIdle(app,hold,prefs,manual,story,rows,cfg){
  const flags=(hold||prefs.mode==='manual'?1:0)|(app.pinned?0:2)|(story?.ended?4:0)|(!manual?8:0)|
   (prefs.adapt===false?16:0)|(rows[0]?.tier===0?32:0)|(manual?.type==='detail'||app.pick?64:0)
  const t=core.wayz_camera_idle(flags,Number(prefs.idle)||cfg.idle||35)
  return t===-1?Infinity:t
 }
 function crossing(cam,b,width,reduced){
  const out=workspace(4)
  out[0]=b.x;out[1]=b.y;out[2]=b.w;out[3]=b.h
  return core.wayz_camera_crossing(slab,4,(cam.ready?1:0)|(reduced?2:0),cam.x,cam.y,cam.k,width)?viewRect(out):null
 }

 const fields=['version','map','tracking','now','voice','blocks','with','pace','lying','launch','can','ready','waits']
 function delivery(app,d,embedded){
  const flags=(embedded?1:0)|(app.story?.board?2:0)|(app.pinned?4:0)|(app.tracking==='Paused'?8:0)|(d.tracking==='Following'?16:0)|(d.can?.includes('follow')?32:0)
  let bits=0
  for(let i=0;i<fields.length;i++)if((i===2||i===12)?fields[i] in d:d[fields[i]])bits|=1<<i
  workspace(3)
  const count=core.wayz_delivery(slab,20,bits,flags)
  return new Uint8Array(core.memory.buffer,slab,count).slice()
 }
 function ingest(app,d,s,words){
  const n=d.events.length
  workspace(Math.ceil(n/8))
  const ops=new Uint8Array(core.memory.buffer,slab,n)
  for(let i=0;i<n;i++)ops[i]=wire[d.events[i].o.op]||0
  return core.wayz_ingest(slab,n,(app.story===s?1:0)|(words?2:0)|(app.pinned?4:0)|(app.opened?8:0),s.graphs.size)
 }
 function planning(app,d,asked){
  const w=app.waiting,was=app.planning,next=d.planning
  const flags=(JSON.stringify(was)!==JSON.stringify(next)?1:0)|(w?2:0)|
   (was?.[w]===''?4:0)|(next?.[w]?8:0)|(next?.[w]==='done'?16:0)|(asked?32:0)
  return core.wayz_planning(flags)
 }
 function cardAction(app,S){
  return core.wayz_card(4,(app.pick?1:0)|(app.who?2:0)|(app.guide?4:0)|(S.story.board?8:0))
 }
 function cardMove(app,cmd,target,part){
  const flags=(target?1:0)|(app.last?2:0)|(part?4:0)
  const effects=core.wayz_card(cmd,flags)
  app.pick=cmd===1?target:''
  app.who=cmd===2?target:''
  app.guide=cmd===3?target:''
  if(effects&1)app.asked=app.goto=''
  return effects
 }
 function beside(plan,id,me){
  const keys=[],out=workspace(3*plan.size)
  for(const [k,r] of plan){
   const j=3*keys.length
   keys.push(k)
   out[j]=r.s;out[j+1]=r.e;out[j+2]=+(k!==id)
  }
  const n=core.wayz_beside(slab,3*keys.length,me.s,me.e),outKeys=[]
  for(let i=0;i<n;i++)outKeys.push(keys[out[i]])
  return outKeys
 }
 function questions(rows){
  const n=rows.length
  if(n<2)return rows
  const out=workspace(4*n)
  for(let i=0;i<n;i++){
   const q=rows[i]
   out[i*2]=q.kind==='needs'?0:q.kind==='gate'?1:2;out[i*2+1]=q.t
  }
  core.wayz_questions(slab,4*n)
  const ordered=[]
  for(let i=0;i<n;i++)ordered.push(rows[out[2*n+i]])
  return ordered
 }

 // Caller-supplied goal and browser facts enter these reducers. The returned
 // masks authorize writes, route changes, input capture and navigation.
 const stationMemory=core.blood_alloc(48,16)
 new Float64Array(core.memory.buffer,stationMemory,6).fill(0)
 function stationInput(op,flags=0,t=0,d=0){
  return core.wayz_station_input(stationMemory,6,op,flags,t,d)
 }
 function stationNearest(S,x,y){
  const distances=workspace(S.places.length)
  let i=0
  for(const p of S.places){
   const point=S.at(p.id)
   if(!point||!S.g.places.has(p.id))distances[i++]=Infinity
   else{
    const [a,b]=S.cam.screen(point.x,point.y,S.view)
    distances[i++]=Math.hypot(x-a,y-b)
   }
  }
  return S.places[core.wayz_station_nearest(slab,i)-1]
 }
 function stationCenter(S,state,point,reduced,elapsed){
  const v=S.view,out=workspace(6)
  const glide=core.wayz_station_center(slab,6,+reduced,elapsed,state.original.k,state.from[0],state.from[1],point.x,point.y,S.w,S.h,v.x,v.y,v.w,v.h)
  const c=S.cam
  c.k=out[0];c.x=out[1];c.y=out[2]
  const style=state.dialog.style
  style.left=out[3]+'px';style.top=out[4]+'px'
  style.transform='translate(-50%,-50%) scale('+out[5]+')'
  if(glide)S.gliding=true
 }
 function homeCamera(S,world,r){
  const f=S.full
  const facts=(Array.isArray(r)?1:0)|(r?.[0]===S.story.id?2:0)|(r?.[1]===S.story.t0?4:0)|
   (r?.[2]===world?8:0)|(Array.isArray(r)&&r.slice(3,6).every(Number.isFinite)?16:0)|(f?32:0)
  const mode=['free','street','detail'].indexOf(r?.[6])+1
  return core.wayz_home_camera(facts,mode,Number.isFinite(r?.[3])?r[3]:0,Number.isFinite(r?.[4])?r[4]:0,
    Number.isFinite(r?.[5])?r[5]:0,f?.x,f?.y,f?.w,f?.h)
 }
 function layerLayout(stack,S,p,x,y,left,right,top,bottom,viewport){
  const out=workspace(5)
  core.wayz_layer_layout(slab,5,0,0,x,y,left,right,top,bottom,0,viewport)
  stack.style.width=out[0]+'px'
  const driving=S.life(p.id).state==='driving'
  stack.style.maxHeight=out[1]+'px'
  const mask=core.wayz_layer_layout(slab,5,1,+driving,x,y,left,right,top,bottom,stack.offsetHeight,viewport)
  stack.classList.toggle('wl-below',!!(mask&1))
  stack.style.setProperty('--anchor',out[2]+'px')
  stack.style.left=Math.round(out[3])+'px';stack.style.top=Math.round(out[4])+'px'
  stack.classList.toggle('wl-floating',!!(mask&2))
 }


 return {paintLane,paintOverview,paintRuler,lane,progress,homeAction:core.wayz_home_action,homeCamera,stationInput,stationNearest,stationCenter,layerLayout,cardMove,cardAction,beside,questions,delivery,ingest,planning,reconnect:core.wayz_reconnect,navigate,cameraNames,cameraAction,cameraIdle,crossing,manual:core.wayz_manual,historyScale,historyRange,historyGlide,historyHit,historyInput,cameraRank,cameraNext,cameraLens,routeSnapshot,routeSample,routeReplay,routePosition,routeHit,playback,tapeResizeClock,tapeCursor,tapePanel,tapeEvents,waypointMotion,mapView,mapBounds,focus,review,stand,groupStops,boxStops,select,stopFit,stopRing,stopGesture,eligible,choice,tapeInput,tapeResize,tapeExpand,tapeDensity,frameGate,frameClock,frameDt:core.wayz_frame_dt,jumpTime,transport,viewport,narrow,tracks,under,whoUnder,moveCanvas,up:core.wayz_canvas_up,shortcut,neighbor,cell,reset,people,agent,gear,stateAt,paused,rests,row,keys,gesture,tick,record,assigned,reordered,driver,signs,scale,windowAt,advance,wheel,drag:core.wayz_tape_drag}
})()
