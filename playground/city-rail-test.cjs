require('./browser-scenarios.cjs')(`
{
 $('explore').click()
 const {rail,site}=bay,{stops,trains}=rail
 const run=n=>{while(n-->0)tick()},check=(ok,m)=>{if(!ok)throw Error(m)}
 const [college,market,south,west]=stops,p=players[0]
 function approach(p,s,x=0,z=2.65){p.spawn({x:s.x+x,z:s.z+z,h:s.h,yaw:0})}
 window.gameScenarios={
   access(){
     check(rail.length>850&&rail.track.length>220,'city ring')
     check(rail.track.every(q=>q.supports?.every(b=>b?.kind==='rail pier')),'pier supports')
     for(const [i,s] of stops.entries()){
       const platform=s.platform.bodies[0],half=platform.shapes[0].halfExtents
       const coach=trains[i].coach.b.position
       const gap=Math.max(Math.abs(coach.x-platform.position.x)-half.x,Math.abs(coach.z-platform.position.z)-half.z)
       check(Math.abs(gap-1.625)<.001,s.name+' platform should stop at the edge of the rail deck')
       approach(p,s);run(12)
       check(interaction(p)?.label.startsWith('Board City Line'),s.name+' '+p.pos+' '+interaction(p)?.label)
     }
   },
   passengers(){
     join(null,true);join(2);join(3)
     check(players.length===4,'crew')
     for(const [j,q] of players.entries()){
       approach(q,college,(j%2?1:-1)*.84,1.67+Math.floor(j/2)*1.3)
       check(visit(q)&&q.attraction?.mode==='rail','board '+j+' '+q.pos+' '+interaction(q)?.label)
     }
     run(15)
     const t=trains[0]
     check(t.seats.every(q=>q.player&&q.player.pos.y>16),'all four riding')
     rail.update(players,8);run(2)
     check(t.coach.b.velocity.length()>9&&p.pos.x>college.x+20,'forward motion')
     for(const q of players)check(visit(q)&&q.attraction.exit,'request exit')
     rail.update(players,12);run(22)
     for(const q of players)check(!q.attraction&&q.core.collisionFilterMask&&Math.abs(q.pos.y-market.h-.87)<.2&&Math.abs(q.pos.x-market.x)<1.8,'exit at street '+q.pos)
   },
   persistence(){
     const span=rail.track[3]
     span.hp=span.max-1
     bay.history.write()
     span.hp=span.max
     bay.history.read()
     check(span.hp===span.max-1,'persistent span damage')
     span.hp=span.max;bay.history.write()
   },
   interruption(){
     rail.reset();rail.update(players,6)
     approach(p,west);run(2)
     check(visit(p)&&interaction(p)?.label.startsWith('Cancel'),'request train')
     approach(p,market);run(2);rail.update(players,14);run(2)
     check(!p.attraction,'cancel by walking away')
     check(visit(p)&&p.attraction,'reboard')
     const span=rail.track[20]
     span.hp=0;run(3)
     check(!p.attraction&&p.core.collisionFilterMask&&p.pos.y<6,'evacuate')
     span.hp=span.max;rail.reset();run(2)
     check(trains.every(t=>t.here),'reset')
   }
 }
}
`)
