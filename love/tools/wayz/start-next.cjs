'use strict'
const fs=require('node:fs'),path=require('node:path'),net=require('node:net'),{spawn}=require('node:child_process')
const map=process.argv[2],port=54305,lens=54306,studio=47503
if(!/^own-[a-f0-9]{20}$/.test(map))throw Error('Expected an existing, local, followed map')
const home=path.join(process.env.AGENTWAYZ_HOME||path.join(process.env.HOME,'.agentwayz'),'following',map)
const url='http://127.0.0.1:'
const env={...process.env,LOVE_REPORT:path.join(__dirname,'last-host.love.html'),LOVE_PORT:String(lens),LOVE_ON_DEMAND:'1',WAYZ_HTML:path.join(__dirname,'wayz.html'),WAYZ_ORIGIN:url+port,ATLAS_PORT:String(studio)}
const children=new Set()
let stopping=false
function stop(code){
 if(stopping)return
 stopping=true
 for(const child of children){child.stdin?.end();child.kill('SIGTERM')}
 process.exitCode=code
}
for(const sig of ['SIGINT','SIGTERM','SIGHUP'])process.on(sig,()=>stop(0))
function run(args){
 const child=spawn(process.execPath,args,{env,cwd:__dirname,stdio:['pipe','inherit','inherit']})
 children.add(child)
 child.once('error',err=>{console.error(err.message);stop(1)})
 child.once('exit',code=>{children.delete(child);stop(code||0)})
}
Promise.all([port,lens,studio].map(p=>new Promise((res,rej)=>{
 const s=net.createServer()
 s.on('error',rej);s.listen(p,'127.0.0.1',()=>s.close(res))
}))).then(()=>{
 if(stopping)return
 run(['atlas/host.cjs','--no-open'])
 run(['lens.cjs','./wayz-profile',path.join(__dirname,'profile-site'),home,map,String(port),String(studio)])
}).catch(err=>{console.error(err.message);stop(1)})
