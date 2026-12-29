// Exercise real compiler I/O, including cache hit recovery and the opt-out.
// Run with node test-compiler.cjs /path/to/Love-Lens
const fs=require('node:fs'),cp=require('node:child_process'),path=require('node:path'),os=require('node:os'),assert=require('node:assert/strict')
const kit=path.resolve(process.argv[2]||'.'),tmp=fs.mkdtempSync(path.join(os.tmpdir(),'love-check-')),dir=path.join(tmp,'example')
const read=name=>fs.readFileSync(path.join(dir,name))
const map=name=>JSON.parse(read(name+'.love-map.json'))
const build=(name,opts=[],extra={})=>cp.execFileSync(path.join(kit,'love'),['build','pulse',...opts,'-o',name],{cwd:dir,env:{...process.env,BLOOD_DB:path.join(tmp,'db'),BLOOD_JOBS:'1',LOVE_NO_MAP:'0',...extra},stdio:'inherit',timeout:240000})
try{
 fs.cpSync(path.join(kit,'example','pulse'),path.join(dir,'pulse'),{recursive:true})
 fs.writeFileSync(path.join(dir,'workspace.blood'),'Workspace { members: ["pulse"] }\n')
 build('app')
 const graph=map('app')
 assert.equal(graph.format,'love-map/1')
 assert.equal(graph.entry,'pulse.main')
 assert.ok(graph.units.length>=2)
 const root=graph.units.find(u=>u.name===graph.entry)
 assert.ok(root.calls.some(i=>graph.units[i].name==='pulse.decide'))
 assert.equal(root.file,'main.blood')
 assert.ok(!JSON.stringify(graph).includes(dir))
 for(let i=0;i<2;i++){
  fs.unlinkSync(path.join(dir,'app.love-map.json'))
  build('app')
  assert.deepEqual(map('app'),graph)
 }
 build('optout',[],{LOVE_NO_MAP:'1'})
 assert.ok(!fs.existsSync(path.join(dir,'optout.love-map.json')))
 fs.writeFileSync(path.join(dir,'custom.love-map.json'),'user data')
 build('custom')
 assert.equal(read('custom.love-map.json').toString(),'user data')
 build('release',['--release'])
 assert.ok(map('release').units.some(u=>u.name==='pulse.main'))
 console.log('PASS ordinary native builds, dev/release, application edges, file privacy, 2 cached rebuilds, opt-out and preservation of existing content')
}finally{fs.rmSync(tmp,{recursive:true,force:true})}
