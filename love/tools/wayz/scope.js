{
const groupNames=['Journal','Input & gestures','Route planner','Replay & clock','Camera','Drawing']
const hues=['#75bcf7','#ffd67f','#c3a8ff','#6ddbc0','#ff97b1','#a3d3fb']
const scope=one('scope'),slider=one('scrub'),chart=one('history'),code=one('code')
let probe=null,windowed=[],held=null,epoch=0,index=0,focus=5,symbol='wayz_markers',chosen='',trigger='',detail='',lastN=0,raw=null
function put(key,value){const e=one(key);if(e.textContent!==value)e.textContent=value}
const list=groupNames.map((title,i)=>{
 const btn=document.createElement('button')
 btn.className='module'
 btn.innerHTML='<span class="weight"></span><i class="bulb"></i><b>'+title+'</b><em>—</em><span>›</span>'
 btn.style.setProperty('--co',hues[i])
 btn.onclick=()=>{focus=i;symbol='';chosen='';refreshScope();one('functions').scrollIntoView({block:'nearest'})}
 one('modules').append(btn)
 return btn
})
function freeze(at){
 if(!windowed.length)return
 if(!held)held=windowed.slice()
 index=Math.min(held.length-1,Math.max(at,0))
 scope.classList.add('frozen')
 put('pause','Resume')
 refreshScope()
}
function resume(){
 held=null;scope.classList.remove('frozen');put('pause','Hold')
 refreshScope()
}
one('pause').onclick=()=>held?resume():freeze(windowed.length-1)
slider.oninput=()=>freeze(Number(slider.value))
slider.onpointerdown=()=>{if(!held)freeze(windowed.length-1)}
one('precise').onchange=e=>{probe?.precision(e.target.checked);resume()}
function compact(x){return x>9999?(x/1000).toFixed(1)+'k':x.toLocaleString('en-US')}
// Static dependency links come from this exact compiler build. The counters
// in the panel above are independent, observed Wasm boundary calls.
function callTree(ref){
 const graph=probe.graph||[],spot=one('call-tree'),body=one('tree-body')
 const root=ref?.unit
 spot.hidden=!graph[root]
 if(!graph[root])return
 function visit(i){
  const u=graph[i]
  body.replaceChildren()
  const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el}
  const button=(label,id)=>{const el=make('button',label);el.onclick=()=>visit(id);return el}
  if(i!==root)body.append(button('↖ '+graph[root].name,root))
  body.append(make('strong',u.name),make('small',u.file+' · L'+u.line))
  const incoming=graph.flatMap((row,k)=>row.calls.includes(i)?[k]:[])
  for(const [title,links] of [['Called by',incoming],['Calls',[...new Set(u.calls)]]]){
   body.append(make('small',title+' · '+links.length))
   const box=make('div','')
   for(const id of links)box.append(button(graph[id].name.split('.').at(-1),id))
   body.append(box)
  }
  if(u.code)body.append(make('pre',u.code))
 }
 visit(root)
}

function refreshScope(){
 const snapshots=held||windowed,idx=held?index:windowed.length-1,row=snapshots[idx]
 if(!row)return
 const {calls,totals,ms,timed}=row
 slider.max=snapshots.length-1;slider.value=idx
 const count=totals.reduce((s,n,i)=>s+(i%3===0?n:0),0)
 const sum=totals.reduce((s,n,i)=>s+(i%3===1?n:0),0)
 const groups=totals.filter((n,i)=>i%3===0&&n>0).length
 put('windowLabel',(held?'Held':'Live')+' · '+Math.round(ms)+' ms')
 put('seq','#'+row.event)
 put('invokes',compact(count));put('heap',(row.bytes/1048576).toFixed(1))
 put('active',groups+'/6');put('when',row.time)
 put('span',held?'Sample '+(idx+1)+' / '+snapshots.length:'Last '+Math.ceil((snapshots.at(-1).at-snapshots[0].start)/1000)+'s · drag to inspect')
 put('units',timed?'Measured '+sum.toFixed(2)+' ms in Wasm calls. Timing adds overhead.':'Calls in this sample · select a stage')
 const g=chart.getContext('2d'),w=chart.width,h=chart.height,dx=w/Math.max(1,snapshots.length)
 g.clearRect(0,0,w,h)
 const peak=Math.max(1,...snapshots.map(r=>r.totals.reduce((s,n,i)=>s+(i%3===0?n:0),0)))
 for(const [x,r] of snapshots.entries()){
  let y=h
  for(let j=0;j<6;j++){
   const a=r.totals[3*j]
   if(!a)continue
   const height=(h-6)*a/peak
   g.fillStyle=hues[j];g.fillRect(x*dx,y-height,Math.max(1,dx-2),Math.max(2,height));y-=height
  }
  if(r.input){g.fillStyle='#ffd88a';g.fillRect(x*dx,0,Math.min(dx,12),6)}
 }
 g.fillStyle='#fff';g.fillRect(Math.min(w-4,(idx+.5)*dx),0,4,h)
 for(const [i,button] of list.entries()){
  const n=totals[3*i],dur=totals[3*i+1]
  button.classList.toggle('quiet',n===0);button.classList.toggle('chosen',i===focus)
  button.setAttribute('aria-pressed',String(i===focus))
  button.querySelector('em').textContent=n?(timed?(dur?dur.toFixed(2):'<0.1')+' ms':compact(n)):'Idle'
  button.firstElementChild.style.width=100*(timed?dur/Math.max(sum,.0001):n/Math.max(count,1))+'%'
 }
 put('action',row.trigger);put('traceInfo',row.detail||'Waiting for input')
 put('where',row.world+' · '+row.view+'%')
 put('fn',groupNames[focus])
 const ids=probe.names.map((s,i)=>i).filter(i=>calls[i*3]===focus)
 if(!ids.some(i=>probe.names[i]===symbol))symbol=probe.names[ids.find(i=>calls[3*i+1]>0)??ids[0]]
 if(chosen!==symbol){
  chosen=symbol
  put('explore','Find '+symbol.slice(5).replaceAll('_',' ')+' in architecture ↗')
  const buttons=ids.map(i=>{
   const el=document.createElement('button'),name=probe.names[i]
   el.textContent=name.slice(5).replaceAll('_',' ');el.className=symbol===name?'on':''
   el.onclick=()=>{symbol=name;one('snippet').open=true;refreshScope();one('snippet').scrollIntoView({block:'nearest'})}
   return el
  })
  one('functions').replaceChildren(...buttons)
  const ref=probe.source[symbol]
  put('file',ref?ref.file+' · L'+ref.line:'No source available')
  code.textContent=ref?.code||''
  callTree(ref)
 }
 const i=probe.names.indexOf(symbol)
 put('calls',compact(calls[i*3+1]||0)+' calls')
}
let waiting=false,atlas=null
one('atlasLink').onclick=e=>{
 if(!probe?.studio)return
 e.preventDefault()
 atlas=window.open(probe.studio+'/wayz#live','_blank','popup,width=1350,height=880')
}
let prev=null,busy=false,scheduled=0
async function resources(){
 clearTimeout(scheduled)
 if(document.hidden||!one('host').open||busy){prev=null;return}
 busy=true
 try{
  const ms=sides().map(x=>x?.tail?.()?.toFixed(1)??'—')
  put('p95','Frame p95 · Original '+ms[0]+' / Love '+ms[1]+' ms')
  const now=await (await fetch('/host-metrics',{cache:'no-store',signal:AbortSignal.timeout(4000)})).json()
  if(!Number.isFinite(now.cpu))put('cpu','CPU unavailable')
  else if(prev&&Number.isFinite(prev.cpu)&&prev.at<now.at)put('cpu','CPU · '+(100*(now.cpu-prev.cpu)/(now.at-prev.at)).toFixed(1)+'% of one core')
  prev=now
  put('peak',now.peakMiB?'Peak RSS · '+now.peakMiB.toFixed(1)+' MiB':'Peak RSS unavailable')
 }catch{put('cpu','Server metrics unavailable');prev=null}
 finally{
  busy=false
  if(one('host').open&&!document.hidden)scheduled=setTimeout(resources,1200)
 }
}
one('host').ontoggle=resources
document.addEventListener('visibilitychange',resources)
window.syncZoom=(sender,e)=>{
 if(!one('mirror').checked)return
 const i=views.findIndex(v=>v.contentWindow===sender.parent)
 if(i<0)return
 const dest=views[1-i].contentWindow.frames[0]
 const surface=dest?.document.getElementById('map')
 if(!surface)return
 surface.dispatchEvent(new dest.WheelEvent('wheel',{cancelable:true,bubbles:true,clientX:e.clientX*dest.innerWidth/sender.innerWidth,clientY:e.clientY*dest.innerHeight/sender.innerHeight,deltaX:e.deltaX,deltaY:e.deltaY,deltaMode:e.deltaMode,ctrlKey:e.ctrlKey}))
}
one('record').onclick=()=>{
 waiting=!waiting
 probe.arm(waiting)
 one('record').classList.toggle('on',waiting)
 put('record',waiting?'Cancel trace':'Trace next input')
 put('traceNote',waiting?'Zoom, click or press a key on the Love map.':'')
 one('trail').replaceChildren()
}
function trail(c){
 waiting=false
 one('record').classList.remove('on');put('record','Trace next input')
 const nodes=c.seq.slice(0,120).map(({id,count},i)=>{
  const b=document.createElement('button'),name=probe.names[id]
  b.style.setProperty('--co',hues[probe.sampleGroups[id]])
  b.textContent=(i+1)+' '+name.slice(5).replaceAll('_',' ')+(count>1?' ×'+count:'')
  b.onclick=()=>{focus=probe.sampleGroups[id];symbol=name;chosen='';refreshScope();one('snippet').open=true;one('snippet').scrollIntoView({block:'nearest'})}
  return b
 })
 put('traceNote',c.kind+' · '+c.total.toLocaleString()+' calls over '+c.ms.toFixed(1)+' ms · '+(c.seq.length>120||c.dropped?'First '+nodes.length+' groups':'In order')+' through two animation callbacks. Includes concurrent work.')
 one('trail').replaceChildren(...nodes)
}
one('explore').onclick=()=>{
 if(!symbol||!probe?.studio)return
 atlas=window.open(probe.studio+'/wayz#trace/'+encodeURIComponent(symbol),'_blank','popup,width=1350,height=880')
 if(!atlas)put('traceNote','Allow this viewer to open a new window.')
}
window.addEventListener('message',e=>{
 if(!atlas||e.source!==atlas||e.origin!==probe?.studio||e.data?.observe!=='wayz-v1')return
 const frame=probe.publicView()
 if(frame)atlas.postMessage({love:1,project:'wayz',frame},e.origin)
})
function pollLove(){
 const t=views[1].contentWindow?.frames[0]?.loveTelemetry
 if(!t||!views[1].contentWindow?.frames[0]?.driveFeed||document.hidden)return
 if(t!==probe){
  probe=t;windowed=[];waiting=false;trigger='';detail=''
  one('trail').replaceChildren();put('traceNote','');one('record').classList.remove('on');put('record','Trace next input')
  one('record').disabled=!t.arm;one('explore').disabled=!t.studio;held=null;chosen='';lastN=0
  t.precision(one('precise').checked);one('pause').disabled=false
  scope.classList.remove('frozen');put('pause','Hold')
 }
 const row=t.sample()
 if(!row)return
 t.sampleGroups??=t.names.map((_,i)=>row.calls[i*3])
 const c=t.take?.()
 if(c)trail(c)
 if(row.input||lastN!==row.event||!trigger){
  const key=row.input||(lastN?'Journal update':'Map attached')
  trigger=key+' · #'+row.event
  const components=[...new Set(row.operations.map(name=>groupNames[row.calls[t.names.indexOf(name)*3]]))]
  detail=components.length?'Same sample · '+components.join(' → '):'No Love call in this sample'
 }
 row.trigger=trigger;row.detail=detail;lastN=row.event
 windowed.push(row);if(windowed.length>120)windowed.shift()
 if(!held)refreshScope()
}
setInterval(pollLove,400)
}
