"""Substitute public renderer entry points in the in-memory viewer only."""
def patch(assets, page):
    def source(file):
        name = '/' + file
        if name in assets:
            return assets[name].decode()
        return (page / file).read_text()

    def swap(text, start, end, replacement):
        a = text.index(start)
        b = text.index(end, a + len(start))
        return text[:a] + replacement + text[b:]

    world = source('world.js')
    world = swap(world, 'function settle(c, items, others)', 'function spread(c,',
                 'function settle(c,items,others){return LoveDrive.draw.settle(c,items,others)}\n')
    streets = source('worlds.js')
    streets = swap(streets, '  build() {', '  road(S, a, b, bulge = 0) {',
                   '  build(){this.town=LoveDrive.draw.town()},\n')
    streets = swap(streets, '  road(S, a, b, bulge = 0) {', '  backdrop(c,S)',
                   '  road(S,a,b,bulge=0){return LoveDrive.draw.road(a,b,bulge)},\n')
    streets = swap(streets, '    const roads = S.roads((a, b, bulge) => this.road', '    const signs = [], others = [],',
                   '    LoveDrive.draw.begin()\n    const roads = S.roads((a,b,bulge)=>this.road(S,a,b,bulge))\n    LoveDrive.draw.strokes(c,S,roads,night)\n')
    streets = swap(streets, '    for (const p of S.places) {\n      const { x, y } = S.at(p.id), k = S.birth(p.id), st = S.life(p.id), end = S.ends.has(p.id), R =', '    names(c, signs, others);',
                   '    LoveDrive.draw.markers(c,S,signs,night)\n')
    streets = swap(streets, '    c.save();c.scale(scale,scale);', '  draw(c, S) {',
                   '    LoveDrive.draw.tiles(c,T,l,t,r,b,cam.k)\n  },\n')
    streets = swap(streets, '  cave(c, x, y, rx, ry, seed) {', '  draw(c, S) {', '')
    streets = swap(streets, '    // earth, layer under layer', '    const titles = [];',
                   '    LoveDrive.draw.ground(c,x0,x1,y1)\n')
    streets = swap(streets, '    const rooms = S.places.map(', '    for (const r of roads) if (r.label && r.birth > .9 && cam.k > .6)',
                   "    c.lineCap='round';c.lineJoin='round'\n    LoveDrive.draw.strokes(c,S,roads,false,1,true)\n    LoveDrive.draw.markers(c,S,null,false,1,true)\n    LoveDrive.draw.strokes(c,S,roads,false,1)\n")
    streets = swap(streets, '    for (const q of rooms) {', '    for (const [text, x, y, k] of titles)',
                   '    LoveDrive.draw.markers(c,S,null,false,1)\n')
    streets = swap(streets, ', step = cam.k > .8 ? 5', '    const tags = [], signs = [];',
                   ';\n    LoveDrive.draw.grid(c,S,this.px,x0,x1,y0,y1)\n')
    streets = swap(streets, "    for (const r of roads) { r.line.trace(c, 0, r.birth); c.strokeStyle = '#17153a';", '    for (const [a, left, y, w, h, k] of tags)',
                   '    LoveDrive.draw.strokes(c,S,roads,false,2)\n')
    streets = swap(streets, '    const now = S.clock();', '    names(c, signs);',
                   '    const now=S.clock()\n    if(now!=null)LoveDrive.draw.grid(c,S,this.px,x0,x1,y0,y1,now)\n    LoveDrive.draw.markers(c,S,signs,false,2)\n')
    world = swap(world, '  constructor(points) {', '\n}\n',
                 '  constructor(points){LoveDrive.draw.measure(this,points)}\n'
                 '  point(k){return LoveDrive.draw.point(this,k)}\n'
                 '  trace(c,from=0,to=1){LoveDrive.draw.trace(this,c,from,to)}')
    streets = swap(streets, '  tunnel(a, b, bulge = 0) {', '  draw(c, S) {',
                   '  tunnel(a,b,bulge=0){return LoveDrive.draw.road(a,b,bulge,1)},\n')
    streets = swap(streets, '  track(a, b, bulge = 0) {', '  draw(c, S) {',
                   '  track(a,b,bulge=0){return LoveDrive.draw.road(a,b,bulge,2)},\n')
    streets = swap(streets, 'line = new Road(bezier([x, 2]', ';\n        line.trace',
                   'line = LoveDrive.draw.road({x,y:2},p,0,3)')
    streets = streets.replace('    const cover = S.cover;', '    LoveDrive.draw.begin()\n    const cover = S.cover;')
    streets = streets.replace('    const roads = S.roads((a, b, bulge) => this.track', '    LoveDrive.draw.begin()\n    const roads = S.roads((a, b, bulge) => this.track')
    streets = swap(streets, 'function mainRoad(S, p, roads = p.roads) {', '\n}\n',
                   'function mainRoad(S,p,roads=p.roads){return LoveDrive.draw.mainRoad(S,p,roads)')
    app = swap(source('app.js'), 'function roads(S, make) {', '\n}\n',
               'function roads(S, make) { return LoveDrive.draw.roads(S,make);')
    assets['/app.js'] = app.encode()
    world = swap(world, '  /* an ant: three beads', '\n};\n',
                 '  ant:LoveDrive.draw.ant,light:LoveDrive.draw.light,')
    world = swap(world, 'function mood(c, x, y, s, how, t, look, tier)', '\n}\n',
                 'function mood(c,x,y,s,how,t,look,tier){LoveDrive.draw.mood(c,x,y,s,how,t,look,tier)')
    streets = swap(streets, "    const tints = ['#ffd166'", '    const titles = [], activeAreas', '')
    streets = swap(streets, '    for (const a of S.areas) {', '    LoveDrive.draw.begin()',
                   '    LoveDrive.draw.districts(c,S,0,night,titles,activeAreas)\n')
    streets = swap(streets, '    for (const [id, m] of S.starts) {', '    LoveDrive.draw.markers(c,S,signs,night)',
                   '    LoveDrive.draw.mapStarts(c,S)\n')
    streets = swap(streets, '    for (const a of S.areas) {', '    // the words are the grass',
                   '    LoveDrive.draw.districts(c,S,1,false,titles)\n')
    streets = swap(streets, '    const tags = [], signs = [];', '    LoveDrive.draw.begin()',
                   '    const signs=[];\n')
    streets = swap(streets, '    for (const [a, left, y, w, h, k] of tags)', '    const now=S.clock()',
                   '    LoveDrive.draw.districts(c,S,2,false)\n')
    labels = source('label-views.js')
    labels = swap(labels, '  function anchor(S,left,right,top,bottom){', '  function heading(S,left,right,top,bottom){',
                  '  const anchor=LoveDrive.draw.anchor;\n')
    labels = swap(labels, '  function clearTitle(S,x,y,w,h,left,right,obstacles){', '  function select(id){',
                  '  const clearTitle=LoveDrive.draw.clearTitle;\n')
    assets['/label-views.js'] = labels.encode()
    world = swap(world, 'function names(c, items, others = []) {', 'names.keep = [];',
                 'function names(c,items,others=[]){LoveDrive.draw.paintNames(c,items,others)}\n')
    world = swap(world, 'function namesOver(c, spots)', '/* ── drivers',
                 'function namesOver(c,spots){LoveDrive.draw.restoreNames(c,spots)}\n\n')
    streets = swap(streets, '    // the words are the grass', '    const roads = S.roads((a, b, bulge) => this.tunnel',
                   '    LoveDrive.draw.wordRoots(c,S)\n    LoveDrive.draw.begin()\n')
    assets['/world.js'] = world.encode()
    assets['/worlds.js'] = streets.encode()
    road = source('road.js')
    road = swap(road, ', over = (p, q)', '    const dear', ';\n')
    road = swap(road, ' const step = Math.max(46,', '    if (!b) berths.set',
                '\n    const best=LoveDrive.draw.carpet(taken,dear,roads_,x,y,w,h,s,b?.to,vx,vy,wx,wy)\n')
    road = swap(road, 'function plate(S, c, x, y, name, own, s) {', '\n}\n',
                """function plate(S,c,x,y,name,own,s){
  const size=clamp(11.5/S.cam.k,10,20)
  const rooms=S.base==='nest'?(S.rooms_ ||= S.places.map(p=>{
    const a=S.at(p.id),n=roomAt(S,p.id)
    return [a.x-n.rx*.8,a.y-size*1.5,a.x+n.rx*.8,a.y+size*1.5]
  })):[]
  return LoveDrive.draw.plate(c,rooms,x,y,name,own,s,size)""")
    signs = source('signs.js')
    signs = swap(signs, '  const A0 = Math.PI', '  /* ── the same, for the index',
                 '  const drawDial=LoveDrive.draw.dial, speedLines=LoveDrive.draw.wind;\n')
    road = swap(road, 'function refused(c, x, y, s)', 'function roadside(',
                'const refused=LoveDrive.draw.refusal;\n')
    signs = swap(signs, '  const HEAT = ', '  const SIGN = ',
                 '  const drawJam=LoveDrive.draw.jam;\n')
    signs = swap(signs, '  function edge(c, road,', '  const STAR = ',
                 '  const drawUpgrade=LoveDrive.draw.upgrade;\n')
    signs = swap(signs, '  const letter = ', '  const drawJam=',
                 '  const bubble=disc(8),ASK=disc(8);\n')
    signs = swap(signs, '  const badge = ', '  const drawUpgrade=', '')
    signs = swap(signs, ', medal = [()', '  const drawDial=',
                 ';\n  const {signOneWay,signQuestion,jamBadge,upgradeBadge}=LoveDrive.draw.badgePainter([PLATE,LEAF,bubble,ASK,SIGN,CAR,PANE,STAR]);\n')
    signs = swap(signs,'  function drawGuide(c, id,','  /* ── signs at the roadside',
                 '  const drawGuide=LoveDrive.draw.guidePainter(GUIDES,B,[...GUIDES.map(g=>c=>figure(c,FLOCK[g.id])),glow,chips]);\n')
    assets['/signs.js'] = signs.encode()
    route = source('route.js')
    route = swap(route, '  function current(S){', '  function paint(S){',
                 '  const current=LoveDrive.draw.current;\n')
    route = route.replace('const focus=current(S)?.id, groups=new Map(), old=list.scrollTop;', 'const focus=current(S)?.id,groups=LoveDrive.draw.itinerary(S,focus),old=list.scrollTop;')
    route = swap(route, '    for(const p of [...S.g.places.values()]', '    const parts=[];', '')
    route = swap(route, '    for(const [area,places] of groups){', '      const title=area===',
                 '    for(const {area,count,here,rows:places} of groups){\n')
    route = swap(route, '      for(const p of places){', '        const when=hit?',
                 '      for(const {p,hit,done,status} of places){\n')
    assets['/route.js'] = route.encode()
    road = swap(road, 'const groundOf = S => ', '/* no way back from here',
                """const frameGround=S=>LoveDrive.draw.layoutGround(S,app.world.anchor,GROUND[S.base])
const groundOf=S=>frameGround(S).g
const roomAt=(S,id)=>S.ends.has(id)?frameGround(S).end:frameGround(S).normal
const sizeOf=S=>frameGround(S).pace
""")
    road = swap(road, 'function plant(S, list) {', '\n}\n',
                'function plant(S,list){LoveDrive.draw.plant(S,list)')
    road = swap(road, '  const q = s * .6, now = S.now, { wide }', '  for (const p of S.places) if (!p.oneway',
                '  const q=s*.6,now=S.now;LoveDrive.draw.lanes(S,c,list,s)\n')
    road = swap(road, 'const far = Math.hypot(to.x - f.x', 'here.push({ q, f, to, far });',
                'const far=LoveDrive.draw.flight(S,f,to); ')
    assets['/road.js'] = road.encode()

    return assets