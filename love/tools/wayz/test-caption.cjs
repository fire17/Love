const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const dir=process.env.WAYZ_DIR||path.join(process.env.HOME,'Creations/agentwayz')
const src=fs.readFileSync(path.join(dir,'agentwayz/page/live.js'),'utf8')
const core=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('drive.wasm')),{}).exports
const start=src.indexOf('on = (b, x0, y0, x1, y1) =>')
const end=src.indexOf('  if (leaning.size >',start)
assert.ok(start>0&&end>start)
const signature='all,read,vx,vy,wx,wy,x,low,w,h,size,was'
const original=Function(signature,'const '+src.slice(start,end)+'\nreturn best')
const storage=()=>{let ptr=0,size=0;return bytes=>{if(bytes>size){if(ptr)core.blood_free(ptr,size);ptr=core.blood_alloc(size=2*bytes,16)}return ptr}}
const love=Function('storage','core',fs.readFileSync('caption.js','utf8')+'\nreturn caption')(storage,core)
let seed=0x51d0,rand=n=>(seed=(Math.imul(seed,1664525)+1013904223)>>>0)*n/4294967296
const box=()=>{const x=rand(890)-130,y=rand(740)-180;return [x,y,x+rand(160)+1,y+rand(80)+1]}
let last
for(let i=0;i<3000;i++){
 const data=[Array.from({length:rand(80)},box),Array.from({length:rand(60)},box),0,0,800,600,rand(800),rand(600),70+rand(180),20+rand(140),6+rand(24),i%3?last:undefined]
 last=original(...data)
 assert.deepEqual(love(...data),last,'case '+i)
}
console.log('PASS 3000 speech bubble layouts including collisions, viewport clipping and preference for prior position')
