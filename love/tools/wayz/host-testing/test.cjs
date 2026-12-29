const {spawn}=require('node:child_process'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),net=require('node:net'),http=require('node:http')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const port=async()=>new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject).listen(0,'127.0.0.1',()=>{let p=s.address().port;s.close(()=>resolve(p))})})
const id='own-11223344556677889900'
const root=fs.mkdtempSync(path.join(__dirname,'tmp','test-'))
const site=path.join(root,'site'),home=path.join(root,id),map=path.join(home,'maps',id+'.jsonl')
const entry=(n,text)=>JSON.stringify({n,t:1700000000+n,by:'example',o:{op:'note',text}})+'\n'
for(const d of [site,path.join(site,'original'),path.join(site,'fonts'),path.dirname(map)])fs.mkdirSync(d,{recursive:true})
fs.writeFileSync(path.join(home,'follow.json'),JSON.stringify({mid:id,runtime:'manual',name:'example'}))
fs.writeFileSync(map,entry(1,'a')+entry(2,'b'))
for(const k of ['index.html','app.html','original/index.html','original/app.html'])fs.writeFileSync(path.join(site,k),'<!doctype html><!--live-->')
fs.writeFileSync(path.join(site,'fonts','alpha.woff2'),Buffer.from([0xff,4,22]))
fs.writeFileSync(path.join(site,'drive.wasm'),Buffer.from([0,97,115,109]))
fs.writeFileSync(path.join(site,'source.json'),'{}')
fs.writeFileSync(path.join(root,'outside.js'),'NEVER')
fs.symlinkSync(path.join(root,'outside.js'),path.join(site,'escape.js'))
fs.symlinkSync(root,path.join(site,'jump'))
const start=async(host,site,home,id,p,studio)=>{
 const child=spawn(host,[site,home,id,String(p),String(studio)],{stdio:['ignore','pipe','inherit']})
 await new Promise((resolve,reject)=>{
  const timer=setTimeout(()=>{child.kill();reject(Error('Timeout waiting for start'))},16000)
  child.once('exit',code=>{clearTimeout(timer);reject(Error('Early exit '+code))})
  child.stdout.once('data',d=>{clearTimeout(timer);resolve()})
 })
 return child
}
module.exports={port,start}
if(require.main===module)(async()=>{
 const p=await port(),studio=await port(),url='http://127.0.0.1:'+p
 const child=await start(path.resolve(process.env.HOST||'./wayz-host'),site,home,id,p,studio)
 let controllers=[]
 try{
 const get=(s,opts)=>fetch(url+s,{signal:AbortSignal.timeout(4500),...opts})
 const shell=await (await get('/')).text()
 const key=shell.match(/window.LIVE="([0-9a-f]+)"/)?.[1]
 assert.equal(key?.length,48)
 assert.equal(await (await get('/original/app.html')).text(),shell)
 assert.equal((await get('/drive.wasm')).headers.get('content-type'),'application/wasm')
 assert.deepEqual([...await (await get('/fonts/alpha.woff2')).bytes()],[255,4,22])
 assert.equal((await get('/source.json')).status,200)
 assert.equal((await get('/escape.js')).status,404)
 assert.equal((await get('/jump/outside.js')).status,404)
 assert.equal((await get('/%2e%2e%2foutside.js')).status,404)
 assert.equal((await get('/events?key=no')).status,403)
 assert.equal((await get('/events?key='+key+'&map=other')).status,403)
 assert.equal((await get('/events?key='+key,{headers:{origin:'http://127.0.0.1:1'}})).status,403)
 assert.equal((await get('/say?key='+key,{method:'POST'})).status,403)
 assert.equal((await get('/inspect',{redirect:'manual'})).headers.get('location'),'http://127.0.0.1:'+studio+'/wayz#live')
 console.log('PASS keys, content types, non-UTF8 assets, foreign origins, traversal, symlinks, write refusal')
 const stream=async src=>{
   const cancel=new AbortController();controllers.push(cancel)
   const response=await get(src+'events?key='+key+'&map='+id,{signal:cancel.signal})
   assert.equal(response.status,200)
   const reader=response.body.pipeThrough(new TextDecoderStream()).getReader()
   const events=[]
   let buffer='',ready=false
   const running=(async()=>{
    while(true){
     const {value,done}=await reader.read()
     if(done)break
     buffer+=value
     while(buffer.includes('\n\n')){
      const cut=buffer.indexOf('\n\n'),chunk=buffer.slice(0,cut),line=chunk.split('\n').find(x=>x.startsWith('data: '))
      buffer=buffer.slice(cut+2)
      if(!line)continue
      const data=JSON.parse(line.slice(6))
      if(data.ready)ready=true
      if(data.map){assert.equal(data.map,id);events.push(...data.events)}
     }
    }
   })().catch(err=>{if(!cancel.signal.aborted)console.error(err.message)})
   return {events,cancel,wait:async n=>{for(let j=0;j<120;j++){if(ready&&events.length>=n)return;await sleep(50)} throw Error('Timeout at '+events.length+' of '+n)}}
 }
 const a=await stream('/'),b=await stream('/original/')
 await Promise.all([a.wait(2),b.wait(2)])
 assert.equal((await get('/app.html')).status,200)
 const next=Buffer.from(entry(3,'🎨'))
 const at=next.indexOf(240)+1
 fs.appendFileSync(map,next.subarray(0,at));await sleep(530)
 assert.equal(a.events.length,2)
 fs.appendFileSync(map,Buffer.concat([next.subarray(at),Buffer.from(entry(4,'final'))]))
 await Promise.all([a.wait(4),b.wait(4)])
 assert.equal(a.events[2].o.text,'🎨');assert.deepEqual(a.events,b.events)
 a.cancel.abort()
 const c=await stream('/')
 await c.wait(4)
 assert.deepEqual(c.events,b.events)
 console.log('PASS two concurrent SSE feeds, interleaved requests, partial UTF8, incremental append, complete reconnect')
 console.log('Metrics',await (await get('/host-metrics')).json())
 }finally{for(const x of controllers)x.abort();child.kill()}
})().catch(e=>{console.error(e.stack);process.exitCode=1})
