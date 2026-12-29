// Fixed-step local fights on Breakaway Bay before its first panel sinks.
// Exercise the ordinary grip / throw controls and the complete ragdoll rig.
require('./browser-scenarios.cjs')(`
 $('playMatch').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const run=n=>{while(n-->0)tick()}
 for(const [id,value] of Object.entries({rules:'smash',level:3,cpu:0,gear:'off',danger:'off',teams:0}))$(id).value=value
 function begin(preset='standard'){
   keys.clear()
   $('preset').value=preset
   startMatch()
   check(match.preset===preset&&!match.local,'preset selection')
 }
 begin()
 const [a,b]=players
 const lip=Math.max(...arenas.tiles.map(t=>t.g.position.z+t.d/2))
 function launch(z=0,spin=0){
   a.spawn({x:0,z,h:0,yaw:0})
   b.spawn({x:0,z:z-1.23,h:0,yaw:Math.PI})
   run(27);keys.add('KeyQ');keys.add('KeyE');run(55)
   if(spin)keys.add(spin>0?'KeyZ':'KeyX')
   run(59)
   check(a.captive===b&&b.pos.y>2.42,'overhead lift')
   a.action('KeyT');tick();keys.clear()
   check(!a.captive&&!b.holder&&b.limp,'ragdoll release')
   return Math.hypot(b.core.velocity.x,b.core.velocity.z)
 }
 function fall(){
   a.spawn({x:0,z:0,h:0})
   b.spawn({x:lip+.64,z:0,h:0})
   keys.add('KeyL')
   run(34)
   check(b.hang&&!b.out&&b.hint.includes('Pull up'),'catch exposed side '+b.pos)
 }
 window.gameScenarios={
   throws(){
     begin()
     const plain=launch()
     run(208)
     check(!b.out&&!b.limp&&b.pos.y>.76&&-b.pos.z<lip-.85,'ordinary throw stays on deck '+b.pos)
     for(const spin of [1,-1]){
       begin()
       check(launch(0,spin)>plain*2.35,'reward sustained spin in either direction')
       run(75)
       check(Math.hypot(b.pos.x,b.pos.z)>lip,'spin clears center')
     }
     begin();launch(-lip+3.1)
     keys.add('KeyJ');run(120)
     check(b.out&&match.points[a.slot]===1,'strong edge throw beyond grip reach')
     begin('mayhem')
     const boosted=launch()
     run(200)
     check(boosted>plain*1.5&&b.out,'Mayhem center ring-out')
     freePlay()
     const pier=launch(5)
     check(plain<pier&&pier<boosted&&Math.abs(pier-6.6)<.08,'pier keeps its original throw speed '+pier)
   },
   thrownRecovery(){
     begin();launch(-lip+4.6)
     keys.add('KeyJ')
     for(let i=0;i<140&&!b.hang;i++)tick()
     check(b.hang&&!b.doll.live&&!b.limp,'catch lip while tumbling '+b.pos)
     run(15)
     b.action('Space');tick();keys.clear()
     check(b.hang?.pull&&b.pos.y<.6,'climb starts under its own momentum')
     run(100)
     check(!b.out&&!b.hang&&b.pos.z> -lip+.5&&b.pos.y>.76,'recovered onto deck '+b.pos)
   },
   gripLimit(){
     begin('mayhem');fall()
     run(180)
     check(!b.hang&&b.out,'held grip expires without regrabbing')
     begin();fall()
     keys.clear();run(2);keys.add('KeyL');run(50)
     check(!b.hang&&b.out,'release drops, one catch per fall')
   },
   support(){
     begin('mayhem');fall()
     const deck=b.hang.b
     wreck.hit(deck,deck.piece.max,deck.position)
     wreck.flush([],players);tick()
     check(!deck.world&&!b.hang,'broken deck releases grip')
     begin()
     const middle=arenas.tiles.find(t=>t.g.position.x===0&&t.g.position.z===0)
     b.spawn({x:middle.w/2+.63,z:0,h:-1.1})
     check(!battleLedge(b,arenas.tiles),'flush panel seam is not an edge')
     const wall=body(0,lip+.28,.5,0,.2,3,2)
     b.spawn({x:lip+.85,z:0,h:-1.1})
     check(!battleLedge(b,arenas.tiles),'blocked lip cannot be grabbed through a wall')
     world.removeBody(wall)
     check(battleLedge(b,arenas.tiles),'clear lip is reachable')
   }
 }
`)
