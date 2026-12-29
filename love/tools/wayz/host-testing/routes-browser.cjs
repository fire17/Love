'use strict'
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const fixture=require('./route-fixture.cjs')
;(async()=>{
 const site=path.resolve(process.argv[2]||'../live2/site')
 const {dir,map,file,child,origin,set,append}=await fixture(site)
 let browser,page
 try{
   browser=await chromium.launch({executablePath:process.env.CHROME,timeout:90000,args:['--disable-background-networking']})
   page=await browser.newPage({viewport:{width:1376,height:890},deviceScaleFactor:1})
   page.setDefaultTimeout(19000)
   const errors=[]
   page.on('pageerror',e=>{errors.push(e.message);console.log('pageerror',e.message.slice(0,120))})
   page.on('response',r=>{const u=new URL(r.url());if(r.status()>=400)console.log(r.status(),u.pathname)})
   await page.route('**/*',route=>route.request().url().startsWith(origin+'/')?route.continue():route.abort())
   for(const root of ['/','/original/']){
     const name=root==='/'?'love':'original'
     await page.goto(origin+root,{waitUntil:'load'})
     await page.waitForFunction(()=>[...document.querySelectorAll('iframe')].some(f=>f.contentWindow?.location?.pathname?.includes('app.html')))
     const frame=page.frames().find(f=>f.url().includes('app.html'))
     assert(frame)
     await frame.waitForFunction(()=>typeof app!=="undefined"&&app.story?.last>=15&&!app.story.routes)
     await frame.locator("#wayz-title").click()
     await frame.locator('#route-picker').click()
     await frame.getByText('Agents on this map').waitFor()
     assert.equal(await frame.locator('dialog.sr-picker input:checked').count(),2)
     await frame.getByRole('button',{name:'Show on map'}).click()
     await frame.waitForFunction(()=>app.story?.routes?.length===2&&app.story.routes.every(r=>r.rows?.length>0))
     assert.deepEqual(await frame.evaluate(()=>app.story.routes.map(r=>r.label)),['Ada','Ben'])
     if(name==='love'){
       assert(await frame.evaluate(()=>LoveDrive.log.frames>0))
       append('Ada',{op:'step',id:'private-check',text:'Checking both tracks'})
       await frame.waitForFunction(()=>app.story.routes[0].rows.at(-1).n===16)
     }
     await frame.getByRole('button',{name:'Fit all'}).click()
     await page.waitForTimeout(650)
     await page.screenshot({path:name+'-routes.png'})
     await frame.getByRole('button',{name:'Replay together'}).click()
     await frame.waitForFunction(()=>!app.pinned&&app.playing)
     await frame.getByRole('button',{name:'Return to drive'}).click()
     await frame.waitForFunction(()=>!app.story.routes&&app.story.last===16)
     console.log('PASS',name,'map → real route picker → two agent lanes → replay → resume original drive')
   }
   assert.deepEqual(errors,[])
   console.log('PASS Love active route received an external append while open')
 }catch(e){
   if(page){
     console.log(page.frames().map(f=>new URL(f.url()).pathname))
     await page.screenshot({path:'tmp/failed.png'}).catch(()=>{})
   }
   throw e
 }finally{if(browser)await browser.close();child.kill()}
})().catch(e=>{console.error(e.stack?.slice(0,640));process.exitCode=1})
