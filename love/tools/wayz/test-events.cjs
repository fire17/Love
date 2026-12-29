'use strict'
const vm=require('node:vm'),fs=require('node:fs'),assert=require('node:assert/strict')
const path=require('node:path'),{execFileSync}=require('node:child_process')
const page=process.env.PAGE||path.join(process.env.WAYZ_DIR||path.join(process.env.HOME,'Creations','agentwayz'),'agentwayz','page')
const args=['-B','-c','import events,sys,json;from pathlib import Path;print(json.dumps({k[1:]:v.decode() for k,v in events.patch({},Path(sys.argv[1])).items()}))',page]
const modules=JSON.parse(execFileSync(process.env.PYTHON||'python3',args,{cwd:__dirname,encoding:'utf8'}))
const engine=fs.readFileSync(process.env.DRIVE_WASM||path.join(__dirname,'drive.wasm'))
const shim=fs.readFileSync(path.join(__dirname,'events.js'),'utf8')
modules['events.js']='const LoveDrive=(()=>{const core=exportsForTest;core.__wasm_call_ctors?.();const log={}\n'+shim+'\nreturn {interaction,log}})()'

const plain=v=>JSON.parse(JSON.stringify(v))
function env(port){
 let now=0
 const events={},calls=[],reduced={matches:false}
 const canvas={setPointerCapture(){},classList:{remove(){}}}
 const ctx=vm.createContext({exportsForTest:port?new WebAssembly.Instance(new WebAssembly.Module(engine)).exports:null,performance:{now:()=>now},window:{},console,canvas,atob,matchMedia:()=>reduced,document:{body:{classList:{add(){},remove(){},toggle(){}}},addEventListener(){}},
   under:()=>null,within:()=>false,director:{explore(){}},fingers:new Map(),held:null,$:()=>null,innerWidth:1300,innerHeight:880,
   app:{story:{board:true},last:{story:{board:true},g:{places:new Map()},view:{x:10,y:10,w:1280,h:860},cam:{k:1,x:0,y:0,zoom(z,x,y){calls.push([z,x,y]);this.k=Math.min(3.2,Math.max(.002,z*this.k))}}}},
   addEventListener:(type,cb)=>events[type]=cb})
 const read=(file,custom=true)=>port&&custom?modules[file]:fs.readFileSync(path.join(page,file),'utf8')
 const run=(code,name='test')=>vm.runInContext(code,ctx,{filename:name})
 if(port)run(read('events.js'),'events.js')
 for(const file of ['story.js','live.js','timeline-data.js','map-motion.js'])run(read(file,file!=='story.js'),file)
 const io=ctx.window.mapMotion,cam=ctx.app.last.cam
 const input=(type,extra,delta=16)=>{
  now+=delta
  const e={pointerId:1,type,clientX:20,clientY:30,ctrlKey:false,metaKey:false,shiftKey:false,button:0,target:canvas,detail:1,preventDefault(){this.prevented=true},stopImmediatePropagation(){this.consumed=true},...extra}
  events[type](e)
  return [!!e.prevented,!!e.consumed]
 }
 function frame(dt){
   now+=dt*1000;const S=ctx.app.last
   S.dt=dt;S.gliding=false;io.tick(S)
   return {point:plain(io.point()),drag:io.dragging(),active:io.active(),zoom:io.approaching(),gliding:S.gliding,cam:[cam.x,cam.y,cam.k],tail:calls.splice(0)}
 }
 return {io,frame,input,reduced,dt:run('DriveTime'),story:run('new Live("fixture")'),raw:run,adapter:port?run('LoveDrive.interaction'):null}
}
module.exports={env,page,modules,plain}
if(require.main===module){
const old=env(false),love=env(true),both=[old,love]
let steps=0,maximum=0
function equal(a,b,depth=0){
 if(typeof a==='number'&&typeof b==='number'){
  if(Object.is(a,b))return
  maximum=Math.max(maximum,Math.abs(a-b))
  assert.ok(Math.abs(a-b)<=1e-6,'step '+steps+' '+a+' != '+b);return
 }
 if(typeof a==='object'&&a!==null&&typeof b==='object'&&b!==null){
  assert.deepEqual(Object.keys(a),Object.keys(b))
  for(const k of Object.keys(a))equal(a[k],b[k],depth+1)
 }else assert.equal(a,b)
}
function compare(fn){steps++;equal(fn(old),fn(love))}
const frame=(n=1)=>{for(let i=0;i<n;i++)compare(q=>q.frame([.016,.003,.1,.014][i%4]))}
const input=(type,extra={},delay=16)=>compare(q=>q.input(type,extra,delay))
let seed=857
function random(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/2**32}
for(const reduced of [true,false]){
 both.forEach(q=>q.reduced.matches=reduced)
 for(let i=0;i<160;i++){
  const deltaX=(random()-.5)*30,deltaY=(random()-.5)*800
  input('wheel',{deltaX,deltaY,deltaMode:i%3,ctrlKey:i%5===1})
  if(i%5===0)input('wheel',{deltaX,deltaY:-deltaY})
  frame(8)
 }
 for(const key of ['+','=','-','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','K']){
  input('keydown',{key});frame(12)
 }
 for(const shiftKey of [true,false]){input('dblclick',{shiftKey});frame(35)}
 for(let i=0;i<80;i++){
  input('pointerdown');input('pointermove',{clientX:23});frame()
  input('pointermove',{clientX:24});frame()
  input('pointermove',{clientX:240,clientY:123});frame()
  if(i%2===0){
   input('pointerdown',{pointerId:2,clientX:12,clientY:22})
   input('pointermove',{pointerId:2,clientX:45,clientY:32})
   input('pointermove',{pointerId:1,clientX:175,clientY:80})
   frame(3);input('pointerup',{pointerId:2})
  }
  input(i%3?'pointerup':'pointercancel',{},i%4?14:84);input('click');frame(65)
 }
 let a=[],b=[]
 old.io.fly(t=>a.push(t));love.io.fly(t=>b.push(t));frame(60);equal(a,b)
}
console.log('PASS gestures',steps,'worst absolute error',maximum)
const histories=[]
for(const mode of ['linear','parabolic']){
 for(const n of [0,1,4,500,2500]){
  let moment=0
  const times=Array.from({length:n},(_,i)=>moment+=(i%33===0?145:i%15===0?0:random()*10))
  const end=moment+12.5
  const [a,b]=both.map(q=>q.dt.scale(times,end,mode))
  equal(a.total,b.total);equal(a.gaps,b.gaps);histories.push([a,b])
 }
}
for(let i=0;i<12000;i++){
 const [a,b]=histories[i%histories.length],t=(random()*1.4-.2)*a.end,x=(random()*1.4-.2)*a.total
 equal(a.project(t),b.project(t));equal(a.time(x),b.time(x))
 const w=random()*a.total*1.4
 equal(old.dt.windowAt(a,t,.5,w),love.dt.windowAt(b,t,.5,w))
 steps++
}
console.log('PASS 12000 linear/curved projections, inverse windows and scale switches')
const events=[]
let n=0
function add(o,extra={}){n++;events.push({o,t:100+n*2,n,by:'codex',...extra})}
add({op:'said',text:'hi',phrases:[{n:1,a:0,b:2}]},{by:'you'})
add({op:'said',text:'📍',phrases:[{n:2,a:0,b:1}],part:[2,2]},{by:'you'})
add({op:'said',text:'xo',phrases:[{n:3,a:0,b:2}]},{by:'you'})
add({op:'crew',name:'pilot'})
add({op:'state',name:'pilot',is:'works'})
add({op:'calm',name:'pilot',on:true})
add({op:'wake',name:'pilot'})
add({op:'told',name:'pilot',text:'hello'})
add({op:'note',text:'landmark'},{kind:'landmark',asset:{n:33}})
add({op:'map',title:'test'})
add({op:'area',id:'area'})
for(let i=0;i<9;i++){
 const id='k'+i
 add({op:'place',id,in:'area',who:'a',text:'test'})
 for(const op of ['ask','answer','upgrade','yes','layer','no','yes','drive','step','wait','block','back','step','arrive']){
  add({op,id,who:'b',text:'text',...(op==='layer'?{from_id:'k1',yes:0}:{})})
 }
 add({op:'change',id,who:'c',no:i%2?'declined':''})
 if(i%2===0)add({op:'drop',id})
}
add({op:'change',id:'k2',who:'x'},{restored:true,t:132})
add({op:'change',id:'k0',who:'q'},{continuation:true,t:144})
for(let i=0;i<events.length;i+=12){
 const batch=events.slice(Math.max(0,i-1),i+12)
 compare(q=>q.story.take(structuredClone(batch)))
 for(let j=0;j<9;j++){
  const id='k'+j
  for(let p=0;p<15;p++){
   const t=random()*events.length*2
   compare(q=>plain([q.story.signs(id,t),q.story.driver(id,t)]))
  }
 }
}
for(const key of ['events','ops','notes','assets','halts','messages','phrases','trips','states','crew','wakes','asks','birthsOf','helped','calm']){
 compare(q=>plain(Array.isArray(q.story[key])?q.story[key]:[...q.story[key]]))
}
console.log('PASS',events.length,'journal actions with restored history, repeated rows and decisions')

let epoch=1_000_000
for(const q of both)q.raw('Date.now=()=>'+epoch+';const GEARS_LOOK={}')
const journal=[],P=['jenny','ilan','amit','or']
function row(op,id,fields={},kind=''){
 const n=journal.length+1
 journal.push({by:'codex',t:100+n,n,o:{op,id,text:'step '+n,...fields},kind})
}
row('map','m0',{title:'Drive'})
for(const name of P)row('crew','',{name})
for(let i=0;i<16;i++)row('place','q'+i,{who:P[i%4],oneway:i%3===0,after:i>0?['q'+(i-1)]:[]})
for(let i=0;i<640;i++){
 const name=P[Math.floor(random()*4)],id='q'+Math.floor(random()*16),op=['state','drive','step','arrive','wait','back','block','change','gear','ask','yes','answer','wake','note','told','no','said','upgrade'][Math.floor(random()*18)]
 row(op,id,{who:name,name,gear:'medium',is:['works','sleeps','gone','waits'][Math.floor(random()*4)],phrases:[],text:i%13?'hello'+i:''},op==='note'?'tool':'')
 if(op==='said'){journal.at(-1).by='you';delete journal.at(-1).o.who}
}
for(let i=0;i<16;i++)row(i%2===0?'drive':'arrive','q'+i,{who:P[(i>>1)%4]})
for(const name of P)row('state','',{name,is:'works'})
for(const q of both){q.story=q.raw('new Live("fixture")');q.story.take(structuredClone(journal))}
let comparisons=0
for(let i=0;i<1400;i++){
 const t=i<1000?random()*journal.length+1:journal.length
 epoch=(100+t)*1000
 const pulse={}
 for(const name of P){
  const source=['work','action','task','desktop','claude','caption','codex','stream','status','new'][Math.floor(random()*10)]
  pulse[name]={source,text:'running',t:100+t-([3,12,180,60,-4,-12][i%6]),work:i%7===0?null:{since:100+t-i%220}}
 }
 for(const q of both)q.raw('Date.now=()=>'+epoch)
 for(const person of P){
  const start=t-120
  compare(q=>[q.story.closed(person,t),q.story.stood(person,start,t),q.story.rests(person,t),q.story.gearOf(person,t),plain(q.story.mood(person,t))])
 }
 compare(q=>plain(q.story.people(t,pulse)))
 compare(q=>plain(q.story.people(t)))
 if(i%10===0)compare(q=>plain(q.story.agent(P[(i/10)%4],t,pulse)))
 if(i%25===0)compare(q=>plain(q.story.meters(t)))
 comparisons++
}
console.log('PASS',journal.length,'records,',comparisons,'playheads, 4 drivers, caption TTL, mood, rests, gear, cards and idle intervals')

}
