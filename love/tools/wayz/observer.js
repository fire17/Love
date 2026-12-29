// Only the instrumented comparison frame opts in. No event contents cross this boundary.
function observeLove(raw){
 if(typeof window==='undefined'||typeof top==='undefined'||parent===top)return raw
 const group=k=>{
  const file=source[k]?.file||''
  if(/^draw[0-9]*_/.test(file)||/balloon|event_paint/.test(file))return 5
  if(/event3_session|event_controls|event_motion|event2_stops|event2_navigation/.test(file)||/tape_drag|time_wheel/.test(k))return 1
  if(/event_journal|event_crew|event2_delivery/.test(file))return 0
  if(/roads|schedule/.test(file))return 2
  if(/camera.blood|event2_view|event2_camera_plan/.test(file))return 4
  return 3
 }
 const source=__TRACE_SOURCE__
 const watch=observeInstance(raw,{group,skip:['wayz_sample','wayz_runs']})
 const {api:core,names:keys,stats:values,seen:emitted}=watch
 const n=keys.length
 const alloc=raw.blood_alloc((n*3+18)*8,16)
 let on=true,timed=false,last=performance.now(),input='Load',stamp=0,clock=last
 const recent=[]
 let armed=false,track=null,capture=null
 let path,pointer=0
 function begin(kind){
  armed=false;capture=null
  if(!path){path=new Uint32Array(8192);pointer=raw.blood_alloc(path.byteLength*3,16)}
  const run=track={kind,at:performance.now(),size:0,ids:path}
  watch.capture(run)
  // Bound the observation to the next two animation callbacks. We report
  // co-occurrence within that window, including any concurrent map updates.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
   if(track!==run)return
   track=null;watch.capture(null)
   const seq=[]
   const len=Math.min(path.length,run.size)
   const data=new Uint32Array(raw.memory.buffer,pointer,3*len)
   data.set(path.subarray(0,len))
   const runs=raw.wayz_runs(pointer,len,pointer+4*len,2*len)
   for(let i=0;i<runs;i++)seq.push({id:data[len+2*i],count:data[len+2*i+1]})
   capture={seq,kind,total:run.size,dropped:Math.max(0,run.size-path.length),ms:performance.now()-run.at}
  }))
 }

 function tag(x){
  if(!on)return
  if(armed&&x!=="Resize")begin(x)
  input=x;stamp++;clock=performance.now()
  if(recent.length===9)recent.shift()
  recent.push(x)
 }
 for(const type of ['pointerdown','pointerup','wheel','keydown','resize'])window.addEventListener(type,()=>tag(({pointerdown:'Press',pointerup:'Release',wheel:'Zoom',keydown:'Key',resize:'Resize'})[type]),{passive:true,capture:true})
 window.loveTelemetry={
  names:keys,source,graph:parent.loveGraph,
  arm(on){armed=on;watch.capture(null);track=null;capture=null},
  take(){const x=capture;capture=null;return x},
  enable(b){watch.enable(b);watch.precision(false);this.arm(false);on=b;last=performance.now();timed=false;this.clear()},
  precision(b){watch.precision(b);timed=b;this.clear()},
  clear(){watch.reset();recent.length=0;last=performance.now()},
  sample(){
   if(!on||typeof app==='undefined'||!app.story?.last)return null
   const at=performance.now(),ms=at-last
   const data=new Float64Array(raw.memory.buffer,alloc,values.length+18)
   data.set(values)
   if(!raw.wayz_sample(alloc,values.length,alloc+values.byteLength,18))throw Error('Invalid profile sample')
   const r={ms,start:last,at,time:new Date().toLocaleTimeString('en-GB'),event:app.story.last,input:recent.at(-1)||(ms>=at-clock?input:''),stamp,
     operations:[...emitted],calls:Array.from(values),totals:Array.from(data.subarray(values.length)),timed,bytes:raw.memory.buffer.byteLength,
     view:Math.round(app.last?.cam?.k*100),stops:app.last?.g?.places?.size??app.last?.total??0,drivers:app.last?.people?.length||0,
     world:app.world?.id,position:Math.round(app.t),live:!!app.pinned}
   this.clear()
   return r
  }
 }
 return core
}
