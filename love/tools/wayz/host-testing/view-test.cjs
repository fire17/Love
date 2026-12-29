// Exercise only a throwaway drive. The host never receives a path to a working map.
const {port,start}=require('./test.cjs')
const {execFileSync,spawn}=require('node:child_process')
const path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),http=require('node:http')
const sleep=ms=>new Promise(r=>setTimeout(r,ms))
const base=fs.mkdtempSync(path.join(__dirname,'tmp','view-')),id='own-0123456789abcdefabcd'
const home=path.join(base,id),site=path.join(base,'site'),map=path.join(home,'maps',id+'.jsonl')
const follow=path.join(home,'follow.json'),dest=path.join(home,'views',id+'.json')
for(const d of [site,path.dirname(map)])fs.mkdirSync(d,{recursive:true})
const line=(o,i)=>JSON.stringify({n:i+1,t:1700000000+i,by:'Example',o})+'\n'
const ops=[{op:'crew',name:'Example',does:'Tests'},{op:'map',title:'Camera test',goal:'View the route'},
 {op:'place',id:'origin',title:'At the beginning',size:1},
 {op:'place',id:'end',title:'End the run',size:2,who:'Owner',after:['origin']},
 {op:'place',id:'gone',title:'Do not select',size:2},{op:'drop',id:'gone'}]
const journal=ops.map(line).join('')
fs.writeFileSync(map,journal)
fs.writeFileSync(path.join(site,'index.html'),'<!doctype html><!--live-->')
fs.writeFileSync(follow,JSON.stringify({mid:id,name:'Example',runtime:'manual'}))
const python=process.env.PYTHON||'python3.14'
const original=process.env.WAYZ_DIR||path.join(process.env.HOME,'Creations','agentwayz')
const checkPython=action=>{
 const script=`import pathlib,json,sys,os
root=pathlib.Path(os.environ["AGENTWAYZ_HOME"]).resolve()
assert root.is_relative_to(pathlib.Path.cwd()/"tmp") and root.name==sys.argv[2]
sys.path.insert(0,sys.argv[1])
from agentwayz import director,board
assert board.HOME==root
if sys.argv[3]=='read': print(json.dumps(director.public(director.read(sys.argv[2]))))
else: print(json.dumps(director.update(sys.argv[2],dict(action='idle',seconds=50,rev=3))))`
 return JSON.parse(execFileSync(python,['-B','-c',script,original,id,action],{cwd:__dirname,env:{...process.env,AGENTWAYZ_HOME:home}}))
}
;(async()=>{
 const p=await port(),origin='http://127.0.0.1:'+p
 const child=await start(path.resolve(process.env.HOST||'./wayz-host'),site,home,id,p,await port())
 try{
 const key=(await (await fetch(origin+'/')).text()).match(/window.LIVE="([0-9a-f]+)"/)[1]
 const post=async (body={},expected=200,opts={})=>{
  const endpoint=origin+(opts.original?'/original/':'/')+'view?key='+(opts.key||key)
  const r=await fetch(endpoint,{signal:AbortSignal.timeout(20000),method:'POST',headers:opts.noOrigin?{}:{origin:opts.origin||origin},body:JSON.stringify({map:id,...body})})
  const data=await r.json()
  assert.equal(r.status,expected,JSON.stringify(data))
  assert.ok(!Object.hasOwn(data,'signature'))
  return data
 }
 const defaults={rev:0,stars:{},ranks:{},idle:35}
 assert.deepEqual(await post(),defaults)
 assert.ok(!fs.existsSync(path.dirname(dest)))
 const fragmented=await new Promise((resolve,reject)=>{
  const payload=Buffer.from(JSON.stringify({map:id}))
  const request=http.request(origin+'/view?key='+key,{method:'POST',headers:{Origin:origin,'Content-Length':payload.length}},res=>{
   let text='';res.on('data',d=>text+=d);res.on('end',()=>resolve([res.statusCode,JSON.parse(text)]))
  })
  request.on('error',reject)
  request.write(payload.subarray(0,8))
  setTimeout(()=>request.end(payload.subarray(8)),70)
 })
 assert.deepEqual(fragmented,[200,defaults])
 await post({map:'own-00000000000000000000'},403)
 await post({},403,{key:'wrong'})
 await post({},403,{noOrigin:true})
 await post({},403,{origin:'http://127.0.0.1:1'})
 await post({action:'idle',seconds:'10'},409)
 await post({action:'idle',seconds:4,rev:0},400)
 await post({action:'star',id:'gone',rev:0},400)
 await post({action:'star',id:'origin',agent:'Missing',rev:0},400)
 await post({action:'rank',id:'end',tier:'invalid',rev:0},400)
 await post({action:'cue',id:'north',seconds:121,rev:0},400)
 assert.ok(!fs.existsSync(path.dirname(dest)))
 console.log('PASS initial read is side-effect free, key/origin/drive guards and invalid changes')
 const goal='מבט ראשון'
 const rank=await post({action:'rank',id:'end',tier:'critical',rev:0})
 assert.deepEqual(rank.ranks,{end:'critical'})
 const star=await post({action:'star',id:'origin',agent:'Example',goal,rev:1},200)
 assert.deepEqual(star.stars.Example,{id:'origin',goal})
 const next=await post({action:'idle',seconds:'58',rev:2},200,{original:true})
 assert.equal(next.idle,58)
 await post({action:'idle',seconds:'20',rev:2},409)
 assert.deepEqual(await post(),next)
 const stored=JSON.parse(fs.readFileSync(dest,'utf8'))
 assert.equal(stored.signature,crypto.createHash('sha256').update(line(ops[0],0)).digest('hex'))
 assert.equal(fs.statSync(dest).mode&0o777,0o600)
 assert.deepEqual(checkPython('read'),next)
 const py=checkPython('write')
 assert.equal(py.idle,50)
 assert.deepEqual(await post(),py)
 console.log('PASS native signature, owner-only file, revisions, both presenters, original Wayz bidirectional interoperability')
 const cue=await post({action:'cue',id:'north',lens:'detail',seconds:3,rev:4})
 assert.equal(cue.cue.lens,'detail');assert.equal(cue.cue.by,'You')
 const clear=await post({action:'clear',rev:5})
 assert.ok(!clear.cue)
 const reset=await post({action:'rank',id:'end',tier:'auto',rev:6})
 assert.deepEqual(reset.ranks,{})
 const off=await post({action:'star',id:'off',agent:'Example',rev:7})
 assert.deepEqual(off.stars,{})
 const attempt=()=>fetch(origin+'/view?key='+key,{method:'POST',headers:{origin},body:JSON.stringify({map:id,action:'idle',seconds:22,rev:8})}).then(r=>r.status)
 assert.deepEqual((await Promise.all([attempt(),attempt()])).sort(),[200,409])
 const block=spawn(python,['-B','-c','import fcntl,sys; f=open(sys.argv[1],"a");fcntl.flock(f,fcntl.LOCK_EX);print("ready",flush=True);sys.stdin.readline()',path.join(home,'maps','.'+id+'.lock')],{stdio:['pipe','pipe','inherit']})
 try{
  await new Promise(resolve=>block.stdout.once('data',resolve))
  await post({action:'idle',rev:9,seconds:33},409)
  assert.equal((await post()).rev,9)
 }finally{await new Promise(resolve=>{block.once('exit',resolve);block.stdin.end()})}
 const prior=JSON.parse(fs.readFileSync(dest,'utf8'))
 prior.cue={id:'end',by:'You',lens:'wide',at:10,until:20}
 fs.writeFileSync(dest,JSON.stringify(prior));assert.ok(!(await post()).cue)
 fs.writeFileSync(dest,JSON.stringify({...prior,signature:'different'}))
 assert.deepEqual(await post(),defaults)
 fs.writeFileSync(dest,JSON.stringify(prior))
 const saved=fs.readFileSync(dest)
 const originalFile=dest+'.old'
 fs.renameSync(dest,originalFile)
 fs.symlinkSync(originalFile,dest)
 await post({action:'idle',rev:9,seconds:41},503)
 assert.deepEqual(fs.readFileSync(originalFile),saved)
 const views=path.dirname(dest), relocated=views+'-backup'
 fs.renameSync(views,relocated);fs.symlinkSync(relocated,views)
 await post({action:'idle',rev:9,seconds:42},503)
 assert.deepEqual(fs.readFileSync(path.join(relocated,path.basename(originalFile))),saved)
 fs.writeFileSync(follow,JSON.stringify({mid:'own-00000000000000000000'}))
 await post({action:'idle',rev:9,seconds:42},403)
 assert.equal(fs.readFileSync(map,'utf8'),journal)
 console.log('PASS cues, removals, revision race, nonblocking board lock, symlink guard, unchanged journal')
 }finally{child.kill()}
})().catch(e=>{console.error(e.stack?.slice(0,600));process.exitCode=1})
