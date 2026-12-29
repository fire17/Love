'use strict'
const {port,start}=require('./test.cjs')
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict')
module.exports=async site=>{
  const dir=fs.mkdtempSync(path.join(__dirname,'tmp','routes-'))
  const map='own-90ab90ab90ab90ab90ab',home=path.join(dir,map)
  fs.mkdirSync(path.join(home,'maps'),{recursive:true,mode:0o700})
  const binding=path.join(home,'follow.json')
  const set=(d={})=>fs.writeFileSync(binding,JSON.stringify({mid:map,paused:false,runtime:'manual',name:'Example',...d}))
  set()
  const file=path.join(home,'maps',map+'.jsonl')
  let n=0; const base=Math.floor(Date.now()/1000)-500
  const append=(by,o,extras={})=>fs.appendFileSync(file,JSON.stringify({n:++n,t:base+30*n,by,o,...extras})+'\n',{mode:0o600})
  append('Ada',{op:'map',title:'Routes workshop',goal:'Play two independent routes together'})
  append('Ada',{op:'crew',name:'Ada',does:'Prepare input'})
  append('Ben',{op:'crew',name:'Ben',does:'Present results'})
  append('Ada',{op:'area',id:'transport',title:'Transport'})
  append('Ada',{op:'place',id:'private-input',title:'Listen for input',in:'transport',size:2,after:[]})
  append('Ada',{op:'place',id:'private-view',title:'Draw results',in:'transport',size:2,after:[]})
  append('Ada',{op:'place',id:'private-check',title:'Verify output',in:'transport',size:2,after:['private-input','private-view']})
  append('Ada',{op:'drive',id:'private-input',text:'private input text'})
  append('Ben',{op:'drive',id:'private-view',text:'private view text'})
  append('Ada',{op:'step',id:'private-input',text:'private step text'})
  append('Ada',{op:'arrive',id:'private-input',text:'private finish text'})
  append('Ben',{op:'step',id:'private-view',text:'private step text'})
  append('Ada',{op:'drive',id:'private-check',text:'Started checking'})
  append('Ben',{op:'arrive',id:'private-view',text:'Presented'})
  append('Ben',{op:'drive',id:'private-check',text:'Started reviewing'})
  const p=await port(),child=await start(path.resolve(process.env.HOST||'./wayz-host'),site,home,map,p,await port())
  const origin='http://127.0.0.1:'+p
  return {dir,map,file,child,origin,set,append}
}
