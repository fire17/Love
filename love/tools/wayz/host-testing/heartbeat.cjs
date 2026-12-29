// Synthetic public activity and SSE retry checks. The fake sensitive fields
// must never leave the fixture. No interaction with a working journal.
const {port,start}=require('./test.cjs'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const wait=ms=>new Promise(r=>setTimeout(r,ms))
const root=fs.mkdtempSync(path.join(__dirname,'tmp','pulse-')),id='own-abcdef123456abcdef12'
const site=path.join(root,'site'),home=path.join(root,id),map=path.join(home,'maps',id+'.jsonl')
for(const d of [site,path.dirname(map)])fs.mkdirSync(d,{recursive:true})
const index=path.join(site,'index.html')
fs.writeFileSync(index,'<!doctype html><!--live-->')
function mode(paused){fs.writeFileSync(path.join(home,'follow.json'),JSON.stringify({mid:id,runtime:'manual',name:'Example',paused,live_work:{unknown:'PRIVATE'}}))}
const setActivity=payload=>fs.writeFileSync(path.join(home,'activity.json'),JSON.stringify(payload))
mode(false)
const row=n=>JSON.stringify({n,t:1700000000+n,by:'Example',o:{op:'note',id:'route',text:'Test'}})+'\n'
fs.writeFileSync(map,[1,2,3].map(row).join(''))
const time=Date.now()/1000
const publicData={source:'status',t:time,text:'Running two checks',junk:'PRIVATE',work:{phase:'Running tests',since:time,count:2,pending:'PRIVATE',recent:[{label:'Reading files',at:time,seconds:.75,message:'PRIVATE'},{label:'PRIVATE',at:time,seconds:.75}]}}
setActivity(publicData)
;(async()=>{
 const p=await port(),origin='http://127.0.0.1:'+p
 const child=await start(path.resolve(process.env.HOST||'./wayz-host'),site,home,id,p,await port())
 const controller=new AbortController()
 try{
 const key=(await (await fetch(origin+'/')).text()).match(/window.LIVE="([0-9a-f]+)"/)[1]
 const url=origin+'/events?key='+key+'&map='+id
 const events=[],tracking=[],updates=[]
 let leaked=false
 const conn=await fetch(url,{headers:{'Last-Event-ID':'2'},signal:controller.signal})
 const feed=conn.body.pipeThrough(new TextDecoderStream()).getReader()
 const running=(async()=>{let fragment='';while(true){const {done,value}=await feed.read();if(done)break
 fragment+=value;let i
 while((i=fragment.indexOf('\n\n'))>=0){
 const line=fragment.slice(0,i).split('\n').find(x=>x.startsWith('data: '));fragment=fragment.slice(i+2)
 if(!line)continue
 if(line.includes('PRIVATE'))leaked=true
 const d=JSON.parse(line.slice(6))
 if(d.map)events.push(...d.events.map(x=>x.n))
 if(d.tracking)tracking.push(d.tracking)
 if(d.now)updates.push(d.now[id]?.Example||null)
 }}})().catch(e=>{if(!controller.signal.aborted)console.error(e.name)})
 const seen=async n=>{for(let i=0;i<100&&updates.length<n;i++)await wait(60);assert.ok(updates.length>=n,'update '+n)}
 await seen(1)
 assert.deepEqual(events,[3]);assert.deepEqual(tracking,['Manual'])
 assert.equal(updates[0].text,'Running two checks')
 assert.equal(updates[0].work.phase,'Running tests')
 assert.equal(updates[0].work.recent.length,1)
 assert.equal(updates[0].work.recent[0].seconds,.75)
 setActivity({...publicData,text:'token=PRIVATE'})
 await seen(2)
 assert.equal(updates[1].source,'work');assert.equal(updates[1].text,'Running tests')
 mode(true);await seen(3)
 assert.equal(tracking.at(-1),'Paused');assert.equal(updates[2],null)
 setActivity({source:'status',t:time-900,text:'PRIVATE'});mode(false);await seen(4)
 assert.equal(tracking.at(-1),'Manual');assert.equal(updates[3],null)
 assert.ok(!leaked)
 console.log('PASS Last-Event-ID delta, public label and recent activity, sensitive suppression, stale and paused heartbeat')
 }finally{controller.abort();child.kill()}
})().catch(e=>{console.error(e.stack?.slice(0,540));process.exitCode=1})
