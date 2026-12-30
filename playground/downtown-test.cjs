require('./browser-scenarios.cjs')(`
 $('explore').click()
 const cityCore=bay.downtown,p=players[0]
 const run=n=>{while(n--)tick()}
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stand=(x,z,h=0,yaw=0)=>{keys.clear();p.spawn({x,z,h,yaw});run(30)}
 window.gameScenarios={
   tower(){
     const l=cityCore.towers[0]
     stand(52,-58)
     keys.add('KeyW');run(177);keys.clear()
     check(p.pos.z< -65.8,'lobby access '+p.pos)
     stand(l.x,l.z)
     check(visit(p),'lift prompt '+p.pos)
     run(72)
     check(p.pos.y>3&&p.pos.y<5.7,'moving platform '+p.pos)
     run(106)
     check(l.level===1&&Math.abs(p.pos.y-5.73)<.19,'first floor '+p.pos)
     check(visit(p),'next stop')
     run(164)
     check(l.level===2&&Math.abs(p.pos.y-10.55)<.2,'riding to floor 2 '+p.pos)
     stand(l.x-.45,l.z,9.6)
     check(visit(p),'go down')
     run(168);check(Math.abs(p.pos.y-5.75)<.2,'riding down '+p.pos)
     stand(l.x,l.z+2.25)
     check(visit(p),'call from lobby')
     run(170);check(l.level===0,'call from upper levels')
   },
   tunnels(){
     const [a,b,c]=cityCore.hatches
     stand(a.x,a.z)
     check(visit(p),'first hatch');run(90)
     p.view()
     check(p.pos.y< -5&&!p.swim&&camera.position.y< -1.6,'dry walk below street '+p.pos)
     keys.add('KeyW');run(165);keys.clear()
     check(p.pos.x>60,'walk tunnel '+p.pos)
     stand(44.8,-72,-6.5)
     const before=p.profile.coins
     check(visit(p)&&p.profile.coins===before+25&&!cityCore.interaction(p),'hidden reward')
     for(const h of [b,c]){
       stand(h.x,h.z,-6.5)
       check(visit(p),'climb out')
       run(48);check(Math.abs(p.pos.y-.9)<.1,'street level '+p.pos)
       check(Math.hypot(p.pos.x-h.x,p.pos.z-h.z)<1.55,'lost hatch access')
       if(h===c)check(p.pos.z> -86.5,'climbed into rail spur')
     }
   },
   rebuildDowntown(){
     const l=cityCore.towers[1]
     stand(l.x,l.z);check(visit(p),'second tower')
     run(183);check(l.level===1,'second tower stops')
     wreck.hit(l.b,l.part.max,l.b.position);wreck.flush(activeProps,players,bay.broken)
     check(!l.part.hp&&!l.b.world,'breakable lift')
     rebuild(true);check(l.part.hp&&l.b.world&&l.level===0,'reset')
   }
 }
`)
