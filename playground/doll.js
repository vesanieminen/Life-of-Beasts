import * as C from 'cannon-es'
import * as T from 'three'
const v=(x=0,y=0,z=0)=>new C.Vec3(x,y,z)
// The torso remains authoritative. Its standing head and foot colliders are
// replaced by articulated bodies only while limp.
export function makeDoll(world,core,limbs,head,hero,material){
 const parts=[],links=[],hinges=[]
 function part(parent,anchor,offset,r,m,angle,twist){
   const b=new C.Body({mass:m,shape:new C.Sphere(r),material,
     collisionFilterGroup:core.collisionFilterGroup,collisionFilterMask:core.collisionFilterMask,
     angularDamping:.88,linearDamping:.12})
   const axis=v(0,1,0)
   const link=new C.ConeTwistConstraint(parent,b,{pivotA:anchor,pivotB:offset,axisA:axis,axisB:axis,angle,twistAngle:twist,maxForce:520,collideConnected:false})
   parts.push({b,parent,anchor,offset});links.push(link)
   return b
 }
 const skull=part(core,v(0,.31),v(0,-.44),.465,1.3,.52,.65)
 const hips=part(core,v(0,-.14),v(0,.07),.19,1,.46,.36)
 for(const l of limbs){
   const len=l.arm?.125:.133
   l.a=part(l.arm?core:hips,l.arm?l.pivot:v(l.side*.173,0),v(0,len),.123,.43,l.arm?1.55:1.04,.6)
   l.c=part(l.a,v(0,-len),v(0,len),.115,.34,1.4,.16)
   // Single-axis elbows and knees. Opposite bend directions share the same limit code.
   links.pop()
   const axis=v(l.arm?-1:1)
   const hinge=new C.HingeConstraint(l.a,l.c,{pivotA:v(0,-len),pivotB:v(0,len),axisA:axis,axisB:axis,maxForce:520,collideConnected:false})
   links.push(hinge);hinges.push({hinge,l,axis})
   l.end=part(l.c,v(0,-len),v(),.135,.24,.46,.35)
 }
 // Seed each joint with the current animation direction. Keeping the parent
 // twist avoids introducing a 180-degree roll at the elbow or knee.
 const bones=new Map()
 for(const l of limbs){
   bones.set(l.a,l.upper||l.thigh)
   bones.set(l.c,l.lower||l.calf)
 }
 function align(b,parent){
   b.quaternion.copy(parent.quaternion)
   if(b===skull){b.quaternion.copy(head.getWorldQuaternion(new T.Quaternion()));return}
   const mesh=bones.get(b)
   if(!mesh)return
   const dir=new T.Vector3(0,1,0).applyQuaternion(mesh.getWorldQuaternion(new T.Quaternion()))
   const down=new T.Vector3(0,-1,0).applyQuaternion(parent.quaternion)
   const turn=new T.Quaternion().setFromUnitVectors(down,dir)
   const cap=parent===core?1.12:1
   const limited=new T.Quaternion().slerp(turn,Math.min(1,cap/Math.max(.001,2*Math.acos(turn.w))))
   b.quaternion.copy(limited.multiply(new T.Quaternion().copy(parent.quaternion)))
 }
 let live=false
 function set(on){
   if(on===live)return
   live=on
   for(const i of [0,2])core.shapes[i].collisionFilterMask=on?0:-1
   for(const l of limbs)l.b.collisionFilterMask=on?0:core.collisionFilterMask
   if(on){
     for(const {b,parent,anchor,offset} of parts){
       align(b,parent)
       parent.pointToWorldFrame(anchor,b.position)
       b.position.vsub(b.quaternion.vmult(offset),b.position)
       core.getVelocityAtWorldPoint(b.position,b.velocity);b.angularVelocity.copy(core.angularVelocity)
       b.aabbNeedsUpdate=true;world.addBody(b)
     }
     links.forEach(j=>world.addConstraint(j))
   }else{
     links.forEach(j=>world.removeConstraint(j))
     parts.forEach(({b})=>world.removeBody(b))
     head.position.set(0,.44,0);head.rotation.set(0,0,0)
   }
 }
 function render(rig){
   rig.visible=true;rig.position.set(0,0,0);rig.quaternion.identity()
   // Keep the skull anchored to the neck even under constraint strain.
   const relative=hero.quaternion.clone().invert().multiply(new T.Quaternion().copy(skull.quaternion))
   const angle=relative.angleTo(new T.Quaternion())
   if(angle>.74)relative.slerp(new T.Quaternion(),1-.74/angle)
   head.position.set(0,.44,0).applyQuaternion(relative)
   head.quaternion.copy(relative)
   for(const l of limbs){
     l.g.visible=false
     for(const [mesh,b] of [[l.upper||l.thigh,l.a],[l.lower||l.calf,l.c],[l.hand||l.boot,l.end]]){
       mesh.visible=true;mesh.position.copy(b.position);mesh.quaternion.copy(b.quaternion)
       if(b!==l.end)mesh.scale.y=.205
     }
     if(!l.arm){
       const shin=new T.Quaternion().copy(l.c.quaternion)
       l.boot.quaternion.copy(shin).rotateTowards(new T.Quaternion().copy(l.end.quaternion),.19)
     }
     if(l.arm){l.cuff.visible=true;l.cuff.position.copy(l.c.position).lerp(l.end.position,.5);l.cuff.quaternion.copy(l.c.quaternion)}
   }
 }
 function limit(){
   if(!live)return
   for(const {hinge,l,axis} of hinges){
     const relative=l.a.quaternion.inverse().mult(l.c.quaternion)
     const raw=2*Math.atan2(relative.x*axis.x,relative.w)
     const angle=Math.atan2(Math.sin(raw),Math.cos(raw))
     const error=Math.max(0,Math.min(2.3,angle))-angle
     if(Math.abs(error)<.01){hinge.disableMotor();continue}
     hinge.enableMotor();hinge.setMotorMaxForce(9)
     hinge.setMotorSpeed(-Math.max(-6,Math.min(6,error*18)))
   }
 }
 // The lift drive must not push its own carrier up through the held
 // character's head or limbs. Other players and the world still collide.
 function carriedBy(carriers){
   let mask=~core.collisionFilterGroup
   for(const p of carriers)mask&=~p.core.collisionFilterGroup
   core.collisionFilterMask=mask
   for(const l of limbs)l.b.collisionFilterMask=live?0:mask
   for(const {b} of parts)b.collisionFilterMask=mask
 }
 function turn(origin,angle){
   const yaw=new C.Quaternion().setFromAxisAngle(v(0,1,0),angle)
   for(const b of [core,...limbs.map(l=>l.b),...(live?parts.map(p=>p.b):[])]){
     const delta=b.position.vsub(origin)
     yaw.vmult(delta).vadd(origin,b.position)
     b.quaternion.copy(yaw.mult(b.quaternion))
     b.angularVelocity.copy(yaw.vmult(b.angularVelocity))
     b.velocity.copy(yaw.vmult(b.velocity))
     b.aabbNeedsUpdate=true
   }
 }
 // Apply the same lateral drive across the articulated body. Pulling on
 // the torso alone stretches the joints when the head is under cover.
 function crawl(x,z){
   function steer(body){
     body.velocity.x+=(x-body.velocity.x)*.18
     body.velocity.z+=(z-body.velocity.z)*.18
   }
   steer(core)
   for(const {b} of parts)steer(b)
 }
 function launch(x,y,z,spin){
   for(const body of [core,...limbs.map(l=>l.b),...(live?parts.map(p=>p.b):[])]){
     body.velocity.set(x,y,z)
     body.angularVelocity.y+=spin*.32
   }
 }
 return {set,render,limit,carriedBy,turn,crawl,launch,head,skull,get live(){return live},touches:b=>live&&parts.some(p=>p.b===b)}
}
