// Launch an isolated, synthetic journal and the real prepared dual-viewer site.
// Never use an installed profile, remote address or live journal.
const {port,start}=require('./test.cjs'),{chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=fs.mkdtempSync(path.join(__dirname,'tmp','browser-'))
const map='own-90ab90ab90ab90ab90ab',home=path.join(dir,map)
const site=path.resolve(process.argv[2]||'../live2/site')
fs.mkdirSync(path.join(home,'maps'),{recursive:true})
fs.writeFileSync(path.join(home,'follow.json'),JSON.stringify({mid:map,paused:false,runtime:'manual',name:'Example'}))
const file=path.join(home,'maps',map+'.jsonl')
const journal=[
 {op:'crew',name:'Example',does:'test the transport'},
 {op:'map',title:'Native journal',goal:'Inspect the sample route.'},
 {op:'area',id:'transport',title:'Transport'},
 {op:'place',id:'listen',title:'Accept',in:'transport',size:2,after:[]},
 {op:'place',id:'deliver',title:'Dispatch',in:'transport',size:2,after:['listen']},
 {op:'drive',id:'listen',text:'Start listening'},
 {op:'arrive',id:'listen',text:'Bound to loopback'},
 {op:'drive',id:'deliver',text:'Open the stream'},
 {op:'step',id:'deliver',text:'Sent the first batch'}
]
const row=(o,i)=>JSON.stringify({n:i+1,t:1700000000+90*i,by:'Example',o})+'\n'
fs.writeFileSync(file,journal.map(row).join(''))
;(async()=>{
 const p=await port(),base='http://127.0.0.1:'+p+'/'
 const binary=path.resolve(process.env.HOST||'./wayz-host')
 const child=await start(binary,site,home,map,p,await port())
 let browser
 try{
  browser=await chromium.launch({executablePath:process.env.CHROME,timeout:100000,args:['--disable-background-networking']})
  const page=await browser.newPage({viewport:{width:1512,height:922},deviceScaleFactor:1})
  page.setDefaultTimeout(60000)
  const errors=[],responses=new Map()
  page.on('pageerror',err=>{errors.push(err.message);console.log('pageerror',err.message.slice(0,110))})
  page.on('response',res=>{const name=new URL(res.url()).pathname;responses.set(name,res.status());if(res.status()>=400)console.log(res.status(),name)})
  await page.route('**/*',route=>route.request().url().startsWith(base)?route.continue():route.abort())
  await page.goto(base+'compare',{waitUntil:'domcontentloaded'})
  await page.waitForFunction(()=>typeof sides==='function'&&sides().length===2&&sides().every(x=>x?.read()?.n===9))
  const read=()=>page.evaluate(()=>sides().map(x=>x.read()))
  const loaded=await read()
  console.log('Initial',loaded.map(x=>[x.n,x.stops,x.live]))
  const frames=page.frames().filter(f=>f.url().includes('app.html'))
  assert.equal(frames.length,2)
  assert.equal(await frames.find(f=>f.url().includes('/original/')).evaluate(()=>typeof LoveDrive),'undefined')
  assert.ok(await frames.find(f=>!f.url().includes('/original/')).evaluate(()=>LoveDrive.log.frames>0))
  for(const key of ['/drive.wasm','/source.json','/events','/original/events'])assert.equal(responses.get(key),200,key)
  const startMs=performance.now()
  fs.appendFileSync(file,row({op:'arrive',id:'deliver',text:'Delivered through native HTTP'},9))
  await page.waitForFunction(()=>sides().every(x=>x.read().n===10))
  console.log('Observed append in both pages after',Math.round(performance.now()-startMs),'ms')
  await page.click('#freeze')
  await page.waitForFunction(()=>sides().every(x=>!x.read().live))
  const pause=await read()
  assert.equal(pause[0].t,pause[1].t)
  await page.click('#back')
  assert.equal((await read())[0].t,pause[0].t-30)
  await page.click('#live')
  await page.waitForFunction(()=>sides().every(x=>x.read().live))
  await page.screenshot({path:'synthetic.png'})
  assert.deepEqual(errors,[])
  console.log('PASS native loopback, original & Love frames, live journal append, pause, rewind, resume')
 }finally{if(browser)await browser.close();child.kill()}
})().catch(e=>{console.error(e.stack?.slice(0,460));process.exitCode=1})
