const fs=require('node:fs'),path=require('node:path')
const atlas=process.env.ATLAS_DIR||path.join(__dirname,'atlas')
const read=f=>fs.readFileSync(f,'utf8'),a=f=>read(path.join(atlas,f))
const src=read('wayz.love')
const {kernel,suite}=new Function(a('runtime.js')+';return {kernel,suite}')()
const run=kernel(fs.readFileSync(path.join(atlas,'flow.wasm')))
const plan=run('love_plan',src)
;(async()=>{
 const checks=await suite(plan,async(_,msg)=>run('love_deliver',msg))
 for(const test of checks)if(!test.pass)throw Error(JSON.stringify(test))
 console.log('Passed',checks.length,'mock scenarios')
})().catch(e=>{console.error(e);process.exitCode=1})
const code={}
for(const [id,file,fn] of [['RouteEngine','sparse_roads','sparse_roads'],['roads','sparse_roads','sparse_roads'],['camera','camera','camera'],['seek','time','seek'],['schedule','schedule','schedule'],['progress','time','progress']]){
 const text=read('drive/'+file+'.blood'),i=text.indexOf('pub fn '+fn+'(')
 if(i<0)throw Error('No source for '+id)
 code[id]={file:'drive/'+file+'.blood',line:text.slice(0,i).split('\n').length,code:text.slice(i,text.indexOf('\n}',i)+2)}
}
// Attach each actual exported Love function to the architecture it implements.
const exportsByName={}
for(const file of fs.readdirSync('drive').filter(x=>x.endsWith('.blood'))){
 const body=read('drive/'+file)
 for(const m of body.matchAll(/@export\("([a-z0-9_]+)"\)/g)){
  const name=m[1]
  const id=/^draw[0-9]*_/.test(file)||/event_paint|balloon/.test(file)?'paint':file.endsWith('roads.blood')?'roads':file==='schedule.blood'?'schedule':file==='camera.blood'||file==='event_controls.blood'||file==='event3_session.blood'||/gesture|hit|pinch|motion|key/.test(name)?'camera':file==='event_crew.blood'?'move':file==='event_journal.blood'?'accept':/progress|attempt/.test(name)?'progress':'seek'
  exportsByName[name]={id,file:'drive/'+file,line:body.slice(0,m.index).split('\n').length,code:body.slice(m.index,body.indexOf('\n}',m.index)+2)}
 }
}
for(const [key,id] of [['wayz_event','accept'],['wayz_markers','paint'],['wayz_crew','move'],['wayz_schedule','preview']])code[id]=exportsByName[key]
const projects={wayz:{source:src,title:'Agent Wayz',target:'wayz',center:'RouteEngine',code,description:'Understand the routes that carry this work. Run a tiny isolated plan or connect to the map recording this conversation.',labels:{RouteEngine:'Route engine',Journal:'Journal',Map:'Canvas',roads:'Roads',seek:'Playhead',schedule:'Schedule',progress:'Progress'},icons:{Journal:'relay',RouteEngine:'box',Map:'screen',roads:'pin',schedule:'mock',progress:'live',move:'right',preview:'eye'},about:{RouteEngine:'Love resolves dependencies, schedules parallel work and computes progress at the playhead. Open an operation for its Love source.',Map:'Love computes map geometry, markers and labels. The browser executes Canvas2D operations. Only anonymous topology and counters are shared.',Journal:'Only this drive is connected. Replaying or simulating a change here never writes to the journal.'}}}
const cut=(s,left,right,body)=>{
 const i=s.indexOf(left),j=s.indexOf(right,i)
 if(i<0||j<0)throw Error(left)
 return s.slice(0,i)+body+'\n'+s.slice(j)
}
let js=a('atlas.js')
js=cut(js,'function watch(on)','function holdAt(index)',read('inspector.js'))
js=cut(js," $('details').textContent=(held?",' const events=[]',String.raw`
 $('details').textContent=(held?'Recorded · ':'')+f.x.seconds+' s on timeline · '+f.x.seeks.toLocaleString()+' lookups · '+f.x.frames.toLocaleString()+' position queries'
 mark(f.active,f.values)
 lastValues.RouteEngine=f.x.graphs+' graph builds · '+f.x.plans+' schedules'
 highlight(Boolean(f.events.length));summary();plot(f.x)
`)
js=cut(js,'const termsById=','const catalog=',"const termsById={camera:['מצלמה','זום','zoom'],RouteEngine:['love engine','מנוע','לאב אנג','מנוע המסלולים','routing'],roads:['תלות','תלויות','כבישים','מסלולים'],schedule:['תזמון','זמנים','במקביל','זמן ייקח'],seek:['ציר הזמן','playhead'],Map:['ציור','מפה','map'],progress:['התקדמות']}")
js=cut(js," if(integrated()&&place==='LoveEngine'"," return (heb?",` if(heb&&integrated()){
 const words={camera:'מנוע Love מתרגם קואורדינטות בין המפה למסך ושומר על הנקודה שמתחת לסמן בזמן תקריב.',RouteEngine:'המנוע קובע אילו כבישים נחוצים במפה, מתזמן משימות במקביל ומחשב התקדמות לפי ציר הזמן. אפשר להיכנס לכל פעולה ולראות את קוד Love.',schedule:'המתזמן מתחיל במשימה עם שרשרת העבודה הארוכה ביותר. הוא מחכה לתלויות ולסוכנים פנויים. בסימולציה אפשר לנסות סוכן אחד מול שניים.',roads:'אם כבר יש דרך עקיפה בין שתי תחנות, המנוע מסתיר את הכביש הישיר ושומר את התלות המקורית.',progress:'ההתקדמות מחושבת לפי זמן עבודה פעיל. רק אירוע הגעה משלים תחנה.',seek:'חיפוש בינארי מאתר את האירוע האחרון עד הזמן שנבחר.',Map:'מנוע Love מחשב את הגאומטריה, השלטים והסמנים. הדפדפן מבצע את הוראות הציור על הקנבס.'}
 if(words[place])return words[place]+(liveValue?' '+liveValue:'')
 }`)
js=js.replace("loadProject('snake',library.projects.snake.source)","loadProject('wayz',library.projects.wayz.source)").replace('Waiting for game','Waiting for Wayz').replace('What is the Love engine?','How does the route engine work?')
const forecast=read('forecast.js').replace('__DRIVE__',fs.readFileSync('drive.wasm').toString('base64')).replace('/*SCHEDULER*/',()=>read('schedule.js'))
js=js.replace('function holdAt(index)',()=>forecast+'\nfunction holdAt(index)').replace('if(gameLive())liveControls()','if(gameLive())liveControls()\n addForecast()').replace('<div id="events"></div>','<button id="branch" class="go">Simulate this route ↗</button><div id="events"></div>').replace("f.x.graphs+' graph builds · '+f.x.plans+' schedules'","f.x.graphs+' builds · '+f.x.plans+' plans'")
js=js.replace('currentId++;stage=next;',"if(next!=='mock')frozen=null;currentId++;stage=next;")
js+='\n;(()=>{const table='+JSON.stringify(exportsByName)+',key=location.hash.slice(7);if(!location.hash.startsWith("#trace/")||!Object.hasOwn(table,key))return; const entry=table[key];meta().code[entry.id]=entry;mode("live");jump(entry.id);const impl=$("impl");if(impl)impl.hidden=false})()'
new Function(js)
const html=a('index.html').replace('@@CSS@@',()=>a('style.css').replace('@@FONT@@',fs.readFileSync(path.join(atlas,'space.woff2')).toString('base64')))
 .replace('@@DATA@@',()=>JSON.stringify({wasm:fs.readFileSync(path.join(atlas,'flow.wasm')).toString('base64'),projects}).replaceAll('<','\u003c'))
 .replace('@@RUNTIME@@',()=>a('runtime.js')).replace('@@MAIN@@',()=>js)
fs.writeFileSync('wayz.html',html)
