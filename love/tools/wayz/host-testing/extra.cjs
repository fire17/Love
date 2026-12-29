// Synthetic-only authorization, integrity, hot refresh and idle load checks.
const {port,start}=require('./test.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const {createHash}=require('node:crypto'),{execFileSync}=require('node:child_process')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const root=fs.mkdtempSync(path.join(__dirname,'tmp','extra-')),id='own-11112222333344445555'
const site=path.join(root,'site'),home=path.join(root,id),map=path.join(home,'maps',id+'.jsonl')
for(const d of [site,path.dirname(map)])fs.mkdirSync(d,{recursive:true})
const index=path.join(site,'index.html')
fs.writeFileSync(index,'<!doctype html><!--live-->')
fs.writeFileSync(path.join(home,'follow.json'),JSON.stringify({mid:id,runtime:'manual',name:'Example'}))
const asset=(name,mime,bytes)=>{
 const digest=createHash('sha256').update(bytes).digest('hex')
 const folder=path.join(home,'landmarks',id,digest)
 fs.mkdirSync(folder,{recursive:true});fs.writeFileSync(path.join(folder,name),bytes,{mode:0o600})
 return {name,mime,size:bytes.length,digest}
}
const preview=asset('preview.png','image/png',Buffer.from([0,1,2,3]))
const doc=asset('sample מסלול.html','text/html','<b>test</b>')
const text=asset('sample.txt','text/plain','Hello')
const pdf=asset('read.pdf','application/pdf','%PDF-')
const row=(item,i)=>JSON.stringify({n:i+1,t:1700000000+i,kind:'landmark',by:'Example',o:{op:'note',id:'route',text:'Test'},asset:item})+'\n'
fs.writeFileSync(map,[{...doc,preview},text,pdf,{...text,name:'../outside.txt'},doc].map(row).join(''))
;(async()=>{
 const p=await port(),origin='http://127.0.0.1:'+p
 const child=await start(path.resolve(process.env.HOST||'./wayz-host'),site,home,id,p,await port())
 let controller=new AbortController()
 try{
 const get=(url,opts={})=>fetch(origin+url,{signal:AbortSignal.timeout(8000),...opts})
 const key=(await (await get('/')).text()).match(/window.LIVE="([0-9a-f]+)"/)[1]
 const event=origin+'/events?key='+key+'&map='+id
 const fetchAsset=(n,download=0,prefix='/')=>get(prefix+'landmark?key='+key+'&map='+id+'&n='+n+'&download='+download)
 const previewResult=await fetchAsset(1)
 assert.equal(previewResult.status,200)
 assert.deepEqual([...await previewResult.bytes()],[0,1,2,3])
 const download=await fetchAsset(1,1,'/original/')
 assert.match(download.headers.get('Content-Disposition'),/^attachment; filename\*=UTF-8''sample%20/i)
 assert.equal(await download.text(),'<b>test</b>')
 const html=await fetchAsset(5)
 assert.match(html.headers.get('Content-Security-Policy'),/sandbox; default-src 'none'/)
 assert.equal(html.headers.get('Cross-Origin-Resource-Policy'),'same-origin')
 assert.equal((await fetchAsset(3)).status,404)
 assert.equal((await fetchAsset(3,1)).status,200)
 assert.equal((await fetchAsset(4)).status,404)
 assert.equal((await fetchAsset(400)).status,404)
 assert.equal((await get('/landmark?key='+key+'&map=other&n=2')).status,403)
 assert.equal(await (await fetchAsset(2)).text(),'Hello')
 const filename=path.join(home,'landmarks',id,text.digest,text.name)
 fs.writeFileSync(filename,'hello')
 assert.equal((await fetchAsset(2)).status,404)
 fs.writeFileSync(filename,'Hello');fs.linkSync(filename,filename+'.another')
 assert.equal((await fetchAsset(2)).status,404)
 console.log('PASS landmark allowlist, preview, download, Unicode, HTML sandbox, PDF guard, scope, tamper and hardlink refusal')
 const incoming=(await fetch(event,{signal:controller.signal})).body.pipeThrough(new TextDecoderStream()).getReader()
 const updates=[]
 const watch=(async()=>{let fragment='';while(true){const {done,value}=await incoming.read();if(done)break
 fragment+=value;let i
 while((i=fragment.indexOf('\n\n'))>=0){const line=fragment.slice(0,i).split('\n').find(x=>x.startsWith('data: '));fragment=fragment.slice(i+2)
 if(!line)continue;const data=JSON.parse(line.slice(6));if(data.version)updates.push(data)}}})().catch(e=>{if(!controller.signal.aborted)console.error(e)})
 for(let i=0;i<90&&!updates.length;i++)await wait(60)
 assert.equal(updates.length,1)
 fs.appendFileSync(index,'\n')
 for(let i=0;i<90&&updates.length<2;i++)await wait(60)
 assert.notEqual(updates[0].version,updates[1].version);assert.ok(updates[1].clock>updates[0].clock)
 console.log('PASS changed site index emits a new release version and later wall time')
 const countFD=()=>execFileSync('lsof',['-nP','-a','-p',String(child.pid),'-iTCP'],{encoding:'utf8'}).trim().split('\n').length-1
 const original=countFD()
 const opened=await Promise.all(Array.from({length:14},()=>new Promise((resolve,reject)=>{
   const req=require('node:http').get(event,{agent:false},res=>{
     assert.equal(res.statusCode,200)
     res.once('data',()=>resolve({abort:()=>{res.destroy();req.destroy()}}))
   })
   req.on('error',reject)
 })))
 const metrics=async()=>await (await get('/host-metrics')).json()
 const before=await metrics();await wait(1800);const after=await metrics()
 assert.equal(typeof before.cpu,'number')
 assert.ok(after.cpu>=before.cpu)
 assert.ok(after.peakMiB>0)
 for(const one of opened)one.abort()
 await wait(750)
 const endFD=countFD()
 console.log('15 idle streams, CPU per one core (%)',((after.cpu-before.cpu)/(after.at-before.at)*100).toFixed(2),'peak MiB',after.peakMiB,'sockets before/after',original,endFD)
 assert.ok(endFD<=original+1)
 console.log('PASS native metrics, idle readers and closed socket cleanup')
 }finally{controller.abort();child.kill()}
})().catch(e=>{console.error(e.stack?.slice(0,600));process.exitCode=1})
