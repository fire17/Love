// The view passes table columns to Love. Only the adapters know the page's object model.
const LoveDrive=(()=>{
 const core=new WebAssembly.Instance(parent.loveModule,{}).exports
 core.__wasm_call_ctors?.()
 const N=4096
 // A table grows only when a new high water mark is observed. Keep offsets,
 // never stale typed arrays after a Wasm memory expansion.
 function storage(){
  let offset=0,capacity=0
  return bytes=>{
   if(!offset||bytes>capacity){
    if(offset)core.blood_free(offset,capacity)
    capacity=Math.max(128,bytes,2*capacity)
    offset=core.blood_alloc(capacity,16)
   }
   return offset
  }
 }
 const roadTable=storage(),clockTable=storage(),attemptTable=storage()
 const intervals=new WeakMap()
 const log={graphs:0,seeks:0,frames:0,waypoints:0,roads:0}
 function routes(g){
  const rows=Array.from(g.places.values()),n=rows.length
  if(n>N)throw Error('Map storage limit reached (4096 waypoints).')
  // Assign compact map ids even when a catalog has empty entries.
  const ids=new Map(),maps=new Map()
  let slots=0
  for(let i=0;i<n;i++){
   const p=rows[i];ids.set(p.id,i)
   if(!maps.has(p.map))maps.set(p.map,maps.size)
   slots+=p.after.length
  }
  if(slots>16777216)throw Error('Too many dependencies')
  const base=roadTable(n*32+(n+1+slots)*4),ranges=base+n*32,edges=ranges+(n+1)*4
  const data=new Int32Array(core.memory.buffer,base,n*8)
  const offsets=new Uint32Array(core.memory.buffer,ranges,n+1),parents=new Uint32Array(core.memory.buffer,edges,slots)
  let count=0
  for(let i=0;i<n;i++){
   const p=rows[i],k=i*8
   data[k]=p.order;data[k+1]=maps.get(p.map)??-1
   data[k+2]=(g.areas.has(p.in)?1:0)|(p.draft&&!p.in&&!p.after.length?2:0)
   data[k+3]=ids.get(p.follows)??-1
   offsets[i]=count
   for(const dep of p.after){
    const j=ids.get(dep)
    if(j!==undefined)parents[count++]=j
   }
  }
  offsets[n]=count
  if(!core.wayz_sparse_roads(base,n*8,ranges,n+1,edges,count))throw Error('Love refused a cyclic or malformed graph')
  // Core allocations can move linear memory. Never retain a view over a call.
  const d=new Int32Array(core.memory.buffer,base,n*8),e=new Uint32Array(core.memory.buffer,edges,count)
  const starts=new Uint32Array(core.memory.buffer,ranges,n+1),dest=new Map()
  log.roads=0
  for(let i=0;i<n;i++){
   const p=rows[i]
   p.incoming=!!d[8*i+4];p.depth=d[8*i+6]
   p.needs=[];p.roads=[]
   for(let j=starts[i];j<starts[i+1];j++){
    const word=e[j],id=rows[word&4095].id
    p.needs.push(id)
    if(word&4096)p.roads.push(id)
   }
   if(d[8*i+5]){p.sequence=true;p.roads=[p.follows]}
   if(d[8*i+7]&&!dest.has(p.map))dest.set(p.map,p.id)
   log.roads+=p.roads.length
  }
  for(const m of g.maps)m.end=dest.get(m.id)
  log.graphs++;log.waypoints=n
 }
 function seek(rows,t,kind=0){
  if(!rows?.length)return 0
  if(rows.length>65536)throw Error('One Love history column exceeds 65,536 rows')
  const len=rows.length
  // Rows are append-only. Backfills append and reorder before returning
  // to the page. A changed length always invalidates its cursor.
  let entry=intervals.get(rows)
  if(entry&&entry.len===len&&t>=entry.low&&t<entry.high)return entry.n
  const buffer=clockTable(len*8)
  const data=new Float64Array(core.memory.buffer,buffer,len)
  for(let i=0;i<len;i++)data[i]=kind?rows[i]:rows[i].t
  log.seeks++
  const n=core.wayz_seek(buffer,len,t)
  if(!entry){entry={};intervals.set(rows,entry)}
  entry.low=n?data[n-1]:-Infinity;entry.high=n===len?Infinity:data[n]
  entry.n=n;entry.len=len;entry.start=null
  return n
 }
 function latest(rows,t){
  const n=seek(rows,t)
  if(!n||rows[n-1].op==='drop')return
  return rows[n-1]
 }
 function place(story,id,t){
  const size=story.graph(t).places.get(id)?.size||2
  const result={state:'mapped',drive:0,dream:0,tier:0,tries:1}
  if(story.imagine&&t>=story.imagine.s){
   const d=story.imagine,r=d.plan.times.get(id),k=(d.e-d.s)/(d.plan.total||1)
   if(r)result.dream=clamp((t-d.s-r.s*k)/Math.max(.15,(r.e-r.s)*k))*clamp((d.e+2.5-t)/.8)
  }
  const trip=story.trips.get(id),n=seek(trip,t)
  log.frames++
  if(!n||trip[n-1].op==='drop')return result
  const at=trip[n-1];result.who=at.who;result.tier=story.tier(at.who)
  if(at.op==='back')return result
  const range=intervals.get(trip)
  if(range.start===null){
   const codes=attemptTable(n),bytes=new Uint8Array(core.memory.buffer,codes,n)
   for(let i=0;i<n;i++){
    const k=trip[i].op
    bytes[i]=k==='drop'||k==='back'?2:k==='arrive'||k==='block'?0:1
   }
   range.start=core.wayz_attempt(codes,n)
  }
  const start=range.start,begin=start?trip[start-1].t:at.t
  const kind=at.op==='arrive'?3:at.op==='block'?2:1
  const end=kind!==1||at.op==='wait'?at.t:t
  const active=end-begin-story.stood(at.who,begin,end)
  result.drive=core.wayz_progress(kind,active,t-at.t,size,Number(!!start))
  result.state=kind===3&&t-at.t>=1.1?'arrived':kind===2?'blocked':'driving'
  if(kind===1)result.waits=at.op==='wait'
  if(result.state==='arrived')result.since=t-at.t-1.1
  return result
 }
 function halted(times,t){
  const last=seek(times,t,1)
  return last?core.wayz_halt(t-times[last-1]):0
 }
 const view=core.blood_alloc(14*8,16)
 log.transforms=0
 function camera(c,v,b,operation,factor,jump){
  const data=new Float64Array(core.memory.buffer,view,14),old=c.k
  data.set([c.x,c.y,c.k,v.x,v.y,v.w,v.h,b.x,b.y,b.w,b.h])
  if(!core.wayz_camera(view,14,operation,factor,jump))throw Error('Invalid camera')
  c.x=data[0];c.y=data[1];c.k=data[2]
  log.transforms++
  if(!operation)return Math.hypot(data[11],data[12])*old+Math.abs(data[13])*900
 }
 return {log,routes,wasmBytes:()=>core.memory.buffer.byteLength,camera,axis:core.wayz_axis,place,latest,seek,halted}
})()
