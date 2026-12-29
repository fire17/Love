const viewer='__WAYZ_ORIGIN__'
let monitor=null,previous=null
function watch(on){
 watching=on
 clearInterval(monitor)
 if(!on)return
 function request(){
  if(!game||game.closed){
   if(game)connection='Viewer closed'
   updateConnection()
   return
  }
  if(lastPacket&&Date.now()-lastPacket>4800){connection='Awaiting viewer';updateConnection()}
  game.postMessage({observe:'wayz-v1'},viewer)
 }
 request()
 monitor=setInterval(request,600)
}
window.addEventListener('pagehide',()=>watch(false))
window.addEventListener('message',e=>{
 if(!watching||e.origin!==viewer||!game||!e.source||!(game===e.source||game===e.source.parent||game.parent===e.source.parent)||e.data?.project!=='wayz'||e.data.love!==1)return
 const x=e.data.frame
 if(!x||!Array.isArray(x.nodes)||x.nodes.length>512)return
 const before=previous||{}
 const fired=(k)=>x[k]!==before[k]
 const ids=[],events=[],values={}
 function trace(id,value,changed,description){
  values[id]=value
  if(!changed)return
  ids.push(id)
  if(description)events.push({id,text:description})
 }
 trace('accept',x.last+' journal entries',fired('last'),'Journal updated')
 trace('seek',x.seeks+' cursor lookups',fired('seeks'))
 trace('roads',x.roads+' roads · '+x.graphs+' builds',fired('graphs'),'Graph projected')
 trace('progress',x.frames+' position queries',fired('frames'))
 trace('schedule',x.plans+' forecasts',fired('plans')&&x.plans>0,'Plan calculated')
 trace('move',x.seconds+' s',fired('seconds'))
 trace('camera',x.transforms+' transform calls',fired('transforms')&&x.transforms>0)
 trace('paint',x.markers==null?x.nodes.length+' stops':x.markers.toLocaleString()+' markers · '+x.strokes.toLocaleString()+' strokes',fired('graphs')||fired('markers')||fired('strokes'))
 if(fired('paused'))events.push({id:'seek',text:x.paused?'Paused':'Playing'})
 if(fired('seconds')&&Math.abs(x.seconds-before.seconds)>3)events.push({id:'seek',text:'Seek to '+x.seconds+' s'})
 previous=x
 lastPacket=Date.now()
 connection=x.paused?'Paused · Love / Wasm':'Connected · Love / Wasm'
 updateConnection()
 frames.push({t:lastPacket,tick:x.last,active:ids,values,events,x,rates:{Stops:x.nodes.length,Roads:x.roads,Plans:x.plans}})
 while(frames.length>100)frames.shift()
 if(!held)paintFrame()
})
function updateConnection(){
 const el=$('connect');if(!el||el.dataset.label===connection)return
 el.dataset.label=connection
 el.innerHTML='<div class="row"><h3>'+safe(connection)+'</h3><button class="go" id="openGame">'+(game&&!game.closed?'Show Wayz':'Open Wayz')+' ↗</button></div>'
 $('openGame').onclick=()=>{
  if(game&&!game.closed){game.focus();return}
  game=window.open(viewer+'/','_blank','popup,width=1330,height=880')
  if(!game){answer('Allow the Wayz viewer to open in a new window.');return}
  frames=[];held=null;previous=null;connection='Connecting';updateConnection()
 }
}
function plot(x){
 const c=$('past').getContext('2d')
 c.clearRect(0,0,564,376)
 const levels=[],nodes=x.nodes
 for(const [i,[d]] of nodes.entries())(levels[d]??=[]).push(i)
 const points=nodes.map(([d],i)=>[28+508*d/Math.max(1,levels.length-1),29+315*(levels[d].indexOf(i)+1)/(levels[d].length+1)])
 for(const [i,[d,roads,arrived]] of nodes.entries()){
  const [a,b]=points[i]
  for(const j of roads){
   const [u,v]=points[j],m=(u+a)/2
   c.beginPath();c.moveTo(u,v);c.bezierCurveTo(m,v,m,b,a,b)
   c.strokeStyle=arrived&&nodes[j][2]?'#64d5ab':'#576887';c.lineWidth=3;c.stroke()
  }
 }
 for(const [i,[d,roads,arrived]] of nodes.entries()){
  c.beginPath();c.arc(...points[i],7,0,Math.PI*2)
  c.fillStyle=arrived?'#64d5ab':'#bbc8e0';c.fill();c.strokeStyle='#181b22';c.lineWidth=2;c.stroke()
 }
 c.font='500 18px system-ui';c.fillStyle='#aab8cd';c.fillText('ROUTE TOPOLOGY',20,30)
 c.fillStyle='#64d5ab';c.fillText(nodes.filter(p=>p[2]).length+' arrived',436,30)
}
