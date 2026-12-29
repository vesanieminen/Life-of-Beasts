import * as C from 'cannon-es'
import * as T from 'three'
import {sound} from './audio.js'
import {clearReach,unlink} from './combat.js'

const gold=0xffcb29,white=0xfff5dc,red=0xff3f38,ink=0x203759
const toys=[
 {name:'Pop pistol',color:gold,ammo:1,speed:40,range:32,push:14,up:6,damage:4,tone:'pop'},
 {name:'Bubble blower',color:0x24e6e9,ammo:6,speed:18,range:16,push:5,up:4,damage:1,tone:'bounce'},
 {name:'Sky rocket',color:red,ammo:1,speed:14,range:22,push:13,up:8,damage:6,tone:'whip'},
 {name:'Boxing glove',color:0xfa5499,ammo:3,speed:24,range:5,push:9,up:10,damage:3,tone:'swish'},
 {name:'Mallet',color:0xa872ff,ammo:3,range:2.6,push:11,up:5,damage:4,tone:'thump'},
 {name:'Skip disc',color:0x9de929,ammo:4,speed:22,range:29,push:9,up:5,damage:2,tone:'swish'},
 {name:'Foam fan',color:0xff7c18,ammo:3,speed:21,range:9,push:8,up:5,damage:1,tone:'pop'},
 {name:'Plunger',color:0xee3762,ammo:3,speed:19,range:13,push:-9,up:4,damage:2,tone:'bounce'}
]
const [pistol,bubbles,rocket,glove,mallet,disc,fan,plunger]=toys
const ladder=[bubbles,disc,rocket,pistol]
const free=p=>!p.moving&&!p.fishing&&!p.disabled&&!p.holder&&!p.captive&&!p.limbs.some(l=>l.item)&&!p.attack
const allied=(p,q)=>p.team&&p.team===q.team

export function createWeapons({scene,world,group,box,cyl,egg,fx,wreck,party}){
 const root=group(scene),rack=[],models=[],shots=[],hands=[]
 let time=0,freePlay=false
 function model(toy){
   const g=new T.Group(),c=toy.color
   const barrel=(color,z,r,len)=>{cyl(g,color,0,.18,z,r,len).rotation.x=Math.PI/2}
   function tip(z){
     const muzzle=new T.Object3D()
     muzzle.name='muzzle';muzzle.position.set(0,.18,z);g.add(muzzle)
   }
   if(toy===mallet){
     cyl(g,gold,0,.18,0,.068,.88)
     cyl(g,ink,0,-.17,0,.086,.07)
     barrel(c,0,.24,.63);barrel(gold,0,.25,.13)
     for(const s of [-1,1])barrel(white,s*.31,.26,.1)
     for(const m of g.children.slice(2))m.position.y+=.36
   }else{
     box(g,ink,0,0,0,.16,.41,.19,.04).rotation.x=-.19
     if(toy===pistol){
       box(g,c,0,.2,.11,.21,.23,.54,.055)
       box(g,red,0,.34,.29,.066,.094,.084)
       barrel(white,.13,.16,.18);barrel(red,.44,.126,.17);barrel(ink,.53,.076,.02);tip(.53+.01)
     }else if(toy===bubbles){
       barrel(c,.12,.17,.55);barrel(gold,.41,.21,.095);barrel(ink,.47,.14,.04);tip(.47+.02)
       egg(g,0x5577ef,0,.37,0,.17);egg(g,white,.07,.45,.095,.047)
     }else if(toy===rocket){
       barrel(ink,.09,.2,.87)
       for(const z of [-.32,.42])barrel(gold,z,.234,.09)
       egg(g,c,0,.18,.48,.18,.18,.32);tip(.48+.32)
     }else if(toy===disc){
       box(g,white,0,.18,.18,.54,.24,.68,.085)
       for(const y of [.1,.26])box(g,c,0,y,.27,.54,.073,.68,.032)
       cyl(g,ink,0,.18,.43,.222,.073)
       cyl(g,c,0,.34,.2,.19,.09);tip(.66)
     }else if(toy===fan){
       barrel(white,0,.2,.44)
       box(g,c,0,.18,.27,.68,.28,.25,.07)
       for(let i=-2;i<=2;i++){
         const m=cyl(g,ink,i*.136,.18,.46,.066,.32)
         m.rotation.set(Math.PI/2,i*.14,0,'YXZ')
       }
       tip(.62)
     }else if(toy===plunger){
       barrel(c,.03,.19,.44);barrel(white,.3,.085,.38)
       const cup=cyl(g,c,0,.18,.53,.26,.23,.094)
       cup.rotation.x=Math.PI/2
       barrel(ink,.65,.267,.059);tip(.68)
     }else{
       barrel(gold,.13,.15,.4)
       for(let i=0;i<4;i++)barrel(ink,i*.085,.16,.042)
       barrel(white,.34,.19,.12);egg(g,red,0,.18,.55,.245,.24,.25);egg(g,c,.18,.125,.48,.11);tip(.55+.25)
     }
   }
   return g
 }
 // Keep five active pads. Remix the models without allocating new hands.
 for(const toy of toys){
   const pad=group(root),item=model(toy)
   cyl(pad,ink,0,.051,0,.59,.1)
   cyl(pad,toy.color,0,.114,0,.56,.052)
   cyl(pad,white,0,.15,0,.38,.034)
   pad.add(item);item.scale.setScalar(1.35)
   models.push({toy,pad,item})
 }
 for(let i=0;i<4;i++)hands.push(models.map(({item})=>{
   const g=item.clone();g.scale.setScalar(1);root.add(g);return g
 }))
 function reset(tiles,players,fixed,gear='classic',preset){
   time=0;freePlay=!!fixed
   for(const s of shots)s.mesh.visible=false
   for(const row of hands)for(const g of row)g.visible=false
   for(const r of models){r.pad.visible=false;r.spot=null;r.wait=0}
   rack.length=0
   if(gear==='off')return
   // Filter before slicing or shuffling so Classic still has five pads.
   const choices=preset==='standard'?models.filter(r=>r.toy!==mallet):models.slice()
   if(gear==='shuffle')for(let i=choices.length-1;i>0;i--){
     const j=Math.floor(Math.random()*(i+1))
     ;[choices[i],choices[j]]=[choices[j],choices[i]]
   }
   rack.push(...(gear==='mix'?choices.slice(-5):choices.slice(0,5)))
   const spots=fixed||[]
   if(!fixed){
     const ray=new C.RaycastResult()
     // Prefer panel centers. Smaller arenas may need spare positions
     // around the edges when all four corners are occupied at spawn.
     for(const [u,v] of [[0,0],[1,1],[-1,-1],[1,-1],[-1,1]]){
      if(u&&spots.length>=rack.length)break
      for(const {g,w,d} of tiles){
       const dx=u*(w/2-.8),dz=v*(d/2-.8),y=g.position.y
       const x=g.position.x+dx,z=g.position.z+dz
       if(Math.min(w,d)<1.6||y<-.1||players.some(p=>Math.hypot(p.pos.x-x,p.pos.z-z)<1.7))continue
       if(world.raycastClosest(new C.Vec3(x,y+.045,z),new C.Vec3(x,y+2,z),{collisionFilterMask:1},ray))continue
       if(spots.some(s=>Math.hypot(x-s.x,z-s.z)<2.4))continue
       spots.push({x,y,z,deck:g,dx,dz})
      }
     }
   }
   for(const r of rack){
     if(!spots.length)break
     const [s]=spots.splice(tiles.length?Math.floor(Math.random()*spots.length):0,1)
     r.spot=s;r.pad.position.copy(s);r.pad.visible=true
   }
 }
 function hitPlayer(p,q,toy,dir,scale=1){
   if(!p.out){
     party.steal(p,q);p.hitMark=.17
     // One splash or ricochet cannot skip the next rung. Teammates
     // also need the next weapon once either partner levels up.
     if(party.current?.mode==='quickdraw'||party.current?.mode==='ladder'&&toy===ladder[party.level(p)])party.tag(p)
   }
   unlink(q);q.releaseProps()
   q.flash=.22;q.stagger=.21
   q.doll.launch(dir.x*toy.push*scale,toy.up*scale,dir.z*toy.push*scale,5)
   if(toy!==bubbles)q.fall(.58)
   fx.burst(q.pos,'hit',scale)
 }
 function hitObject(p,b,toy,dir,at){
   wreck.hit(b,toy.damage,at,p.pan)
   if(b.mass){
     b.wakeUp()
     b.velocity.set(dir.x*toy.push,toy.up,dir.z*toy.push)
   }
 }
 // In free play the burst can tear up a street or bring down several fixtures.
 // Raycast to each nearby surface before committing any damage. A door still
 // protects the contents of the room on the tick that it breaks.
 function blastScenery(center,direct,pan){
   const touched=new Set([direct]),target=new C.Vec3(),result=new C.RaycastResult()
   const bounds=new C.AABB(),{x,y,z}=center,radius=3.6
   bounds.lowerBound.set(x-radius,y-radius,z-radius)
   bounds.upperBound.set(x+radius,y+radius,z+radius)
   for(const b of world.broadphase.aabbQuery(world,bounds)){
     if(!b.piece||touched.has(b.piece))continue
     const {lowerBound:l,upperBound:u}=b.aabb
     for(const axis of ['x','y','z'])target[axis]=Math.min(u[axis],Math.max(l[axis],center[axis]))
     if(target.distanceSquared(center)>radius**2)continue
     target.lerp(b.position,.04,target)
     if(!world.raycastClosest(center,target,{collisionFilterMask:1},result)||result.body!==b||result.distance>radius)continue
     touched.add(b.piece)
     wreck.hit(b,result.distance<1.6?6:result.distance<2.6?3:1,result.hitPointWorld,pan)
   }
 }
 function blast(s,players,center,primary,direct){
   wreck.scatter(center,s.owner.pan,direct&&ray.hitNormalWorld)
   if(freePlay)blastScenery(center,direct,s.owner.pan)
   fx.burst(center,'score',2);fx.burst(center,'wind',4)
   sound('boom',.81,1,s.owner.pan)
   for(const q of players){
     if(q.attraction||q.swim||q.car||q.out||q===s.owner||q===primary||allied(s.owner,q))continue
     const d=q.pos.vsub(center),distance=d.length()
     if(distance>3.6||!clearReach(q,center))continue
     hitPlayer(s.owner,q,rocket,d.unit(),1-distance*.14)
   }
 }
 // Pose and launch share the same wrist transform, including airborne turns.
 function held(p,toy){
   const g=hands[p.slot][toys.indexOf(toy)]
   if(p.firstPerson&&toy!==mallet){
     const {eye,yaw,pitch}=p.sight(),s=p.aiming,k=p.cooldown
     g.rotation.set(pitch-k*.21,yaw+Math.PI,0,'YXZ')
     g.scale.setScalar(.71)
     g.position.set(s?0:-.246,s?-.314:-.382,(s?.51:.44)-k*.112)
       .applyQuaternion(g.quaternion).add(eye)
     return g
   }
   g.scale.setScalar(1)
   p.limbs.find(l=>l.arm&&l.side<0).hand.getWorldPosition(g.position)
   const swing=toy===mallet?Math.sin(p.cooldown*Math.PI*2)*1.23:-p.cooldown*.6
   g.rotation.set(swing,p.face,0,'YXZ')
   return g
 }
 function fire(p,players){
   const {toy}=p.weapon
   // A render can lag several simulation steps behind the trigger.
   let origin,breech
   if(toy!==mallet){
     p.pose()
     const g=held(p,toy),muzzle=g.getObjectByName('muzzle')
     origin=new C.Vec3().copy(muzzle.getWorldPosition(new T.Vector3()))
     breech=new C.Vec3().copy(g.localToWorld(new T.Vector3(0,muzzle.position.y,0)))
   }
   p.cooldown=toy===bubbles?.23:.5
   if(--p.weapon.ammo===0){
     if(party.current?.shooting)p.weapon.ammo=toy.ammo
     else {p.spent=toy;p.weapon=null}
   }
   sound(toy.tone,.42,toy===pistol?1.42:.89,p.pan)
   const sight=p.firstPerson&&toy!==mallet?p.sight():null
   const dir=sight?.direction||new C.Vec3(Math.sin(p.face),0,Math.cos(p.face))
   if(toy===mallet){
     // A wide swing can hit several rivals, but never through cover.
     for(const q of players){
       const d=q.pos.vsub(p.pos)
       if(q.attraction||q.swim||q.car||q.out||q.guard>0||q===p||allied(p,q)||d.length()>toy.range||d.dot(dir)<.16*d.length()||!clearReach(p,q.pos))continue
       hitPlayer(p,q,toy,d.unit())
     }
     const ray=new C.RaycastResult(),end=p.pos.vadd(dir.scale(1.45))
     if(!world.raycastClosest(p.pos,end,{collisionFilterMask:1},ray)){
       end.y-=1.55
       world.raycastClosest(p.pos,end,{collisionFilterMask:1},ray)
     }
     if(ray.hasHit)hitObject(p,ray.body,toy,dir,ray.hitPointWorld)
     fx.burst(ray.hasHit?ray.hitPointWorld:end,'land',2.5)
     return
   }
   // Converge on the selected rival or the surface in the center of the
   // sight line. The projectile itself travels only along the barrel's path.
   let best=toy.range,target,mask=~p.core.collisionFilterGroup
   for(const q of players)if(allied(p,q))mask&=~q.core.collisionFilterGroup
   if(sight){
     const end=sight.eye.vadd(dir.scale(best))
     target=world.raycastClosest(sight.eye,end,{collisionFilterMask:mask},ray)?ray.hitPointWorld.clone():end
   }else for(const q of players){
     if(q===p||q.out||q.attraction||q.swim||q.car||allied(p,q))continue
     const d=q.pos.vsub(p.pos),dist=d.length()
     if(dist>=best||d.dot(dir)<.963*dist||!clearReach(p,q.pos))continue
     best=dist;target=q.pos
   }
   // If the rival is already alongside the muzzle, resolve their near
   // surface on this tick instead of sending a shot backwards.
   const close=target&&target.vsub(origin).dot(dir)<.22?target.clone():null
   if(!target&&world.raycastClosest(p.pos,p.pos.vadd(dir.scale(best)),{collisionFilterMask:1},ray))
     target=ray.hitPointWorld
   const delta=target?.vsub(origin)
   const aim=!close&&delta&&delta.dot(dir)>.05?delta.unit():dir
   const touched=toy===fan?new Set():null
   for(const angle of toy===fan?[0,-.17,.17,-.34,.34]:[0]){
     const c=Math.cos(angle),s=Math.sin(angle)
     const path=new C.Vec3(aim.x*c+aim.z*s,aim.y,aim.z*c-aim.x*s)
     launch(p,toy,path,origin,breech,close,mask,touched)
   }
 }
 function launch(p,toy,aim,origin,breech,close,mask,touched){
   let shot=shots.find(s=>!s.mesh.visible&&s.toy===toy)
   if(!shot){
     const mesh=group(root),r=toy===pistol||toy===fan?.1:toy===glove?.26:.19
     if(toy===disc){
       cyl(mesh,ink,0,0,0,.31,.095);cyl(mesh,toy.color,0,.04,0,.26,.074)
     }else if(toy===plunger){
       cyl(mesh,toy.color,0,0,0,.24,.2,.1).rotation.x=Math.PI/2
       cyl(mesh,white,0,0,-.23,.049,.35).rotation.x=Math.PI/2
     }else{
       egg(mesh,toy===glove?red:toy.color,0,0,0,r,r,toy===rocket?.36:r)
       egg(mesh,white,r*.4,r*.55,r*.57,r*.235)
       if(toy!==bubbles)egg(mesh,gold,0,0,-r*1.6,r*.67,r*.67,r*1.8)
     }
     shots.push(shot={mesh,toy})
   }
   Object.assign(shot,{owner:p,dir:aim,pos:origin.clone(),breech,close,mask,touched,bounces:0,remaining:toy.range})
   shot.mesh.visible=true;shot.mesh.position.copy(origin)
   shot.mesh.quaternion.setFromUnitVectors(new T.Vector3(0,0,1),new T.Vector3().copy(aim))
 }
 const ray=new C.RaycastResult()
 function tick(dt,players){
   time+=dt
   for(const r of rack){
     if(!r.spot)continue
     const {pad,item,spot,toy}=r
     if(spot.deck){
       pad.position.copy(spot.deck.position)
       pad.position.x+=spot.dx;pad.position.z+=spot.dz
     }
     r.wait=Math.max(0,r.wait-dt)
     pad.visible=!r.wait&&(!spot.support||spot.support.hp>0)&&(!spot.deck||spot.deck.visible&&pad.position.y>-.2)
     if(!pad.visible)continue
     item.rotation.y=time*2;item.position.y=.78+.09*Math.sin(time*4)
     const {x,y,z}=pad.position
     const p=players.find(p=>!p.weapon&&free(p)&&Math.hypot(x-p.pos.x,z-p.pos.z)<.87&&
       Math.abs(p.pos.y-y-.9)<.84&&clearReach(p,new C.Vec3(x,y+.66,z)))
     if(!p)continue
     p.weapon={toy,ammo:toy.ammo};r.wait=9;pad.visible=false
     fx.burst(p.pos,'score',.74);sound('bell',.15,1.52,p.pan)
   }
   for(const p of players){
     p.hitMark=Math.max(0,(p.hitMark||0)-dt)
     if(party.current?.shooting){
       const toy=party.current.mode==='quickdraw'?pistol:ladder[Math.min(3,party.level(p))]
       if(p.weapon?.toy!==toy&&(!p.cooldown||p.weapon))p.weapon={toy,ammo:toy.ammo}
     }
     p.cooldown=Math.max(0,p.cooldown-dt)
     if(p.cooldown<.39)p.spent=null
     if(p.fire&&p.weapon&&free(p)&&!p.stagger&&!p.cooldown)fire(p,players)
     p.fire=false
   }
   for(const s of shots){
     if(!s.mesh.visible)continue
     const {owner,dir,toy,pos}=s
     const travel=Math.min(s.remaining,dt*toy.speed),end=pos.vadd(dir.scale(travel))
     s.remaining-=travel
     const mask={collisionFilterMask:s.mask}
     // Check the arm and the barrel once. An overlapping wall or a rival
     // at point-blank range must intercept even a single-use weapon.
     const blocked=s.breech&&(world.raycastClosest(owner.pos,s.breech,mask,ray)||
       world.raycastClosest(s.breech,pos,mask,ray)||
       s.close&&world.raycastClosest(owner.pos,s.close,mask,ray))
     if(s.breech&&!blocked)fx.burst(pos,'hit',.38)
     s.breech=null
     const hit=blocked||travel>0&&world.raycastClosest(pos,end,mask,ray)
     if(!hit&&s.remaining>0){pos.copy(end);s.mesh.position.copy(end);continue}
     s.mesh.visible=false
     const at=hit?ray.hitPointWorld:end
     const q=hit&&players.find(p=>p.core.collisionFilterGroup===ray.body.collisionFilterGroup)
     const target=q||ray.body?.piece||ray.body
     if(hit&&s.touched?.has(target))continue
     if(hit)s.touched?.add(target)
     if(q)hitPlayer(owner,q,toy,dir)
     else if(hit){
       hitObject(owner,ray.body,toy,dir,at)
       if(toy===disc&&!blocked&&!ray.body.mass&&s.bounces<2&&s.remaining>.1){
         const n=ray.hitNormalWorld
         dir.vsub(n.scale(2*dir.dot(n)),dir)
         pos.copy(at.vadd(dir.scale(.045)))
         s.mesh.position.copy(pos);s.mesh.visible=true;s.bounces++
       }
     }
     if(toy===rocket)blast(s,players,at.vsub((blocked?ray.rayToWorld.vsub(ray.rayFromWorld).unit():dir).scale(.045)),q,hit&&ray.body.piece)
     else{
       fx.burst(at,toy===bubbles?'wind':'hit',.85)
       sound(toy===bubbles?'pop':'hit',.47,toy===glove?.74:1.26,owner.pan)
     }
   }
 }
 function pose(players){
   for(const row of hands)for(const g of row)g.visible=false
   for(const p of players){
     const toy=p.weapon?.toy||p.spent
     if(!p.out&&toy&&free(p))held(p,toy).visible=true
   }
 }
 return {reset,tick,pose,rack,shots,hands}
}
