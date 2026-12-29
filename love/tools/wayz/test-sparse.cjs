'use strict'
// Compare the original full graph builder, the measured engine, and this one.
// Compilation, input generation, and result validation are outside all timers.
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
const read=(...p)=>fs.readFileSync(path.join(...p),'utf8')
const src=read(process.env.PAGE,'story.js')
const baseline=new Function(src+';return graphAt')()
const graph=src.slice(0,src.indexOf('  for (const p of g.places.values()) p.needs ='))+'  LoveDrive.routes(g);return g}'
function engine(where){
 const module=new WebAssembly.Module(fs.readFileSync(path.join(where,'drive.wasm')))
 const boot=new Function('parent',read(where,'love.js')+';'+graph+';return {graph:graphAt,mem:LoveDrive.wasmBytes,drive:LoveDrive}')
 return ()=>boot({loveModule:module})
}
const old=engine(process.argv[2]),now=engine('.')
const one=old(),two=now()
let seed=731030,failed=0
function roll(n){seed=(Math.imul(1664525,seed)+1013904223)>>>0;return Math.floor(seed/4294967296*n)}
function fixture(n,kind){
 const ops=[],add=o=>ops.push({o})
 add({op:'newmap',id:'m2'});add({op:'area',id:'a'})
 let order=Array.from({length:n},(_,i)=>i)
 if(kind==='random')for(let i=n-1;i>0;i--){const j=roll(i+1);[order[i],order[j]]=[order[j],order[i]]}
 if(kind==='reverse')order.reverse()
 for(const i of order){
  const after=[]
  if(kind==='random'){
   if(i)for(let k=roll(6);k>0;k--)after.push('p'+roll(i))
   if(roll(5)===0)after.push('absent')
   add({op:'place',id:'p'+i,after,draft:!!roll(2),in:roll(5)?'':'a',map:roll(2)?'m1':'m2',follows:roll(3)?'':'p'+roll(n)})
  }else{
   if(i&&kind!=='independent')after.push('p'+(kind==='tree'?(i-1)>>1:i-1))
   if(kind==='joins'&&i>=8&&i%5===0)after.push('p'+(i-8))
   add({op:'place',id:'p'+i,after})
  }
 }
 return ops
}
function parity(input){
 const call=fn=>fn(input,input.length)
 const expected=call(baseline)
 let first
 try{first=call(one.graph)}
 catch(e){
  if(!/cyclic/.test(e.message))throw e
  assert.throws(()=>call(two.graph),/cyclic/)
  failed++;return
 }
 const actual=call(two.graph)
 assert.deepEqual(actual,first)
 assert.deepEqual(actual,expected)
}
for(let i=0;i<1000;i++)parity(fixture(roll(120),'random'))
for(const k of ['reverse','tree','joins','independent'])parity(fixture(800,k))
const cyclic=fixture(25,'tree');cyclic[2].o.after=['p24']
assert.throws(()=>two.graph(cyclic,cyclic.length),/cyclic/)
console.log('PASS 1004 fixture comparisons, including',failed,'rejected implicit cycles. Explicit cycle rejected.')
const median=a=>{a=[...a].sort((a,b)=>a-b);return (a[3]+a[4])/2}
const summary=[],raw=[]
for(const size of [64,400,1400])for(const kind of ['tree','joins','independent','reverse']){
 const input=fixture(size,kind)
 const dense=old(),sparse=now(),fns=[baseline,dense.graph,sparse.graph]
 const call=i=>fns[i](input,input.length)
 const expected=call(0)
 for(const i of [1,2])assert.deepEqual(call(i),expected)
 const samples=[[],[],[]],repeat=size<=64?75:size<=400?9:2
 for(let i=0;i<3;i++)for(let it=0;it<3;it++)call(i)
 for(let r=0;r<8;r++){
  for(const i of r%2?[2,1,0]:[0,1,2]){
   const start=performance.now()
   let out
   for(let it=0;it<repeat;it++)out=call(i)
   const duration=(performance.now()-start)/repeat
   samples[i].push(duration)
   assert.deepEqual(out,expected)
  }
 }
 const [original,measured,updated]=samples.map(median)
 const row={size,kind,original,measured,updated,wins:samples[2].filter((v,j)=>v<samples[0][j]).length,denseBytes:dense.mem(),sparseBytes:sparse.mem()}
 raw.push({size,kind,samples,repeat})
 summary.push(row)
 console.log(size,kind,...[original,measured,updated].map(v=>v.toFixed(3)),row.wins,dense.mem(),sparse.mem())
}
fs.writeFileSync('sparse.json',JSON.stringify({node:process.version,arch:process.arch,os:process.platform,order:'ABC CBA',seed:731030,summary,raw},null,2))
