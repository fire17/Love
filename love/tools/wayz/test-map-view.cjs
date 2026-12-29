'use strict'
const {host,verify,extract}=require('./test-runtime.cjs')
function harness(port){
 const {source,execute}=host(port)
 return execute(`
 let innerWidth=0,innerHeight=0,app,bits,story,points,L,opts
 const calls=[],clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),ease=x=>1-Math.pow(1-clamp(x),4),mix=(a,b,k)=>a+(b-a)*k
 const baseOf=w=>w.id,chosenOf=s=>new Map(),mainRoad=(S,p)=>p.id%5,partsAt=()=>[],gated=(S,p)=>p.id%7===0
 const ids=['#sign','#card','#index','#pace','#paces']
 const $=id=>({hidden:!!(bits&(1<<ids.indexOf(id))),getBoundingClientRect:()=>({right:212,bottom:id==='#sign'?141:91,top:innerHeight-86})})
 const projectRoute={current:()=>({id:3})},window={},director={frame:S=>calls.push(['director',S.view])}
 const document={body:{classList:{contains:()=>!!(bits&256)}}}
 class Camera{
  constructor(){this.free=false;this.x=0;this.y=0;this.k=.8}
  toward(...args){calls.push(args);return 3}
 }
 ${extract(source('app.js'),'function moment(dt) {','/* every road there is now')}
 function init(base,count,live){
  points=Array.from({length:count},(_,id)=>({id,needs:[id+1]}))
  const g={places:new Map(points.map(p=>[p.id,p])),areas:new Map(),maps:[{id:1,end:2}]}
  L={spots:new Map(),starts:count%3?new Map([[1,{x:22,y:25}]]):new Map(),blocks:[],left:-102,right:480}
  story={id:'s',graph:()=>g,settled:()=>g,connected:false,again:{s:20},graphs:new Map([[2,g]]),count:()=>1,live,board:live,ops:[],notes:[],cover:()=>new Map(),born:id=>Number(id)%22+2,place:id=>({state:['driving','mapped','blocked'][id%3],drive:id%6*.1}),signs:id=>({question:id%9===0}),over:id=>id%3===0,people:()=>[{name:'A',is:'works'}],chapter:()=>({name:bits&512?'Map':'Drive'}),halted:()=>0}
  app={story,now:4,world:{id:base,layout:()=>L},layouts:new Map(),pos:new Map(),cams:new Map(),flyers:new Map([['A',{x:4,y:18}]]),pulse:{},pinned:true,follow:true}
 }
 return {
  init,
  frame(b,t,dt,w,h){
   bits=b;innerWidth=w;innerHeight=h;app.t=t
   window.director=bits&64?director:null;story.connected=!!(bits&128)
   for(const p of points)L.spots.set(p.id,{x:p.id*41-t,y:p.id%5*100+t,flip:p.id%2,from:p.id%3?t:undefined})
   if(t%5===0)story.ops.push({t:t-.25,o:{op:'drop',id:t%8}})
   const S=app.last=moment(dt)
   return [S.view,S.full,S.fit,S.gliding,[...app.pos],calls.splice(0),S.places.map(p=>p.id),Array.from({length:8},(_,i)=>S.fade(i))]
  }
 }
 `)
}
const left=harness(false),right=harness(true)
let count=0
for(const world of ['streets','nest','lines'])for(const size of [0,3,20,87])for(const live of [false,true]){
 left.init(world,size,live);right.init(world,size,live)
 for(let i=0;i<100;i++){
  const args=[(i*37)%1024,i%42,[0,.001,.033,.05,.1][i%5],[350,760,761,960,1440,2300][i%6],[380,690,900,1200][i%4]]
  verify(left.frame(...args),right.frame(...args),[world,size,live,...args].join(','));count++
 }
}
console.log('PASS',count,'moment frames across three maps, idle layouts, narrow and wide viewports, fading, board and project follow')
