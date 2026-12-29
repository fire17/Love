const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const base=process.argv[2],app=process.argv[3]
 if(![base,app].every(x=>/^http:\/\/127\.0\.0\.1:\d+\/$/.test(x)))throw Error('Use both local preview addresses')
 const b=await chromium.launch({executablePath:process.env.CHROME,timeout:85000,args:['--disable-background-networking']})
 try{
 const p=await b.newPage({viewport:{width:1220,height:905}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(base)
 await p.waitForFunction(()=>data.samples.length>0)
 const cursor=await p.evaluate(()=>data.samples.at(-1))
 for(const f of ['compare','drive.wasm','story.js','host-metrics','source.json']){
  const res=await fetch(app+f)
  assert.equal(res.status,200)
  await res.arrayBuffer()
  await p.waitForTimeout(450)
 }
 await p.waitForFunction(s=>Object.entries(data.samples.at(-1).counts).some(([i,n])=>n>(s.counts[i]||0)),cursor)
 await p.fill('#query','host.')
 await p.locator('#rows button').first().click()
 await p.screenshot({path:'server-scope.png'})
 const frames=await p.evaluate(()=>data.samples.length)
 assert.ok(frames>=2)
 assert.deepEqual(errors,[])
 await p.locator('#playhead').fill('0')
 const then=await p.locator('#at').textContent()
 await p.waitForTimeout(1000)
 assert.equal(await p.locator('#at').textContent(),then)
 await p.click('#follow')
 await p.waitForFunction(prev=>document.querySelector('#at').textContent!==prev,then)
 console.log('PASS changing native counters, function search, time travel and follow',frames)
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
