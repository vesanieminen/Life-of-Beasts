require('./browser-scenarios.cjs')(`
 $('playPier').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const run=n=>{while(n-->0)tick()}
 const a=players[0],eyes=a.scene.getObjectsByProperty('name','dot')
 const pose=()=>{a.pose();return a.limbs[0].hand.position.clone()}
 function stand(x,z){
   keys.clear()
   reset()
   a.spawn({x,z,yaw:0,h:0});run(30)
 }
 window.gameScenarios={
   climb(){
     stand(0,4.2)
     const wall=body(0,0,3,3.2,6,6,.22)
     keys.add('KeyW');keys.add('KeyQ');keys.add('KeyE');run(41)
     const h=a.pos.y
     pose()
     check(a.climbing&&a.expression==='strained'&&h>2.42&&eyes[0].position.y>.045,'climb '+[a.pos,a.expression])
     keys.delete('KeyW');run(17)
     const at=pose(),start=a.pos.clone()
     run(23)
     check(a.climbing&&a.pos.distanceTo(start)<.074&&pose().distanceTo(at)<.084,'pause '+[start,a.pos])
     keys.add('KeyD');run(27);keys.delete('KeyD')
     check(a.climbing&&a.pos.x>.75&&Math.abs(a.pos.y-h)<.15,'shimmy '+a.pos)
     keys.add('KeyS');run(19);keys.delete('KeyS')
     check(a.climbing&&a.pos.y<h-.54,'descend')
     const z=a.pos.z
     a.action('Space');run(7)
     check(!a.climbing&&!a.wall&&a.core.velocity.y>5&&a.pos.z>z+.26,'wall leap '+a.core.velocity)
     stand(0,4.2);keys.add('KeyW');keys.add('KeyQ');keys.add('KeyE');run(31)
     check(a.wall?.body===wall,'repeat')
     world.removeBody(wall);run(4)
     check(!a.wall&&!a.climbing&&a.core.velocity.y<4,'broken surface detaches')
   },
   footing(){
     stand(0,5)
     const relaxed=pose().distanceTo(a.pos)
     check(!a.balance.edge&&a.expression==='relaxed','stable stance')
     run(272);pose()
     check(eyes.every(e=>e.scale.x===e.scale.y&&e.scale.x<.012),'blink '+eyes[0].scale.x)
     run(25);pose()
     check(eyes.every(e=>e.scale.x===.055),'round dots')
     stand(9.8,4.13);run(24)
     const arm=pose()
     check(a.balance.edge>.92&&a.expression==='uneasy'&&arm.distanceTo(a.pos)>relaxed+.19,'edge balance '+[a.pos,arm.distanceTo(a.pos),a.expression,relaxed,a.balance.edge])
     stand(2,5);pose()
     check(a.balance.edge===0&&a.expression==='relaxed','flush panel seam')
   },
   cargo(){
     stand(0,5)
     const load=props[0].b,other=props[1].b
     a.place(load,.52,.47,4.14);a.place(other,-.52,.47,4.14)
     keys.add('KeyE');keys.add('KeyQ');run(2);pose()
     const items=a.limbs.filter(l=>l.item)
     check(items.length===2&&items[0].item===items[1].item&&a.expression==='strained','both hands same load')
     const chosen=items[0].item
     keys.delete('KeyE');run(3)
     check(a.limbs.some(l=>l.item===chosen)&&!(chosen.collisionFilterMask&a.core.collisionFilterGroup),'keep grip')
     keys.clear();run(2)
     check(chosen.collisionFilterMask&a.core.collisionFilterGroup,'release mask')
   },
   exposed(){
     stand(0,7)
     const b=join(null,true)
     b.spawn({x:0,z:4,h:0,yaw:Math.PI});run(26)
     b.fall(3);run(64)
     const q=[b.doll.skull,...b.limbs.filter(l=>!l.arm).map(l=>l.end)]
       .sort((l,r)=>r.position.distanceTo(b.pos)-l.position.distanceTo(b.pos))[0]
     const dir=q.position.vsub(b.pos);dir.y=0;dir.normalize()
     const yaw=Math.atan2(dir.x,dir.z)
     a.spawn({x:b.pos.x+dir.x*1.86,z:b.pos.z+dir.z*1.86,h:0,yaw})
     run(12)
     check(a.pos.distanceTo(b.pos)>1.72&&a.pos.distanceTo(q.position)<1.57,'extended limb in reach '+[a.pos,b.pos,q.position])
     const wall=body(0,b.pos.x+dir.x*1.31,1,b.pos.z+dir.z*1.31,3,2,.07)
     wall.quaternion.setFromAxisAngle(V(0,1,0),yaw)
     keys.add(q===b.doll.skull?'KeyQ':'KeyE');run(2)
     check(!a.captive,'even exposed grips respect cover')
     world.removeBody(wall);run(2)
     check(a.captive===b&&a.gripPart,'prone grip '+[a.pos,b.pos,q.position,a.hint])
     keys.clear();leave(b);reset()
   }
 }
`)
