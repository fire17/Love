const fs=require('node:fs'),path=require('node:path'),os=require('node:os'),net=require('node:net'),cp=require('node:child_process'),assert=require('node:assert/strict')
const {once}=require('node:events')
const wait=ms=>new Promise(ok=>setTimeout(ok,ms))
async function port(){const s=net.createServer();s.listen(0,'127.0.0.1');await once(s,'listening');const p=s.address().port;s.close();return p}
;(async()=>{
 const tmp=fs.mkdtempSync(path.join(os.tmpdir(),'love-stage-')),mid='own-00000000000000000001'
 const report=path.resolve('profiled-host.html')
 const program=path.resolve(process.argv[2])
 let child
 try{
  const home=path.join(tmp,mid),p=await port(),s=await port(),base='http://127.0.0.1:'+p
  fs.mkdirSync(path.join(home,'maps'),{recursive:true})
  fs.writeFileSync(path.join(home,'follow.json'),JSON.stringify({mid,runtime:'manual',paused:false,name:'test'}))
  fs.writeFileSync(path.join(home,'maps',mid+'.jsonl'),'')
  child=cp.spawn(process.execPath,['lens.cjs',program,path.resolve('site'),home,mid,''+p,''+s],{env:{...process.env,LOVE_REPORT:report},stdio:['ignore','pipe','pipe']})
  const exit=once(child,'exit')
  let live='',stderr=''
  child.stdout.on('data',x=>live+=x);child.stderr.on('data',x=>stderr+=x)
  for(let i=0;i<100&&!live.includes(base);i++){if(child.exitCode!==null)throw Error(stderr);await wait(60)}
  assert.ok(live.includes(base),live)
  const lens=live.match(/Love Lens  (http:\S+)/)[1]
  for(let i=0;i<5;i++){
   for(const route of ['/compare','/drive.wasm','/host-metrics','/original/app.html','/story.js']){
    const response=await fetch(base+route,{signal:AbortSignal.timeout(6000)})
    assert.equal(response.status,200)
    await response.arrayBuffer()
   }
   await wait(530)
  }
  const snapshots=await (await fetch(lens+'samples')).json()
  assert.ok(snapshots.samples.length>1,stderr)
  assert.equal(snapshots.misses,0)
  const head=snapshots.samples[0].counts,tail=snapshots.samples.at(-1).counts
  const delta=Object.keys(tail).filter(i=>tail[i]>(head[i]||0))
  assert.ok(delta.length>=2)
  console.log('PASS 25 HTTP requests,',snapshots.samples.length,'live samples,',delta.length,'changing symbols')
  child.kill('SIGTERM');await exit
  assert.ok(fs.readFileSync(report,'utf8').includes('host.main'))
 }finally{if(child?.exitCode===null)child.kill('SIGTERM');fs.rmSync(tmp,{recursive:true,force:true})}
})().catch(e=>{console.error(e);process.exitCode=1})
