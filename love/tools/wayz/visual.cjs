// Repeatable journal replay. Real pages, both renderers, no image masks.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [map,old,love]=process.argv.slice(2)
if(!/^own-[a-f0-9]{20}$/.test(map)||![old,love].every(s=>/^http:\/\/127\.0\.0\.1:\d+\/$/.test(s)))throw Error('Use loopback viewers only.')
const log=path.join(process.env.AGENTWAYZ_HOME||path.join(process.env.HOME,'.agentwayz'),'following',map,'maps',map+'.jsonl')
const events=fs.readFileSync(log,'utf8').trim().split('\n').map(JSON.parse)
const now=Math.floor(events.at(-1).t+1)
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,timeout:100000,args:['--disable-background-networking']})
 const images=[]
 try{
 for(const [i,origin] of [old,love].entries()){
  const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1}),p=await ctx.newPage()
  p.setDefaultTimeout(65000)
  p.on('pageerror',e=>console.log(i,'pageerror',e.message.slice(0,130)))
  const install=({m,entries,origin,instant})=>{
   if(location.origin!==origin||location.pathname!=='/app.html')return
   const RealDate=Date
   Date=class extends RealDate{constructor(...args){super(...(args.length?args:[instant*1000]))}static now(){return instant*1000}}
   let seed=528613
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
   let clock=200
   Object.defineProperty(performance,'now',{value:()=>clock})
   const raf=window.requestAnimationFrame.bind(window)
   window.requestAnimationFrame=fn=>fn.name==='frame'?0:raf(()=>fn(clock))
   window.advance=dt=>{clock+=dt;picture_(clock)}
   window.EventSource=class{
    constructor(){
     setTimeout(()=>{
      for(const d of [{map:m,events:entries},{can:['shown','decide','update','follow','camera','landmarks','openFile'],runs:'comparison'},{ready:true,clock:instant},{tracking:'Following',project:''},{now:{},planning:{},waits:'',clock:instant}])this.onmessage?.({data:JSON.stringify(d)})
     },10)
    }
    close(){}
   }
  }
  const boot='('+install.toString()+')('+JSON.stringify({m:map,entries:events,instant:now,origin:new URL(origin).origin}).replaceAll('<','\\u003c')+')'
  await p.route(origin+'app.html*', async route=>{
   const response=await route.fetch()
   const body=(await response.text()).replace('<head>',()=>'<head><script>'+boot+'</script>')
   await route.fulfill({response,body})
  })
  await p.goto(origin,{waitUntil:'domcontentloaded'})
  const f=await (await p.waitForSelector('iframe')).contentFrame()
  await p.waitForTimeout(1400);console.log("connected",i,await f.evaluate(()=>[typeof app,typeof advance,document.documentElement.className,typeof app==="object"?app.story?.last:0]))
  await f.waitForFunction(()=>typeof app!=='undefined'&&app.story?.last&&!document.documentElement.classList.contains('wayz-loading'))
  await f.evaluate(async()=>{await document.fonts.ready;setPlaying(false);jump(app.story.end-1);for(let i=0;i<28;i++)advance(100)})
  console.log('ready',i,await f.evaluate(()=>[app.t,app.story.last,app.last.g.places.size,typeof LoveDrive==='object'?LoveDrive.log.graphs:'original']))
  images.push([])
  for(const state of ['overview','zoom','pan','rewind','prior']){
   if(state==='zoom'){
    await p.mouse.move(728,497);await p.mouse.wheel(0,-325);await p.waitForTimeout(170)
    await f.evaluate(()=>{for(let i=0;i<45;i++)advance(100)})
   }
   if(state==='pan'){
    await p.mouse.move(708,472);await p.mouse.down();await p.mouse.move(936,538,{steps:12});await p.mouse.up()
    await f.evaluate(()=>{for(let i=0;i<16;i++)advance(33)})
   }
   if(state==='prior'){
    await f.evaluate(()=>{app.last.cam.free=false;app.last.cam.ready=false;jump(Math.max(0,app.story.end-600));for(let i=0;i<64;i++)advance(100)})
   }
   if(state==='rewind'){
    await f.evaluate(()=>{jump(app.story.end*.65);for(let i=0;i<32;i++)advance(100)})
   }
   await p.waitForTimeout(350)
   console.log(state,await f.evaluate(()=>[app.last.cam.x,app.last.cam.y,app.last.cam.k,app.now]))
   const file=state+'-'+i+'.png'
   images[i].push(await p.screenshot({path:file,animations:'disabled'}))
  }
  await ctx.close()
 }
 for(let i=0;i<5;i++)console.log(['overview','zoom','pan','rewind','prior'][i],images[0][i].equals(images[1][i])?'IDENTICAL':'DIFFERENT')
 if(images[0].some((a,i)=>!a.equals(images[1][i])))process.exitCode=1
 }finally{await b.close()}
})().catch(e=>{console.error(e.stack?.slice(-380));process.exitCode=1})
