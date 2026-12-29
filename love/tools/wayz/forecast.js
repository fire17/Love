// This copy runs on the observer. It cannot send operations back to the journal.
let frozen=null
const planner=(()=>{
 const N=512,log={},core=new WebAssembly.Instance(new WebAssembly.Module(from64('__DRIVE__'))).exports
 core.__wasm_call_ctors?.()
 /*SCHEDULER*/
 return schedule
})()
function capturePlan(){
 const x=nowFrame()?.x
 if(!x?.jobs){answer('Reconnect to the updated Wayz viewer to capture a plan.');return}
 frozen={n:x.last,jobs:structuredClone(x.jobs)}
 held=null;parents=[];focus=meta().center;chosen=false;which=2
 mode('mock')
}
function addForecast(){
 const branch=$('branch')
 if(branch)branch.onclick=capturePlan
 if(!frozen||stage!=='mock'||!integrated())return
 const card=document.createElement('section')
 card.id='forecast'
 card.innerHTML=cap('Route simulation · #'+frozen.n)+'<div class="row"><h3>'+frozen.jobs.length+' stops</h3><button id="forget">Discard</button></div><div class="row" id="lanes"></div><canvas id="scheduleChart" width="600" height="282" style="width:100%;background:#101626;border-radius:10px"></canvas><p id="result" class="passed"></p><div class="hint">Frozen dependencies · all work from start. Wayz size estimates in minutes. Pink marks the finishing chain.<br>Changes stay here.</div><br>'
 card.querySelector('#forget').textContent='Try mocks'
 card.insertAdjacentHTML('beforeend','<button id="returnLive" class="go">Return to live ↗</button>')
 $('control').replaceChildren(card)
 $('returnLive').onclick=()=>{frozen=null;mode('live')}
 const g={places:new Map(frozen.jobs.map(([minutes,needs],id)=>[id,{minutes,needs}]))}
 const floor=planner(g,p=>p.minutes).total
 const baseline=planner(g,p=>p.minutes,{lanes:1}).total
 function render(lanes){
  const result=planner(g,p=>p.minutes,{lanes})
  for(const button of $('lanes').children){
   const active=Number(button.value)===lanes
   button.className=active?'go':''
   button.setAttribute('aria-pressed',String(active))
  }
  const c=$('scheduleChart').getContext('2d')
  c.clearRect(0,0,600,282)
  c.font='18px system-ui'
  const x=t=>24+t*552/Math.max(1,result.total),h=207/lanes,ends=[]
  c.fillStyle='#aab6cf'
  for(let i=0;i<=4;i++){
   const t=Math.round(i*result.total/4),left=x(t)
   c.fillText(t,left-(i===4?27:5),265)
   c.strokeStyle='#2a3450';c.beginPath();c.moveTo(left,16);c.lineTo(left,237);c.stroke()
  }
  for(const [id,r] of result.times){
   let row=ends.findIndex(t=>t<=r.s)
   if(row<0)row=ends.length
   ends[row]=r.e
   const y=17+row*h,w=x(r.e)-x(r.s)
   c.fillStyle=result.chain.has(id)?'#ff8caa':'#8eebce'
   c.beginPath();c.roundRect(x(r.s),y,Math.max(2,w-2),Math.min(65,h-5),3);c.fill()
  }
  $('result').textContent=result.total+' min · '+(baseline-result.total)+' min saved vs. one agent'
  run={trace:[]}
  mark(['schedule','preview'],{schedule:lanes+' agents',preview:result.total+' min',Journal:frozen.jobs.length+' stops'})
  lastValues.RouteEngine=lanes+' agent'+(lanes===1?'':'s')
  lastValues.Map=result.total+' min'
  $('result').textContent+=' · '+floor+' min with unlimited agents'
  highlight(true);summary()
  $('scheduleChart').setAttribute('aria-label',$('result').textContent)
 }
 for(const lanes of [1,2,4,8]){
  const button=document.createElement('button')
  button.value=String(lanes);button.textContent=lanes===1?'1 agent':String(lanes)
  button.setAttribute('aria-label',lanes+' agents')
  button.onclick=()=>render(lanes);$('lanes').append(button)
 }
 $('forget').onclick=()=>{frozen=null;mode('mock')}
 render(2)
}
