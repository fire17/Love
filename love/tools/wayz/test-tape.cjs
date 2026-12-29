'use strict'
const {host,verify,extract}=require('./test-runtime.cjs')
function harness(port){
 const {source,execute}=host(port),T=source('timeline.js')
 return execute(`
 const trace=[],nodes={},$=k=>nodes[k]??={style:{},hidden:true}
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),tip={},tape={setPointerCapture:id=>trace.push(['capture',id])}
 const ruler={clientWidth:740,getBoundingClientRect:()=>({left:24})},overview={...ruler,clientWidth:620},lane={...ruler}
 const lanes={clientHeight:100,scrollHeight:120,scrollTop:27}
 for(const item of [lane,overview])item.matches=()=>true
 const data={times:Array.from({length:777},(_,i)=>i*1.11+i%3*.2)}
 let axis,v,gesture,range,chosen,live,current
 const marker={i:0},points=[marker,{i:1},{i:2}]
 const pinned=()=>live,hit=()=>current,hover=()=>trace.push('hover'),pause=()=>trace.push('pause'),seek=t=>trace.push(['seek',t])
 const inspect=e=>trace.push(['inspect',e.i]),preview=e=>trace.push(['preview',e.i]),place=(_,x,y)=>trace.push(['tip',x,y]),duration=t=>t,hideTip=()=>trace.push('hide')
 const windowAt=(...x)=>trace.push(['window',...x]),setRange=(...x)=>trace.push(['range',...x])
 const palette={soft:'soft',bg:'bg',key:'key'},rect=(_, ...args)=>trace.push(['rect',...args])
 const c={fillRect:(...args)=>trace.push(['fillRect',...args]),stroke:()=>trace.push('stroke')},surface=()=>[c,overview.clientWidth,27]
 ${extract(T,'  function drawOverview()','  // Positions kept outside')}
 ${extract(T,'  const fraction=','  function hit(ev)')}
 ${extract(T,'  const fingers=new Map();','  tape.onpointerleave=')}
 return {
  start(bits){
   axis=DriveTime.scale(data.times,890,bits&1?'linear':'parabolic')
   range=bits&2?[100,600]:null;v=DriveTime.view(axis,...(range||[0,axis.end]))
   live=!!(bits&4);chosen=points[bits%4]
   lanes.scrollHeight=bits&8?200:70
   current=bits&16?{e:marker,points}:bits&32?{e:marker,span:true}:null
   trace.length=0;gesture=null;fingers.clear();lanes.scrollTop=27
  },
  run(type,x,y,id,bits){
   tape['on'+type]({type,clientX:x,clientY:y,pointerId:id,target:bits&64?overview:lane,button:0,shiftKey:!!(bits&128),preventDefault:()=>trace.push('prevent')})
   return [trace.splice(0),gesture?.kind,gesture?.edge,gesture?.offset,lanes.scrollTop,tip.textContent,{...$('#dt-brush').style},$('#dt-brush').hidden]
  },
  density(){drawOverview();return trace.splice(0)}
 }
 `)
}
const old=harness(false),love=harness(true)
const step=(...args)=>verify(old.run(...args),love.run(...args),args.join(','))
for(let i=0;i<2048;i++){
 const bits=i%256,x=[24,25,644,650,110,450,350,220,440,290,675,104,291][i%13],y=i%43
 const d=[0,2,3,4,5,6,-4,60,-100,220,-80][i%11]
 const multi=i%7===0
 old.start(bits);love.start(bits)
 if(i<16)verify(old.density(),love.density())
 step('pointerdown',x,y,1,bits)
 if(multi)step('pointerdown',x+30,y+12,2,bits)
 step('pointermove',x+d,y+(i%3?0:70),1,bits)
 if(multi){
  step('pointermove',x+20,y,2,bits)
  step('pointerup',x+20,y,2,bits)
  step('pointermove',x+d,y,1,bits)
 }
 step(i%9?'pointerup':'pointercancel',x+d,y,1,bits)
}
console.log('PASS 2,048 replay sequences, pinch, brush, ruler edges, tap cycling, cancellation and 16 overview canvas traces')
