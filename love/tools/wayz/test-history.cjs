'use strict'
const {host,verify,extract}=require('./test-runtime.cjs'),vm=require('node:vm')
function harness(port){
 const {source,execute}=host(port),H=source('history.js')
 new vm.Script(H)
 return execute(`
 const EDGE_=74,TOP=78,Date={now:()=>100000000},performance={now:()=>1}
 const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),mix=(a,b,k)=>a+(b-a)*k,ease=x=>1-Math.pow(1-clamp(x),4)
 const calm=()=>false
 let trace=[],bindings={}
 const event=name=>(...args)=>trace.push([name,...args]),addEventListener=(k,fn)=>bindings[k]=fn
 const closerLook=event('closer'),choose=p=>{V.pick=p;trace.push(['choose',p])},near=event('near'),seek=event('seek'),close=event('close')
 const W={silent:x=>'quiet '+x},span=x=>x
 ${extract(H,'  /* Pieces of the time','  /* ── from the server')}
 ${extract(H,'  function under(', '  function build() {')}
 const cv={clientWidth:640,setPointerCapture:event('capture'),getBoundingClientRect:()=>({left:5,top:8}),classList:{remove:event('remove'),add:event('add'),toggle:event('toggle')}}
 const ovEl={setPointerCapture:event('ov-capture')},rowEl={scrollTop:0,scrollHeight:600,clientHeight:320,scrollTo:event('scroll'),addEventListener}
 const find={focus:event('focus'),matches:()=>true},other={matches:()=>false}
 const $$=box={find,map:cv,over:ovEl,rows:rowEl,sheet:{addEventListener},list:{}}
 let held=null;const fingers=new Map()
 ${extract(H,'    $$.find.oninput = seek;', '    new ResizeObserver(() => { if (V?.k)')}
 const key=bindings.keydown
 ${extract(H,"  addEventListener('keydown',","  addEventListener('click', e => { const b =")}
 function read(){
   return [trace.splice(0),V.a,V.k,V.pinned,V.all,V.pick,V.hit,held?.moved,rowEl.scrollTop,cv.title,box.list.hidden,find.value,!!way]
 }
 return {
  init(bits){
    V=fresh(bits&1?'map':'project','S');V.from=10000;V.scale=scaled(10000,100000,[[10055,12129],[20000,20400],[40800,43900],[70000,99980]],!!(bits&2))
    V.curve=bits&4?DriveTime.scale([0,1040,4000,50000,88888],90000,'parabolic'):null
    V.pick=bits&8?{kind:'session',row:'r2'}:null;V.hits=Array.from({length:bits%5},(_,i)=>({t:10500+i}))
    V.rows=Array.from({length:9},(_,i)=>({id:'r'+i,y:100+i*20,h:20}))
    V.spots=Array.from({length:22},(_,i)=>({x:i*16,y:100+i%4*5,w:48,h:60,low:i%3===0,what:{kind:'helper',h:{name:'actor'+i}}}))
    box.list.hidden=!!(bits&8);find.value=bits&16?'search':''
    V.over={a:0,k:.005}
    rowEl.scrollTop=0;rowEl.scrollHeight=bits&32?100:600
    way=null;fingers.clear();held=null;trace.length=0
    reach(bits&8?1e12:bits*117,.01+bits%5*.01)
    return read()
  },
  scale:scaled,
  run(type,id,x,y,bits,k){
   const ev={type,key:k,pointerId:id,clientX:x,clientY:y,offsetX:x-5,offsetY:y-8,target:bits&2?find:other,ctrlKey:!!(bits&4),metaKey:!!(bits&8),shiftKey:!!(bits&1),stopPropagation:event('stop'),preventDefault:event('prevent'),deltaX:id,deltaY:x-170}
   if(type==='wheel')bindings.wheel(ev)
   else if(type==='key')key(ev)
   else if(type==='escape')bindings.keydown(ev)
   else if(type==='glide'){show_(11600,41110);for(const at of [14,110,238,390,421,422]){gliding(at);trace.push([V.a,V.k])}}
   else if(type.startsWith('ov'))ovEl['on'+type.slice(2)](ev)
   else cv['on'+type](ev)
   return read()
  }
 }
 `)
}
const old=harness(false),love=harness(true)
let seed=16
function rand(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(n*seed/2**32)}
for(let j=0;j<256;j++){
 const rows=Array.from({length:j%51},()=>{const x=rand(500000);return [x-500,x+rand(2000)]})
 verify(old.scale(1000,431000,rows,true),love.scale(1000,431000,rows,true),'fold '+j)
}
const step=(...args)=>verify(old.run(...args),love.run(...args),args.join(':'))
const keys=['ArrowLeft','ArrowRight','+','=','-','0','/','ArrowUp','ArrowDown','Enter','Escape','a']
for(let i=0;i<512;i++){
 verify(old.init(i),love.init(i),'init '+i)
 const x=rand(440),y=rand(280),dx=rand(60)
 step('pointermove',1,x,y,i)
 step('pointerdown',1,x,y,i)
 if(i%5===0)step('pointerdown',2,x+33,y,i)
 step('pointermove',1,x+dx,y+i%11,i)
 if(i%5===0)step('pointerup',2,x+31,y,i)
 step(i%7?'pointerup':'pointercancel',1,x+dx,y,i)
 step('wheel',rand(400)-120,x,y,i)
 step('ovpointerdown',1,x,y,i)
 step('ovpointermove',1,x+dx,y,i)
 step('ovpointerup',1,x+dx,y,i)
 for(const key of keys)step('key',1,x,y,i%16,key)
 step('escape',1,x,y,i,'Escape')
 step('glide',1,x,y,i)
}
console.log('PASS 256 folded histories and 512 viewer sessions with hit priority, wheel, pinch, overview, key commands, search, escape and glide')
