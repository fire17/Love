'use strict'
const {host,verify,extract}=require('./test-runtime.cjs')
function harness(port){
 const {source,execute}=host(port),T=source('timeline.js')
 const resize=port?'    const io=LoveDrive.interaction;\n    const resizeClock=':'    if(!lastEnd || s.end<lastEnd'
 const cursor=port?'    const state=io.tapeCursor(axis,v,s,app,S.t)':'    const t=Math.min(s.end,S.t), x=v.x(t);'
 return execute(`
 const trace=[],call=k=>(...v)=>trace.push([k,...v])
 const clamp=(x,a=0,b=1)=>Math.min(b,Math.max(a,x)),story={board:true,t0:50,end:2610},app={story,t:0,playing:true,tracking:'Following'}
 const rate={value:'0'},pinned=()=>app.story?.board&&app.pinned,relative=true,weight={value:45}
 const data={times:[0,20,24,25,145,345,653,1111,1115,1300,2500,2600],base:0,events:[]}
 let mode='linear',axis,v,range,dirty,lastEnd,loop,skip,reportKey,tabs='',size='normal',solo='',listCount,listItems
 const viewport=()=>{v=DriveTime.view(axis,...(range||[0,axis.end]))}
 const jump=call('jump'),toEnd=call('end'),windowAt=call('window'),setPlaying=b=>app.playing=b,speed=call('speed')
 const nodes={},$=k=>nodes[k]??={querySelectorAll:()=>[]},text=(n,v)=>n.text=v,clock=t=>String(t),play={},back={}
 const cursor={style:{},classList:{toggle:call('class')},setAttribute:call('aria')}
 const sizeDock=x=>{size=x;trace.push(['size',x])},results={},panel={},pressed=(_,flag)=>trace.push(['pressed',flag]),find={value:'',focus:call('focus')},filter={}
 const closeDetail=call('close'),dismiss=call('dismiss'),bookmarks=new Set([2,3]),hidden=new Set()
 ${extract(T,'  function advance(dt){','  play.onclick=')}
 ${extract(T,"  let priorSize='';","  for(const b of $('#dt-tabs').querySelectorAll('[data-panel]')) b.onclick=")}
 ${extract(T,'  const visibleEvents=()=>','  function buildRows()')}
 ${extract(T,'  function updateList(reset=true){','    if(reset)listCount=60;')}
 }
 function render(S){
  const s=S.story
  ${extract(T,resize,'    if(rebuilt)buildRows();')}
  ${extract(T,cursor,'  function snapshot()')}
 return {
  run(t,flags,r,dt,bound){
   mode=flags&1?'parabolic':'linear';skip=!!(flags&2);loop=!!(flags&4);app.pinned=!!(flags&8);story.ended=!!(flags&16);app.playing=!(flags&32);app.t=t;rate.value=String(r)
   story.end=bound;lastEnd=2610;axis=DriveTime.scale(data.times,lastEnd,mode);range=flags&64?[100,1190]:null;viewport()
   advance(dt)
   play.ariaLabel=app.playing?'Pause':'Play'
   render({story,t:app.t})
   return [app.t,app.playing,app.pinned,lastEnd,range,parseFloat(cursor.style.left),play.ariaLabel,back.hidden,trace.splice(0)]
  },
  panel(target,flag,kind){
   data.events=['step','drive','block','landmark'].map((k,n)=>({kind:k,n,rows:[n%2?'a':'b'],title:n===2?'דוגמה':'test'}))
   solo=flag&1?'b':''
   if(flag&2)hidden.add('a');else hidden.clear()
   find.value=flag&4?'TEST':'';filter.value=kind
   openPanel(target)
   return [trace.splice(0),size,tabs,panel.hidden,results.hidden,visibleEvents().map(e=>e.n),listItems?.map(e=>e.n)]
  }
 }
 `)
}
const old=harness(false),love=harness(true)
for(let i=0;i<4096;i++){
 const x=[0,24.75,26,104,136,144.251,145,300,1189,1190,2000,2609.99,2610,2611][i%14]
 const args=[x,(i*17+Math.floor(i/4))%128,[0,1,1.5,10,20,30][i%6],[.017,.1,1,20,160][i%5],[14,2609.99,2610,2610.5,2611,3100][i%6]]
 verify(old.run(...args),love.run(...args),'clock '+args.join('/'))
}
for(let i=0;i<256;i++){
 const args=[['saved','review','','events','saved',''][i%6],Math.floor(i/3)%8,['','drive','block','step','landmark'][i%5]]
 verify(old.panel(...args),love.panel(...args),'panel '+args.join('/'))
}
console.log('PASS 4,096 playback transitions through gaps, loops, pinning and resizes, plus 256 panel, filter and restore sequences')
