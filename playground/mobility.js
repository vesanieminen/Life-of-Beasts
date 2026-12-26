import {Vec3,RaycastResult,Body} from 'cannon-es'
import {sound} from './audio.js'

const transport=new Set(['armored truck','traffic','bus','ferry','police','getaway','motorist','engine','medic'])
const handhold=b=>b?.collisionFilterMask&&(b.vehicle||transport.has(b.piece?.kind))

// Motion still goes through the player's physical body. The low profile
// only applies during a dodge and standing back up requires headroom.
export function mobility(p,world,dt,noHeadroom){
 const {core,pos}=p,v=core.velocity
 const hit=new RaycastResult(),mask={collisionFilterMask:1}
 let leap=null,retreat=0,dodging=false,held=false,cooldown=0,stumble=0,oldSpeed=0
 function profile(low){
   core.shapeOffsets[2].y=low?.01:.81
   core.aabbNeedsUpdate=true
 }
 function reset(){
   p.motion=p.ride=leap=null
   p.climbing=p.stumble=stumble=cooldown=oldSpeed=0
   held=dodging=false;profile(false)
 }
 function begin(type,duration,angle){
   const low=type!=='vault'
   p.motion={type,duration,angle,t:0,x:Math.sin(angle),z:Math.cos(angle),low}
   if(low)profile(true)
   cooldown=duration+.26
   sound('swish',.38,low?.87:1.24,p.pan)
 }
 function tumble(key,grounded,dx,dz){
   const edge=key&&!held
   held=!!key
   if(!held)dodging=false
   cooldown=Math.max(0,cooldown-dt)
   stumble=Math.max(0,stumble-dt)
   p.stumble=Math.sin(stumble*Math.PI/.31)
   const m=p.motion
   if(m){
     m.t+=dt/m.duration
     if(m.t>=1||p.holder||p.limp||p.stagger){
       p.motion=null
       if(m.low){
         profile(false)
         if(!p.limp&&noHeadroom())p.fall(.18)
       }
     }
     return false
   }
   if(!key||p.attack||dodging)return false
   if(edge&&grounded&&!p.disabled&&!p.captive&&!p.holder&&!p.canSpin&&!p.stagger&&!p.moving&&Math.hypot(dx,dz)>.28){
     dodging=true
     if(!cooldown)begin(p.running?'slide':'roll',p.running?.59:.46,Math.atan2(dx,dz))
     return false
   }
   return !cooldown
 }
 function cast(x,z,y,d){
   const a=new Vec3(pos.x,pos.y+y,pos.z)
   return world.raycastClosest(a,new Vec3(a.x+d*x,a.y,a.z+d*z),mask,hit)?hit.body:null
 }
 function vault(x,z){
   if(!p.running||p.attack||p.disabled||p.captive||p.holder||p.canSpin||p.stagger||p.moving||cooldown)return false
   const low=cast(x,z,-.48,1.52)
   if(!low||low.vehicle||low.loadedBy||cast(x,z,.58,1.75)||noHeadroom())return false
   begin('vault',.45,Math.atan2(x,z))
   v.y=7.6
   return true
 }
 // A grip stores a point in the moving object's local frame. Predict its
 // velocity, then correct drift gently. Never teleport a player through
 // cover or transfer their whole weight to a small vehicle.
 function hold(left,right,jump,moving,grounded){
   const old=p.climbing
   p.climbing=retreat=0
   if((!left&&!right)||p.limp||p.holder||p.captive||p.canSpin||p.stagger||p.motion||p.moving||p.attack||p.hang||p.grabWait){
     p.ride=null;return false
   }
   const x=Math.sin(p.face),z=Math.cos(p.face)
   if(!p.ride&&cooldown<=0&&!p.blockGrip){
     let b=cast(x,z,-.04,1.22)||cast(x,z,-.54,1.01)
     // Sweep the hands a little wider for a passing vehicle. Never search
     // around a wall or steal an existing crate grab.
     if(!b&&!p.limbs.some(l=>l.item)){
       for(const angle of [p.face-.58,p.face+.58]){
         const side=cast(Math.sin(angle),Math.cos(angle),-.23,1.36)
         if(handhold(side)&&side.velocity.lengthSquared()>.49){b=side;break}
       }
     }
     if(handhold(b)&&!p.limbs.some(l=>l.item)){
       const touch=hit.hitPointWorld,local=b.pointToLocalFrame(pos)
       const grip=b.pointToLocalFrame(touch),delta=local.vsub(grip)
       if(delta.length()>.81)grip.addScaledVector(.81/delta.length(),delta,local)
       p.ride={b,local,grip,wrist:touch.clone(),offset:b.vectorToWorldFrame(local)}
       sound('pop',.24,.82,p.pan)
     }else if(left&&right&&moving){
       const wall=b||cast(x,z,-.78,.91)
       if(wall?.type===Body.STATIC&&!wall.piece?.floor&&hit.distance<1.09&&Math.abs(hit.hitNormalWorld.y)<.22){
         p.climbing=old+dt
         // Reach around a projecting eave before pulling up. Without the
         // outward step the head would remain pinned under the roof.
         for(const y of [1.46,1.14,.81,.41]){
           const lip=cast(x,z,y,1.09)
           if(lip?.piece?.kind==='roof'&&hit.distance<.53){
             retreat=Math.max(retreat,Math.min(3.2,(.54-hit.distance)*19))
           }
         }
         return true
       }
       if(old>.14){
         v.y=Math.max(v.y,5.6);v.x=x*4.8;v.z=z*4.8
       }
     }
   }
   if(!grounded&&!p.ride&&!moving&&cooldown<=0&&!p.blockGrip&&v.y<1&&!jump){
     const top=pos.clone();top.y+=1.76
     if(world.raycastClosest(pos,top,mask,hit)&&hit.distance>1.17&&hit.body.type!==Body.DYNAMIC&&hit.hitNormalWorld.y<-.8){
       const b=hit.body,touch=hit.hitPointWorld
       p.ride={b,local:b.pointToLocalFrame(pos),grip:b.pointToLocalFrame(touch),wrist:touch.clone(),overhead:true}
     }
   }
   if(!p.ride)return false
   const {b,local,grip,wrist}=p.ride
   b.pointToWorldFrame(grip,wrist)
   const blocked=!p.ride.overhead&&world.raycastClosest(pos,wrist,mask,hit)&&hit.body!==b
   if(!b.world||!b.collisionFilterMask||blocked||b.pointToWorldFrame(local).distanceTo(pos)>1.86||jump){
     if(jump){
       v.y=p.ride.overhead?-1.5:9.6
       if(!p.ride.overhead){
         leap=b.velocity.clone()
         const outward=pos.vsub(wrist)
         outward.y=0;outward.normalize()
         leap.addScaledVector(2.67,outward,leap)
       }
     }
     p.ride=null;cooldown=.26
     return true
   }
   if(!p.ride.overhead)p.ride.facing=Math.atan2(wrist.x-pos.x,wrist.z-pos.z)
   return true
 }
 function drive(){
   const m=p.motion
   if(m){
     const pace=m.type==='vault'?6.65:m.type==='slide'?10.6-6.1*m.t:8.6-3.1*m.t
     v.x=m.x*pace;v.z=m.z*pace
   }else if(p.ride){
     const {b,local,offset}=p.ride
     const correction=b.pointToWorldFrame(local).vsub(pos)
     correction.scale(Math.min(14,8/Math.max(.001,correction.length())),correction)
     b.velocity.vadd(correction,v);v.y+=.21
     // The vehicle controller sets its heading directly, so angularVelocity
     // alone misses turns. Follow the rotating handhold as well as the axle.
     if(offset){
       const next=b.vectorToWorldFrame(local),spin=next.vsub(offset)
       v.addScaledVector(Math.min(1/dt,5.6/Math.max(.001,spin.length())),spin,v)
       offset.copy(next)
     }
   }else if(p.climbing){
     const push=retreat?-retreat:1.75
     v.y=4.26;v.x=Math.sin(p.face)*push;v.z=Math.cos(p.face)*push
   }
   if(leap){v.x=leap.x;v.z=leap.z;leap=null}
   oldSpeed=Math.hypot(v.x,v.z)
 }
 function land(grounded,fall,jumped){
   if(!grounded||p.disabled||p.holder||p.stagger||p.climbing||stumble)return
   if((!jumped&&fall< -7.3&&fall>=-9.2)||oldSpeed>6.25&&Math.hypot(v.x,v.z)<oldSpeed*.32){
     stumble=.31;sound('step',.31,.81,p.pan)
   }
 }
 reset()
 return {reset,tumble,vault,hold,drive,land}
}
