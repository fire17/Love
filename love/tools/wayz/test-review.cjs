'use strict'
const {host,verify}=require('./test-runtime.cjs'),assert=require('node:assert/strict')
const old=host(false).execute('return DriveTime'),love=host(true).execute('return DriveTime')
let seed=0xdbc8
function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/2**32)}
function generate(size,names,shared){
 const kinds=['drive','step','step','wait','block','arrive','arrive','back','take','change','landmark','tool','reply','drop','message','gear']
 const routes=Array.from({length:names},(_,i)=>({key:'lane'+i,label:'group'+(i%2)}))
 const events=[]
 let t=1234
 for(let i=0;i<size;i++){
  const op=i<50?'place':kinds[random(kinds.length)]
  if(i%4)t+=random(4)/10
  if(i%121===0)t+=100
  events.push({n:i+1,t,route:random(names),by:'Agent-'+random(names),o:{op,id:'p'+(i<50?i:random(50))}})
 }
 return {board:true,t0:1234,events,routes:shared?routes:null}
}
function shape(r){
 return {...r,points:r.points.map(e=>e.i),timed:r.timed.map(e=>e.i),waits:r.waits.map(({a,b,e})=>[a,b,e.i]),
   contributors:r.contributors.map(c=>({...c,row:c.row.id}))}
}
let checks=0
for(const size of [0,29,161,1073,2800])for(const count of [1,9,21])for(const shared of [false,true]){
 const s=generate(size,count,shared),a=old.model(s),b=love.model(s),end=a.events.at(-1)?.t||0
 for(let i=0;i<18;i++){
  const x=i===0?0:random(end+2),y=i===0?end:i===1?x:x+random(end+1)
  verify(shape(old.report(a,x,y)),shape(love.report(b,x,y)),[size,count,shared,x,y].join(':'));checks++
 }
}
console.log('PASS',checks,'timeline review windows with repeated workers, equal times, duplicate route labels, overlapping intervals and clipped boundaries')
if(process.argv.includes('--timing')){
 const s=generate(5000,27,false)
 const a=old.model(s),b=love.model(s),end=a.events.at(-1).t
 verify(shape(old.report(a,0,end)),shape(love.report(b,0,end)))
 const js=[],compiled=[]
 for(let i=0;i<24;i++){
  const inputs=i%2?[[old,a,js],[love,b,compiled]]:[[love,b,compiled],[old,a,js]],sums=[]
  for(const [runtime,model,times] of inputs){
   const start=process.hrtime.bigint()
   const result=runtime.report(model,0,end)
   const elapsed=Number(process.hrtime.bigint()-start)/1e6
   sums.push(result.activity.length+result.calls+result.arrivals+result.contributors.length)
   if(i>=8)times.push(elapsed)
  }
  assert.equal(sums[0],sums[1])
 }
 const median=a=>{a.sort((x,y)=>x-y);return (a[7]+a[8])/2}
 console.log('5,000 events, 27 agents, complete review, ms',JSON.stringify({pairs:16,old:median(js),love:median(compiled)}))
}
