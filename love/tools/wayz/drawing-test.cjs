// Standalone pixel regression for the Love drawing pass. Build drive.wasm first.
// Optional environment variables: WAYZ_DIR (repo), PAGE (web assets), CHROME,
// PLAYWRIGHT_CORE (module path), WASM (artifact), BENCH_DRAW=1 (paired samples).
const fs=require('node:fs'),path=require('node:path')
const page=process.env.PAGE||path.join(process.env.WAYZ_DIR||path.join(require('node:os').homedir(),'Creations','agentwayz'),'agentwayz','page')
const original=f=>fs.readFileSync(path.join(page,f),'utf8')
const src=JSON.parse(require('node:child_process').execFileSync('python3',['-B','-c',
 "from pathlib import Path\nimport os,json,drawing\nprint(json.dumps({name:source.decode() for name,source in drawing.patch({},Path(os.environ['PAGE'])).items()}))"
],{cwd:__dirname,env:{...process.env,PAGE:page},encoding:'utf8',maxBuffer:3e6}))
const wasm=fs.readFileSync(process.env.WASM||path.join(__dirname,'drive.wasm')).toString('base64')
const fixture="const core=new WebAssembly.Instance(new WebAssembly.Module(Uint8Array.from(atob('"+wasm+"'),c=>c.charCodeAt(0)))).exports;core.__wasm_call_ctors?.();const log={};\n"+fs.readFileSync(path.join(__dirname,'drawing.js'),'utf8')+"\nconst LoveDrive={draw,log};"
const controls=`
 const tags=new Map()
 const $=key=>{if(!tags.has(key))tags.set(key,document.createElement('div'));return tags.get(key)}
 const el=(name,attrs,...children)=>{const node=Object.assign(document.createElement(name),attrs);node.append(...children);return node}
`
const frameCode=app=>app.slice(app.indexOf('function roads(S, make) {'),app.indexOf('function drive(S, c, list, look, scale'))
const titleCode=labels=>[
 'const mapMotion={full:()=>wide};let wide=false;',
 'const threshold=.34,native=()=>true,district=()=>true;',
 labels.slice(labels.indexOf('  function lift(k)'),labels.indexOf('  function select(id)')),
 labels.slice(labels.indexOf('  function curve(lo'),labels.indexOf('  function streets(k)'))
].join('\n')
const program=["const ACCENTS=Array(6).fill(0);",original('story.js'),original('world.js'),original('worlds.js'),original('signs.js'),original('road.js'),controls,original('route.js'),frameCode(original('app.js')),titleCode(original('label-views.js'))].join('\n')
const changed=["const ACCENTS=Array(6).fill(0);",original('story.js'),fixture,src['/world.js'],src['/worlds.js'],src['/signs.js']||original('signs.js'),src['/road.js'],controls,src['/route.js'],frameCode(src['/app.js']),titleCode(src['/label-views.js'])].join('\n')
const harness=`
 const app={world:{},flyers:new Map()}
 function renderer(world,scale,dpr,w,h,x,y){
  const canvas=document.createElement('canvas')
  canvas.width=w*dpr;canvas.height=h*dpr
  const c=canvas.getContext('2d')
  c.scale(dpr,dpr)
  const cam=new Camera()
  Object.assign(cam,{x,y,k:scale,ready:true})
  const view={x:0,y:0,w,h}
  let seed=320936
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const ir=n=>Math.floor(rand()*n)
  function scene(n,scale,board=true){
 const places=Array.from({length:n},(_,i)=>({id:i,title:'Title '+i})),ends=new Set([n-1,8,4,24])
 const nodes=places.map((_,i)=>({from:i*9,flip:i%2,x:rand()*820,y:rand()*750,b:rand(),alpha:rand(),life:{drive:rand(),dream:ir(2)?0:rand(),since:rand(),state:['driving','arrived','blocked','mapped'][i%4]}}))
 return {places,ends,cam:{k:scale},w:1400,h:900,g:{places:new Map(),maps:[]},at:id=>nodes[id],birth:id=>nodes[id].b,life:id=>nodes[id].life,fade:id=>nodes[id].alpha,
   pick:4,hover:8,areas:[],starts:[],enter(){},leave(){},drivers(){},story:{board},
   roads:make=>nodes.slice(1).map((p,i)=>({to:places[i+1],label:i%5===2?'way':'',line:make(nodes[i],p,i%4?0:35),birth:p.b,drive:p.life.drive,dream:p.life.dream,bad:i%4===1,way:i%5===2,shut:i%17===0}))
 }
}

  const s=scene(41,scale)
  s.cam=cam
  s.w=w;s.h=h;s.view=view
  s.starts=[['m',{x:100,y:310}]]
  s.g.maps=[{id:'m',end:40}]
  s.g.places=new Map(s.places.map(p=>[p.id,p]))
  s.now=2.5
  s.areas=Array.from({length:6},(_,i)=>({title:'District '+i,order:i,id:'district'+i,places:s.places.slice(6*i,6*i+6).map(p=>p.id)}))
  s.enter=c=>{c.save();c.translate(w/2,h/2);c.scale(cam.k,cam.k);c.translate(-cam.x,-cam.y)}
  s.leave=c=>c.restore()
  s.t=10;s.L={left:0,right:1000};s.clock=()=>11
  s.story.phrases=s.places.map((p,i)=>({n:i+1,msg:0,a:i,b:i+4}))
  s.story.messages=[{s:0,typed:1,text:'x'.repeat(50)}]
  s.cover=new Map(s.places.map((p,i)=>[i+1,{how:['said','meant','aside','open'][i%4],places:[p.id]}]))
  s.hot=new Set([5,20]);s.g.areas=new Map(s.areas.map(a=>[a.id,a]))
  s.places.forEach((p,i)=>p.in='district'+i%6)
  const active={Streets,Nest,Lines,Districts:Streets,Night:Streets}[world]
  s.base=world==='Districts'||world==='Night'?'streets':world.toLowerCase();s.people=[];s.signs=[];s.story.id='test-'+world+'-'+scale;s.dt=1/60;s.list=[]
  const frame=()=>{
   const districtMode=world==='Districts',darkMode=world==='Night'
   if(districtMode||darkMode){
    globalThis.labelViews={native:()=>true,heading,clearTitle,streets:k=>curve(.315,.48,k)}
    s.story.latest=id=>({op:id%3?'arrive':'step'})
    names.keep=[[50,50,420,430],[400,100,520,530]]
   }else names.keep=[]
   if(darkMode)globalThis.evolutionMode={get:()=>({night:()=>true,nightGround(c,S){c.fillStyle='#191428';c.fillRect(0,0,S.w,S.h)}})}
   try{active.draw(c,s)}finally{delete globalThis.labelViews;delete globalThis.evolutionMode}
   s.people=[{is:'jams',on:[1,3,4]}];s.sign=()=>({upgrades:2})
   const roads_=[]
   for(let j=0;j<5;j++){
    const a=s.at(j),b=s.at(j+1)
    roads_.push({from:j,to:s.places[j+1],line:route(s.base,a,b,-50),lead:true,life:{state:j%2?'arrived':'blocked'}})
   }
   s.enter(c)
   roadside(s,c,roads_,1.15)
   if(s.base!=='nest')namesOver(c,[[300,160,140],[520,370,38]])
   s.leave(c)
   s.enter(c)
   for(let i=0;i<12;i++){
    const a=s.at(i)
    plate(s,c,a.x,a.y,'Driver '+i,i%6,1.2)
    drawDial(c,a.x-30,a.y-30,14,2.5+i/6,{speed:i/8,gear:['park','low','normal','high','full','other'][i%6],dark:i%2})
    speedLines(c,a.x,a.y-20,1.6,2.5+i/6,i/2,i/8)
    const line=route(s.base,a,s.at(i+1),i%3?0:-40)
    if(i%2)drawJam(c,line,.3,.6,1.1,i*.1,14)
    else drawUpgrade(c,line,.1,.9,1.3,i*2.1,18)
    const driver={x:a.x,y:a.y,angle:i*.28,seed:i*7,scale:1.6,tier:i%3,load:i%2===0,still:i%3===2,k:i/11,road:line}
    DRIVERS.ant(c,driver,i*.41,Nest.look)
    DRIVERS.light(c,driver,i*.41,Lines.look)
    mood(c,a.x-42,a.y+23,1.5,['needs','waits','sleeps','jams'][i%4],i*.41,Nest.look,i%3)
    drawGuide(c,GUIDES[i%6].id,a.x+36,a.y-30,1.4,i*.81,{busy:i%2===0,flying:i>5,angle:i/3})
    if(i%4===0)jamBadge(c,a.x,a.y-22,1.2,i*.16)
    if(i%4===1)upgradeBadge(c,a.x,a.y-22,1.2,i*.16,i+1)
    if(i%4===2)signOneWay(c,a.x,a.y-22,1.2,i*.16,{held:i>4})
    if(i%4===3)signQuestion(c,a.x,a.y-22,1.2,i*.16,{options:4,answered:i>5?1:false,since:i*.04})
    if(i%4===0)refused(c,a.x,a.y,1.2)
   }
   s.leave(c)
  }
  return {canvas,c,frame,cam}
 }
 Streets.build()
 function route(kind,a,b,bend){
  if(kind==='streets')return Streets.road({},a,b,bend)
  if(kind==='nest')return Nest.tunnel(a,b,bend)
  if(kind==='lines')return Lines.track(a,b,bend)
  return new Road([[a.x,a.y],[a.x,b.y],[a.x,b.y],[b.x,b.y]])
 }

 function overlays(steps){
  let seed=2741
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const box=()=>{const x=rand()*1200,y=rand()*850;return [x,y,x+24+rand()*60,y+28+rand()*32]}
  const places=Array.from({length:29},(_,i)=>({id:i,x:rand()*1280,y:rand()*840}))
  const S={now:0,dt:.016,story:{id:'probe'},base:'nest',people:[],ends:new Set([1]),places,
   birth:id=>.6,pick:1,at:id=>places[id],view:{x:0,y:0,w:1280,h:810},starts:[],cam:{x:0,y:0,k:1,world:(x,y)=>[x,y]},
   ways_:Array.from({length:200},box)}
  names.keep=Array.from({length:16},box)
  names.done=Array.from({length:26},box)
  const result=[]
  berths.clear()
  for(let i=0;i<steps;i++){
    S.now+=1.3;S.cam.x+=90
    const b=berth(S,'q',rand()*1100,rand()*860,i%17?97+rand()*157:1320,55+rand()*117,.6+rand()*2)
    result.push(...b.to,...b.box)
  }
  names.keep=[];names.done=[];berths.clear()
  return result
 }

 function routePanel(){
  const cases=[]
  let seed=8523
  const rand=n=>Math.floor(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*n)
  for(let count=0;count<68;count++){
   const places=new Map(),events=new Map()
   const choices=['step','drive','block','arrive','wait','back','other']
   for(let i=0;i<count;i++){
    const id='p'+i
    places.set(id,{id,depth:rand(5),order:rand(10),in:'area'+rand(5),title:'Title '+i,incoming:i%5===2})
    if(i%3)events.set(id,{op:choices[rand(choices.length)],t:rand(3),commit:i%2?'abc':null})
   }
   const story={board:true,connected:true,last:count,t0:1513232,latest:id=>events.get(id),arrived:id=>events.get(id)?.op==='arrive'}
   const S={story,places:[...places.values()].filter((_,i)=>i%5),g:{places,areas:new Map()},t:10}
   projectRoute.paint(S)
   cases.push([projectRoute.current(S),$('#route-steps').innerHTML])
  }
  return JSON.stringify(cases)
 }
 function framePlans(){
  const cases=[]
  let seed=17163
  const rand=n=>Math.floor(((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)*n)
  for(let round=0;round<90;round++){
   const places=[],positions=new Map(),states=new Map(),ways=new Map(),born=new Map(),signs=new Map()
   const id=i=>'p'+i
   for(let i=0;i<25;i++){
    const key=id(i)
    const links=[...new Set(Array.from({length:i?rand(6):0},()=>id(rand(i))))]
    const p={id:key,depth:rand(5),order:i,roads:links,map:'town',oneway:i%3===1,incoming:i===8}
    places.push(p);positions.set(key,{x:rand(880),y:rand(600)})
    born.set(key,i===13?1:rand(6)*.2)
    const alts=Array.from({length:i===13?4:rand(3)},(_,j)=>({id:key+'-'+j,title:'Way '+j}))
    ways.set(key,alts)
    for(const a of alts)born.set(a.id,rand(2)*.5)
    const state={state:['blocked','driving','mapped','arrived'][rand(4)],drive:rand(5)*.25,dream:rand(2)}
    if(round%3!==1&&i===13){state.second=true;state.back=round%3===0}
    states.set(key,state)
    signs.set(key,{question:i%4?{options:['a','b']}:null,upgrades:i%3,answered:i%5===0?{t:2,text:'a',question:{options:['a','b']}}:null,yes:i%2===0,no:i%7===0})
   }
   const S={places,story:{trouble:'p13'},g:{places:new Map(places.map(p=>[p.id,p])),ways},
    base:['streets','nest','lines'][round%3],people:[],marks:[],pick:'p5',t:round,ends:new Set(['p1','p5','p13']),
    cam:{k:.05+rand(32)*.05},at:key=>positions.get(key),birth:key=>born.get(key)||0,fade:key=>key==='p4'?.32:1,
    starts:round%4?[['town',{x:-10,y:-20}]]:[],life:key=>states.get(key),sign:key=>signs.get(key)}
   if(round%5)S.story.again={s:40}
   app.world.anchor=round%2?{grow:1.7,rx:29,ry:21,pace:1.2}:undefined
   const list=roads(S,(a,b,k)=>({a,b,k,length:123,point:f=>({x:a.x+(b.x-a.x)*f,y:a.y+(b.y-a.y)*f})}))
   app.flyers.clear()
   app.flyers.set('q',{x:140,y:80,stood:[round%2?139.9:130,80],plate:[100,60,200,110]})
   plant(S,list)
   cases.push([list.map(r=>[r.from,r.to.id,r.line.k,r.birth,r.drive,r.dream,r.lead,r.way,r.label,r.bad,r.shut]),S.signs,names.keep,S.marks,sizeOf(S)])
  }
  app.world.anchor=undefined;names.keep=[];app.flyers.clear()
  return JSON.stringify(cases)
 }

 function titleRuns(){
  const cam=new Camera(),view={x:120,y:10,w:543,h:442}
  const S={cam,view,w:870,h:600}
  const result=[]
  for(let i=0;i<240;i++){
    wide=i%2===1
    Object.assign(cam,{k:.02+i/300,x:220+i*7,y:41+i*3,ready:true})
    const [x,y]=anchor(S,40,800+i*6,-35,340+i*4)
    const obs=Array.from({length:i%11},(_,j)=>[x-12+j*46,y-32+j*4,x+23+j*38,y+19+j*8])
    result.push(x,y,clearTitle(S,x,y,50,14,40,2200,obs))
  }
  return result
 }
 return {titleRuns,framePlans,route,renderer,overlays,routePanel,stats:()=>typeof LoveDrive==='undefined'?{}:LoveDrive.log}
`
module.exports={program,changed,harness}
if(require.main===module)(async()=>{
 const {chromium}=require(process.env.PLAYWRIGHT_CORE||'playwright-core')
 const b=await chromium.launch({executablePath:process.env.CHROME||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',timeout:180000,args:['--disable-background-networking']})
 try{
 const p=await b.newPage({viewport:{width:1440,height:900}})
 p.on('console',e=>{if(e.type()==='log')console.log(e.text())})
 await p.evaluate(({program,changed,harness,bench})=>{
  const reference=new Function(program+harness)(),variant=new Function(changed+harness)()
  // A tiny difference in an interpolated x can change the Nest seed.
  // Compare every coordinate, arc distance, mixed endpoint and Canvas path.
  let seed=5367481,vertices=0,probes=0
  const rand=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296)
  const capture=(route,start,end)=>{
   const path=[]
   route.trace({beginPath(){},moveTo:(x,y)=>path.push(x,y),lineTo:(x,y)=>path.push(x,y)},start,end)
   const {x,y,angle}=route.point(end)
   return [x,y,angle,...path]
  }
  for(let i=0;i<1000;i++){
   const a={x:rand()*1800,y:rand()*1200},b={x:rand()*1800,y:rand()*1200}
   const bend=i%2?(i%3?50:-50):0
   for(const kind of ['streets','nest','lines','raw']){
    const x=reference.route(kind,a,b,bend),y=variant.route(kind,a,b,bend)
    if(x.length!==y.length||x.p.length!==y.p.length)throw Error('Length mismatch '+kind+' '+i)
    vertices+=x.p.length
    for(let j=0;j<x.p.length;j++)if(x.p[j][0]!==y.p[j][0]||x.p[j][1]!==y.p[j][1]||x.at[j]!==y.at[j])throw Error('Vertex mismatch '+kind+' '+i+' '+j)
    for(const [start,end] of [[0,.64],[.64,1],[-1,2],[.5,.5]]){
     const expected=capture(x,start,end),actual=capture(y,start,end)
     if(expected.length!==actual.length||expected.some((v,j)=>v!==actual[j]))throw Error('Trace mismatch '+kind+' '+i+' '+start+' '+end)
     probes++
    }
   }
  }
  console.log(JSON.stringify({vertices,probes}))

  function diff(a,b){
   const x=a.c.getImageData(0,0,a.canvas.width,a.canvas.height).data,y=b.c.getImageData(0,0,b.canvas.width,b.canvas.height).data
   let bad=0,largest=0
   for(let i=0;i<x.length;i++)if(x[i]!==y[i]){bad++;largest=Math.max(largest,Math.abs(x[i]-y[i]))}
   return [bad,largest]
  }
  const expected=reference.overlays(96),actual=variant.overlays(96)
  if(expected.length!==actual.length||expected.some((v,i)=>v!==actual[i]))throw Error('Carpet mismatch')
  console.log(JSON.stringify({carpets:96,coordinates:actual.length}))
  if(bench){
   const time=x=>{const start=performance.now();x.overlays(100);return (performance.now()-start)/100}
   for(let i=0;i<7;i++){
    const ms=i%2?[time(variant),time(reference)].reverse():[time(reference),time(variant)]
    console.log(JSON.stringify({layout:i,ms}))
   }
  }
  if(reference.routePanel()!==variant.routePanel())throw Error('Route panel mismatch')
  console.log(JSON.stringify({routePanels:68}))
  const first=reference.framePlans(),second=variant.framePlans()
  if(first!==second)throw Error('Frame routing mismatch')
  console.log(JSON.stringify({framePlans:90}))
  if(JSON.stringify(reference.titleRuns())!==JSON.stringify(variant.titleRuns()))throw Error('Title placement mismatch')
  console.log(JSON.stringify({titlePlacements:240}))
  let total=0
  for(const world of ['Streets','Nest','Lines','Districts','Night'])for(const dims of [[.04,1,900,730],[.24,1,880,560],[.26,1,910,615],[.5369658124611307,1,1440,900],[.75,1.25,810,572],[1.3,2,740,510],[2.8,1,1200,770]]){
   const a=reference.renderer(world,...dims,762.1999999999998,578.2954738962651),b=variant.renderer(world,...dims,762.1999999999998,578.2954738962651)
   a.frame();b.frame()
   const direct=diff(a,b)
   for(let j=0;j<4;j++){a.frame();b.frame()}
   const warm=diff(a,b)
   a.cam.x=b.cam.x=433.13
   a.frame();b.frame()
   const moved=diff(a,b)
   console.log(JSON.stringify({world,dims,direct,warm,moved}))
   total+=direct[0]+warm[0]+moved[0]
  }
  console.log(JSON.stringify({total,stats:variant.stats()}))
  if(total!==0)throw Error('Scene pixel mismatch')
  if(!bench)return
  const a=reference.renderer('Streets',.537,1,1440,900,762,578),b=variant.renderer('Streets',.537,1,1440,900,762,578)
  const once=x=>{
   const start=performance.now()
   for(let j=0;j<10;j++){x.frame();x.c.getImageData(0,0,1,1)}
   return (performance.now()-start)/10
  }
  once(a);once(b)
  for(let j=0;j<7;j++){
   const result=j%2?[once(b),once(a)].reverse():[once(a),once(b)]
   console.log(JSON.stringify({sample:j,ms:result}))
  }
 },{program,changed,harness,bench:process.env.BENCH_DRAW==='1'})
 }finally{await b.close()}
})()
