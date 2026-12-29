'use strict'
const {spawn}=require('node:child_process'),path=require('node:path'),fs=require('node:fs'),assert=require('node:assert/strict')
const tmp=path.join(__dirname,'tmp')
fs.mkdirSync(tmp,{recursive:true})
const dir=fs.mkdtempSync(path.join(tmp,'launcher-'))
for(const p of ['Open Workshop.command','wayz-lab','site'])fs.cpSync(p,path.join(dir,p),{recursive:true})
const child=spawn(path.join(dir,'Open Workshop.command'),[],{cwd:dir,env:{...process.env,WAYZ_NO_OPEN:'1'},stdio:['ignore','pipe','inherit']})
;(async()=>{
 const timeout=setTimeout(()=>child.kill(),8000)
 let root
 try{
   const page=await new Promise((resolve,reject)=>{child.once('exit',()=>reject(Error('Launcher exited early')));child.stdout.once('data',buf=>resolve(String(buf).trim().split('\n')[0]))})
   root=new URL(page).origin
   assert.match(page,/^http:\/\/127\.0\.0\.1:\d+\/workshop$/)
   assert.equal((await fetch(page)).status,200)
   for(const path of ['/','/original/','/compare','/panel'])assert.equal((await fetch(root+path)).status,200)
   assert.equal((await fetch(root+'/panel.tpl')).status,404)
   assert.equal(fs.readdirSync(path.join(dir,'sandbox')).length,1)
 }finally{
   clearTimeout(timeout)
   child.kill()
 }
 await new Promise(resolve=>setTimeout(resolve,300))
 await assert.rejects(fetch(root+'/'))
 console.log('PASS launcher in a temporary copy, ephemeral loopback port, workshop, maps, protected template and shutdown')
})().catch(e=>{console.error(e.stack?.slice(0,460));process.exitCode=1})
