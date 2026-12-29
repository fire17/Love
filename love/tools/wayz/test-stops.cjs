'use strict'
const {host,verify,extract}=require('./test-runtime.cjs')
function stops(port){
 const {source,execute}=host(port)
 return execute(`
 const Date={now:()=>2000000},events={},trace=[],sheet={open:false},$=()=>sheet
 const addEventListener=(k,fn)=>events[k]=fn,able=()=>true,pick=()=>{},meet=()=>{},openIndex=()=>{}
 const canvas={addEventListener,classList:{toggle:(...v)=>trace.push(v)},setPointerCapture:id=>trace.push(['capture',id])}
 const cam={k:.8,x:3,y:7,free:false,world:(x,y)=>[x,y],screen:(x,y)=>[x,y],zoom:(...args)=>trace.push(['zoom',...args]),toward:(...args)=>trace.push(['toward',...args])}
 const ctx=new Proxy({},{get:(o,k)=>(...args)=>trace.push([k,...args]),set:(o,k,v)=>{trace.push([k,v]);return true}})
 const say=(_,text,x,y)=>trace.push(['text',text,x,y]),roomAt=(S,id)=>({rx:id.length*12,ry:id.length*15%23})
 const story={id:'A',board:true,events:[],last:0,signs:id=>signs.get(id)||{},graph:()=>S.g},signs=new Map()
 const S={story,cam,view:{},places:[],g:{places:new Map()},at:id=>app.pos.get(id)}
 const app={example:'live',story,last:S,world:{id:'s'},pos:new Map(),now:10,cams:new Map([['s',cam]])}
 const under=(x,y)=>S.places.find(p=>p.x===x&&p.y===y)?.id||''
 const bar=()=>trace.push(['bar'])
 ${extract(source('pick.js'),'const picks =','/* ── the bar')}
 return {
    prepare(points,items){
      for(const p of points){
       S.places.push(p);app.pos.set(p.id,p);signs.set(p.id,p.sign);
       if(!p.removed)S.g.places.set(p.id,p)
      }
      story.events=items;story.last=items.length
    },
    status(rows){
      picks.lying.A=rows;
      return [[...standing(story)],groups(story)]
    },
    read(type,opt){
      if(type==='choose')choosing(opt)
      else if(type==='all')chooseAll(opt)
      else if(type==='box')return inside(opt)
      else if(type==='draw'){app.now=opt;stops(S)}
      else events[type]({type,button:0,pointerType:'mouse',preventDefault:()=>trace.push('prevent'),stopImmediatePropagation:()=>trace.push('stop'),...opt})
      return [trace.splice(0),[...picks.list],picks.says,picks.on,picks.down,picks.box,[...picks.touch],app.hover,cam.x,cam.y,cam.free]
    }
 }
 `)
}
let seed=41
function random(k){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/0x100000000*k)}
const left=stops(false),right=stops(true)
const points=Array.from({length:90},(_,i)=>({id:'p'+i,x:i%10*50,y:Math.floor(i/10)*40,who:['alpha','user','','you'][random(4)],needs:i%4?[]:['p'+(i+1)],removed:!random(9),oneway:!random(5),sign:{yes:random(2),no:!random(9)}}))
const ops=['drive','arrive','wait','back','change','step','block','place','gear','drop','ask']
const items=Array.from({length:2430},(_,i)=>({t:i*.69,by:'B',o:{op:ops[random(ops.length)],id:i%17?'p'+random(90):'',who:['','A','you','Z'][random(4)],rest:[null,undefined,false,true,0,1][random(6)],on:i%4?[]:['p3']}}))
for(const q of [left,right])q.prepare(points,items)
for(const rows of [undefined,[],[{ids:points.filter((p,i)=>i%2).map(p=>p.id)}]])verify(left.status(rows),right.status(rows))
function compare(type,options){verify(left.read(type,options),right.read(type,options),type+' '+JSON.stringify(options))}
for(let j=0;j<256;j++)compare('box',{x0:random(10)*50,x1:random(10)*50,y0:random(10)*40,y1:random(10)*40})
for(let j=0;j<512;j++){
 if(j%8===0)compare('choose',j%16===0)
 const x=random(10)*50,y=random(10)*40
 const e={pointerId:1,clientX:x,clientY:y,shiftKey:j%5===0,metaKey:j%7===0,button:j%9===0?2:0,pointerType:j%6?'mouse':'touch'}
 compare('pointerdown',e)
 if(j%6===0)compare('pointerdown',{...e,pointerId:2,clientX:x+6})
 compare('pointermove',{...e,clientX:x+[0,9,10,100,-125][j%5],clientY:y+(j%4?0:50)})
 if(j%11===0)compare('draw',9)
 compare(j%7?'pointerup':'pointercancel',e)
 if(j%6===0)compare('pointerup',{...e,pointerId:2})
 if(j%13===0)compare('keydown',{key:'Escape'})
}
compare('all',points.slice(0,21).map(p=>p.id))
compare('draw',9)
compare('draw',15)
console.log('PASS 2,430 stop records, 256 inclusive and reverse boxes, 512 pointer sequences, pinch, Escape, fit, selection ring commands and eligibility groups')
