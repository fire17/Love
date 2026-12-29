// Input is only the chosen drive's public map events. No raw log is persisted here.
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict'),path=require('node:path')
const map=process.argv[2],love=process.argv[3],root=process.env.WAYZ_DIR||path.join(process.env.HOME,'Creations/agentwayz')
if(!/^own-[a-f0-9]{20}$/.test(map)||!/^http:\/\/127\.0\.0\.1:\d+\/$/.test(love))throw Error('Expected a local drive and local address')
const log=path.join(process.env.AGENTWAYZ_HOME||path.join(process.env.HOME,'.agentwayz'),'following',map,'maps',map+'.jsonl')
async function load(useLove){
 const parent=useLove?{loveModule:new WebAssembly.Module(await (await fetch(love+'drive.wasm')).arrayBuffer())}:{}
 const ctx=vm.createContext({atob,parent,console,window:{},performance,document:{addEventListener(){}}})
 for(const file of ['story.js','world.js','live.js']){
  const s=useLove?await (await fetch(love+file)).text():fs.readFileSync(path.join(root,'agentwayz','page',file),'utf8')
  vm.runInContext(s,ctx,{filename:file})
 }
 return vm.runInContext('Object.assign(new Live("fixture"),{schedule,Camera})',ctx)
}
const plain=x=>JSON.parse(JSON.stringify(x))
const graph=g=>plain({points:[...g.places].map(([id,p])=>[id,p.depth,p.needs,p.roads,p.incoming,p.sequence]),maps:g.maps.map(m=>m.end)})
function check(old,next,events){
 const w=old.take(structuredClone(events)),v=next.take(structuredClone(events));assert.equal(w,v)
 const times=new Set([0,...old.ops.map(o=>o.t),...old.halts,...[...old.trips.values()].flatMap(xs=>xs.flatMap(e=>[e.t-.001,e.t,e.t+.5,e.t+1.2])),old.now()])
 let states=0
 for(const t of times){
  const a=old.graph(t),b=next.graph(t)
  assert.deepEqual(graph(a),graph(b))
  assert.equal(old.halted(t),next.halted(t))
  for(const id of a.places.keys()){
   const x=old.place(id,t),y=next.place(id,t)
   assert.ok(Math.abs(x.drive-y.drive)<1e-10)
   delete x.drive;delete y.drive
   assert.deepEqual(plain(x),plain(y))
   assert.equal(old.arrived(id,t),next.arrived(id,t));states++
  }
 }
 console.log('PASS',events.length,'events',times.size,'playheads',states,'waypoint states',old.graph(old.now()).places.size,'places')
}
;(async()=>{
 const original=await load(false),port=await load(true)
 const events=fs.readFileSync(log,'utf8').trim().split('\n').map(JSON.parse)
 check(original,port,events)
 let nextRandom=391
 const r=n=>((nextRandom=(Math.imul(nextRandom,1664525)+1013904223)>>>0)/4294967296)*n
 let delta=0
 const same=(a,b)=>{
   delta=Math.max(delta,Math.abs(a-b))
   assert.ok(Number.isFinite(delta)&&Math.abs(a-b)<1e-8,'camera difference '+delta)
 }
 const cam=new original.Camera(),other=new port.Camera()
 for(let n=0;n<3000;n++){
   const v={x:r(93),y:r(105),w:r(1910)+5,h:r(1030)+4}
   const x=r(1660),y=r(900)
   if(n%2){
    const f=Math.exp(r(2)-1)
    cam.zoom(f,x,y,v);other.zoom(f,x,y,v)
   }else{
    const b={x:r(1800),y:r(1520),w:r(4300),h:r(2100)}
    const dt=r(.2),jump=n%54===0
    same(cam.toward(b,v,dt,jump),other.toward(b,v,dt,jump))
   }
   same(cam.k,other.k);same(cam.x,other.x);same(cam.y,other.y)
   for(const op of ['world','screen']){
    const a=cam[op](x,y,v),b=other[op](x,y,v)
    same(a[0],b[0]);same(a[1],b[1])
   }
 }
 console.log('PASS 3000 camera operations · max absolute difference',delta)

 const evalPlan=(s,g,lanes,from)=>{
  const a=s.schedule(g,p=>[0,2,4,7,11,16][p.size]||4,{lanes,from})
  return plain([[...a.times],a.total,[...a.chain],a.wide])
 }
 let tested=0
 const plans=g=>{
  for(const lanes of [0,1,2,4]){
   const from=id=>lanes===4?String(id).length*.25:0
   assert.deepEqual(evalPlan(original,g,lanes,from),evalPlan(port,g,lanes,from));tested++
  }
 }
 plans(original.graph(original.now()))
 let seed=0x45034
 function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed%n}
 for(let k=0;k<200;k++){
  const ids=Array.from({length:1+rand(36)},(_,i)=>String(i))
  const places=new Map(ids.map((id,i)=>[id,{id,size:1+rand(5),needs:ids.slice(0,i).filter(_=>rand(7)<2)}]))
  plans({places})
 }
 console.log('PASS',tested,'schedules (starts, finishes, critical chain, width, total)')

 const n=events.at(-1).n,t=events.at(-1).t+2
 const test=[{op:'place',id:'extra',after:[]},{op:'drive',id:'extra'},{op:'wait',id:'extra'},{op:'block',id:'extra'},{op:'back',id:'extra'},{op:'step',id:'extra'},{op:'arrive',id:'extra'},{op:'drop',id:'extra'}].map((o,i)=>({o:{text:'fixture',...o},by:'codex',t:t+i*2,n:n+1+i}))
 check(original,port,test)
})().catch(e=>{console.error(e.stack?.slice(0,800));process.exitCode=1})
