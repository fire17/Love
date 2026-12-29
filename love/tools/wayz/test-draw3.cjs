// Compare the original Wayz Canvas functions against the installed Love
// Wasm and timeline adapter. No live data, no network requests, no masks.
'use strict'
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core')
const fs=require('node:fs'),path=require('node:path')
const {page,modules}=require('./test-events.cjs')
const source=(port,file)=>port?modules[file]:fs.readFileSync(path.join(page,file),'utf8')
function fragment(text,first,last){
 const i=text.indexOf(first),j=text.indexOf(last,i+first.length)
 if(i<0||j<=i)throw Error('Cannot locate '+first)
 return text.slice(i,j)
}
function harness(port){
 const T=source(port,'timeline.js')
 return [
  "'use strict';",
  port?modules['events.js']:'const LoveDrive=null;',
  source(port,'timeline-data.js'),
  fragment(T,'  function surface(canvas)','  function drawLane(r)'),
  fragment(T,'  const pad=n=>','  let story, data, axis'),
  fragment(T,'  function clock(t','  function rangeText()'),
  fragment(T,'  function drawLane(r)','  // Positions kept outside'),
  fixture.toString().slice(fixture.toString().indexOf('{')+1,-1)
 ].join('\n')
}
function fixture(){
 const clamp=(v,a,b)=>Math.min(b,Math.max(a,v))
 const overview=document.createElement('canvas')
 const ruler=document.createElement('canvas')
 const mobile=()=>width<700
 let relative=false
 const canvas=document.createElement('canvas')
 document.body.append(canvas,overview,ruler)
 const palette={line:'#818df0',grid:'#387abc28',bg:'#1c394d',key:'#345a90',ink:'#e7e9f3',soft:'#82735e'}
 const kinds='drive step change layer wait arrive block tool reply landmark chapter request decision state plan'.split(' ')
 const shade=Object.fromEntries(kinds.map((k,i)=>[k,['#ce93bd','#17a34a','#e5484d','#7f9ae1','#c4b045'][i%5]]))
 const color=r=>r.kind==='agent'?'#14c786':shade[r.kind]
 const bookmarks=new Set([0,1,5,7,14,16,20,21,32,60,207,500,701])
 let chosen,axis,v,width,data
 function read(canvas){
  return canvas.getContext('2d').getImageData(0,0,canvas.width,canvas.height).data
 }
 function resize(c,w,h){
  c.style.width=w+'px'
  c.style.height=h+'px'
 }
 return (kind,w,h,mode,start,end,pass)=>{
  width=w
  resize(canvas,w,h);resize(overview,w,27);resize(ruler,w,23)
  const points=Array.from({length:pass===2?901:63},(_,i)=>({
   n:i,i,t:Math.floor(i/(pass===2?15:1))*8+(i>19*(pass===2?15:1)?360:0),kind:kinds[(i+pass)%kinds.length]
  }))
  chosen=points[pass===2?500:14]
  data={times:points.map(e=>e.t),base:pass?1765800000:0};relative=pass===1
  axis=DriveTime.scale(data.times,910,mode)
  v=DriveTime.view(axis,start,end)
  if(kind==='ruler'){drawRuler();return [read(ruler),[]]}
  ticks=DriveTime.ticks(v,w,0,78)
  breaks=axis.gaps.map(g=>({x:px(g.a),end:px(g.b)})).filter(g=>g.end>g.x+12)
  if(kind==='overview'){drawOverview();return [read(overview),[]]}
  const spans=Array.from({length:[1,2,6,0][pass]},(_,i)=>({
   a:i*63,b:i%2?null:500+i*63,e:points[i],kind:['drive','wait','block'][i%3],
   title:i%2?'אבגדה — כותרת ארוכה למדי':'A deliberately long workflow title for clipping and ellipsis '+i
  }))
  const r={kind,canvas,points,spans}
  drawLane(r)
  return [read(canvas),r.hits.map(q=>[q.a,q.b,q.y,q.h,q.e.i,q.span?.row,q.points?.map(p=>p.i)])]
 }
}
async function run(){
 const wasm=fs.readFileSync(process.env.DRIVE_WASM||path.join(__dirname,'drive.wasm')).toString('base64')
 const browser=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',timeout:120000,args:['--disable-background-networking']})
 try{
  const p=await browser.newPage()
  const report=await p.evaluate(({ref,test,wasm})=>{
   const core=new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob(wasm),c=>c.charCodeAt(0)))).exports
   const make=(code,scale)=>new Function('exportsForTest','devicePixelRatio',code)(core,scale)
   let frames=0,hits=0,channels=0,delta=0
   for(const dpr of [1,1.25,2]){
    const a=make(ref,dpr),b=make(test,dpr)
    for(const mode of ['linear','parabolic'])for(const [pass,args] of [
      [1030,48,0,910],[641,36,34,784],[377,28,116,876],[157,40,0,41]
    ].entries())for(const kind of ['agent','tool','reply','plan','state','drive','change','layer','overview','ruler']){
     const [w,h,start,end]=args,key=[kind,w,h,mode,start,end,pass]
     const [x,xh]=a(...key),[y,yh]=b(...key)
     if(x.length!==y.length||xh.length!==yh.length)throw Error('Size mismatch '+key)
     for(let i=0;i<x.length;i++)if(x[i]!==y[i])throw Error('Channel mismatch '+[dpr,...key,i,x[i],y[i]])
     for(let i=0;i<xh.length;i++){
      for(let k=0;k<4;k++)delta=Math.max(delta,Math.abs(xh[i][k]-yh[i][k]))
      if(delta>1e-7||JSON.stringify(xh[i].slice(4))!==JSON.stringify(yh[i].slice(4)))throw Error('Hit mismatch '+[dpr,...key,i])
     }
     frames++;hits+=xh.length;channels+=x.length
    }
   }
   return {frames,channels,hits,maxHitDelta:delta}
  },{ref:harness(false),test:harness(true),wasm})
  console.log(JSON.stringify({...report,chrome:browser.version()}))
 }finally{await browser.close()}
}
run().catch(error=>{console.error(error);process.exitCode=1})
