'use strict'
const {page,modules,plain}=require('./test-events.cjs')
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path')
// The assertions run with the same built-in Math functions in both cases.
// For optional timings, avoid the extra global lookup cost of a Node VM proxy.
function direct(port){
 const source=port?modules['timeline-data.js']:fs.readFileSync(path.join(page,'timeline-data.js'),'utf8')
 const wasm=port?fs.readFileSync(process.env.DRIVE_WASM||path.join(__dirname,'drive.wasm')):null
 const binary=port?new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports:null
 const code=port?modules['events.js']:'const LoveDrive=null'
 const {dt,adapter}=Function('exportsForTest',"'use strict';\n"+code+';\n'+source+';return {dt:DriveTime,adapter:LoveDrive}')(binary)
 const app={story:{board:true}},window={}
 const raw=src=>Function('DriveTime','LoveDrive','app','window',"'use strict';return "+src)(dt,adapter,app,window)
 return {dt,raw}
}
const old=direct(false),love=direct(true)
let seed=3
function pick(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/0x100000000*n)}
const ops='layer layer_move said drive step wait arrive block back crew state wake told gear ask answer yes no upgrade calm note drop place change area way map void tool reply landmark chapter take message page delegated'.split(' ')
function fixture(n){
 const events=[]
 for(let i=0;i<n;i++){
  const op=ops[pick(ops.length)],id='p'+pick(24)
  const item={o:{op,id:pick(10)?id:'',title:pick(6)?'':id+' 🗺',who:pick(4)?'':'actor',name:'member',text:'hello',key:'s',end:1234},route:i%3,t:30+Math.floor(i/5)+Math.floor(i/200)*100,by:['you','B','א','C'][pick(4)],n:i,commit:!pick(11)}
  if(!pick(3)){item.kind=op;item.o.op='note'}
  if(!pick(10))item.o.part=[2,3]
  events.push(item)
 }
 return {board:true,events,t0:30}
}
const shape=x=>JSON.parse(JSON.stringify(x,(k,v)=>k==='e'&&v?.i!==undefined?v.i:v))
function verify(story){
 const a=old.dt.model(story), b=love.dt.model(story)
 assert.deepStrictEqual(shape(b),shape(a))
 for(const [x,y] of [[0,1],[0,10000],[1,19],[2,2]])assert.deepStrictEqual(shape(love.dt.report(b,x,y)),shape(old.dt.report(a,x,y)))
 return [a,b]
}
verify({board:true,t0:0,events:[]})
verify({chapters:[{s:2,e:4,name:'A'}],messages:[{s:1,text:'B'}],ops:[{t:2,o:{op:'place',id:'H'}}],drives:[['H',{tier:1,s:1,fail:4,e:6}]]})
verify({...fixture(302),routes:[{key:'a'},{key:'b'},{key:'c'}]})
const journal=fixture(2800)
const [a,b]=verify(journal)
console.log('PASS timeline projection, reports, 36 opcodes, examples, mixed routes, simultaneous agents, multipart requests')
function extract(s,from,to){
 const x=s.indexOf(from),z=s.indexOf(to,x+from.length)
 if(x<0||z<x)throw Error('Missing source '+from)
 return s.slice(x,z)
}
function setup(q,port){
 const src=file=>port?modules[file]:fs.readFileSync(path.join(page,file),'utf8')
 const app=src('app.js'),timeline=src('timeline.js')
 new vm.Script(app);new vm.Script(timeline)
 return q.raw('(function(){'+
  String.raw`const calls=[],canvas={classList:{add:t=>calls.push(t),remove:t=>calls.push('-'+t),toggle:(t,b)=>calls.push(t,b)},setPointerCapture(){},addEventListener(){}}
  let bird=false,keydown
  const visit=t=>calls.push('visit',t),meet=(n,r)=>calls.push('meet',n,r),pick=t=>calls.push('pick',t),guideUnder=()=>bird
  const $=k=>k==='dialog[open]'?false:{click(){calls.push(k)}},WORLDS=[{id:'a'},{id:'b'},{id:'c'}]
  const setWorld=w=>calls.push('world',w),openIndex=n=>calls.push('index',n),shut=()=>calls.push('shut')
  const addEventListener=(type,fn)=>{if(type==='keydown')keydown=fn}
  const cam={k:1,x:0,y:0,world:(x,y)=>[x,y],zoom:(...v)=>calls.push('zoom',...v)}
  const S=app.last={cam,view:{},marks:[],places:[],hits:[],base:'nest',at:id=>S.places[id],birth:id=>S.at(id).born}
  `+extract(app,'function under(', "canvas.addEventListener('wheel'") + extract(app,"addEventListener('keydown', e => {","/* ── live:")+
 String.raw`const palette={grid:'g',ink:'i',bg:'b'},shade=new Proxy({},{get:(obj,k)=>String(k)})
 const devicePixelRatio=1.25,bookmarks=new Set([143,16,31,104,88]),clamp=(x,a,b)=>Math.min(b,Math.max(x,a)),color=r=>r.label
 const Path2D=function(path){this.path=path}
 const c=new Proxy({measureText:t=>({width:t.length*7})},{get:(o,k)=>o[k]||((...args)=>calls.push([k,...args])),set:(o,k,v)=>{calls.push([k,v]);return true}})
 const mockCanvas={getContext:()=>c,clientWidth:800,clientHeight:40,getBoundingClientRect:()=>({top:0,left:0})}
 let chosen,axis,v,data,width
 `+extract(timeline,'  function surface(canvas)','  function drawRuler()')+extract(timeline,'  function drawLane(r)','  function drawOverview()')+
 extract(timeline,'  function drawProgress(canvas)','  function drawTrend()')+extract(timeline,'  function hit(ev)','  function hover(ev)')+extract(timeline,'  function step(dir)','  function advance(dt)')+
 String.raw`let tabs='',listItems=[],popup=false
 const dock={contains:()=>true},detail={hidden:true},document={querySelector:()=>null},visibleEvents=()=>listItems
 const seek=(t,e)=>calls.push('seek',t,e?.i),play={click:()=>calls.push('play')},fitAll=()=>calls.push('fit'),toEnd=()=>calls.push('end')
 const dismiss=()=>calls.push('dismiss'),closeDetail=()=>calls.push('close'),openPanel=p=>calls.push('panel',p),zoom=z=>calls.push('zoom',z)
 const mapKey=keydown
 `+extract(timeline,"  addEventListener('keydown',ev=>{","\n  function paint(S)")+
 String.raw`return {S,cam,under,whoUnder,canvas,setBird:v=>bird=v,read:()=>calls.splice(0),render(d,beg,end,w,h,mode){
  data=d;chosen=d.events[31]
  axis=DriveTime.scale(d.times,d.times.at(-1),mode)
  v=DriveTime.view(axis,beg,end);width=mockCanvas.clientWidth=w;mockCanvas.clientHeight=h
  drawProgress(mockCanvas)
  ticks=[{x:120.1}];breaks=[{x:12,end:40}]
  for(const r of d.rows){
    r.canvas=mockCanvas
    drawLane(r)
    mockCanvas.lane=r
    for(let x=0;x<w;x+=12)calls.push(hit({target:mockCanvas,clientX:x,clientY:6})?.e.i??-1)
    calls.push(r.hits.map(t=>[t.a,t.b,t.y,t.h,t.e.i,t.points?.map(p=>p.i)]))
  }
  return calls.splice(0)
 },key(e,tape,bits,t,i){
   listItems=data.events
   chosen=listItems[i];app.t=t
   popup=bits&1;detail.hidden=!(bits&2);tabs=bits&4?'events':''
   e.target={closest:k=>k==='button'&&!!(bits&8),matches:()=>!!(bits&8)}
   e.preventDefault=()=>calls.push('prevent');e.stopImmediatePropagation=()=>calls.push('stop')
   if(tape)keydown(e);else mapKey(e)
   return calls.splice(0)
 }}
})()`)
}
const left=setup(old,false),right=setup(love,true)
function same(a,b){
 if(typeof a==='number'&&typeof b==='number'){assert.ok(Math.abs(a-b)<1e-7,a+' differs from '+b);return}
 if(Array.isArray(a)&&Array.isArray(b)){assert.equal(a.length,b.length);for(let i=0;i<a.length;i++)same(a[i],b[i]);return}
 assert.deepStrictEqual(plain([a]),plain([b]))
}
for(const [start,end,w,h] of [[0,70,800,32],[0,1800,1200,60],[38,878,451,23],[1450,1560,1024,45]]){
 for(const mode of ['linear','parabolic'])same(left.render(a,start,end,w,h,mode),right.render(b,start,end,w,h,mode))
}
console.log('PASS original drawLane, drawProgress canvas operations and hit rectangles across eight timeline windows')
for(let i=0;i<90;i++){
 const p={id:i,x:pick(600),y:pick(400),born:pick(4)/4}
 const h=[pick(600),pick(400),'agent'+i,20,pick(2)?null:{w:50,h:15,small:pick(2),run:'r'+i}]
 for(const q of [left,right]){q.S.places.push(p);q.S.hits.push(h);if(i%6===0)q.S.marks.push([p.x,p.y,p.id,14])}
}
for(let i=0;i<4096;i++){
 const k=.04+pick(500)/100,x=pick(600),y=pick(400)
 for(const q of [left,right]){q.S.base=i%2?'nest':'streets';q.cam.k=k}
 same(left.under(x,y),right.under(x,y));same(left.whoUnder(x,y),right.whoUnder(x,y))
}
for(let i=0;i<140;i++){
 const actions=['pointerdown',...(i%3?[]:['pointerdown']),...(i%5?['pointermove']:[]),i%7?'pointerup':'pointercancel',...(i%3?[]:['pointerup'])]
 actions.forEach((type,index)=>{
  const e={type,pointerId:index===0?1:i%3===0&&index===1?2:type==='pointerup'&&index===actions.length-1&&i%3===0?2:1,clientX:pick(600),clientY:pick(400)}
  for(const q of [left,right]){q.setBird(i%6===0);q.canvas['on'+type](e)}
  same(left.read(),right.read());same(left.cam.x,right.cam.x);same(left.cam.y,right.cam.y)
 })
}
console.log('PASS 4096 map selections and 140 pointer sequences')
const keys=[' ','0','1','2','3','i','I','Escape','Home','End','ArrowRight','ArrowLeft','/','F','f','+','=','-','?']
for(let i=0;i<4096;i++){
 const e={key:keys[pick(keys.length)],metaKey:!pick(5),ctrlKey:!pick(5),shiftKey:!pick(4)}
 const t=pick(1300),j=pick(a.events.length)
 const args=[i%2,pick(16),i%3?t:a.events[j].t,j]
 same(left.key({...e},...args),right.key({...e},...args))
}
console.log('PASS 4096 toolbar and timeline keyboard dispatches including simultaneous marker selection')
if(process.argv.includes('--timing')){
 const rounds=12,kernels={
  model:q=>{const m=q.dt.model(journal);return m.events.length+m.intervals.length},
  map:q=>{const type=q===old?left:right;let count=0;for(let i=0;i<2000;i++){count+=!!type.under((i*43)%600,(i*19)%400);count+=!!type.whoUnder((i*43)%600,(i*19)%400)}return count},
  tape:q=>{const type=q===old?left:right,m=q===old?a:b;return type.render(m,0,1800,1060,32,'parabolic').length}
 }
 const median=v=>v.sort((a,b)=>a-b)[v.length>>1]
 for(const [name,fn] of Object.entries(kernels)){
  const legacy=[],compiled=[]
  for(let i=0;i<rounds+6;i++){
   const order=i%2?[love,old]:[old,love],signature=[]
   for(const q of order){
    const start=process.hrtime.bigint()
    signature.push(fn(q))
    const delta=Number(process.hrtime.bigint()-start)/1e6
    if(i>=6)(q===old?legacy:compiled).push(delta)
   }
   assert.equal(signature[0],signature[1])
  }
  console.log(name,JSON.stringify({rounds,jsMedianMs:median(legacy),loveMedianMs:median(compiled)}))
 }
}
