 let planPos=0,planCapacity=0
 log.plans=0
 function schedule(g,minutes,{lanes=0,from=()=>0}={}){
  const ids=Array.from(g.places.keys()),n=ids.length,index=new Map(ids.map((id,i)=>[id,i+1]))
  if(n>N)throw Error('Too many waypoints')
  let width=0
  for(const p of g.places.values())width=Math.max(width,p.needs.length)
  const size=n*4*8+n*width*4+(2*n+2)*4
  if(!planPos||planCapacity<size){
   if(planPos)core.blood_free(planPos,planCapacity)
   planCapacity=Math.max(size,2*planCapacity)
   planPos=core.blood_alloc(planCapacity,16)
  }
  const table=planPos,deps=table+n*4*8,out=deps+n*width*4
  const times=new Float64Array(core.memory.buffer,table,n*4),needs=new Int32Array(core.memory.buffer,deps,n*width)
  needs.fill(0)
  for(let i=0;i<n;i++){
   const p=g.places.get(ids[i])
   times[i*4]=minutes(p);times[i*4+1]=from(ids[i])
   p.needs.forEach((dep,k)=>needs[i*width+k]=index.get(dep))
  }
  if(!core.wayz_schedule(table,n*4,deps,n*width,out,2*n+2,lanes))throw Error('Scheduling needs an acyclic graph')
  const r=new Int32Array(core.memory.buffer,out,2*n+2),t=new Float64Array(core.memory.buffer,table,n*4)
  const order=[],chain=new Set()
  let total=0
  for(let i=0;i<n;i++){
   if(!r[i*2])continue
   order[r[i*2]-1]=[ids[i],{s:t[i*4+2],e:t[i*4+3]}]
   if(r[i*2+1])chain.add(ids[i])
   total=Math.max(total,t[i*4+3])
  }
  log.plans++
  return {times:new Map(order),total,chain:new Set(order.map(a=>a[0]).reverse().filter(id=>chain.has(id))),wide:r[2*n]}
 }
