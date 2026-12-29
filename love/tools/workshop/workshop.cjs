// Mutable test fixture created by this process. No production directory or live map argument.
const {spawn,execFileSync}=require('node:child_process'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),net=require('node:net')
const delay=ms=>new Promise(resolve=>setTimeout(resolve,ms))
const port=()=>new Promise((resolve,reject)=>{const s=net.createServer();s.on('error',reject).listen(0,'127.0.0.1',()=>{const n=s.address().port;s.close(()=>resolve(n))})})
const tmp=path.join(__dirname,'tmp')
fs.mkdirSync(tmp,{recursive:true})
const base=fs.mkdtempSync(path.join(tmp,'edit-')),site=path.join(base,'site'),sandbox=path.join(base,'sandbox')
for(const p of [site,sandbox])fs.mkdirSync(p,{mode:0o700})
fs.writeFileSync(path.join(site,'index.html'),'<!doctype html><!--live-->')
const host=path.resolve(process.env.HOST||'./wayz-lab')
const childArgs={cwd:base,stdio:['ignore','pipe','inherit']}
const script=`from pathlib import Path
import os,sys,json
home=Path(os.environ['AGENTWAYZ_HOME'])
assert home.is_relative_to(Path.cwd()/'sandbox')
sys.path.insert(0,sys.argv[1])
from agentwayz import board
assert board.HOME == home
ev=board.read(home.name)
b=board.Board(ev)
print(json.dumps(dict(count=len(ev),title=b.places["sink"]["title"],state=b.places["sink"]["state"],after=b.places["sink"]["after"])))
`
;(async()=>{
 const p=await port(),studio=await port()
 const rejected=spawn(host,[site,base,'own-12345678901234567890',String(p),String(studio)],{cwd:base,stdio:'ignore'})
 assert.equal(await new Promise(resolve=>rejected.once('exit',resolve)),1)
 assert.equal(fs.readdirSync(sandbox).length,0)
 const child=spawn(host,[site],childArgs)
 const ctrl=new AbortController()
 try{
 const origin=await new Promise((resolve,reject)=>{child.once('exit',code=>reject(Error('early exit '+code)));child.stdout.once('data',d=>resolve(String(d).trim()))})
 const shell=await(await fetch(origin+'/')).text()
 const key=shell.match(/window.LIVE="([0-9a-f]+)"/)[1]
 const url=endpoint=>origin+'/'+endpoint+'?key='+key
 const status=async()=>await(await fetch(url('lab'))).json()
 const initial=await status(),map=initial.map
 assert.equal(initial.rev,1);assert.equal(initial.fixture,true)
 assert.match(map,/^own-[a-f0-9]{20}$/)
 assert.deepEqual(fs.readdirSync(sandbox),[map])
 const home=path.join(sandbox,map),file=path.join(home,'maps',map+'.jsonl')
 const records=()=>fs.readFileSync(file,'utf8').trim().split('\n').map(JSON.parse)
 const post=async (payload,endpoint='put',opt={})=>{
   const res=await fetch(opt.url||url(endpoint),{method:'POST',signal:AbortSignal.timeout(9000),headers:{origin:opt.origin||origin},body:JSON.stringify({map,...payload})})
   return {status:res.status,data:await res.json()}
 }
 const check=async(body,expected=200,ep='put',opt={})=>{
   const result=await post(body,ep,opt)
   assert.equal(result.status,expected,JSON.stringify(result.data))
   return result.data
 }
 const open=async prefix=>{
  const response=await fetch(url(prefix+'events')+'&map='+map,{signal:ctrl.signal})
  const reader=response.body.pipeThrough(new TextDecoderStream()).getReader()
  const messages=[]
  ;(async()=>{let text=''
   while(true){
    const item=await reader.read()
    if(item.done)break
    text+=item.value
    let i
    while((i=text.indexOf('\n\n'))>=0){
     const data=text.slice(0,i).split('\n').find(line=>line.startsWith('data: '))
     text=text.slice(i+2)
     if(!data)continue
     const value=JSON.parse(data.slice(6));if(value.map)messages.push(value.events)
    }
   }
  })().catch(err=>{if(!ctrl.signal.aborted)console.error(err.message)})
  return messages
 }
 const waitUntil=async test=>{for(let i=0;i<120;i++){if(test())return;await delay(50)}throw Error('timed out')}
 const a=await open(''),b=await open('original/');await waitUntil(()=>a.length===1&&b.length===1)
 const request={rev:1,requestId:'first-demo',ops:[
   {op:'place',id:'tap',title:'Accept input',size:2},
   {op:'place',id:'stream',title:'Emit updates',size:1,after:['tap']},
   {op:'place',id:'sink',title:'Display',after:['stream']},
 ]}
 await check(request,403,'put',{origin:'http://127.0.0.1:1'})
 await check({...request,map:'other'},403)
 await check(request,403,'put',{url:url('put')+'x'})
 assert.equal(records().length,1)
 const created=await check(request)
 assert.deepEqual(created,{rev:4,events:3,replayed:false,told:[]})
 await waitUntil(()=>a.length===2&&b.length===2)
 assert.deepEqual(a,b);assert.deepEqual(a[1].map(r=>r.n),[2,3,4])
 assert.deepEqual(await check(request),{rev:4,events:0,replayed:true,told:[]})
 await check({...request,ops:[{op:'place',id:'other',title:'Changed'}]},409)
 assert.equal((await status()).rev,4)
 console.log('PASS fresh-only CLI, key and same-origin restrictions, atomic creation, matching dual-stream packets and replay suppression')
 const before=fs.readFileSync(file)
 for(const op of [
  {op:'change',id:'tap',after:['sink']},
  {op:'change',id:'sink',after:['tap','tap']},
  {op:'change',id:'sink',after:['missing']},
  {op:'place',id:'tap',title:'duplicate'},
  {op:'place',id:'../file',title:'bad'},
  {op:'change',id:'missing',title:'missing'},
  {op:'place',id:'unsafe',title:'unsafe',oneway:true},
  {op:'yes',id:'sink'},
  {op:'gear',id:'sink'},
  {op:'upgrade',id:'sink',text:'too early'}]){
  await check({rev:4,ops:[{op:'change',id:'sink',title:'must not persist'},op]},400)
 }
 assert.deepEqual(fs.readFileSync(file),before)
 console.log('PASS no partial writes on cycle, missing waypoint, duplicate, unknown field, protected or invalid operations')
 const change={rev:4,ops:[{op:'change',id:'sink',title:'Render',after:['tap']}]}
 const races=await Promise.all([post(change),post(change,'original/put')])
 assert.deepEqual(races.map(x=>x.status).sort(),[200,409])
 assert.equal(records().length,5)
 const question='What should be visible?'
 await check({rev:5,ops:[{op:'drive',id:'sink',text:'Start'},{op:'step',id:'sink',text:'Draw first tile'},{op:'ask',id:'sink',text:question,options:['Labels','Lines']}]})
 const answer={rev:8,id:'sink',asked:question,text:'Labels',requestId:'answer-1'}
 await check({...answer,asked:'A different question'},409,'answer_question')
 await check(answer,200,'original/answer_question')
 assert.deepEqual(await check(answer,200,'answer_question'),{rev:9,events:0,replayed:true,told:[]})
 await check({...answer,asked:'A different question'},409,'answer_question')
 await check({rev:9,ops:[{op:'arrive',id:'sink',text:'Visible'},{op:'upgrade',id:'sink',text:'Add captions'},{op:'note',id:'sink',text:'Verified'}]})
 await waitUntil(()=>a.flat().length===12&&b.flat().length===12)
 assert.deepEqual(a,b);assert.deepEqual(a.flat(),records())
 assert.equal(fs.statSync(file).mode&0o777,0o600)
 console.log('PASS stale revision race, original and instrumented writes, question replay validation, lifecycle updates and matching 12-event streams')
 if(process.env.WAYZ_DIR){
 const original=JSON.parse(execFileSync(process.env.PYTHON||'python3.14',['-B','-c',script,process.env.WAYZ_DIR],{cwd:base,env:{...process.env,AGENTWAYZ_HOME:home}}))
 assert.deepEqual(original,{count:12,title:'Render',state:'arrived',after:['tap']})
 console.log('PASS independent original Wayz Board read of isolated 12-event fixture')
 }
 const stable=fs.readFileSync(file)
 const alias=path.join(base,'only-synthetic')
 fs.linkSync(file,alias)
 assert.notEqual((await post({rev:12,ops:[{op:'drive',id:'tap'}]})).status,200)
 assert.deepEqual(fs.readFileSync(alias),stable)
 fs.unlinkSync(alias)
 fs.renameSync(file,alias)
 fs.symlinkSync(alias,file)
 assert.notEqual((await post({rev:12,ops:[{op:'drive',id:'tap'}]})).status,200)
 assert.deepEqual(fs.readFileSync(alias),stable)
 console.log('PASS hard-linked and symlinked journals rejected')
 }finally{ctrl.abort();child.kill()}
})().catch(e=>{console.error(e.stack?.slice(0,700));process.exitCode=1})
