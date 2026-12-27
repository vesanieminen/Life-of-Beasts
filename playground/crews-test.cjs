require('./browser-scenarios.cjs')(`
 $('explore').click()
 const {site,crews,repair,recycle}=bay,a=players[0]
 const check=(v,m)=>{if(!v)throw Error(m)}
 const advance=seconds=>{for(let n=0;n<seconds*10;n++)crews.update(.1,players,fxPool)}
 const hit=(p,n=p.max)=>{
   wreck.hit(p.bodies[0],n,p.g.position)
   wreck.flush(activeProps,players,bay.broken)
 }
 const stand=(x,z)=>{a.spawn({x,z,h:0});a.turnWith(a,Math.PI-a.face)}
 window.gameScenarios={
   foundations(){
     reset()
     const lamp=site.pieces.find(p=>p.kind==='lamp'&&p.base&&Math.abs(p.g.position.x)<28)
     const base=lamp.base,count=world.bodies.length
     hit(base)
     check(!lamp.hp&&!base.hp&&crews.pending>=2,'support cascade queued')
     advance(32)
     check(!base.hp&&!crews.active,'rescue window')
     advance(5)
     check(crews.active===base&&crews.target===base.g.position&&crews.status.includes('fixing'),'work begins at street')
     const g=scene.getObjectByName('Construction crew'),worker=g.children[0].children[0]
     const before=worker.position.clone()
     advance(.2)
     check(g.visible&&!worker.position.equals(before),'visible working crew')
     advance(1.7)
     check(base.hp&&!lamp.hp,'one piece per construction cycle')
     advance(27)
     check(lamp.hp===lamp.max&&world.bodies.length===count&&!crews.pending&&!g.visible,'fixture restored once and crew leaves')
     check(!recycle.coins&&!recycle.stock&&!a.profile.stats.repair,'no scrap or rewards')
   },
   collapse(){
     reset()
     // Follow the cottage's actual supports as the wall layout changes.
     const roof=site.pieces.find(p=>p.kind==='roof'&&Math.abs(p.g.position.x-40)<3&&Math.abs(p.g.position.z+17)<3)
     const walls=roof.supports.filter(p=>p.kind==='wall'&&p.base)
     check(walls.length,'cottage footprint')
     const intact=site.pieces.filter(p=>p.hp)
     for(const p of walls)hit(p)
     const damaged=intact.filter(p=>!p.hp)
     check(damaged.some(p=>p.kind==='roof'),'full cottage collapse')
     advance(37)
     check(crews.active?.kind==='wall','masonry before roofing')
     for(let i=0;i<damaged.length*4&&crews.pending;i++){
       const p=crews.active
       if(p?.supports)check(p.supports.some(v=>v.hp),'no floating panel')
       advance(1)
     }
     check(damaged.every(p=>p.hp&&p.bodies[0].world&&p.g.visible),'cottage rebuilt '+crews.status)
   },
   railway(){
     reset()
     const {rail}=bay
     const span=rail.track.find(p=>p.supports.length===2)
     hit(span);rail.update(players,0)
     check(!span.hp&&rail.trains.every(t=>!t.here),'damaged line stops service')
     advance(41);rail.update(players,0)
     check(span.hp===span.max&&rail.trains.every(t=>t.here),'crew reopens the line')
   },
   interrupted(){
     reset()
     const tile=site.at(7,1)
     hit(tile,1);advance(20);hit(tile,1);advance(20)
     check(tile.hp===tile.max-2&&tile.mark.visible&&!crews.active,'new crack delays the work')
     advance(21)
     check(tile.hp===tile.max&&!tile.mark.visible,'patches partial damage')
     hit(tile);advance(37)
     check(crews.active===tile,'crew rebuilding broken panel')
     a.place(bay.item,7,-.26,1);advance(8)
     check(!tile.hp&&!tile.bodies[0].world,'parcel blocks final insertion')
     a.place(bay.item,0,.53,14);advance(9)
     check(tile.hp&&tile.bodies[0].world,'resume after clearance')
     hit(bay.shop.till)
     const at=bay.shop.till.g.position
     stand(at.x,at.z);advance(42)
     check(!bay.shop.open,'worker cannot entomb player')
     stand(0,22);advance(8)
     check(bay.shop.open,'shop reopens')
   },
   manual(){
     reset()
     const lamp=site.pieces.find(p=>p.kind==='lamp')
     const tile=site.at(7,1),v=lamp.g.position
     hit(lamp);stand(v.x,v.z);recycle.update(players,0,fxPool,announce)
     check(recycle.stock===1,'scrap collected')
     hit(tile);stand(7,2.4);repair.pose(players,0)
     advance(44)
     check(!tile.hp&&repair.use(a,fxPool,announce),'player with scrap keeps priority')
     const n=world.bodies.length
     advance(9)
     check(tile.hp&&!recycle.stock&&world.bodies.length===n,'manual fix not duplicated')
     const wall=bay.east.lot[0]
     hit(wall);advance(48)
     check(!wall.hp,'demolition contract owns its targets')
     hit(tile);advance(37);reset()
     check(!crews.active&&!crews.pending&&tile.hp,'reset clears construction')
     freePlay();freePlay(-1)
     check(!crews.pending&&!crews.status,'mode switch cleanup')
   }
 }
`)
