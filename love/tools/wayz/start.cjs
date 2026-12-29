// Start the native Love host and the optional local Atlas voice bridge.
const fs=require('node:fs'),path=require('node:path'),{spawn}=require('node:child_process'),net=require('node:net')
const [map,port='54295',aux='63912']=process.argv.slice(2)
if(!/^own-[a-f0-9]{20}$/.test(map)||![port,aux].every(s=>/^\d+$/.test(s)&&+s>0&&+s<=65535)||+port===+aux)throw Error('Expected a followed map and two distinct local ports.')
const atlas=process.env.ATLAS_DIR||path.join(__dirname,'atlas')
const home=path.join(process.env.AGENTWAYZ_HOME||path.join(process.env.HOME,'.agentwayz'),'following',map)
const address='http://127.0.0.1:'+port
const env={...process.env,WAYZ_ORIGIN:address,WAYZ_HTML:path.join(__dirname,'wayz.html'),ATLAS_PORT:aux}
let stopping=false,host,bridge
function stop(code){
 if(stopping)return
 stopping=true
 if(host?.exitCode===null)host.kill('SIGTERM')
 if(bridge?.exitCode===null){bridge.stdin.end();bridge.kill('SIGTERM')}
 process.exitCode=code
}
for(const sig of ['SIGINT','SIGTERM'])process.on(sig,()=>stop(0))
const slots=[port,aux].map(p=>new Promise((resolve,reject)=>{
 const s=net.createServer()
 s.on('error',reject)
 s.listen(+p,'127.0.0.1',()=>s.close(resolve))
}))
Promise.all(slots).then(()=>{
 host=spawn(path.join(__dirname,'wayz-host'),[path.join(__dirname,'site'),home,map,port,aux],{env,stdio:['ignore','pipe','inherit']})
 host.once('error',e=>{console.error(e.message);stop(1)})
 host.once('exit',()=>stop(1))
 host.stdout.once('data',()=>{
  bridge=spawn(process.execPath,[path.join(atlas,'host.cjs'),'--no-open'],{env,stdio:['pipe','pipe','inherit']})
  bridge.stdout.once('data',()=>console.log(address+'/compare','http://127.0.0.1:'+aux+'/studio.html'))
  bridge.once('exit',()=>stop(1))
  bridge.once('error',e=>{console.error(e.message);stop(1)})
 })
}).catch(e=>{console.error(e.message);stop(1)})
