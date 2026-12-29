// Repeatable journal replay. Real pages, both renderers, no image masks.
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const [map,old,love]=process.argv.slice(2)
if(!/^own-[a-f0-9]{20}$/.test(map)||![old,love].every(s=>/^http:\/\/127\.0\.0\.1:\d+\/$/.test(s)))throw Error('Use loopback viewers only.')
const log=path.join(process.env.AGENTWAYZ_HOME||path.join(process.env.HOME,'.agentwayz'),'following',map,'maps',map+'.jsonl')
const events=fs.readFileSync(log,'utf8').trim().split('\n').map(JSON.parse)
const now=Math.floor(events.at(-1).t+1)
;(async()=>{
 let chrome=''
 const rows=[],rounds=Number(process.env.ROUNDS||6),errs=[]
 for(let trial=0;trial<rounds;trial++)for(const i of (trial%2?[1,0]:[0,1])){
 const b=await chromium.launch({executablePath:process.env.CHROME,timeout:100000,args:['--disable-background-networking']})
 try{
  chrome=b.version()
  const origin=[old,love][i]
  const ctx=await b.newContext({viewport:{width:1440,height:900},deviceScaleFactor:1}),p=await ctx.newPage()
  p.setDefaultTimeout(65000)
  p.on('pageerror',e=>errs.push(e.message))
  const install=({m,entries,origin,instant})=>{
   if(location.origin!==origin||location.pathname!=='/app.html')return
   const RealDate=Date
   Date=class extends RealDate{constructor(...args){super(...(args.length?args:[instant*1000]))}static now(){return instant*1000}}
   let seed=528613
   Math.random=()=>((seed=Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
   window.wallNow=performance.now.bind(performance);let clock=200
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
  const opening=performance.now()
  await p.goto(origin,{waitUntil:'domcontentloaded'})
  const f=await (await p.waitForSelector('iframe')).contentFrame()
  await f.waitForFunction(()=>typeof app!=='undefined'&&app.story?.last&&!document.documentElement.classList.contains('wayz-loading'))
  await f.evaluate(()=>document.fonts.ready)
  const loadMs=performance.now()-opening
  const cdp=await ctx.newCDPSession(p)
  await cdp.send('Performance.enable')
  const metrics=async()=>Object.fromEntries((await cdp.send('Performance.getMetrics')).metrics.map(v=>[v.name,v.value]))
  const start=await metrics()
  const sample=await f.evaluate(({warm,n,flush})=>{
   const story=app.story
   const map=story.graph(story.end)
   const frame=(i)=>{
    const before=app.last
    app.touched=performance.now()
    // Follow, drag, zoom, then play a recorded segment of the same drive.
    if(i===20||i===40)app.last.cam.zoom(i===20?1.35:1/1.35,510,430,app.last.view)
    if(i>=50&&i<68)app.last.cam.x+=1
    if(i===72){setPlaying(false);jump(Math.max(0,story.end-400))}
    if(i>=73&&i<90)app.t+=.14
    if(i===90){app.pinned=true;setPlaying(true);speed()}
    advance(17)
    if(before===app.last)throw Error('Dropped benchmark work: '+i)
   }
   for(let j=0;j<warm;j++)frame(-1)
   ctx.getImageData(0,0,1,1)
   const times=[],started=wallNow()
   for(let i=0;i<n;i++){
    const start=wallNow()
    frame(i)
    if(flush&&i%12===11)ctx.getImageData(0,0,1,1)
    times.push(wallNow()-start)
   }
   const renderMs=wallNow()-started
   const state=app.last
   const checksum=[story.last,state.g.places.size,state.g.maps.map(x=>x.end),state.people.map(x=>x.place),state.cam.k]
   const at=wallNow()
   let value=0
   const points=[...map.places.keys()]
   for(let i=0;i<180;i++){
    const t=story.end-0.54*(i%161)
    for(const id of points)value+=story.place(id,t).drive
    value+=story.people(t,null).length
   }
   const replayMs=wallNow()-at
   const prior=wallNow()
   for(let i=0;i<120;i++){
    const s=schedule(map,p=>WORK[p.size],{lanes:[0,1,2,4][i%4]})
    value+=s.total+s.wide+s.times.size
   }
   const planMs=wallNow()-prior
   const input=Array.from({length:4},()=>structuredClone(story.events))
   const ingest=wallNow()
   for(const batch of input){const fresh=new Live('sample');fresh.take(batch);value+=fresh.last+fresh.graph(story.end).places.size}
   const ingestMs=wallNow()-ingest
   times.sort((a,b)=>a-b)
   return {wasmMiB:typeof LoveDrive==='undefined'?0:LoveDrive.wasmBytes()/1048576,frames:n,renderMs,p95Ms:times[Math.ceil(n*.95)-1],replayMs,planMs,ingestMs,checksum,value,core:typeof LoveDrive!=='undefined'}
  },{warm:30,n:120,flush:process.env.FLUSH!=="0"})
  assert.equal(sample.core,i===1)
  const end=await metrics()
  const used=await cdp.send('Runtime.getHeapUsage')
  await cdp.send('HeapProfiler.collectGarbage')
  const retained=await cdp.send('Runtime.getHeapUsage')
  const control=await b.newBrowserCDPSession()
  const procs=(await control.send('SystemInfo.getProcessInfo')).processInfo
  const from=require('node:child_process').execFileSync('/bin/ps',['-o','pid=,rss=','-p',procs.map(x=>x.id).join(',')],{encoding:'utf8'})
  const rss=new Map(from.trim().split(/\n/).map(x=>x.trim().split(/\s+/).map(Number)))
  const mib=type=>procs.filter(x=>!type||x.type===type).reduce((n,r)=>n+rss.get(r.id),0)/1024
  const rendererMiB=mib('renderer'),sumMiB=mib()
  assert.ok(rendererMiB>0&&sumMiB>rendererMiB)
  const row={rendererMiB,sumMiB,processCount:procs.length,retainedMiB:(retained.usedSize+retained.backingStorageSize)/1048576,id:i,trial,loadMs,...sample,mainMs:1000*(end.TaskDuration-start.TaskDuration),heapMiB:used.usedSize/1048576,externalMiB:used.backingStorageSize/1048576}
  console.log(i,trial,...['renderMs','replayMs','planMs','ingestMs','mainMs','heapMiB','externalMiB','retainedMiB','rendererMiB','sumMiB'].map(k=>Math.round(row[k]*10)/10))
  rows.push(row)
  await ctx.close()
 }finally{await b.close()}
  if(errs.length)throw Error(errs.join(' ').slice(0,120))
 }
 const ordered=l=>[...l].sort((a,b)=>a-b)
 const mid=a=>{const l=ordered(a),m=l.length>>1;return l.length%2?l[m]:(l[m-1]+l[m])/2}
 for(let trial=0;trial<rounds;trial++){
  const [a,b]=rows.filter(x=>x.trial===trial)
  assert.deepEqual(a.checksum,b.checksum)
  assert.ok(Math.abs(a.value-b.value)<1e-6)
 }
 const summary={}
 for(const metric of ['loadMs','renderMs','p95Ms','mainMs','replayMs','planMs','ingestMs','heapMiB','externalMiB','retainedMiB','rendererMiB','sumMiB']){
  const get=id=>rows.filter(x=>x.id===id).map(x=>x[metric])
  const a=get(0),b=get(1)
  const original=mid(a),love=mid(b)
  summary[metric]={original,love,changePercent:(love/original-1)*100,wins:b.filter((v,i)=>v<a[i]).length}
 }
 for(const r of rows)delete r.checksum
 fs.writeFileSync(process.env.REPORT||'resident.json',JSON.stringify({environment:{os:process.platform,arch:process.arch,chrome,method:'Separate Chrome launch per trial. macOS ps RSS by CDP-reported PID after GC. Shared pages can be counted more than once. These are snapshots, not peaks.',viewport:'1440x900',rounds,flush:process.env.FLUSH!=="0",events:events.length,order:'AB BA',created:new Date().toISOString()},summary,rows},null,2))
})().catch(e=>{console.error(e.stack?.slice(0,470));process.exitCode=1})
