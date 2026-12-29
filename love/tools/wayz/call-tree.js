// Static dependency links come from this exact compiler build. The counters
// in the panel above are independent, observed Wasm boundary calls.
function callTree(ref){
 const graph=probe.graph||[],spot=one('call-tree'),body=one('tree-body')
 const root=ref?.unit
 spot.hidden=!graph[root]
 if(!graph[root])return
 function visit(i){
  const u=graph[i]
  body.replaceChildren()
  const make=(tag,text)=>{const el=document.createElement(tag);el.textContent=text;return el}
  const button=(label,id)=>{const el=make('button',label);el.onclick=()=>visit(id);return el}
  if(i!==root)body.append(button('↖ '+graph[root].name,root))
  body.append(make('strong',u.name),make('small',u.file+' · L'+u.line))
  const incoming=graph.flatMap((row,k)=>row.calls.includes(i)?[k]:[])
  for(const [title,links] of [['Called by',incoming],['Calls',[...new Set(u.calls)]]]){
   body.append(make('small',title+' · '+links.length))
   const box=make('div','')
   for(const id of links)box.append(button(graph[id].name.split('.').at(-1),id))
   body.append(box)
  }
  if(u.code)body.append(make('pre',u.code))
 }
 visit(root)
}
