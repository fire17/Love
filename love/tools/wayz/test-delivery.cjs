'use strict'
const {host,verify,extract}=require('./test-runtime.cjs')
const vm=require('node:vm')
function harness(port){
 const {source,execute}=host(port),A=source('app.js'),C=source('cards.js')
 new vm.Script(C)
 return execute(`
 const trace=[],picks={},nodes={},$=k=>nodes[k]??={classList:{contains:()=>app.asked},scrollTo:x=>trace.push(['scroll',x]),scrollIntoView:x=>trace.push(['part',k,x])}
 const document={body:{classList:{add:id=>trace.push(['class',id])}}},CSS={escape:x=>x}
 const parent={wayzVersion:(_,v)=>trace.push(['version',v])},window={LIVE:'offline',hearVoice:d=>trace.push(['voice',d])}
 let stream
 class EventSource{constructor(){stream=this}close(){trace.push('closed')}}
 const setTimeout=(f,t)=>trace.push(['timer',t]),performance={now:()=>987.5}
 const kept=null,startBoard='',listMaps=()=>trace.push('list'),setPlaying=b=>trace.push(['play',b]),refreshActivity=()=>trace.push('activity'),speed=()=>trace.push('speed')
 const takeBlocks=()=>trace.push('blocks'),takeParts=()=>trace.push('parts'),takePace=()=>trace.push('pace'),hearLaunch=()=>trace.push('launch'),hearServer=()=>trace.push('server')
 const begin=(s,t,keep)=>{app.pick='';trace.push(['begin',s.id,t,keep])}
 class Live{
  constructor(id){this.id=id;this.board=true;this.graphs={size:64,clear:()=>trace.push('clear')}}
  take(rows){trace.push(['take',this.id,rows.length]);return rows.some(e=>e.o.op==='said')}
  graph(){return {places:new Map([['a',{said:[3,4],meant:[1]}],['b',{said:[],meant:[2]}]])}}
 }
 const story=new Live('A')
 const app={board:'A',boards:new Map([['A',story]]),story,first:()=>trace.push('first'),t:16,hot:new Set(),spans:new Map([1,2,3,4].map(i=>[i,{scrollIntoView:cfg=>trace.push(['hot',i,cfg])}]))}
 ${extract(A,'/* what an agent reports','  addEventListener(\'DOMContentLoaded\', listen);')}
 listen()}
 const openIndex=b=>trace.push(['index',b]),placing=()=>trace.push('placing'),meeting=()=>trace.push('meeting'),visiting=()=>trace.push('visiting'),asking=()=>trace.push('asking')
 const gated=(S,p)=>p.gate
 ${extract(C,'function pick(', 'function placing(S)')}
 ${extract(C,'function meet(', 'function activityRows(')}
 ${extract(C,'function visit(', 'function visiting(S)')}
 ${extract(C,'function openOnes(', 'function asking(')}
 ${C.slice(C.indexOf('function cards(S)'))}
 return {
  send(d,flags){
   app.tracking=flags&1?'Paused':'Live';app.asked=!!(flags&2);app.pick='a';app.opened=!!(flags&4);app.pinned=!!(flags&8)
   app.planning={A:''};app.waiting=flags&16?'A':'';app.news=0;app.marked='m'
   $('#status').textContent='initial'
   stream.onmessage({data:JSON.stringify(d)})
   return [trace.splice(0),app.tracking,app.waiting,app.pick,app.marked,app.news,app.pulse,app.opened,app.planning,app.projectUrl,$('#status').textContent,picks.lying,app.streamOffline]
  },
  fail(n){stream.readyState=n;stream.onerror();return trace.splice(0)},
  card(i){
   app.last=i%4?{story}:null
   if(i%3===0)pick(['a','b','missing',''][i%4],i%5===0?2:0)
   if(i%3===1)meet(i%4?'B':'',i%7?'':'cmd')
   if(i%3===2)visit(i%4?'guide':'')
   cards({story})
   return [trace.splice(0),app.pick,app.who,app.guide,app.goto,app.asked,[...app.hot],$('#card').hidden,$('#card').scrollTop]
  },
  questions(people,places){
   const S={people,places,story:{over:id=>id%2,born:id=>id%9},sign:id=>({no:id%13===7,question:id%3?{t:id%11}:null})}
   return openOnes(S)
  }
 }
 `)
}
const left=harness(false),right=harness(true)
const send=(d,flags)=>verify(left.send(d,flags),right.send(d,flags),'stream '+flags)
for(let i=0;i<1024;i++){
 const d={}
 if(i%2)d.map=i%5?'A':'B'
 d.events=(i%3===0?['step','wake','wait','told','crew','calm','note','state']:i%5?['drive','arrive']:['said']).map(op=>({o:{op}}))
 if(i%3)d.tracking=i%7?'Following':''
 if(i%4===0)d.waits=0
 if(i%6)d.now=i,d.planning={A:['done','','ready'][i%3]}
 if(i%8===0)d.can=['follow']
 if(i%10)d.version='1.1'
 if(i%9===0)d.ready=true
 if(i%5===0)d.voice='test'
 if(i%6===0)d.with=true
 if(i%7===0)d.blocks=1
 if(i%4===2)d.launch=[1]
 if(i%3===2)d.lying={A:[]}
 if(i%8===3)d.pace={}
 send(d,(i*37)%32)
}
send({tracking:'Following',map:'A',events:[{o:{op:'said'}}],now:1234,planning:{A:'done'},can:['follow'],ready:true,launch:[],lying:[],with:[],voice:'test',blocks:[],waits:[],pace:[],version:'2.0'},31)
for(let i=0;i<23;i++)verify(left.fail(i%6?2:1),right.fail(i%6?2:1))
for(let i=0;i<360;i++)verify(left.card(i),right.card(i),'card '+i)
const people=Array.from({length:400},(_,i)=>({name:'a'+i,is:i%5?'needs':'works',at:i%9}))
const places=Array.from({length:780},(_,i)=>({id:i,gate:i%3,needs:i%2?[i%4]:[]}))
verify(left.questions(people,places),right.questions(people,places))
console.log('PASS 1,025 synthetic live envelopes, reconnect backoff, 360 card transitions, stable question order across 400 people and 780 stops')
