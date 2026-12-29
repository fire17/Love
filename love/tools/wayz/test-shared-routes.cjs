'use strict'
const {host,verify,extract}=require('./test-runtime.cjs'),vm=require('node:vm')
function harness(port){
 const {source,execute}=host(port),s=source('shared-routes.js')
 new vm.Script(s)
 return execute(`
 const matchMedia=()=>({matches:false}),mix=(a,b,k)=>a+(b-a)*k,app={},flyers=new Map(),trace=[]
 const driveTimeline={replayRange:(...v)=>trace.push(v)},camera=k=>trace.push(k),loaded=true,off=()=>false
 let routes,focus='',hits=[]
 ${extract(s,'  function playTogether(){','  function camera(action)')}
 ${extract(s,'  // Reduce the source as of the shared clock.', '  function arrange(')}
 ${extract(s,port?'  const sample=LoveDrive':'  function sample(r,at){','  function aim(S)')}
 ${extract(s,'  function hit(e){','  // mapMotion owns gestures')}
 function shape(x){return [x.points,x.actors,[...x.stops]]}
 return {
  setup(ordered){
   flyers.clear()
   routes=ordered.map((rows,i)=>({key:'r'+i,version:1,label:'R'+i,index:i,rows,status:'map',ordered:rows,
     road:{point:k=>({x:k*500,y:200-Math.sin(k)})},detail:{},health:{},
     control:{firstChild:{},setAttribute:(...args)=>trace.push(args),parentElement:{dataset:{}}}
   }))
   app.story={t0:1,events:ordered.flat().sort((a,b)=>a.t-b.t)}
   playTogether()
   return trace.splice(0)
  },
  run(t,bits){
   app.playing=!!(bits&1);app.pinned=!!(bits&2);reduced.matches=!!(bits&4)
   const S={people:[],done:0,total:0}
   for(const r of routes)position(r,t,.016,S)
   return [S.people.map(({name,is,p,x,y})=>[name,is,p.id,x,y]),S.done,S.total,S.moving,
     routes.map(r=>[shape(r.sample),r.sample.count,r.progress,r.health.textContent,r.detail.textContent]),
     [...flyers],trace.splice(0)]
  },
  hit(h,e){hits=h;return hit(e)}
 }
 `)
}
const left=harness(false),right=harness(true)
let seed=33
const random=n=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/2**32*n)}
const ops=['place','change','drive','step','block','arrive','wait','back','drop','note','layer','place']
function journal(n){
 return Array.from({length:n},(_,i)=>{
  const op=i<15?'place':ops[random(ops.length)]
  return {n:i,t:Math.floor(i*.68),id:'p'+random(25),op,actor:random(3)?'A'+random(9):'',text:'row '+i,detail:op==='layer'?'l'+random(10):null,title:i%4?'':'Stop '+i}
 })
}
for(let i=0;i<24;i++){
 const rows=[journal(i%2?120:0),journal(i%3?390:21),journal(150)]
 verify(left.setup(rows),right.setup(rows),'replay '+i)
 for(let j=0;j<28;j++){
  const t=j%4===0?random(300)-2:j*5
  verify(left.run(t,j),right.run(t,j),'sample '+i+'/'+j+' at '+t)
 }
}
const hits=Array.from({length:120},(_,i)=>({x:random(300),y:random(210),agent:random(3),id:i}))
for(let i=0;i<1024;i++){
 const e={clientX:random(310),clientY:random(220)}
 verify(left.hit(hits,e),right.hit(hits,e))
}
console.log('PASS 24 multi-route replay windows, 672 shared frames, three routes, 1,024 marker picks, layer reassignment, task reopening, rewind and actor movement')
