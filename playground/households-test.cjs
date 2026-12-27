require('./browser-scenarios.cjs')(`
{
 $('explore').click()
 const run=n=>{while(n-->0)tick()},check=(ok,m)=>{if(!ok)throw Error(m)}
 const {homes,servers,shoppers}=bay.hosts,p=players[0],country=homes.filter(h=>h.type==='country'),flats=homes.filter(h=>h.type==='flat')
 const hit=part=>wreck.hit(part.bodies[0],part.max,part.g.position)
 const at=(p,h,a,c)=>p.spawn({x:h.x+a,z:h.z+c,h:h.y,yaw:0})
 const approach=(p,h)=>at(p,h,h.path[1][0],h.path[1][1]+1.19)
 const talk=(p,h)=>{
   const label=interaction(p)?.label
   check(label==='Talk to '+h.name&&visit(p),'greet '+h.name+' got '+label+' at '+p.pos+' host '+h.position)
 }
 const eat=(p,h,side)=>{
   at(p,h,h.place[0]+side*.44,h.place[1])
   const label=interaction(p)?.label
   check(label?.includes('cookies')&&visit(p),'snack '+label+' '+p.pos+' '+h.dish)
   check(bay.venues.data[p.slot].food>=30&&!interaction(p)?.label?.includes('cookies'),'separate serving')
 }
 window.gameScenarios={
   addresses(){
     check(homes.length===137&&country.length===106&&flats.length===12,'addresses '+homes.length)
     check(new Set(homes.map(h=>h.name)).size===homes.length&&!homes.some(h=>h.name.includes('undefined')),'individual residents')
     check(new Set(homes.map(h=>[h.hobby,h.accent,h.oak].join('/'))).size===homes.length,'decor combinations')
     for(const h of homes){
       check(h.table.hp&&h.work.hp&&h.table.base?.hp,'furnished '+h.name)
       approach(p,h);bay.hosts.update(players,step)
       check(h.actor.g.visible&&bay.hosts.interaction(p)?.label?.includes(h.name),'reachable '+h.name+' '+h.type+' '+h.position)
     }
     p.spawn({x:250,z:20,h:4.4});run(4)
     check(servers.length===4&&servers.every(q=>q.actor.g.visible),'staffed tills')
     check(!homes.some(h=>h.actor.g.visible),'distant residents culled')
     const start=shoppers.map(q=>q.actor.g.position.clone())
     bay.hosts.update(players,9)
     check(shoppers.every((q,i)=>q.actor.g.visible&&q.actor.g.position.distanceTo(start[i])>1),'shoppers moving '+shoppers.map((q,i)=>q.actor.g.position.distanceTo(start[i])))
   },
   dayAndNight(){
     reset()
     const h=country[1]
     at(p,h,0,h.d/2+2)
     bay.hosts.update(players,210)
     check(h.actor.book.visible&&!h.actor.sign.visible,'quiet evenings')
     approach(p,h);bay.hosts.update(players,step)
     check(!h.actor.book.visible&&h.actor.sign.visible,'welcome a late visitor')
     at(p,h,0,h.d/2+2)
     bay.hosts.update(players,270)
     const before=h.position.clone()
     for(let i=0;i<80;i++)bay.hosts.update(players,.1)
     check(!h.actor.book.visible&&h.position.distanceTo(before)>.3,'daytime routine')
   },
   visiting(){
     const q=join(null,true),h=country[2]
     approach(p,h);run(4);talk(p,h)
     check(h.preparing&&!h.snacks.visible&&notice.startsWith(h.name),'offer')
     run(300)
     check(h.snacks.visible&&!h.preparing,'laid the table '+h.position)
     eat(p,h,1);eat(q,h,-1)
     talk(p,h);check(notice.startsWith(h.name),'conversation')
     p.spawn();q.spawn();run(2);check(!h.snacks.visible,'clear table')
     approach(p,h);run(2);talk(p,h);check(notice.includes('back'),'remembers visitor')
     leave(q)
   },
   repairs(){
     reset()
     const h=country.find(a=>a.y>5),table=h.table
     const {x,z}=table.g.position
     at(p,h,0,0);run(4);hit(table);run(3)
     const nut=bay.recycle.pool.find(g=>g.visible&&Math.hypot(g.position.x-x,g.position.z-z)<.1)
     check(nut&&nut.position.y>h.y+.5,'scrap above hillside')
     at(p,h,x-h.x,z-h.z);run(2)
     check(bay.recycle.stock>0,'recover hillside scrap')
     at(p,h,x-h.x,z-h.z+1.09);p.turnWith(p,Math.PI-p.face)
     check(interaction(p)?.kind==='repair'&&visit(p)&&table.hp,'visitor can repair the kitchen table '+interaction(p)?.label)
   },
   floors(){
     for(const h of [homes[0],homes.find(a=>a.y===3.6),...flats.slice(0,2)]){
       approach(p,h);run(3);talk(p,h)
       run(202)
       check(h.snacks.visible,'served '+h.name)
       at(p,h,h.place[0],h.place[1]);check(visit(p)&&h.served,'eat at '+h.name)
       hit(h.table);run(3)
       check(!h.snacks.visible&&!h.table.hp,'broken furniture')
       rebuild(true);run(2);check(h.table.hp&&!h.greeting,'repaired')
     }
     const h=flats[1]
     approach(p,h);run(2);const slab=h.slab(h.position.x,h.position.z)
     hit(slab);run(3)
     check(!h.actor.g.visible,'collapsed floor')
     rebuild(true);run(2)
   }
 }
}
`)
