 // Host binding for Love scene commands. Only Canvas2D handles, source
 // identities, text measurement and presentation stay on this side.
 const draw=(()=>{
  const palette=[
   null,'#fff','#17a34a','#e5484d','#215ed1','#91a3ba',
   'rgba(30,42,86,.22)','#0d7a36','#a11f27','#3ecb80','#5b6aa0',
   '#26345f','#ffb703','#aaf4d7','#f3f6fc','#0b6b31','#1d2a55',
   '#152434','rgba(255,255,255,.94)','#182430','rgba(92,108,160,.5)',
   '#8794ba','#516274','#f3f6fd','#ffffff','#93a3b5','#c3cce2',
   'rgba(112,224,160,.45)','rgba(96,220,150,.8)','#39dffe','white','#c2e4c4','#d1d9e8','#a5d2f3','#eef2f9','#f8fafe',
   '#ff6f61','#ffc53d','#4cbcff','#b794ff','#ff8fcf','#ff9d4d','#8ea2ff','#e6e0c8',
   '#17153a','rgba(110,240,165,.75)','#ff5a5f','#ffd0d0','#5cf09b',
   '#2fce78','#c8f7da','#d5ffe5','#0c3a22','#ffe066','#a9f5c8','#eceeff',
   'rgba(23,21,58,.92)','rgba(160,168,255,.13)','#a5abe0','rgba(255,255,255,.75)',
   'rgba(24,8,16,.42)','#a98261','#eccf98','rgba(178,226,140,.55)','#c4e39b','#cf5541','#79b53b',
   '#8a5230','#743f2c','#5d312b','#47262c','#341d2b','#251627',
   'rgba(255,220,180,.13)','rgba(20,8,16,.13)','#7b4733',
   '#e39a83','#d3eab0','#f3dbab','#8fc749','#fff6cf','#fffaf0','#2c1520','#8a6100','#7d1156','#0f6a85','#232577','#47250f','#5b34a3',
   '#1b2247','#262350','#8f95d6','#454182','#dbe1f0',
   '#7683ad','#2f9be0','#4a63e8','#9340e0','#e62e8b','#3d7bff',
   '#f08c00','rgb(255,184,40)','rgb(252,175,32)','rgb(249,166,23)','rgb(246,157,15)','rgb(243,147,7)','rgb(240,138,2)','rgb(238,127,10)','rgb(237,116,18)','rgb(235,104,27)','rgb(234,93,35)','rgb(232,82,43)','rgb(231,71,52)','rgb(229,60,60)',
   'rgba(125,16,32,.55)','#ff2d2d','#fff0e0','#8a5a00','#e0a100','#ffd24a',
   'rgba(16,20,52,.2)','#b3202b','#f5b90f','rgba(255,255,255,.55)','#2456c9',
   '#ffe9b8','#c3cadf','#a8703a','#7a3ff0','#8b96bd',
   null,null,null,null,null,
   '#ffd166','#ff9fb2','#8ecaff','#c4a7ff','#ffb37a','#7fe0d2','#f3a6e8','#b9d66b',
   '#ffd9a0','rgba(40,120,255,.2)','#2a7bff',
   '#fff3c4','rgba(190,226,130,.17)','rgba(255,214,150,.13)','#fff3a0',
   '#3f9b2f','#9ac43c','#b9b48f','#e5533d'
  ]
  Object.assign(log,{geometry:0,strokes:0,markers:0,labels:0})
  let storage=0,capacity=0,words
  function scratch(count){
   // Grow only to a new high-water mark. Rebind after another module
   // grows linear memory. Offsets and counts below are in f64 units.
   if(count>capacity){
    const old=storage,previous=capacity
    capacity=Math.max(4096,Math.ceil(count/2048)*2048)
    storage=core.blood_alloc(capacity*8,16)
    if(!storage)throw Error('Drawing storage unavailable')
    if(old)core.blood_free(old,previous*8)
    words=null
   }
   if(!words||words.buffer!==core.memory.buffer)words=new Float64Array(core.memory.buffer,storage,capacity)
   return words
  }
  function execute(c,data,start,written,roads,places,signs,paths){
   if(!written)throw Error('Invalid Love paint batch')
   let i=start
   const end=start+written-1
   while(i<end){
    const op=data[i++]
    switch(op){
     case 1:c.globalAlpha=data[i++];break
     case 2:c.beginPath();break
     case 3:c.fillStyle=palette[data[i++]];c.fill();break
     case 4:c.strokeStyle=palette[data[i++]];c.lineWidth=data[i++];c.stroke();break
     case 5:c.arc(data[i++],data[i++],data[i++],data[i++],data[i++]);break
     case 6:c.moveTo(data[i++],data[i++]);break
     case 7:c.lineTo(data[i++],data[i++]);break
     case 8:c.ellipse(data[i++],data[i++],data[i++],data[i++],0,0,7);break
     case 9:c.fillRect(data[i++],data[i++],data[i++],data[i++]);break
     case 10:c.roundRect(data[i++],data[i++],data[i++],data[i++],data[i++]);break
     case 11:c.save();break
     case 12:c.restore();break
     case 13:c.translate(data[i++],data[i++]);break
     case 14:c.rotate(data[i++]);break
     case 15:roads[data[i++]].line.trace(c,0,data[i++]);break
     case 16:c.setLineDash(data[i++]?[9,11]:[]);break
     case 17:c.fillStyle=palette[data[i++]];break
     case 18:{
      const id=data[i++]
      signs.push({text:places[id].title,x:data[id*12],y:data[id*12+1],r:data[i++],size:data[i++],weight:data[i++],color:palette[data[i++]],width:data[i++],halo:palette[data[i++]],alpha:data[i++]})
      break
     }
     case 19:c.rect(data[i++],data[i++],data[i++],data[i++]);c.clip();break
     case 20:c.scale(data[i++],data[i++]);break
     case 21:{
      const path=paths[data[i++]]
      c.fillStyle=palette[data[i++]];c.fill(path)
      break
     }
     case 22:{
      const path=paths[data[i++]]
      c.strokeStyle=palette[data[i++]];c.lineWidth=data[i++];c.stroke(path)
      break
     }
     case 23:c.quadraticCurveTo(data[i++],data[i++],data[i++],data[i++]);break
     case 24:c.closePath();break
     case 25:c.ellipse(data[i++],data[i++],data[i++],data[i++],data[i++],0,7);break
     case 26:c.clip();break
     case 27:{
      const id=data[i++]
      say(c,places[id].title,data[i++],data[i++],{size:data[i++],weight:data[i++],color:palette[82],width:data[i++],most:3})
      break
     }
     case 28:signs[signs.length-1].up=Boolean(data[i++]);break
     case 29:c.strokeStyle='rgba(92,240,155,'+data[i++]+')';c.lineWidth=3;c.stroke();break
     case 30:c.setLineDash([3,11]);break
     case 31:{
      const minute=data[i++]
      say(c,minute?minute+' min':'leave',data[i++],data[i++],{size:data[i++],color:palette[58],weight:500})
      break
     }
     case 32:say(c,places,data[i++],data[i++],{size:data[i++],weight:data[i++],color:palette[1]});break
     case 33:c.lineCap='round';break
     case 34:{
      const text='P1234'[data[i++]],x=data[i++],y=data[i++],size=data[i++]
      c.font='700 '+size+'px '+FACE;c.textAlign='center';c.textBaseline='middle';c.direction='ltr'
      c.fillStyle=palette[1];c.fillText(text,x,y)
      break
     }
     case 35:roads.trace(c,data[i++],data[i++]);break
     case 36:c.lineCap='butt';break
     case 37:c.lineCap=c.lineJoin='round';break
     case 38:c.clip(paths[data[i++]]);break
     case 39:c.transform(data[i++],data[i++],data[i++],data[i++],data[i++],data[i++]);break
     case 40:{
      const text=badgeLetters[data[i++]],x=data[i++],y=data[i++],size=data[i++]
      c.font='700 '+size+'px '+FACE;c.textAlign='center';c.textBaseline='middle';c.direction='ltr'
      c.fillStyle=palette[data[i++]];c.fillText(text,x,y);break
     }
     case 41:c.textAlign='center';c.textBaseline='middle';c.lineJoin='round';c.direction='ltr';break
     case 42:{
      const text=data[i++]?'?':'z',x=data[i++],y=data[i++],size=data[i++],width=data[i++],color=palette[data[i++]]
      c.font='800 '+size+'px '+FACE
      if(width){c.strokeStyle=palette[1];c.lineWidth=width;c.strokeText(text,x,y)}
      c.fillStyle=color;c.fillText(text,x,y);break
     }
     case 43:paths[data[i++]](c);break
     case 44:{
      const area=places.areas[data[i++]],l=data[i++],r=data[i++],t=data[i++],b=data[i++],alpha=data[i++]
      const at=globalThis.labelViews?labelViews.heading(places,l,r,t,b):
        (!places.story.board||places.cam.k>=.34?[(l+r)/2,t-2]:null)
      if(at)signs.push([area.title,...at,alpha,roads.has(area.id),l,r])
      break
     }
     case 45:{
      const title=places.areas[data[i++]].title
      say(c,title,data[i++],data[i++],{size:data[i++],weight:700,color:palette[44]});break
     }
     case 46:signs.push([places.areas[data[i++]].title,data[i++],data[i++],data[i++]]);break
     case 47:{
      const item=places[data[i++]]
      say(c,item.text,item.lx??item.x,item.ly,{size:item.size,weight:item.weight,color:item.color,width:item.width,halo:item.halo})
      break
     }
     case 48:c.strokeStyle=places[data[i++]].color;c.lineWidth=data[i++];c.stroke();break
     default:throw Error('Unknown Love paint command '+op)
    }
   }
  }
  // The trace arena remains valid while Canvas replays a paint batch.
  // Lines retain their own measured samples; repeat probes only change k.
  let arena=0,room=0,buffer,loaded=null
  function reserve(n){
   if(room<n){
    const old=arena,last=room,size=Math.max(4096,n)
    const ptr=core.blood_alloc(size*8,16)
    if(!ptr)throw Error('Route storage unavailable')
    room=size;arena=ptr;loaded=null
    if(old)core.blood_free(old,last*8)
    buffer=null
   }
   if(!buffer||buffer.buffer!==core.memory.buffer)buffer=new Float64Array(core.memory.buffer,arena,room)
  }
  function mapRoute(line,n,points){
   const data=buffer.slice(0,n*3)
   loaded=line
   line._samples=data
   line.length=data[n*3-1]||1
   line.at=new Array(n)
   line.p=points||new Array(n)
   for(let j=0;j<n;j++){
    if(!points)line.p[j]=[data[3*j],data[3*j+1]]
    line.at[j]=data[3*j+2]
   }
   return line
  }
  function measure(line,points){
   const n=Math.max(2,points.length)
   reserve(3*n+10)
   if(points.length<2)points=[points[0]||[0,0],points[0]||[0,0]]
   for(let i=0;i<n;i++){buffer[i*3]=points[i][0];buffer[i*3+1]=points[i][1]}
   if(!core.wayz_measure(arena,3*n))throw Error('Invalid route')
   return mapRoute(line,n,points)
  }
  function sample(line,k,end,single){
   const raw=line._samples,n=raw.length
   reserve(n+10)
   if(loaded!==line){buffer.set(raw);loaded=line}
   if(!core.wayz_path_sample(arena,n,arena+8*n,10,k,end,single))throw Error('Invalid route interval')
   return n
  }
  function point(line,k){
   const j=sample(line,k,0,1)
   return {x:buffer[j],y:buffer[j+1],angle:Math.atan2(buffer[j+3],buffer[j+2])}
  }
  function trace(line,c,start,end){
   if(end<=start)return
   const j=sample(line,start,end,0)
   c.beginPath();c.moveTo(buffer[j],buffer[j+1])
   for(let i=3*buffer[j+8],stop=3*buffer[j+9];i<stop;i+=3)c.lineTo(buffer[i],buffer[i+1])
   c.lineTo(buffer[j+4],buffer[j+5])
  }
  // Cache immutable routes across frames, retaining at most 4096 routes.
  // The world is part of the key: a tunnel and a rail can share endpoints.
  const linesByIndex=[]
  let cursor=0
  function begin(){cursor=0}
  function road(a,b,bulge,world=0){
   const slot=cursor++%4096
   const old=linesByIndex[slot]
   if(old&&old.world===world&&old.ax===a.x&&old.ay===a.y&&old.bx===b.x&&old.by===b.y&&old.bulge===bulge)return old.line
   reserve(115)
   const n=world===0?core.wayz_street(arena,105,a.x,a.y,b.x,b.y,bulge)
    :world===1?core.wayz_tunnel(arena,105,a.x,a.y,b.x,b.y,bulge,keyOf(Math.round(a.x)+'/'+Math.round(b.x)))
    :world===2?core.wayz_track(arena,105,a.x,a.y,b.x,b.y,bulge)
    :core.wayz_stem(arena,105,a.x,b.x,b.y)
   if(!n)throw Error('Invalid route geometry')
   const line=mapRoute(Object.create(Road.prototype),n)
   linesByIndex[slot]={world,ax:a.x,ay:a.y,bx:b.x,by:b.y,bulge,line}
   log.geometry++
   return line
  }
  function keyOf(value){
   let h=2166136261
   for(const c of String(value))h=Math.imul(h^c.charCodeAt(0),16777619)
   return h>>>0
  }
  function shade(S,p){return 36+((S.g.areas.get(p?.in)?.order??6)%8)}
  function strokes(c,S,roads,night,world=0,shadow=false){
   const count=roads.length,at=count*9
   const data=scratch(at+count*112+4)
   for(let i=0;i<count;i++){
    const k=i*9,r=roads[i]
    data[k]=Number(!!r.way);data[k+1]=r.birth;data[k+2]=r.dream||0;data[k+3]=r.drive||0
    data[k+4]=Number(!!r.bad);data[k+5]=Number(!!r.shut)
    if(world===2){data[k+6]=shade(S,r.to);continue}
    if(r.shut){
     const p=r.line.point(world===1?.64:.62)
     data[k+6]=p.x;data[k+7]=p.y;data[k+8]=world===1?keyOf('rock'+p.x):p.angle
    }
   }
   const n=world===2?core.wayz_paint_lines(storage,at,storage+at*8,capacity-at)
    :world===1?core.wayz_nest_roads(storage,at,storage+at*8,capacity-at,Number(shadow))
    :core.wayz_paint_roads(storage,at,storage+at*8,capacity-at,S.cam.k,Number(!!S.story.board),Number(!!night))
   execute(c,data,at,n,roads)
   log.strokes+=count
  }
  function markers(c,S,signs,night,world=0,shadow=false){
   const places=S.places, count=places.length,at=count*12
   if(!count)return
   const data=scratch(at+(world===1?256:96)*count)
   const opacity=world===0&&globalThis.labelViews?.native(S)?labelViews.streets(S.cam.k):1
   for(let i=0;i<count;i++){
    const k=i*12,id=places[i].id,pos=S.at(id),state=S.life(id)
    data[k]=pos.x;data[k+1]=pos.y;data[k+2]=S.birth(id);data[k+3]=S.fade(id)
    data[k+4]=state.state==='driving'?1:state.state==='blocked'?2:state.state==='arrived'?3:0
    data[k+5]=state.since;data[k+6]=state.drive;data[k+7]=state.dream
    data[k+8]=Number(S.ends.has(id));data[k+9]=Number(S.hover===id||S.pick===id)
    data[k+10]=world===2?Number(!pos.flip):opacity
    if(world===1)data[k+11]=keyOf(id)
    if(world===2)data[k+11]=shade(S,places[i])
   }
   const n=world===2?core.wayz_line_stops(storage,at,storage+at*8,capacity-at,S.cam.k)
    :world===1?core.wayz_nest_rooms(storage,at,storage+at*8,capacity-at,S.cam.k,S.now,Number(shadow))
    :core.wayz_markers(storage,at,storage+at*8,capacity-at,S.cam.k,Number(!!S.story.board),Number(!!night))
   execute(c,data,at,n,null,places,signs)
   log.markers+=count
  }
  function settle(c,items,others,paint=false){
   const n=items.length
   if(!n)return []
   const at=12*n,boxes=4*(2*n+others.length)
   const data=scratch(at+boxes+(paint?18*n:0))
   for(let j=0;j<n;j++){
    const i=items[j],k=j*12
    c.font=i.weight+' '+i.size+'px '+FACE
    const {rows,width}=typeof wayzLayout==='function'?wayzLayout(c,i.text,i.width,2,true):(()=>{
     const rows=lines(c,i.text,i.width,2)
     let width=-Infinity
     for(const t of rows)width=Math.max(width,c.measureText(t).width)
     return {rows,width}
    })()
    data[k]=i.x;data[k+1]=i.y;data[k+2]=i.r;data[k+3]=i.size
    data[k+4]=width/2+i.size*.3;data[k+5]=rows.length*i.size*1.18;data[k+6]=i.up?-1:1;data[k+11]=i.alpha
   }
   for(let j=0;j<others.length;j++){
    const k=at+4*(n+j),s=others[j]
    data[k]=s[0];data[k+1]=s[1];data[k+2]=s[2];data[k+3]=s[3]
   }
   if(!core.wayz_settle(storage,at,storage+at*8,boxes))throw Error('Invalid labels')
   log.labels+=n
   const result=items.map((i,j)=>{
    const k=j*12,b=at+4*(n+others.length+j)
    const box=[data[b],data[b+1],data[b+2],data[b+3]]
    return {...i,lx:data[k+7],ly:data[k+8],box,far:data[k+9],side:data[k+10]}
   })
   if(paint){
    const k=at+boxes
    execute(c,data,k,core.wayz_name_pass(storage,at,storage+8*(k-4*n),4*n,storage+8*k,capacity-k),null,result)
   }
   return result
  }
  function town(){
   const paths=Array.from({length:5},()=>new Path2D())
   const data=scratch(40960)
   const n=core.wayz_town(storage,capacity)
   if(!n)throw Error('Invalid Love town')
   let i=0
   while(i<n){
    const code=data[i++],path=paths[Math.trunc(code/10)]
    switch(code%10){
     case 1:path.moveTo(data[i++],data[i++]);break
     case 2:path.lineTo(data[i++],data[i++]);break
     case 3:path.closePath();break
     case 4:path.rect(data[i++],data[i++],data[i++],data[i++]);break
     case 5:path.bezierCurveTo(data[i++],data[i++],data[i++],data[i++],data[i++],data[i++]);break
     default:throw Error('Unknown town command '+code)
    }
   }
   const [streets,lanes,parks,houses,river]=paths
   log.towns=(log.towns||0)+1
   return {streets,lanes,parks,river,houses}
  }
  function tiles(c,T,l,t,r,b,k){
   const paths=[T.streets,T.lanes,T.parks,T.houses,T.river]
   const count=36*(Math.ceil((r-l)/4600)+2)*(Math.ceil((b-t)/3300)+2)
   const data=scratch(count)
   const n=core.wayz_town_tiles(storage,capacity,l,t,r,b,k)
   c.save();c.scale(1,1);c.lineCap='round';c.lineJoin='round'
   execute(c,data,0,n,null,null,null,paths)
   c.restore()
  }
  function ground(c,l,r,b){
   const data=scratch(2300+18*Math.ceil((r-l)/40))
   execute(c,data,0,core.wayz_nest_ground(storage,capacity,l,r,b))
  }
  function grid(c,S,px,l,r,t,b,clock){
   const data=scratch(1280)
   const y=S.cam.world(0,S.view.y+S.view.h-(S.story.board?40:6),S.view)[1]
   execute(c,data,0,core.wayz_time_grid(storage,capacity,S.cam.k,px,l,r,t,b,y,clock??0,Number(clock!=null)))
  }
  function boxes(data,at,items){
   for(let i=0;i<items.length;i++){
    const row=items[i]
    data[at++]=row[0];data[at++]=row[1];data[at++]=row[2];data[at++]=row[3]
   }
   return at
  }
  function carpet(taken,dear,roads,x,y,w,h,s,prev,l,t,r,b){
   const count=taken.length+dear.length+roads.length,at=4+4*count,data=scratch(at+2+3*count)
   data[0]=l;data[1]=t;data[2]=r;data[3]=b
   boxes(data,boxes(data,boxes(data,4,taken),dear),roads)
   if(!core.wayz_carpet(storage,at,storage+8*at,capacity-at,taken.length,dear.length,x,y,w,h,s,Number(!!prev),prev?.[0]||0,prev?.[1]||0))
    throw Error('Invalid carpet layout')
   return [data[at],data[at+1]]
  }
  function plate(c,rooms,x,y,name,own,s,size){
   const at=rooms.length*4,data=scratch(at+32)
   boxes(data,0,rooms)
   c.font='600 '+size+'px '+FACE
   const n=core.wayz_plate(storage,at,storage+8*at,32,x,y,c.measureText(name).width,size,s,own)
   execute(c,data,at+4,n,null,name)
   return [data[at],data[at+1],data[at+2],data[at+3]]
  }

  const gearId=new Map(['park','low','normal','high','full'].map((g,i)=>[g,i]))
  function dial(c,x,y,r,t,{speed=0,gear='normal',dark=false}={}){
   const data=scratch(96)
   execute(c,data,0,core.wayz_dial(storage,96,x,y,r,t,speed,gearId.get(gear)??2,Number(!!dark)))
  }
  function wind(c,x,y,s,t,angle,speed){
   const data=scratch(104)
   execute(c,data,0,core.wayz_speed_lines(storage,104,x,y,s,t,angle,speed))
  }
  function refusal(c,x,y,s){
   const data=scratch(32)
   execute(c,data,0,core.wayz_refusal(storage,32,x,y,s))
  }
  const stageCode=new Map(['','drive','step','block','arrive','wait','back'].map((op,i)=>[op,i]))
  const stageText=['Planned','Driving','Blocked','Reached','Waiting','Reopened']
  function current(S){
   const n=S.places.length
   if(!n)return
   const data=scratch(2*n)
   for(let i=0;i<n;i++){
    const hit=S.story.latest(S.places[i].id,S.t)
    data[i*2]=stageCode.get(hit?.op)||0;data[i*2+1]=hit?.t??0
   }
   const at=core.wayz_route_focus(storage,n*2)-1
   if(at>=0)return {id:S.places[at].id,t:data[2*at+1]}
  }
  function itinerary(S,focus){
   const list=Array.from(S.g.places.values()),n=list.length
   if(!n)return []
   const index=new Map(),keys=[],hits=new Array(n),data=scratch(n*18),at=n*6
   for(let i=0;i<n;i++){
    const p=list[i],key=p.incoming?'@incoming':p.in||'',k=6*i
    if(!index.has(key)){index.set(key,keys.length);keys.push(key)}
    const hit=hits[i]=S.story.latest(p.id,S.t)
    data[k]=p.depth||0;data[k+1]=p.order||0;data[k+2]=index.get(key)
    data[k+3]=Number(!!S.story.arrived(p.id,S.t));data[k+4]=stageCode.get(hit?.op)||0;data[k+5]=Number(p.id===focus)
   }
   if(!core.wayz_itinerary(storage,at,storage+at*8,capacity-at))throw Error('Invalid itinerary')
   const groups=[]
   for(let k=at;k<at+5*n;){
    const m=data[k+2],key=keys[data[6*data[k]+2]],rows=new Array(m)
    groups.push({area:key,count:data[k+3],here:!!data[k+4],rows})
    for(let j=0;j<m;j++,k+=5){
     const i=data[k],status=data[k+1]
     rows[j]={p:list[i],hit:hits[i],done:status===3,status:stageText[status]}
    }
   }
   return groups
  }

  function strip(c,line,start,end,scale,time,width,upgrade){
   if(end<=start||scale<=0)return
   const points=line._samples,at=points.length
   const limit=upgrade?6*at+128:160+66*Math.ceil((end-start)*line.length/(21*scale))
   const data=scratch(at+limit)
   data.set(points)
   const call=upgrade?core.wayz_upgrade:core.wayz_jam
   execute(c,data,at,call(storage,at,storage+at*8,capacity-at,start,end,scale,time,width),line)
  }
  function jam(c,line,start,end,s,t,w=14*s){strip(c,line,start,end,s,t,w,false)}
  function upgrade(c,line,start,end,s,t,w=18){strip(c,line,start,end,s,t,w,true)}
  const badgeLetters=[...'ABCD?0123456789','9+']
  function badgePainter(paths){
   function paint(c,call,x,y,s,t,a,b,d){
    const data=scratch(576)
    execute(c,data,0,call(storage,576,x,y,s,t,a,b,d),null,null,null,paths)
   }
   return {
    signOneWay(c,x,y,s,t,{held=false}={}){paint(c,core.wayz_gate,x,y,s,t,Number(!!held))},
    signQuestion(c,x,y,s,t,{answered=false,options=2,since=9}={}){
     const n=Array.isArray(options)?options.length:+options||2
     const chosen=answered===false||answered==null?-1:answered===true?0:Math.max(0,+answered||0)
     paint(c,core.wayz_question,x,y,s,t,n,chosen,since)
    },
    jamBadge(c,x,y,s,t){paint(c,core.wayz_jam_badge,x,y,s,t)},
    upgradeBadge(c,x,y,s,t,n=1){paint(c,core.wayz_upgrade_badge,x,y,s,t,n)}
   }
  }
  let surface
  function layoutGround(S,anchor,base){
   const k=S.cam.k
   if(surface&&surface.k===k&&surface.anchor===anchor&&surface.base===base)return surface
   const g={beside:true,foot:2,end:1.38,grow:1,...base,...anchor}
   const data=scratch(5)
   if(!core.wayz_ground_sizes(storage,5,k,Number(!!g.beside),g.grow,g.rx,g.ry,g.end,g.pace))throw Error('Invalid ground')
   return surface={k,base,anchor,g,normal:{rx:data[0],ry:data[1]},end:{rx:data[2],ry:data[3]},pace:data[4]}
  }
  function predecessor(data,k,S,d,b,visible){
   const a=S.at(d)
   data[k]=Number(!visible||!!(a&&S.birth(d)>0))
   data[k+1]=S.g.places.get(d)?.depth||0
   data[k+2]=a&&b?a.x-b.x:0
   data[k+3]=a&&b?a.y-b.y:0
  }
  function mainRoad(S,p,roads=p.roads){
   if(roads.length<2)return roads[0]
   const n=4*roads.length,data=scratch(n),b=S.at(p.id)
   for(let i=0;i<roads.length;i++)predecessor(data,i*4,S,roads[i],b,false)
   return roads[core.wayz_main_road(storage,n)-1]
  }
  const noWays=[]
  const definedFlag=x=>x===undefined?0:x?2:1
  let lastList,lastSigns
  function roads(S,make){
   const places=S.places,starts=new Map(S.starts),states=new Array(places.length)
   const learned=S.story.again&&S.t>=S.story.again.s
   let max=0,wordsNeeded=0
   for(const p of places){
    if(p.incoming)continue
    const n=p.roads.length,alt=Math.max(0,(S.g.ways.get(p.id)?.length||0)-1)
    max+=Math.max(1,n)+alt;wordsNeeded+=10+4*n+alt
   }
   const out=[],signs=[]
   lastList=out;lastSigns=signs
   if(!max)return out
   reserve(115)
   let data=scratch(wordsNeeded+10*max),j=0
   for(let i=0;i<places.length;i++){
    const p=places[i]
    if(p.incoming)continue
    const birth=S.birth(p.id)*S.fade(p.id)
    if(birth<=0)continue
    const b=S.at(p.id),links=p.roads,ways=S.g.ways.get(p.id)||noWays,life=states[i]=S.life(p.id)
    if(data.buffer!==core.memory.buffer)data=scratch(wordsNeeded+10*max)
    data[j]=i;data[j+1]=links.length;data[j+2]=ways.length;data[j+3]=birth;data[j+4]=life.drive
    data[j+5]=Number(S.story.trouble===p.id);data[j+6]=Number(life.state==='blocked')
    data[j+7]=definedFlag(life.second);data[j+8]=definedFlag(life.back);data[j+9]=Number(!!starts.get(p.map))
    j+=10
    for(let l=0;l<links.length;l++,j+=4)predecessor(data,j,S,links[l],b,true)
    for(let l=1;l<ways.length;l++)data[j++]=S.birth(ways[l].id)||0
   }
   const length=core.wayz_frame_roads(storage,j,storage+8*j,capacity-j,definedFlag(learned))
   if(!length)throw Error('Invalid route frame')
   for(let k=j;k<j+length-1;k+=10){
    const i=data[k],p=places[i],source=data[k+1],alt=data[k+2],lead=data[k+3]===2?learned:data[k+3]===1
    const life=states[i],from=source?p.roads[source-1]:'',a=from?S.at(from):starts.get(p.map)
    if(!a)continue
    const b=S.at(p.id),ways=S.g.ways.get(p.id)||noWays
    const line=make(a,b,data[k+8])
    if(data.buffer!==core.memory.buffer)data=scratch(wordsNeeded+10*max)
    const r={from,to:p,line,birth:data[k+7],dream:life.dream,drive:data[k+6],life,lead}
    if(alt){r.way=!lead;r.label=ways[alt].title}
    else {
     if(data[k+4])r.bad=data[k+4]===1?undefined:data[k+4]===3
     if(data[k+5])r.shut=data[k+5]===3
     if(data[k+9]&&ways.length)r.label=ways[0].title
    }
    out.push(r)
    if(data[k+9]&&r.birth>=.6)signs.push(r)
   }
   return out
  }
  function signRoads(S,list){
   if(lastList===list)return lastSigns
   return list.filter(r=>!r.way&&r.birth>=.6&&r.from===(mainRoad(S,r.to,r.to.roads.filter(d=>S.at(d)&&S.birth(d)>0))||''))
  }

  function packGround(data,sizes){
   data[0]=sizes.normal.rx;data[1]=sizes.normal.ry;data[2]=sizes.end.rx;data[3]=sizes.end.ry
  }
  function plant(S,list){
   const sizes=frameGround(S),g=sizes.g,scale=sizes.pace,items=S.signs=[],keep=names.keep=[]
   for(const f of app.flyers.values()){
    if(f.plate)keep.push(f.plate)
    if(f.x==null)continue
    const last=f.stood
    f.stood=[f.x,f.y]
    if(!last)continue
    const a=scratch(8)
    if(!core.wayz_marker_anchor(storage,8,f.x,f.y,last[0],last[1],scale,S.cam.k))continue
    keep.push([a[0],a[1],a[2],a[3]])
    if(S.base==='streets'&&globalThis.labelViews?.native(S)&&S.people.some(q=>q.text&&app.flyers.get(q.name)===f))
      (S.titleKeep||=[]).push([a[4],a[5],a[6],a[7]])
   }
   const routes=signRoads(S,list)
   if(!routes.length)return
   const refs=[],facts=[],max=4+32*routes.length
   let data=scratch(max)
   for(const r of routes){
    const id=r.to.id,info=S.sign(id)
    if(!r.to.oneway&&!info.question&&!info.answered&&!info.upgrades)continue
    const pos=S.at(id),state=S.life(id),j=4+12*refs.length
    if(data.buffer!==core.memory.buffer)data=scratch(max)
    data[j]=pos.x;data[j+1]=pos.y;data[j+2]=r.line.length;data[j+3]=Number(S.ends.has(id))
    data[j+4]=Number(!!r.to.oneway);data[j+5]=Number(state.state==='arrived')
    data[j+6]=Number(!!info.question);data[j+7]=Number(!!info.answered)
    data[j+8]=S.t-info.answered?.t;data[j+9]=Number(S.pick===id);data[j+10]=Number(!!info.upgrades)
    refs.push(r);facts.push(info)
   }
   if(!refs.length)return
   packGround(data,sizes)
   const at=4+12*refs.length
   const n=core.wayz_sign_layout(storage+32,at-4,storage+8*at,capacity-at,storage,4,scale,g.wide,g.foot,Number(!!g.beside),Number(S.base==='nest'))
   if(!n)throw Error('Invalid sign layout')
   for(let k=at;k<at+n-1;k+=10){
    const index=data[k],r=refs[index],id=r.to.id,info=facts[index],kind=data[k+1]
    let x=data[k+2],y=data[k+3]
    if(kind===0){
     const p=r.line.point(data[k+4]);x+=p.x;y+=p.y
     items.push({kind:'gate',id,x,y,held:!info.yes,no:!!info.no})
    }else if(kind===1)items.push({kind:'post',id,x,y,asked:info.question||info.answered.question,answer:info.answered})
    else items.push({kind:'star',id,x,y,times:info.upgrades})
    keep.push([x-data[k+5],y-data[k+6],x+data[k+5],y+data[k+7]])
    S.marks.push([x,y-data[k+8],id,data[k+9]])
   }
  }
  function lanes(S,c,list,s){
   const sizes=frameGround(S),stuck=new Set(),nest=Number(S.base==='nest')
   for(const p of S.people)if(p.is==='jams')for(const id of p.on)stuck.add(id)
   S.jams=new Map()
   for(const r of list){
    if(r.way||!r.lead)continue
    const end=r.to.id,reached=r.life.state==='arrived'
    if(reached?!S.sign(end).upgrades:!stuck.has(end))continue
    const data=scratch(11)
    packGround(data,sizes)
    const from=r.from?1+Number(S.ends.has(r.from)):0
    const to=reached&&!end?0:1+Number(S.ends.has(end))
    const op=core.wayz_lane_bounds(storage,4,storage+32,7,from,to,nest,Number(reached),r.line.length,s,sizes.g.wide)
    if(op===1)upgrade(c,r.line,data[4],data[5],data[6],S.now,data[7])
    else if(op===2){
     const at=data[5],p=r.line.point(at),b=r.line.point(data[8]),y=b.y-data[9],k=data[10]
     jam(c,r.line,data[4],at,data[6],S.now,data[7])
     jamBadge(c,b.x,y,k,S.now)
     S.jams.set(end,{...p,road:r.line,k:at})
    }
   }
  }
  function flight(S,f,to){
   const data=scratch(4)
   core.wayz_flight(storage,4,f.x,f.y,to.x,to.y,S.dt)
   f.x=data[0];f.y=data[1]
   if(data[3])S.moving=true
   return data[2]
  }

  function ant(c,d,t,look){
   const data=scratch(160)
   palette[130]=look.ant;palette[131]=look.tiers[d.tier][0];palette[132]=look.load
   execute(c,data,0,core.wayz_ant(storage,160,d.x,d.y,d.angle,d.scale,d.seed,t,Number(!!(d.asleep||d.still)),Number(!!d.load)))
  }
  function light(c,d,t,look){
   const samples=d.road._samples,at=samples.length,data=scratch(at+300)
   palette[130]=look.core;palette[131]=look.tiers[d.tier][0]
   data.set(samples)
   execute(c,data,at,core.wayz_light(storage,at,storage+8*at,300,d.scale,d.k,t,d.seed))
  }
  const moodCode=new Map([['sleeps',1],['waits',2],['needs',3]])
  function mood(c,x,y,s,how,t,look,tier){
   if(how==='jams')return jamBadge(c,x+17*s,y-37*s,.95*s,t)
   const code=moodCode.get(how)
   if(!code)return
   const data=scratch(80)
   palette[133]=look.tiers[tier]?.[1];palette[134]=look.tiers[tier]?.[2]
   execute(c,data,0,core.wayz_mood(storage,80,x,y,s,t,code))
  }
  function guidePainter(ids,body,layers){
   const types=new Map(ids.map((g,i)=>[g.id,i]))
   return (c,id,x,y,s,t,{busy=false,flying=false,angle=0}={})=>{
    const kind=types.get(id)
    if(kind===undefined)return
    const data=scratch(64)
    const n=core.wayz_guide(storage,64,kind,x,y,s,t,Number(!!busy),Number(!!flying),angle)
    body.t=data[0];body.busy=!!busy;body.up=!!flying;body.blink=!!data[2];body.beat=data[1]
    execute(c,data,3,n,null,null,null,layers)
   }
  }
  function districts(c,S,world,night,titles,active){
   const areas=S.areas
   if(!areas.length)return
   let n=0
   for(const area of areas)n+=area.places.length
   const size=world===2?labelSize(S.cam.k,14,23):0
   if(world===2)c.font='700 '+size+'px '+FACE
   const amount=5*n+35*areas.length
   let data=scratch(amount),j=0
   for(const area of areas){
    data[j++]=area.places.length;data[j++]=area.order
    data[j++]=world===2?c.measureText(area.title).width:0
    for(const id of area.places){
     const at=S.at(id),birth=S.birth(id)
     if(data.buffer!==core.memory.buffer)data=scratch(amount)
     data[j++]=at?1:0;data[j++]=at?.x??0;data[j++]=at?.y??0
     data[j++]=birth;data[j++]=at?.from??Infinity
    }
   }
   execute(c,data,j,core.wayz_districts(storage,j,storage+8*j,capacity-j,world,Number(!!night),size),active,S,titles)
  }
  function mapStarts(c,S){
   const data=scratch(29*S.starts.length+1)
   let j=0
   for(const [id,m] of S.starts){
    const end=S.g.maps.find(q=>q.id===id)?.end
    if(!end||S.birth(end)<=0&&S.live===false&&!S.g.places.size)continue
    data[j++]=m.x;data[j++]=m.y
   }
   if(j)execute(c,data,j,core.wayz_map_starts(storage,j,storage+8*j,capacity-j,S.now))
  }
  function anchor(S,l,r,t,b){
   const {cam,view}=S,v=mapMotion.full()?{x:0,y:0,w:S.w}:view
   const [vx,vy]=cam.world(v.x,v.y,view),[wx]=cam.world(v.x+v.w,v.y,view)
   const data=scratch(2)
   if(!core.wayz_district_anchor(storage,2,cam.k,v.w,vx,vy,wx,l,r,t,b))throw Error('Invalid camera anchor')
   return [data[0],data[1]]
  }
  function clearTitle(S,x,y,w,h,l,r,obstacles){
   if(!obstacles?.length)return x
   const {cam,view}=S,v=mapMotion.full()?{x:0,w:S.w}:view
   const vx=cam.world(v.x,0,view)[0],wx=cam.world(v.x+v.w,0,view)[0]
   const data=scratch(obstacles.length*4)
   return core.wayz_clear_title(storage,boxes(data,0,obstacles),x,y,w,h,l,r,vx,wx,cam.k)
  }

  const howCode=new Map(['said','meant','aside','open'].map((h,i)=>[h,i]))
  function wordRoots(c,S){
   const {story,cover}=S,items=story.phrases
   if(!items.length)return
   let branches=0
   for(const ph of items)branches+=cover.get(ph.n)?.places?.length||0
   const amount=25*items.length+59*branches
   let data=scratch(amount),k=0
   for(const ph of items){
    const msg=story.messages[ph.msg],region=cover.get(ph.n),targets=region?.places||noWays
    data[k++]=ph.n;data[k++]=ph.a;data[k++]=ph.b;data[k++]=msg.s
    data[k++]=msg.typed;data[k++]=msg.text.length;data[k++]=howCode.get(region?.how)??3
    data[k++]=Number(S.hot.has(ph.n));data[k++]=targets.length
    for(const id of targets){
     const at=S.at(id),amountBorn=at?S.birth(id):0
     if(data.buffer!==core.memory.buffer)data=scratch(amount)
     data[k++]=at?.x||0;data[k++]=at?.y||0;data[k++]=amountBorn
     data[k++]=Number(S.pick===id||S.hover===id)
    }
   }
   execute(c,data,k,core.wayz_word_roots(storage,k,storage+8*k,capacity-k,items.length,S.L.left,S.L.right,S.t,S.now))
  }
  function paintNames(c,items,others){
   names.done=[...others]
   names.items=settle(c,items,[...others,...names.keep],true)
   for(const i of names.items)names.done.push(i.box)
  }
  function restoreNames(c,spots){
   const labels=names.items,n=labels.length
   if(!n||!spots.length)return
   const at=5*n,end=at+3*spots.length,data=scratch(end+n*6)
   for(let j=0;j<n;j++){
    const k=j*5,label=labels[j],b=label.box
    data[k]=b[0];data[k+1]=b[1];data[k+2]=b[2];data[k+3]=b[3];data[k+4]=label.alpha
   }
   for(let j=0;j<spots.length;j++){
    const k=at+3*j,row=spots[j]
    data[k]=row[0];data[k+1]=row[1];data[k+2]=row[2]
   }
   execute(c,data,end,core.wayz_name_restore(storage,at,storage+8*at,end-at,storage+8*end,capacity-end),null,labels)
  }

  return {wordRoots,paintNames,restoreNames,districts,mapStarts,anchor,clearTitle,guidePainter,ant,light,mood,plant,lanes,flight,mainRoad,roads,signRoads,layoutGround,badgePainter,jam,upgrade,current,itinerary,dial,wind,refusal,carpet,plate,measure,point,trace,grid,ground,tiles,town,begin,road,strokes,markers,settle}
 })()
