const path=require('node:path'),fs=require('node:fs'),cp=require('node:child_process'),os=require('node:os'),assert=require('node:assert/strict')
const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core')
const {once}=require('node:events')
const testRoot=fs.mkdtempSync(path.join(os.tmpdir(),'love-auto-')),kit=path.resolve(process.argv[2]||__dirname)
fs.cpSync(process.argv[3]||path.join(kit,'example'),path.join(testRoot,'example'),{recursive:true})
const command=path.join(kit,'love')
function spawn(port,args){
 const child=cp.spawn(command,args,{cwd:path.join(testRoot,'example'),env:{...process.env,BLOOD_DB:path.join(testRoot,'db'),LOVE_PORT:port,LOVE_NO_MAP:'0'}})
 let out='',err='',ready
 const url=new Promise(resolve=>{ready=resolve})
 child.stdout.on('data',b=>out+=b)
 child.stderr.on('data',b=>{
  err+=b
  const link=err.match(/Love Lens  (http:\/\/127.0.0.1:\d+\/)/)
  if(link)ready(link[1])
 })
 const done=once(child,'close').then(([code])=>{ready('');return {code,out,err:err.replace(/Love Lens  http:\/\/127.0.0.1:\d+\/\n/,'')}})
 return {done,url}
}
;(async()=>{
 const b=await chromium.launch({executablePath:process.env.CHROME,timeout:70000,args:['--disable-background-networking']})
 try{
 const p=await b.newPage(),errors=[]
 p.on('pageerror',err=>errors.push(err.message))
 const on=spawn('0',['run','pulse','--','a b'])
 on.done.then(x=>{if(x.code!==0)console.error(x)})
 const url=await on.url
 assert.ok(url)
 await p.goto(url,{waitUntil:'domcontentloaded'})
 await p.waitForFunction(()=>document.querySelector('#counter')?.textContent.includes('MiB RSS'),null,{timeout:60000})
 const samples=await (await fetch(url+'samples')).json()
 assert.ok(samples.samples.at(-1).rss>0)
 assert.equal((await fetch(url+'bad')).status,404)
 await p.locator('#focus nav button').first().click()
 assert.equal(await p.locator('#focus h2').textContent(),'pulse.decide')
 console.log('PASS process view, RSS, CPU, graph, click and scope')
 const live=await on.done
 assert.equal(live.code,0)
 await assert.rejects(fetch(url))
 assert.deepEqual(errors,[])
 const plain=await spawn('off',['run','pulse','--','a b']).done
 assert.deepEqual(live,plain)
 assert.match(plain.err,/ring/)
 for(const args of [['run','missing_package'],['run','--dev','--release']]){
   const a=await spawn('0',args).done,base=await spawn('off',args).done
   assert.notEqual(a.code,0)
   assert.deepEqual(a,base)
 }
 console.log('PASS stdout, stderr, exits, disabled path, bad inputs, listener shutdown')
 }finally{await b.close()}
})().catch(err=>{console.error(err);process.exitCode=1}).finally(()=>fs.rmSync(testRoot,{recursive:true,force:true}))
