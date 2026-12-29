'use strict'
const {page,modules}=require('./test-events.cjs')
const fs=require('node:fs'),vm=require('node:vm'),assert=require('node:assert/strict'),path=require('node:path')
const wasm=fs.readFileSync(process.env.DRIVE_WASM||path.join(__dirname,'drive.wasm'))
function extract(s,from,to){
 const i=s.indexOf(from),j=s.indexOf(to,i+from.length)
 assert.ok(i>=0&&j>i,'Missing source hook '+from+' … '+to)
 return s.slice(i,j)
}
function host(port){
 const source=f=>port&&modules[f]?modules[f]:fs.readFileSync(path.join(page,f),'utf8')
 const binary=port?new WebAssembly.Instance(new WebAssembly.Module(wasm)).exports:null
 const head=port?modules['events.js']:'const LoveDrive=null'
 for(const file of ['timeline.js','app.js','pick.js'])new vm.Script(source(file))
 const execute=code=>Function('exportsForTest',"'use strict';\n"+head+';\n'+source('timeline-data.js')+'\n'+code)(binary)
 return {source,execute}
}
function verify(a,b,p=''){
 if(typeof a==='number'&&typeof b==='number'){
  assert.ok(Object.is(a,b)||Math.abs(a-b)<1e-7,p+' '+a+' ≠ '+b)
 }else if(a&&b&&typeof a==='object'&&typeof b==='object'){
  assert.deepStrictEqual(Object.keys(a),Object.keys(b))
  for(const k in a)verify(a[k],b[k],p+'/'+k)
 }else assert.equal(a,b,p)
}
function clock(port){
 const {source,execute}=host(port),A=source('app.js'),T=source('timeline.js')
 return execute(`
 const trace=[],nodes={},$=k=>nodes[k]??=( {classList:{toggle:(k,v)=>trace.push([k,v])},setAttribute:(k,v)=>trace.push([k,v])} )
 const clamp=(v,a=0,b=1)=>Math.min(b,Math.max(a,v)),ICON={pause:1,play:0}
 let app,story,loop=false,v,range,chosen,axis,reportKey,dirty,skip=false,rate={value:'0'},before=0
 const flock={out:new Set()},window={wayzHome:{active:()=>app.home}},wayzHome={tick:()=>trace.push('home')}
 const sharedRoutes={frame:dt=>trace.push(['shared',dt])},driveTimeline={advance:dt=>trace.push(['advance',dt])},performance={now:()=>1234}
 const closeDetail=()=>trace.push('close'),dismiss=()=>trace.push('dismiss'),inspect=e=>trace.push(['inspect',e.i]),hideTip=()=>trace.push('hide')
 const pinned=()=>app.story?.board&&app.pinned,waypointLayers={open:id=>trace.push(['layer',id])},play={}
 ${extract(A,'function jump(t)','function caption(S)')}
 ${extract(A,'function picture_(at) {','  const S = app.last = moment(dt);')}
 trace.push(['render',dt]);}
 ${extract(T,'  // Positions kept outside the renderer','  const back=el(')}
 ${extract(T,'  function toEnd(){','  function step(dir)')}
 ${extract(T,'  function advance(dt){','  live.onclick=')}
 ${extract(T,"  $('#dt-loop').onclick=","  $('#dt-clock').onclick=")}
 function reset(bits,t,end){
  story={board:!!(bits&1),ended:!!(bits&2),ops:[0,0,3,2,9,15,45,55,60,99].map((t,i)=>({t,i})),events:bits&4?[]:[{t:110}],t0:20,now:()=>81,chapters:[{}],end,routes:!!(bits&8)}
  app={story,now:42,t,playing:!!(bits&16),pinned:!!(bits&32),tracking:bits&64?'Paused':'Live',pos:new Map(),flyers:new Map(),flown:new Set(),live:bits&128?{busy:true,t0:10,base:3}:null}
  axis=DriveTime.scale([0,2,5,18,41,78,99],end,bits&256?'parabolic':'linear')
  before=0;loop=!!(bits&512);range=[10,50];chosen=null;dirty=false;viewport();trace.length=0
 }
 function read(){
  const ret={trace:trace.splice(0),now:app.now,t:app.t,end:story.end,before,playing:app.playing,pinned:app.pinned,flown:[...app.flown].map(o=>o.i),range,loop,chosen:chosen?.i,chapter:story.chapters[0].e}
  return ret
 }
 return {
  run(bits,t,cmd,target,b){
   reset(bits,t,100)
   const e={t:target,layer:bits&4?'x':'',i:5}
   switch(cmd){
    case 0:play.onclick();break
    case 1:toEnd();break
    case 2:preview(e);break
    case 3:seek(target,e);break
    case 4:seek(target);break
    case 5:$('#dt-loop').onclick();break
    case 6:setRange(target,b);break
    case 7:zoom(b/100,.35);break
    case 8:jump(target);break
    case 9:advance(.017);break
   }
   return read()
  },
  frame(bits,dt,idle,news){
   reset(bits,90,100)
   app.touched=dt-idle;app.news=dt-news;app.home=!!(bits&512)
   app.last=bits&1024?null:{story,hits:bits&2048?[{}]:[],moving:!!(bits&4096),people:bits&256?[{is:'works'}]:[]}
   picture_(dt);return read()
  }
 }
 `)
}
if(require.main===module){
 const left=clock(false),right=clock(true)
 const edge=[-4,0,.000001,1,5,9.99999,10,15,49.9,50,90,99.999999,100,101]
 for(let i=0;i<6144;i++){
  const bits=(i*29)%1024,items=[bits,edge[i%edge.length],i%10,edge[(i*17)%edge.length],edge[(i*11+9)%edge.length]]
  verify(left.run(...items),right.run(...items),'command '+items)
 }
 for(let i=0;i<12288;i++){
  const bits=(i*47)%8192,items=[bits,[0,13.99,14,32,33,50,89,90,155,279,280,320,399,400,499,500,700][i%17],[0,1500,1600,5000,5001][i%5],[2500,2501,5000][i%3]]
  verify(left.frame(...items),right.frame(...items),'frame '+items)
 }
 console.log('PASS 6,144 transport operations and 12,288 frame decisions across replay, paused, home, shared routes, live and busy boards')
}
module.exports={host,verify,extract}
