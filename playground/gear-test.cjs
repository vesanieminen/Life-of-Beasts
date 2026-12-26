require('./browser-scenarios.cjs')(`
 $('explore').click()
 const advance=n=>{while(n--)tick()}
 const check=(v,m)=>{if(!v)throw Error(m)}
 const a=players[0]
 const ready=(p,x,z,h=0,yaw=0)=>{
   keys.clear()
   p.spawn({x,z,h,yaw})
   advance(h?2:24)
 }
 const use=p=>{p.action('KeyT');tick();p.pose();gear.pose()}
 const rig=p=>scene.getObjectByName('Gear P'+(p.slot+1))
 window.gameScenarios={
   grapple(){
     reset()
     a.tool='grapple';ready(a,9,20)
     const t=gear.target(a)
     check(t&&t.body.piece.kind==='sign','Bay Threads roof lock '+t?.body.piece.kind)
     use(a)
     check(gear.active(a)==='grapple'&&a.gearHands&&rig(a).visible,'hook launch')
     advance(29)
     check(a.pos.y>1.3,'lift '+a.pos)
     use(a)
     check(!gear.active(a)&&!a.gearHands&&!rig(a).visible,'manual release')
     ready(a,9,20);use(a)
     advance(155)
     check(!gear.active(a)&&a.pos.y>4.75&&a.pos.z<11.7,'land on roof '+a.pos)
   },
   ledges(){
     reset()
     a.tool='grapple';ready(a,-18,21)
     check(gear.target(a)?.body.piece.kind==='roof','cottage overhang')
     use(a);advance(155)
     check(!gear.active(a)&&a.pos.y>5.7&&a.pos.z<11.9,'cottage roof '+a.pos)
     ready(a,22,17,0,Math.PI)
     check(gear.target(a)?.body.piece.kind==='cloud','cloud ahead')
     use(a);advance(245)
     check(!gear.active(a)&&a.pos.y>2&&a.pos.z>33,'cloud travel '+a.pos)
   },
   obstruction(){
     reset()
     const wall=body(0,9,4,16,14,8,.35)
     try{
       a.tool='grapple';ready(a,9,20)
       use(a)
       check(!gear.active(a)&&!gear.target(a),'no target through cover')
       world.removeBody(wall);use(a)
       check(gear.active(a),'clear shot')
       world.addBody(wall);advance(9)
       check(!gear.active(a)&&a.pos.z>16,'new cover cancels the hook')
     }finally{if(wall.world)world.removeBody(wall)}
   },
   damage(){
     reset()
     a.tool='grapple';ready(a,9,20)
     use(a)
     const t=gear.target(a),b=t.body
     wreck.hit(b,b.piece.max,b.position);wreck.flush(activeProps,players,bay.broken)
     tick()
     check(!b.world&&!gear.active(a)&&!a.gearHands,'release broken anchor')
     ready(a,22,17,20,Math.PI)
     use(a)
     check(!gear.active(a),'miss unobstructed sky')
   },
   parachute(){
     reset()
     a.tool='parachute';ready(a,0,16)
     use(a)
     check(!gear.active(a),'cannot deploy on ground')
     ready(a,0,16,12)
     use(a)
     check(gear.active(a)==='parachute'&&rig(a).visible,'open canopy')
     keys.add('KeyD');advance(90);keys.clear()
     check(a.pos.x>4&&a.pos.y>9&&a.core.velocity.y> -3,'slow controlled drift '+a.pos)
     use(a);advance(30)
     check(!gear.active(a)&&a.core.velocity.y< -6,'fold to fall')
     use(a);advance(420)
     check(!a.limp&&!gear.active(a)&&!a.gearHands&&a.pos.y<1.1,'safe landing '+a.pos)
   },
   multiplayer(){
     reset()
     const b=join(null,true)
     a.tool='grapple';b.tool='parachute'
     ready(a,9,20);ready(b,0,18,14)
     use(a);use(b)
     check(gear.active(a)==='grapple'&&gear.active(b)==='parachute','independent gear')
     leave(b)
     check(!gear.active(b)&&gear.active(a)&&!rig(b).visible,'detach clears only one')
     a.spawn()
     check(!gear.active(a)&&!rig(a).visible,'respawn clears gear')
     freePlay()
     check(!rig(a).visible&&!rig(b).visible,'pier cleanup')
     freePlay(-1)
   }
 }
`)
