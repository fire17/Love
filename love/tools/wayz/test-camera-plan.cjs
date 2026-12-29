'use strict'
const {host,verify}=require('./test-runtime.cjs')
function camera(port){
 const {source,execute}=host(port)
 return execute('const openOnes=S=>S.questions;\n'+source('camera-plan.js')+'\nreturn CameraPlan')
}
const original=camera(false),candidate=camera(true)
let seed=419
function random(n){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return Math.floor(seed/2**32*n)}
function scene(n){
 const t=500,hits=new Map(),states=new Map(),coords=new Map(),ranks={},questions=[],assets=[]
 const places=Array.from({length:n},(_,i)=>{
   const id='p'+i,who='a'+random(10),age=[0,1,24,25,35,34,89,90,91,300,301,420][random(12)]
   if(!random(11))questions.push({kind:'gate',p:{id}})
   if(!random(6))assets.push({t:1500-random(100),o:{id}})
   if(!random(7))ranks[id]=original.tiers[random(4)]
   if(random(4))hits.set(id,{op:random(4)?'drive':'arrive',who,t:t-age})
   states.set(id,{state:['mapped','driving','blocked','arrived'][random(4)],waits:!random(7)})
   coords.set(id,{x:random(1000),y:random(800)})
   return {id,title:'Stop '+i,who,needs:random(3)?[]:[i%2],incoming:!random(5)}
 })
 const people=Array.from({length:10},(_,i)=>({name:'a'+i,is:random(4)?'works':'gone',place:'p'+random(n)}))
 const S={t,places,people,questions,g:{places:new Map(places.filter(()=>random(11)).map(p=>[p.id,p]))},life:id=>states.get(id),at:id=>coords.get(id),
   story:{assets,latest:id=>hits.get(id),over:id=>!!id,t0:1000},view:{w:random(1600),h:random(1200)},full:{x:0,y:0,w:1040,h:1220}}
 return {S,cfg:{ranks}}
}
let calls=0
for(let i=0;i<144;i++){
 const {S,cfg}=scene(i%39),agent=i%2?'a'+random(10):''
 const a=original.rank(S,cfg,agent),b=candidate.rank(S,cfg,agent)
 verify(a,b,'rank '+i)
 for(let j=0;j<35;j++){
  const last=j%7?{id:'p'+random(a.length),since:random(30),top:j%5?random(4):undefined}:null
  const seen=new Map(a.filter(()=>random(3)).map(r=>[r.id,random(30)]))
  const args=[last,seen,30,j%3?.3:1]
  verify(original.next(a,...args),candidate.next(b,...args),'shot '+i+','+j)
  calls++
 }
 for(const lens of ['wide','street','detail'])verify(original.bounds(S,'p2',lens),candidate.bounds(S,'p2',lens))
 const points=S.places.map(p=>S.at(p.id))
 verify(original.frame(S,points),candidate.frame(S,points))
}
console.log('PASS 144 camera plans,',calls,'shot choices, time thresholds, manual priorities, closed agents and lens bounds')
