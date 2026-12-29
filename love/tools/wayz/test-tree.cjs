const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core'),assert=require('node:assert/strict')
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,timeout:85000,args:['--disable-background-networking']})
 try{
 const p=await b.newPage({viewport:{width:1660,height:1100}}),errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 await p.goto(process.argv[2]+'compare',{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>document.querySelector('#functions button')&&!document.querySelector('#call-tree').hidden)
 const f=p.frames().find(x=>x.url().includes('/app.html')&&!x.url().includes('original'))
 const result=await f.evaluate(()=>{
  const {graph,source,names}=window.loveTelemetry
  return {size:graph.length,links:graph.reduce((s,x)=>s+x.calls.length,0),missing:names.filter(k=>!graph[source[k].unit]?.code),choices:names.filter(k=>graph[source[k].unit].calls.length>0).map(s=>s.slice(5).replaceAll('_',' '))}
 })
 assert.deepEqual(result.missing,[])
 const bar=p.locator('#functions button'),names=await bar.allTextContents(),i=names.findIndex(s=>result.choices.includes(s))
 assert.ok(i>=0)
 await bar.nth(i).click()
 const tree=p.locator('#call-tree')
 await tree.locator('summary').click()
 const before=await tree.locator('strong').textContent()
 const first=tree.locator('#tree-body div button').first()
 await first.click()
 const after=await tree.locator('strong').textContent()
 assert.notEqual(before,after)
 await tree.locator('#tree-body > button').first().click()
 assert.equal(before,await tree.locator('strong').textContent())
 await p.locator('#snippet summary').click()
 await tree.scrollIntoViewIfNeeded()
 await p.screenshot({path:'compiler-tree.png'})
 assert.deepEqual(errors,[])
 console.log('PASS compiler links',result.size,result.links,before,after,'and back')
 }finally{await b.close()}
})().catch(e=>{console.error(e);process.exitCode=1})
