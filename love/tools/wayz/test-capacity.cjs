const fs=require('node:fs'),assert=require('node:assert/strict')
const core=new WebAssembly.Instance(new WebAssembly.Module(fs.readFileSync('drive.wasm')),{}).exports
core.__wasm_call_ctors?.()
const reserve=n=>core.blood_alloc(n,16)
let seed=1865
const rand=()=> (seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296
function run(n,kind){
 const p=reserve(n*32),e=reserve(n*n),deps=Array.from({length:n},()=>[])
 const a=new Int32Array(core.memory.buffer,p,n*8),g=new Uint8Array(core.memory.buffer,e,n*n);a.fill(0);g.fill(0)
 const id=i=>kind==='reverse'?n-1-i:i
 const depth=[],via=[],paths=[]
 for(let i=0;i<n;i++){
  const k=id(i)
  a[8*k]=i;a[8*k+3]=-1
  if(kind==='random'){for(let j=0;j<i;j++)if(rand()<0.16)deps[k].push(id(j))}
  else if(i>0)deps[k].push(id(i-1))
  if(kind==='redundant'&&i>1)deps[k].push(i-2)
  depth[k]=1+Math.max(-1,...deps[k].map(j=>depth[j]))
  if(n<100||kind==='redundant'){
   paths[k]=new Set(deps[k].flatMap(j=>[j,...paths[j]]))
   via[k]=deps[k].filter(j=>!deps[k].some(l=>paths[l].has(j)))
  }else via[k]=deps[k]
  for(const j of deps[k])g[k*n+j]=1
 }
 assert.equal(core.wayz_roads(p,n*8,e,n*n),1)
 const pts=new Int32Array(core.memory.buffer,p,n*8),edges=new Uint8Array(core.memory.buffer,e,n*n)
 for(let i=0;i<n;i++){
  assert.equal(pts[i*8+6],depth[i])
  for(let j=0;j<n;j++)assert.equal(edges[i*n+j],deps[i].includes(j)?(via[i].includes(j)?3:1):0)
 }
 if(kind==='reverse'){edges[(n-1)*n]=1;for(let i=0;i<n-1;i++)edges[i*n+i+1]=1;assert.equal(core.wayz_roads(p,n*8,e,n*n),0)}
 core.blood_free(p,n*32);core.blood_free(e,n*n)
}
for(let i=0;i<100;i++)run(3+i%71,'random')
run(1000,'reverse');run(257,'redundant')
function chain(n,width){
 const p=reserve(n*32),e=reserve(n*width*4),out=reserve((n*2+2)*4)
 const times=new Float64Array(core.memory.buffer,p,n*4),grid=new Int32Array(core.memory.buffer,e,n*width)
 times.fill(0);grid.fill(0)
 for(let i=0;i<n;i++){times[4*i]=1;grid[i*width]=i}
 assert.equal(core.wayz_schedule(p,4*n,e,n*width,out,2*n+2,0),1)
 const result=[...new Int32Array(core.memory.buffer,out,n*2+2)]
 assert.equal(result.at(-1),n)
 assert.equal(new Float64Array(core.memory.buffer,p,n*4).at(-1),n)
 return result
}
assert.deepEqual(chain(1000,1),chain(1000,1000))
console.log('PASS 100 seeded DAGs, reversed 1000-stop chain, cycle, 257 shortcuts, compact and full dependency tables yield identical schedules.')
