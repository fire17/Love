'use strict'
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core')
const path=require('node:path'),assert=require('node:assert/strict')
const fixture=require('./route-fixture.cjs')
;(async()=>{
 const {child,origin,append}=await fixture(path.resolve(process.argv[2]||'../live2/site'))
 let browser,page
 try{
   browser=await chromium.launch({executablePath:process.env.CHROME,timeout:60000,args:['--disable-background-networking']})
   page=await browser.newPage({viewport:{width:1850,height:1050},deviceScaleFactor:1})
   page.setDefaultTimeout(17000)
   const errors=[]
   page.on('pageerror',e=>{if(errors.length<2)console.log(e.stack?.slice(0,500));errors.push(e.message)})
   await page.route('**/*',r=>r.request().url().startsWith(origin+'/')?r.continue():r.abort())
   await page.goto(origin+'/compare',{waitUntil:'domcontentloaded'})
   await page.waitForFunction(()=>typeof sides==='function'&&sides().length===2&&sides().every(f=>f?.read()?.n===15))
   const maps=page.frames().filter(f=>f.url().includes('app.html'))
   assert.equal(maps.length,2)
   for(const f of maps){
     await f.locator('#wayz-title').click()
     await f.locator('#route-picker').click()
     await f.getByRole('button',{name:'Show on map'}).click()
     await f.waitForFunction(()=>app.story?.routes?.length===2&&app.story.routes.every(r=>r.rows.length))
   }
   append('Ada',{op:'arrive',id:'private-check',text:'Both are ready'})
   for(const f of maps)await f.waitForFunction(()=>app.story.routes[0].rows.at(-1).n===16)
   await page.waitForFunction(()=>sides().every(f=>f?.read()?.stops===4))
   await page.click('#freeze')
   await page.waitForFunction(()=>sides().every(f=>f?.read()?.live===false))
   await page.click('#live')
   await page.waitForFunction(()=>sides().every(f=>f?.read()?.live===true))
   await page.waitForTimeout(700)
   await page.screenshot({path:'paired-routes.png'})
   for(const f of maps){
     await f.getByRole('button',{name:'Return to drive'}).click()
     await f.waitForFunction(()=>!app.story.routes&&app.story.last===16)
   }
   await page.waitForFunction(()=>sides().every(f=>f?.read()?.n===16))
   assert.deepEqual(errors,[])
   console.log('PASS /compare simultaneous routes in both embedded clients, live update, return to both boards at matching revision')
 }catch(e){
   if(page)await page.screenshot({path:'tmp/failed-pair.png'}).catch(()=>{})
   throw e
 }finally{if(browser)await browser.close();child.kill()}
})().catch(e=>{console.error(e.stack?.slice(0,460));process.exitCode=1})
