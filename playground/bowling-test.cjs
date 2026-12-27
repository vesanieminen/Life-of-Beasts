require('./browser-scenarios.cjs')(`
 $('playMatch').click();$('localGames').click()
 $('sport').value='bowling';$('sport').onchange()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stepN=n=>{while(n--&&!match.winner)tick()}
 const a=players[0],other=join(null,true)
 const downPin=pin=>pin.b.quaternion.vmult(new C.Vec3(0,1,0)).y<.72
 window.gameScenarios={
   lanes(){
     startMatch()
     const g=match.local,l=g.lanes.get(a),quiet=g.lanes.get(other)
     a.action('KeyT');tick()
     const v=l.b.velocity
     check(l.b.mass>=24&&Math.abs(Math.hypot(v.x,v.z)-14)<.03,'ten times the mass and same launch speed')
     stepN(118)
     const tipped=l.pins.filter(downPin)
     check(tipped.length>=6&&tipped.every(pin=>pin.g.visible&&pin.g.quaternion.equals(new T.Quaternion().copy(pin.b.quaternion))),'visible rotation propagates through rack')
     check(l.b.position.z< -8&&match.points[0]===0,'ball carries through before scoring')
     stepN(110)
     const score=match.points[0]
     check(l.roll===2&&score>=6&&l.pins.filter(pin=>pin.g.visible&&pin.b.world).length===10-score,'clear only fallen pins')
     check(quiet.pins.every(pin=>!downPin(pin)&&Math.abs(pin.x-pin.b.position.x)<.01),'neighbor remains standing')
     a.action('KeyT');stepN(222)
     check(l.roll===1&&l.frame===2&&l.pins.every(pin=>pin.g.visible&&pin.b.world&&!downPin(pin)),'fresh rack after second ball')
     const laneBodies=world.bodies.filter(b=>b.collisionFilterGroup===1024)
     freePlay()
     check(laneBodies.length>=11&&laneBodies.every(b=>!b.world),'clean up bowling and backstop')
   },
   pocket(){
     startMatch();const l=match.local.lanes.get(a)
     // Let the moving arrow cross the pocket to the right of the head pin.
     stepN(111);a.action('KeyT');stepN(225)
     check(match.points[0]===15&&l.frame===2&&l.roll===1,'pocket hit can strike')
     check(l.pins.every(pin=>pin.g.visible&&pin.b.world&&!downPin(pin)),'full rack after strike')
     freePlay()
   },
   gutter(){
     startMatch();const l=match.local.lanes.get(a)
     keys.add('KeyD');stepN(55);keys.clear()
     a.action('KeyT');stepN(230)
     check(l.roll===2&&match.points[0]===0&&l.pins.every(pin=>pin.g.visible&&!downPin(pin)),'a wide miss leaves a stable full rack')
     freePlay();leave(other)
   }
 }
`)
