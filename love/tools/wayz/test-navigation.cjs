'use strict'
const {host,verify,extract}=require('./test-runtime.cjs'),vm=require('node:vm')
function harness(port){
 const {source,execute}=host(port),D=source('director.js'),N=source('navigation.js'),M=source('menu.js'),L=source('label-views.js'),G=source('geography.js')
 for(const s of [D,N,M,L,G])new vm.Script(s)
 return execute(`
 const trace=[],call=name=>(...data)=>trace.push([name,...data]),now=()=>100
 const flags={bits:0},enabled=()=>!(flags.bits&1),wayzHome={active:()=>!!(flags.bits&2)}
 const window={wayzHome,mapMotion:{stop:call('stop'),setFull:call('full')},wayzNav:{panel:call('panel')},geography:{open:(name,S,on)=>trace.push(['open',name,on]),close:call('close')}}
 const popup={hidden:false},card={hidden:false},route={focus:call('focus')},sharedRoutes={camera:call('shared')},driveTimeline={toEnd:call('end')}
 const story={board:true,ended:false},app={story,last:{story,cam:{free:false}},pinned:false,follow:true},shut=call('shut'),openIndex=call('openIndex')
 const $=q=>!!(flags.bits&4),document={},save=call('save'),panel=call('panel'),picked=()=>'',cfg={idle:35}
 let listener,opened,hold,manual,shot,lastKey,returning,lastPick,target,prefs,rows,seen=new Map()
 const addEventListener=(name,fn)=>listener=fn
 ${extract(D,'  function focus(id,type=', '  function north(S)')}
 ${extract(D,"  addEventListener('keydown',e=>{","  function panel(tab=")}
 const directorKey=listener
 ${extract(N,"  addEventListener('keydown',e=>{","  return {paint,")}
 const navKey=listener
 const menuKey=(()=>{
  const rows=()=>Array.from({length:4},(_,i)=>({focus:call('nav'+i)})),box={addEventListener},open=call('menuopen'),knob={focus:call('knob')}
  ${extract(M,"  box.addEventListener('keydown', e => {","  document.addEventListener('pointerdown'")}
  return listener
 })()
 const labelKey=(()=>{
  const panel={contains:()=>!(flags.bits&256),addEventListener},options=[['one'],['two'],['three'],['four']],select=call('select'),mode='two'
  const buttons=new Map(options.map(([n])=>[n,{focus:call(n)}])),close=call('close')
  ${extract(L,"  panel.addEventListener('keydown',e=>{","  function frame(S)")}
  return listener
 })()
 const geoKey=(()=>{
  const active=enabled,up=call('up'),editing=()=>!!(flags.bits&128),mapMotion={key:e=>{trace.push('key');return e.key==='ArrowRight'}},director={go:call('go')}
  ${extract(G,"  addEventListener('keydown',e=>{","  addEventListener('resize',()=>{if(active())")}
  return listener
 })()
 const cross=(bounds,cam,motion,S)=>{
  let approach=1
  ${extract(D,'    // Smoothly pull back','    S.gliding=cam.toward(')}
  return [bounds,approach]
 }
 return {
  key(i,bits,key,action){
   flags.bits=bits;app.story.board=!(bits&512);app.story.routes=!!(bits&2048)
   app.pinned=!!(bits&8);app.story.ended=!!(bits&256);app.follow=!!(bits&32);app.goto='target';app.last.cam.free=true
   hold=!!(bits&8);manual=bits&32?{type:bits&64?'detail':'free'}:null;target='t';lastPick='s'
   prefs={mode:bits&16?'manual':'smart',adapt:!!(bits&4),idle:bits%64};rows=[{id:'p',reason:'Driving',tier:bits%3}]
   popup.hidden=!!(bits&128);card.hidden=!!(bits&8);opened=!!(bits&32);returning=0;lastKey=''
   const event={key,metaKey:!!(bits&32),ctrlKey:!!(bits&64),repeat:!!(bits&8),altKey:!!(bits&16),target:{closest:()=>!!(bits&1024),matches:()=>!!(bits&1024)},stopPropagation:call('stop'),stopImmediatePropagation:call('now'),preventDefault:call('prevent')}
   if(action)go(action);else [directorKey,navKey,menuKey,labelKey,geoKey][i](event)
   return [trace.splice(0),app.pinned,app.follow,app.goto,app.last.cam.free,popup.hidden,manual,hold,lastPick,returning,timeout()]
  },cross
 }
 `)
}
const left=harness(false),right=harness(true)
const keys=['a','A','o','n','z','g','Escape','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','0','Enter','B']
for(let i=0;i<16384;i++){
 const args=[i%5,(37*i+Math.floor(i/5))%4096,keys[(i*11+Math.floor(i/17))%keys.length]]
 verify(left.key(...args),right.key(...args),'key '+args.join('/'))
}
const actions=['settings','hold','places','auto','center','detail','overview','north','free']
for(let i=0;i<1024;i++){
 const args=[0,(i*173)%4096,'',actions[i%9]]
 verify(left.key(...args),right.key(...args),'action '+args.join('/'))
 const view={view:{w:350+i%900}},cam={ready:!!(i%4),k:.05+i%30/10,x:i%7,y:i%3},motion={matches:!!(i%11===0)},bounds={x:i-89,y:80,w:320+i%33,h:194}
 verify(left.cross(bounds,cam,motion,view),right.cross(bounds,cam,motion,view),'cross '+i)
}
console.log('PASS 16,384 key dispatches across director, navigation, menu, labels and geography, 1,024 camera commands and approach frames')
