require('./browser-scenarios.cjs')(`
{
 $('explore').click()
 const run=n=>{while(n-->0)tick()},check=(ok,m)=>{if(!ok)throw Error(m)}
 const {swings,roundabouts}=bay.playgrounds,p=players[0]
 const ride=(player,s)=>{
   const {x,z}=s.point
   player.spawn({x,z,h:bay.site.height(x,z)})
   check(visit(player)&&player.attraction===s,'board '+s.mode+' '+player.pos+' '+interaction(player)?.label)
 }
 const steer=(code,n)=>{keys.add(code);run(n);keys.clear()}
 window.gameScenarios={
   swings(){
     const q=join(null,true)
     check(swings.length===6,'two per playground')
     for(let i=0;i<6;i+=2){
       const a=swings[i],b=swings[i+1],mask=p.core.collisionFilterMask
       ride(p,a);ride(q,b)
       steer('KeyW',72)
       check(a.angle<-.35&&b.angle===0,'pump separately '+a.angle)
       steer('KeyS',65)
       check(a.speed>1&&p.pos.distanceTo(a.point)<.1,'wind up '+a.speed)
       check(visit(p)&&p.core.velocity.z>2&&p.core.velocity.y>2&&p.core.collisionFilterMask===mask,'launch '+p.core.velocity)
       wreck.hit(b.part.bodies[0],b.part.max,b.part.g.position);run(4)
       check(!b.part.hp&&!q.attraction&&!bay.west.riders.size,'eject on damage')
     }
     leave(q);rebuild(true);run(3)
     check(swings.every(s=>s.part.hp),'repair')
   },
   loops(){
     for(const [code,dir] of [['KeyW',-1],['KeyS',1]]){
       reset();run(2)
       const s=swings[0]
       ride(p,s)
       let loops=0,inverted=false
       keys.add(code)
       for(let i=0;i<500;i++){
         const prev=s.angle
         tick()
         if(dir*(prev-s.angle)>5)loops++
         if(Math.cos(s.angle)<-.96&&p.core.quaternion.vmult(new C.Vec3(0,1,0)).y<-.9)inverted=true
         check(p.attraction===s&&p.pos.distanceTo(s.point)<.17,'attached through loop')
       }
       keys.clear()
       check(loops>=2&&inverted,'full loops '+code+' '+loops)
       const out=s.out()
       check(visit(p)&&Math.abs(p.core.velocity.z-out.z)<.01,'launch on tangent')
       check(p.core.quaternion.vmult(new C.Vec3(0,1,0)).y>.99,'reset rotation')
     }
   },
   roundabouts(){
     check(roundabouts.length===3,'three spinners')
     const guests=[join(null,true),join(2),join(3)]
     for(const r of roundabouts){
       r.seats.forEach((s,i)=>ride(players[i],s))
       steer('KeyD',90)
       check(r.speed>1&&r.seats.every(s=>s.point.distanceTo(s.player.pos)<.11),'shared spin '+r.speed)
       for(const q of players)check(visit(q)&&!q.attraction&&q.core.velocity.length()>6,'leave spinner')
     }
     guests.forEach(leave)
     reset();run(2)
     check(!bay.west.riders.size&&roundabouts.every(r=>!r.speed),'reset')
   }
 }
}
`)
