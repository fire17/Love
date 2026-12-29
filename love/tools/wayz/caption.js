 const captionSpace=storage()
 function caption(objects,labels,vx,vy,wx,wy,x,low,w,h,size,was){
  const length=(1+objects.length+labels.length)*4
  const offset=captionSpace(8*(length+2))
  const view=new Float64Array(core.memory.buffer,offset,length+2)
  view[0]=vx;view[1]=vy;view[2]=wx;view[3]=wy
  let p=4
  for(const rows of [objects,labels])for(const b of rows){
   view[p++]=b[0];view[p++]=b[1];view[p++]=b[2];view[p++]=b[3]
  }
  if(!core.wayz_balloon(offset,length,objects.length,x,low,w,h,size,was?.[0]??-1,was?.[1]??-1,offset+length*8,2))throw Error('Invalid caption layout')
  return [view[length],view[length+1]]
 }
