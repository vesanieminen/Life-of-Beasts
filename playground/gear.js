import * as T from 'three'
import {Body,RaycastResult,Vec3} from 'cannon-es'
import {sound} from './audio.js'

const {clamp}=T.MathUtils,up=new T.Vector3(0,1,0),tau=Math.PI*2
const anchors=new Set(['roof','sign','cloud','canopy','control room','hayloft','islet','silo','demolition rig','windmill','pad'])
const mask={collisionFilterMask:1}
const cream=0xfff7dc,ink=0x203758,gold=0xffce34
const alive=t=>t?.body.world&&t.body.piece?.hp

// Use short, scalloped fabric panels. The two sides of the canopy are
// visible from above and from a second player's camera on the ground.
function canopy(tint){
 const points=[],colors=[],stripes=[]
 function add(i,j){
   const f=j/5,a=tau*i/48,r=1.79*Math.sin(.07+f*1.49)
   const puff=Math.sin(i%4*Math.PI/4)*f
   points.push(r*Math.cos(a),1.02*Math.cos(f*1.54)+.116*puff,r*Math.sin(a))
 }
 for(let i=0;i<48;i++)for(let j=0;j<5;j++){
   if(j!==4&&Math.floor(i/4)%2===0)stripes.push(colors.length/3)
   const dye=new T.Color(j===4?gold:Math.floor(i/4)%2?cream:tint)
   add(i,j);add(i+1,j);add(i,j+1)
   add(i,j+1);add(i+1,j);add(i+1,j+1)
   for(let k=0;k<6;k++)colors.push(dye.r,dye.g,dye.b)
 }
 const geo=new T.BufferGeometry()
 geo.setAttribute('position',new T.Float32BufferAttribute(points,3))
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,3))
 geo.computeVertexNormals()
 geo.userData.recolor=tint=>{
   const attr=geo.attributes.color,dye=new T.Color(tint)
   for(const start of stripes)for(let k=start;k<start+6;k++)attr.setXYZ(k,dye.r,dye.g,dye.b)
   attr.needsUpdate=true
 }
 return new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide}))
}

function rig(scene,player){
 const {slot}=player
 const root=new T.Group(),hook=new T.Group(),chute=new T.Group(),target=new T.Group()
 root.name='Gear P'+(slot+1);root.visible=false;scene.add(root)
 root.add(hook,chute,target)
 let tint=player.color
 function model(parent,geo,color,bright=false){
   const m=new T.Mesh(geo,bright?new T.MeshBasicMaterial({color}):new T.MeshStandardMaterial({color}))
   parent.add(m);return m
 }
 const cylinder=new T.CylinderGeometry(1,1,1,7)
 function line(parent,color,width){
   const m=model(parent,cylinder,color),axis=new T.Vector3()
   return (a,b)=>{
     m.position.lerpVectors(a,b,.5);axis.subVectors(b,a)
     m.scale.set(width,axis.length(),width)
     m.quaternion.setFromUnitVectors(up,axis.normalize())
   }
 }
 const rope=line(hook,gold,.037),tip=new T.Group()
 hook.add(tip)
 const bead=model(tip,new T.SphereGeometry(.129,10,7),tint)
 for(let i=0;i<3;i++){
   const claw=model(tip,new T.TorusGeometry(.144,.032,5,12,Math.PI*1.24),ink)
   claw.rotation.set(0,i*tau/3,.48,'YXZ')
 }
 model(target,new T.TorusGeometry(.383,.08,6,24),ink,true)
 model(target,new T.TorusGeometry(.39,.047,6,24),gold,true).position.z=.065
 const center=model(target,new T.SphereGeometry(.119,10,7),tint,true)
 const sail=canopy(tint),cords=[]
 chute.add(sail)
 for(let i=0;i<12;i++){
   const a=tau*i/12
   cords.push({end:new T.Vector3(1.76*Math.cos(a),.059,1.76*Math.sin(a)),tie:line(chute,ink,.014)})
 }
 // The upper target can be above the frame when looking down. A
 // short dotted sight line still shows which way the hook will fire.
 const guide=new T.Group();root.add(guide)
 const dots=Array.from({length:5},(_,i)=>model(guide,new T.SphereGeometry(.052+i*.006,8,6),i===0?tint:cream,true))
 const point=new T.Vector3(),eye=new T.Vector3()
 function show(p,s){
   if(p.color!==tint){
     tint=p.color
     for(const m of [bead,center,dots[0]])m.material.color.set(tint)
     sail.geometry.userData.recolor(tint)
   }
   const t=s.target
   root.visible=!!(s.active||t)
   hook.visible=s.active==='grapple'
   chute.visible=s.active==='parachute'
   target.visible=guide.visible=!!t&&!s.active
   if(target.visible){
     target.position.copy(t.point);target.position.y+=.36
     target.lookAt(eye.copy(p.pos))
     eye.y+=.49
     for(let i=0;i<dots.length;i++)dots[i].position.lerpVectors(eye,t.point,.18+i*.137)
   }
   if(hook.visible){
     const hand=s.hands[-1]
     tip.position.lerpVectors(hand,t.point,Math.min(1,s.age/s.flight))
     tip.quaternion.setFromUnitVectors(up,point.subVectors(t.point,hand).normalize())
     rope(hand,tip.position)
   }
   if(chute.visible){
     const width=.12+.88*Math.sin(Math.min(1,s.age/.27)*Math.PI/2)
     sail.scale.set(width,.5+width*.5,width)
     sail.position.copy(p.pos);sail.position.y+=2.05+.43*width
     sail.rotation.set(clamp(p.core.velocity.z*.024,-.21,.21),p.face,-clamp(p.core.velocity.x*.024,-.21,.21),'ZXY')
     sail.updateMatrix()
     for(const {end,tie} of cords)tie(s.hands[end.x<0?-1:1],point.copy(end).applyMatrix4(sail.matrix))
   }
 }
 return {root,show}
}

export function makeGear({scene,world,fx,announce}){
 const states=new Map(),hit=new RaycastResult()
 let registry,fixtures
 const from=new Vec3(),to=new Vec3()
 function clear(p){
   if(!p){for(const player of states.keys())clear(player);return}
   const s=states.get(p)
   if(!s)return
   s.active=s.target=null;s.check=0;s.view.root.visible=false
   p.gearHands=null
 }
 function sight(p,end){
   from.copy(p.pos);from.y+=.29
   return world.raycastClosest(from,end,mask,hit)?hit.body:null
 }
 // Look for ledges in the camera's forward cone. Prefer a centered near
 // edge and confirm line of sight against real panels, doors and cargo.
 // Reuse a target briefly between scans, but always check again on fire.
 function select(p,yaw,pitch){
   const candidates=[],x=-Math.sin(yaw),z=-Math.cos(yaw)
   // The harbor's static registry survives damage and is replaced on
   // every mount, so scan its eligible anchors only once per visit.
   if(!fixtures||registry!==world.broadphase.fixed){
     registry=world.broadphase.fixed
     fixtures=[...(registry||world.bodies)].filter(b=>b.type===Body.STATIC&&anchors.has(b.piece?.kind))
   }
   for(const body of fixtures){
     if(!body.world||!body.piece?.hp)continue
     if(body.aabbNeedsUpdate)body.updateAABB()
     const {lowerBound:l,upperBound:u}=body.aabb
     const dy=u.y-p.pos.y
     if(dy<.38||dy>16)continue
     const dx=clamp(p.pos.x,l.x+.09,u.x-.09)-p.pos.x
     const dz=clamp(p.pos.z,l.z+.09,u.z-.09)-p.pos.z
     const d=Math.hypot(dx,dz)
     if(d<1.38||d>26||dy/d>3.1)continue
     const dot=(dx*x+dz*z)/d
     if(dot<.86)continue
     const aimY=body.piece.kind==='roof'?l.y+.27:u.y-.08
     const score=1-dot+.0058*d+.097*Math.abs(Math.atan2(dy,d)-clamp(.89-pitch,.1,.84))
     candidates.push({body,score,point:new Vec3(p.pos.x+dx,aimY,p.pos.z+dz),top:u.y})
   }
   candidates.sort((a,b)=>a.score-b.score)
   for(const t of candidates.slice(0,6)){
     if(sight(p,t.point)!==t.body)continue
     t.point.copy(hit.hitPointWorld)
     return t
   }
   return null
 }
 function start(p,s,kind){
   if(kind==='grapple'){
     if(!s.target)return announce('Aim the camera toward a roof or cloud')
     s.flight=clamp(s.target.point.distanceTo(p.pos)/76,.076,.26)
     s.latched=false
     sound('whip',.42,1.24,p.pan)
   }else{
     to.copy(p.pos);to.y+=3.59
     if(sight(p,to))return announce('Find open sky to deploy')
     fx.burst(p.pos,'wind',1.22);sound('swish',.56,.69,p.pan)
   }
   s.age=s.check=0;s.active=kind
   p.gearHands=kind==='parachute'?
     {[-1]:new T.Vector3(-.55,.56,.14),1:new T.Vector3(.55,.56,.14)}:
     {[-1]:new T.Vector3(-.32,.29,.53),1:new T.Vector3(.32,.01,.28)}
 }
 function pull(p,s,dt){
   const t=s.target,v=p.core.velocity
   if(!alive(t)||s.age>2.7)return clear(p)
   if(s.check<=0){
     const blocker=sight(p,t.point)
     if(blocker&&blocker!==t.body&&hit.hitPointWorld.distanceTo(t.point)>.22)return clear(p)
     s.check=.061
   }
   if(s.age<s.flight)return
   if(!s.latched){
     sound('pop',.3,.82,p.pan);fx.burst(t.point,'hit',.57)
     s.latched=true
   }
   const x=t.point.x-p.pos.x,z=t.point.z-p.pos.z,d=Math.hypot(x,z)
   const rise=t.top+1.57-p.pos.y
   if(d<.73&&rise<.33){
     v.x=x*7/Math.max(.35,d);v.z=z*7/Math.max(.35,d);v.y=2.7
     fx.burst(p.pos,'wind',.68);sound('swish',.25,1.32,p.pan)
     return clear(p)
   }
   // Lift first on steep pulls so the head clears an overhanging eave.
   // Drive the normal body through Cannon, never through an obstacle.
   const speed=clamp((d-(rise>.5?1.13:0))*5.2,0,17)
   const k=1-Math.exp(-22*dt)
   v.x+=(speed*x/Math.max(d,.01)-v.x)*k
   v.z+=(speed*z/Math.max(d,.01)-v.z)*k
   v.y+=(clamp(rise*5,-3,15)-v.y)*k
 }
 function step(p,kind,pressed,grounded,dx,dz,yaw,pitch,dt){
   if((kind!=='grapple'&&kind!=='parachute')||p.disabled||p.captive||p.holder||p.moving||p.haul||
     p.fishing||p.canSpin||p.weapon||p.stagger||p.attack||p.pos.y<-.5)return clear(p)
   if(!states.has(p))states.set(p,{view:rig(scene,p),check:0,hands:{[-1]:new T.Vector3(),1:new T.Vector3()}})
   const s=states.get(p)
   if(s.kind!==kind){clear(p);s.kind=kind}
   if(s.active&&pressed){
     sound('pop',.18,1.3,p.pan);return clear(p)
   }
   s.check-=dt
   if(!s.active&&kind==='grapple'&&(s.check<=0||pressed)){
     s.target=select(p,yaw,pitch);s.check=.16
   }
   if(pressed){
     if(kind==='parachute'&&p.core.velocity.y<1){
       to.copy(p.pos);to.y-=1.09
       if(grounded||sight(p,to))return announce('Jump first to deploy')
     }
     start(p,s,kind)
   }
   if(!s.active)return
   s.age+=dt
   if(s.active==='grapple')return pull(p,s,dt)
   const v=p.core.velocity
   if(grounded&&v.y<1)return clear(p)
   if(s.check<=0){
     to.copy(p.pos);to.y+=3.36
     if(sight(p,to))return clear(p)
     s.check=.1
   }
   // Inflation eases the initial catch. Steering controls drift while
   // gravity still carries the player up to the apex of an existing jump.
   v.y=Math.max(v.y,-2.14-8.5*Math.max(0,1-s.age/.24)**2)
   const speed=8/Math.max(1,Math.hypot(dx,dz)),k=1-Math.exp(-16*dt)
   v.x+=(dx*speed-v.x)*k;v.z+=(dz*speed-v.z)*k
 }
 function pose(){
   for(const [p,s] of states){
     if(s.active)for(const l of p.limbs)if(l.arm)l.hand.getWorldPosition(s.hands[l.side])
     s.view.show(p,s)
   }
 }
 return {step,pose,clear,active:p=>states.get(p)?.active||null,target:p=>states.get(p)?.target||null,
   label(p,kind){return kind==='grapple'?(this.active(p)?'Release':'Hook'):(this.active(p)?'Fold':'Deploy')}}
}
