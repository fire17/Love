// Non-raster regression checks. Runs without Chrome or a live Agent Wayz server.
const {program,changed,harness}=require('./drawing-test.cjs')
const assert=require('node:assert/strict')
const noop=()=>{}
class Path2D{
 constructor(path){this.path=path;this.ops=[]}
}
for(const method of ['moveTo','lineTo','closePath','arc','ellipse','roundRect','rect','bezierCurveTo','quadraticCurveTo'])Path2D.prototype[method]=function(...args){this.ops.push(method,...args)}
class Element {
 constructor(tag){this.tag=tag;this.children=[]}
 append(...items){this.children.push(...items)}
 setAttribute(k,v){this[k]=v}
 replaceChildren(...items){this.children=[...items]}
 get innerHTML(){return JSON.stringify(this.children)}
 querySelectorAll(){return []}
}
const document={createElement:tag=>new Element(tag)}
function load(source){
 const run=new Function('Path2D','document','ResizeObserver','requestAnimationFrame',source+harness.replace('return {titleRuns,framePlans,route,renderer','return {GUIDES,drawGuide,DRIVERS,mood,Nest,Lines,drawDial,speedLines,refused,plate,drawJam,drawUpgrade,signOneWay,signQuestion,upgradeBadge,jamBadge,titleRuns,framePlans,route,renderer'))
 return run(Path2D,document,class {observe(){}},noop)
}
const old=load(program),love=load(changed)
assert.deepEqual(old.titleRuns(),love.titleRuns())
assert.equal(old.routePanel(),love.routePanel())
assert.deepEqual(old.overlays(96),love.overlays(96))
const before=old.framePlans(),after=love.framePlans()
if(before!==after){const i=[...before].findIndex((c,i)=>c!==after[i]);throw Error('Frame mismatch '+i+' expected '+before.slice(i-100,i+140)+' got '+after.slice(i-100,i+140))}
let count=0
function capture(script){
 const ops=[],stack=[],c={globalAlpha:1,measureText:t=>({width:String(t).length*8.23})}
 c.save=()=>stack.push({...c})
 c.restore=()=>{const last=stack.pop();for(const k of Object.keys(c))if(!(k in last))delete c[k];Object.assign(c,last)}
 for(const name of 'translate scale rotate transform arc ellipse moveTo lineTo quadraticCurveTo bezierCurveTo closePath beginPath roundRect rect setLineDash clip fill fillRect stroke strokeText fillText'.split(' ')){
  c[name]=(...args)=>{
   if(name.startsWith('stroke'))ops.push(c.strokeStyle,c.lineWidth,c.lineCap,c.lineJoin,c.globalAlpha)
   else if(name.startsWith('fill'))ops.push(c.fillStyle,c.globalAlpha)
   if(name.endsWith('Text'))ops.push(c.font,c.textAlign,c.textBaseline,c.direction)
   ops.push(name,...args)
  }
 }
 script(c)
 return ops
}
function check(fn){
 const a=capture(c=>fn(old,c)),b=capture(c=>fn(love,c))
 assert.equal(a.length,b.length)
 count+=a.length
 for(let i=0;i<a.length;i++){
  if(typeof a[i]==='number'&&Math.abs(a[i]-b[i])<1e-8)continue
  assert.deepEqual(a[i],b[i],'Draw mismatch at '+i+': '+a[i]+' vs '+b[i])
 }
}
for(let i=0;i<128;i++){
 const t=0.35+i/3.2, speed=(i-12)/85
 check((lib,c)=>lib.drawDial(c,29,31.5,7+i/3,t,{speed,gear:['park','low','normal','high','full','unknown'][i%6],dark:i%2}))
 check((lib,c)=>lib.speedLines(c,-12,3,1.7,t,i/6,speed))
 const a={x:-83,y:15.2},b={x:550+i*.5,y:i*3},style=['streets','nest','lines','raw'][i%4]
 const driver={x:i,y:15,angle:i*.15,seed:i*7,scale:1.6,tier:i%3,load:i%2===0,still:i%3===2,k:i/127}
 check((lib,c)=>lib.drawGuide(c,lib.GUIDES[i%6].id,20,30,1.5,t,{busy:i%4>1,flying:i%3===2,angle:i/5}))
 check((lib,c)=>lib.DRIVERS.ant(c,driver,t,lib.Nest.look))
 check((lib,c)=>lib.DRIVERS.light(c,{...driver,road:lib.route(style,a,b,i%5?0:-220)},t,lib.Lines.look))
 check((lib,c)=>lib.mood(c,20,30,1.5,['sleeps','waits','needs','jams'][i%4],t,lib.Nest.look,i%3))
 check((lib,c)=>lib.drawJam(c,lib.route(style,a,b,i%5?0:-220),.02,.9,1,t,18))
 check((lib,c)=>lib.drawUpgrade(c,lib.route(style,a,b,i%5?0:-220),.02,.9,1,t,18))
 const options=[2,3,4,[],[1,2,3],6][i%6],answered=[false,true,0,1,2,3,4][i%7]
 check((lib,c)=>lib.upgradeBadge(c,20,30,1.3,t,i%13))
 check((lib,c)=>lib.jamBadge(c,20,30,1.3,t))
 check((lib,c)=>lib.signOneWay(c,20,30,1.3,t,{held:i%2}))
 check((lib,c)=>lib.signQuestion(c,20,30,1.3,t,{options,answered,since:(i%22)/20}))
 check((lib,c)=>lib.refused(c,93,2,1.3+i/12))
 check((lib,c)=>lib.plate({base:'nest',cam:{k:t/3},rooms_:[[0,0,48,100],[-20,0,0,100]]},c,i,30,'Driver '+i,i%6,1.5))
}
console.log(JSON.stringify({titlePlacements:240,framePlans:90,routePanels:68,carpetCoordinates:576,paintFields:count}))
