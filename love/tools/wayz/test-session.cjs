'use strict'
const {host,verify,extract}=require('./test-runtime.cjs')
const vm=require('node:vm'),assert=require('node:assert/strict')
function harness(port){
 const {source,execute}=host(port),A=source('home.js'),B=source('station.js'),C=source('layers.js')
 for(const file of [A,B,C]){
  new vm.Script(file)
  if(port)assert.ok(file.includes('LoveDrive.interaction'),'Missing Love binding')
 }
 return execute(`
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),mix=(a,b,k)=>a+(b-a)*k
 let trace=[],now=0,log=k=>(...v)=>trace.push([k,...v]),clicks={},dialog=null
 const performance={now:()=>now},on=(name,f)=>clicks[name]=f,addEventListener=on,window={},parent={}
 const geography={active:()=>!!(flags&16)},labelViews={visible:()=>!!(flags&32)},stationZoom={active:()=>!!(flags&64)},active=()=>!!(flags&128)
 const director={mode:()=>'free',focus:log('focus')},history={back:log('back')},location={}
 const store=log('store'),read=()=>record,screen={replaceChildren:log('clear')},query={focus:log('query')}
 const remember=log('remember'),rememberURL=log('url'),show=log('show'),setWorld=log('world'),open=log('home'),close=log('close')
 const WORLDS=[{id:'world'}]
 let app,record,last='',previous,startPanel,lastWrite,flags,viewing,chosen,returning
 ${extract(A,'  const cameraKey=',"  addEventListener('pagehide'")}
 ${extract(A,'  function resume(){',"  root.addEventListener('keydown'")}
 const levels={},$=()=>null,within=p=>p.nested,mapMotion={stop:()=>{}},shut=()=>{}
 const el=tag=>{const obj={append(){},show(){},close(){},remove(){},focus(){},style:{},closest(){},addEventListener:(n,f)=>obj[n]=f};if(tag==='dialog')dialog=obj;return obj}
 const document={body:{append(){},classList:{add(){},remove(){}}}},reduced={matches:false}
 director.resetIdle=()=>{}
 const station=(()=>{
 ${extract(B,port?'  const io=LoveDrive.interaction;':'  let session,loading,','  function button(id)')}
 ${extract(B,'  function approach(S','  function load(){')}
 const load=()=>new Promise(()=>{})
 ${extract(B,'  function leave(action)','  const reduced=')}
 ${extract(B,'  function center(S)','  function paint(S)')}
 return {approach,center,leave,open,session:()=>session}
 })()
 let innerWidth,stack
 function geometry(S,p,x,y,left,right,top,bottom){
 ${extract(C,'    stack.hidden=false;\n    ', '  // The same collision pass')}
 return {
  home(i,opts){
   flags=i;trace=[];last='';lastWrite=0;now=opts[0];chosen='a';viewing=!!(i&1);returning=!!(i&2)
   const story={id:'a',t0:42,board:!!(i&4),routes:!!(i&8)}
   app={story,world:{id:'world'},boards:new Map([['a',story],['b',{id:'b',t0:28}]]),pinned:!!(i&2),board:'a',goto:i&512}
   const S=app.last={story,cam:{ready:!!(i&1),x:1,y:2,k:.4},full:{x:0,y:0,w:10,h:10}}
   record=opts[1];startPanel=opts[2];history.state={fromDrive:i&4?'a':'b',wayzHome:!!(i&8)}
   save(S,!!(i&256));save(S);restore(S);restore(S)
   location.hash='#streets/'+(i&16?'live':'demo')+'/'+opts[3]
   resume();clicks.popstate({state:i&32?{wayzHome:true,source:'b'}:null});visit(opts[3],i&64?'x':'')
   return [trace,S.cam,app.goto,lastWrite,viewing,returning]
  },
  layer(x,y,width,bottom,height,drive){
   trace=[];innerWidth=width
   stack={style:{setProperty:log('property')},offsetHeight:height,classList:{toggle:log('toggle')}}
   geometry({life:()=>({state:drive?'driving':'away'})},{id:1},x,y,6,width,60,bottom)
   return [trace,stack.style.width,stack.style.maxHeight,stack.style.left,stack.style.top]
  },
  station(i){
   flags=0;now=5000*i;trace=[];reduced.matches=!!(i&1)
   const story={board:true},places=[{id:'c',x:14,y:100,nested:!!(i&2)},{id:'b',x:70,y:100},{id:'a',x:70,y:100}]
   const S={story,w:710,h:622,view:{x:8,y:2,w:430,h:500},cam:{screen:(x,y)=>[x,y],k:i%4?.17:2.3,x:9,y:28},
     places,at:id=>places.find(p=>p.id===id),g:{places:new Map(places.map(p=>[p.id,p]))}}
   app={story,last:S};let states=[]
   function snapshot(){const state=station.session(),style=state?.dialog.style
    states.push([state?.id,S.cam.x,S.cam.y,S.cam.k,S.gliding,parseFloat(style?.left)||0,parseFloat(style?.top)||0,parseFloat(style?.transform.split('scale(')[1])||0])}
   for(const [dx,dt,amount] of [[i%3?14:125,0,.1],[i%5?14:70,i%2?450:451,.031],[70,70,.15]]){
    now+=dt;station.approach(S,dx,100,amount);snapshot()
   }
   assertActive()
   function assertActive(){if(!station.session())throw Error('No station after approach')}
   for(const dt of [0,13,82,200,100,8]){now+=dt;station.center(S);snapshot()}
   const event={target:{matches:()=>!!(i&32),closest:()=>!!(i&16)},ctrlKey:!!(i&4),metaKey:!!(i&8),
     preventDefault:log('prevent'),stopPropagation:log('stop'),key:i&1?'-':'Escape'}
   if(i%3===0){dialog.onkeydown(event);snapshot()}
   if(i%3===1){
    for(const [name,d] of [['touchstart',100],['touchmove',72],['touchmove',71]]){
     dialog[name]({...event,touches:[{clientX:0,clientY:0},{clientX:d,clientY:0}]});snapshot()
    }
   }
   if(i%3===2){
    for(const deltaY of [-1,23,12,63,2,102]){
     now+=i&64?380:381
     dialog.wheel({...event,deltaY,deltaMode:i&128?1:0,target:i&256?dialog:event.target});snapshot()
     if(!station.session())break
    }
   }
   station.leave();snapshot();now+=479;station.approach(S,70,100,.2);snapshot();now++;station.approach(S,70,100,.2);snapshot();station.leave()
   return [trace,states]
  }
 }
 `)
}
const a=harness(false),b=harness(true)
for(let i=0;i<4096;i++){
 const v=[-10.01,-10,0,12,20,20.01],k=[.002,.001,3.2,3.201,1],name=['free','detail','street','x']
 const record=[i%11?'a':'z',i%13?42:11,i%7?'world':'other',v[i%6],v[(i*7+1)%6],k[(i>>2)%5],name[(i>>4)%4]]
 const args=[[1499,1500,1501][i%3],i%17?record:null,['','home','routes'][(i>>6)%3],['a','b','missing'][(i>>5)%3]]
 verify(a.home(i%1024,args),b.home(i%1024,args),'Home '+i)
 const l=[(i*13)%870,(i*11)%1010,[60,400,760,761,1220][i%5],(i*17)%930,(i*23)%510,!!(i&4)]
 verify(a.layer(...l),b.layer(...l),'layer '+i)
 if(i<1024)verify(a.station(i),b.station(i),'station '+i)
}
for(const k of [.0019,.002,3.2,3.21,Infinity,NaN,'2',null]){
 for(const mode of ['free','street','detail','invalid']){
  for(const x of [-10.1,-10,0,20,20.1]){
   const inputs=[1500,['a',42,'world',x,5,k,mode],'','a']
   const expected=a.home(6,inputs)
   verify(expected,b.home(6,inputs),'stored camera')
   if(x===0&&k===.002&&mode==='detail')assert.strictEqual(expected[1].ready,true)
  }
 }
}
console.log('PASS 160 stored camera boundary cases')
console.log('PASS 4,096 Home navigation sequences, 4,096 waypoint card layouts and 1,024 station entry, gesture, animation and cooldown sequences')
