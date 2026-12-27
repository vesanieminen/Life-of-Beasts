import * as T from 'three'
const tau=2*Math.PI, clamp=T.MathUtils.clamp
const up=new T.Vector3(0,1,0)
function segment(mesh,a,b){
 const axis=b.clone().sub(a)
 mesh.position.lerpVectors(a,b,.5)
 mesh.scale.y=axis.length()*.5+.068
 mesh.quaternion.setFromUnitVectors(up,axis.normalize())
}
export function createGait({scene,hero,spine,chest,neck,head,limbs,group,egg}){
 const rig=group(scene)
 for(const l of limbs){
   if(l.arm){
     l.upper=egg(scene,0xffbc13,0,0,0,.149,.2,.149)
     l.lower=egg(scene,0xffbc13,0,0,0,.13,.2,.13)
     l.hand=egg(scene,0xffbc13,0,0,0,.144)
     l.cuff=group(scene)
     continue
   }
   l.thigh=egg(rig,0x64623c,0,0,0,.151,.22,.155)
   l.calf=egg(rig,0x565637,0,0,0,.137,.2,.14)
   l.boot=group(rig)
 }
 // Capture in torso space. The animated legs live under the walking rig,
 // while the articulated limbs are in world space. Keep the snapshot
 // moving with the collider even if a carrier turns or throws the player.
 const blend=poseBlend(hero,spine,neck,head,limbs,rig)
 let turn=0,lastFace
 function reset(){
   turn=flight=0;lastFace=undefined;blend.clear()
 }
 let weight=0,run=0,land=0,flight=0,airborne=0,time=0,phase=0
 function advance(distance,dt,onFloor,impact,face,rising){
   blend.advance(dt)
   const change=face===undefined||lastFace===undefined?0:face-lastFace
   lastFace=face
   turn+=(clamp(Math.atan2(Math.sin(change),Math.cos(change))/(dt*5),-1,1)-turn)*.16
   const speed=distance/dt
   time+=dt
   if(onFloor&&airborne>.35)land=clamp(-impact/9,0,1)
   land*=Math.exp(-dt*12)
   airborne+=((onFloor?0:1)-airborne)*.23
   flight+=((onFloor||rising?0:1)-flight)*.23
   weight+=(clamp(speed/2.5,0,1)-weight)*.2
   run+=(clamp((speed-3)/4,0,1)-run)*.12
   if(onFloor)phase=(phase+Math.min(.1,distance)/(1.55+.46*weight+.93*run))%1
   return phase*tau
 }
 function pose(pos,rotation,physical,hang,vy,player={},recovery=0,prone=false,seed=false){
   hero.position.copy(pos);hero.quaternion.copy(rotation)
   rig.visible=!physical
   for(const l of limbs){
     l.g.visible=physical
     if(l.arm)for(const m of [l.upper,l.lower,l.cuff,l.hand])m.visible=!physical
     l.g.position.copy(l.b.position);l.g.quaternion.copy(l.b.quaternion)
   }
   spine.rotation.set(0,0,0);neck.rotation.set(0,0,0)
   if(physical){
     head.rotation.set(0,0,0)
     if(player.doll?.live)player.doll.render(rig)
     blend.apply(pos,rotation,true)
     return
   }
   head.position.set(0,.44,0)
   rig.position.copy(pos);rig.quaternion.copy(rotation)
   const air=seed?airborne:flight
   const gait=weight*(1-air),stride=1.55+.46*weight+.93*run
   const stance=.50-.19*run,reach=stride*stance*.5
   const wave=Math.cos(tau*phase),shift=Math.sin(tau*phase)
   const rise=-Math.cos(2*tau*(phase-.09))*(.035+.026*run)*gait
   const dy=rise-.105*land+.008*Math.sin(time*3)*(1-weight)
   hero.translateX(.035*shift*gait);hero.translateY(dy)
   spine.rotation.y=-wave*gait*.19
   hero.rotateZ(-.058*shift*gait)
   spine.rotation.x=gait*(.1+.14*run)+land*.23
   neck.rotation.x=-spine.rotation.x*.52
   // The solver seeds a fall from the underlying locomotion pose. Keep
   // expressive secondary motion out of the new collision bodies.
   const free=!seed&&!recovery&&!hang&&!player.motion&&!player.ride&&!player.car&&!player.attraction&&!player.swim&&!player.climbing&&!player.stumble&&!player.tuck
   const relaxed=free&&!player.holder&&!player.captive&&!player.attack&&!player.weapon&&!player.spent&&!player.gearHands&&!player.moving&&!player.haul&&!player.fishing&&!limbs.some(l=>l.item||l.reach)
   const idle=relaxed?(1-weight)*(1-air)*(1-land):0
   const clock=time+(player.slot||0)*.71
   const breath=idle*Math.sin(2.74*clock),sway=idle*Math.sin(1.63*clock)
   const lean=relaxed?gait*turn:0
   const jump=relaxed?air:0
   const upstroke=jump*clamp(vy*.18,0,1),downstroke=jump*clamp(-vy*.22,0,1)
   if(relaxed){
     hero.translateX(.026*sway+.05*lean)
     hero.translateY(.011*breath)
     spine.rotation.z-=.037*sway+.19*lean
     spine.rotation.x+=.028*breath-.11*upstroke+.17*downstroke
     neck.rotation.z+=.023*sway+.09*lean
     neck.rotation.x-=.034*breath+.082*downstroke
   }
   const footing=player.balance
   const balance=relaxed&&footing?footing.edge:0
   if(balance){
     spine.rotation.z+=.205*footing.side+.059*balance*Math.sin(6*clock)
     spine.rotation.x-=.164*footing.front
     neck.rotation.x+=.239*balance
     neck.rotation.z-=.194*footing.side
   }
   const burden=free&&(player.captive||player.citizen||limbs.some(l=>l.item))
   if(burden){
     spine.rotation.x+=player.gripPart?.297:player.lift?-.151:-.067
     neck.rotation.x+=player.lift?-.144:.181
     spine.rotation.z+=.116*(player.spin||0)/8
   }
   const a=player.attack
   const strike=a?Math.sin(Math.PI*.5*(a.time<=a.contact?a.time/a.contact:(a.duration-a.time)/(a.duration-a.contact))):0
   const kick=a?.kind==='kick'?strike:0
   if(a){
     spine.rotation.y-=strike*(a.side||0)*.64
     spine.rotation.x+=strike*.23-kick*.57
     hero.translateZ(strike*(a.linked?.24:.15))
     if(a.uppercut){
       hero.position.y+=.13*strike-.12*Math.sin(strike*Math.PI)
       spine.rotation.x-=.4*strike
     }
     if(a.linked&&kick)spine.rotation.y+=.5*kick
   }
   if(a?.tackle)spine.rotation.x+=.56*strike
   if(player.flash)spine.rotation.x-=.36*player.flash/.24
   if(player.captive)spine.rotation.x-=player.lift?.18:.04
   const tuck=player.tuck||0
   spine.rotation.x+=tuck*.5;neck.rotation.x+=tuck*.23
   const motion=player.motion,slip=player.stumble||0
   const shape=motion?Math.sin(motion.t*Math.PI):0
   const slide=motion?.type==='slide'?Math.min(1,shape*2):0
   const vault=motion?.type==='vault'?shape:0
   const wall=player.wall,climb=wall?Math.sin(wall.phase):0
   if(wall){
     spine.rotation.y+=.112*climb
     neck.rotation.x-=.274*wall.forward
     neck.rotation.y+=.358*wall.side
   }
   spine.rotation.x+=.59*slip-.98*slide+.31*vault
   spine.rotation.z+=.24*slip
   neck.rotation.x+=.5*slide-.22*slip
   hero.translateY(-.1*slip-.51*slide)
   const brace=Math.sin(Math.PI*recovery)
   const kneel=brace*(1-recovery)
   spine.rotation.x+=.59*kneel
   if(player.dashTime)spine.rotation.x+=.36*Math.min(1,player.dashTime*19)
   spine.rotation.z+=kneel*.25
   spine.rotation.x+=brace*(prone?-.36:.52)
   neck.rotation.x+=brace*(prone?.28:-.24)
   hero.translateY(-.1*brace-.3*kneel)
   chest.updateWorldMatrix(true,false)
   head.rotation.set(-gait*.085-.028*breath,wave*gait*.1+.13*sway+.16*lean,shift*gait*.032+.018*sway)
   for(const l of limbs){
     const s=l.side
     const cycle=(phase+(s<0?.5:0))%1
     const u=clamp((cycle-stance)/(1-stance),0,1)
     // The stance foot travels backwards exactly one unit per unit of body travel.
     const travel=cycle<stance?reach-stride*cycle:reach*(2*u*u*(3-2*u)-1)
     const lift=Math.sin(u*Math.PI)
     if(l.arm){
       const pivot=new T.Vector3(s*.342,.19,0).applyMatrix4(chest.matrixWorld)
       const reaching=l.reach||l.item||hang
       const swing=(travel/reach)*gait*(.68+.26*run)
       const armRotation=chest.getWorldQuaternion(new T.Quaternion()).multiply(new T.Quaternion().setFromEuler(new T.Euler(swing-.1-air*.48,0,s*(.22+air*.78))))
       const wrist=reaching?new T.Vector3(0,-.211,0).applyQuaternion(l.g.quaternion).add(l.g.position):
         new T.Vector3(0,-.49+.08*run,.09*run).applyQuaternion(armRotation).add(pivot)
       if(relaxed){
         const drive=gait*run
         wrist.add(new T.Vector3(s*(.021*breath+.077*land),.105*drive+.12*upstroke-.09*downstroke+.065*land,
           .09*drive-.12*land-s*.14*upstroke).applyQuaternion(hero.quaternion))
       }
       if(balance)wrist.lerp(new T.Vector3(s*.864,.098+s*.131*Math.sin(6*clock),
         .119+.26*footing.front).applyQuaternion(hero.quaternion).add(hero.position),balance)
       if((player.weapon||player.spent)&&s<0&&!reaching&&!player.captive&&!player.holder&&!a)
         wrist.set(s*.34,.13,.48).applyQuaternion(hero.quaternion).add(hero.position)
       if(l.item){
         const grip=new T.Vector3(s*.31,-.06,-.37).applyQuaternion(hero.quaternion).add(l.item.position)
         wrist.copy(grip).sub(pivot).clampLength(0,.95).add(pivot)
       }
       if(tuck)wrist.lerp(new T.Vector3(s*.31,-.08,.46).applyQuaternion(hero.quaternion).add(hero.position),tuck)
       if(brace>0)wrist.lerp(new T.Vector3(s*.43,-.22,prone?.4:-.31).applyQuaternion(hero.quaternion).add(hero.position),brace)
       if(kneel>0)wrist.lerp(new T.Vector3(s*.43,-.58,.23).applyQuaternion(hero.quaternion).add(hero.position),kneel*1.6)
       if(slip||slide||vault)wrist.lerp(new T.Vector3(s*.44,.2*slip-.29*slide-.36*vault,.64*slip-.23*slide+.38*vault).applyQuaternion(hero.quaternion).add(hero.position),Math.min(1,slip+slide+vault))
       if(wall)wrist.set(s*.303+.113*wall.side,.46+s*.303*climb,clamp(wall.depth,.33,.717)).applyQuaternion(hero.quaternion).add(hero.position)
       if(player.attraction){
         const mode=player.attraction.pose
         wrist.set(s*.33,mode==='up'?.77:mode==='ladder'?.38+s*.26*Math.sin(player.attraction.point.y*4):.02,mode==='up'?.06:.49).applyQuaternion(hero.quaternion).add(hero.position)
       }
       if(player.swim)wrist.set(s*.53,.22*Math.sin(player.swim.t*6),.33+.36*Math.cos(player.swim.t*6)).applyQuaternion(hero.quaternion).add(hero.position)
       if(player.gearHands)wrist.copy(player.gearHands[s]).applyQuaternion(hero.quaternion).add(hero.position)
       const target=player.haul?.point||player.moving||player.ride?.wrist||(s>0&&player.fishing)
       if(target){
         wrist.copy(target)
         if(player.haul||player.moving||player.ride)wrist.add(new T.Vector3(.19*s,.07,0).applyQuaternion(hero.quaternion))
         wrist.sub(pivot).clampLength(0,.91).add(pivot)
       }
       if(player.captive&&(player.lift||(s>0?player.left:player.right))){
         const contact=new T.Vector3(s*.34,player.lift?-.26:0,-.19).applyQuaternion(hero.quaternion).add(player.captive.pos)
         if(player.gripPart)contact.copy(player.gripPart.position)
         wrist.copy(contact).sub(pivot).clampLength(0,player.lift?1.69:player.gripPart?.99:.71).add(pivot)
       }
       if(a&&(a.side===s||a.kind==='shove')){
         const extension=new T.Vector3(.26*s,a.uppercut?.69:a.side?.43:.21,a.linked?1.06:.95).applyQuaternion(hero.quaternion).add(hero.position)
         wrist.lerp(extension,strike)
         if(a.uppercut)wrist.y-=.24*Math.sin(strike*Math.PI)
       }
       const axis=wrist.clone().sub(pivot)
       const elbow=pivot.clone().lerp(wrist,.5)
       const pole=new T.Vector3(s*.42,0,-1).applyQuaternion(hero.quaternion)
       const bend=Math.sqrt(Math.max(.0001,.263**2-axis.lengthSq()/4))
       axis.normalize()
       elbow.addScaledVector(pole.addScaledVector(axis,-pole.dot(axis)).normalize(),bend)
       segment(l.upper,pivot,elbow);segment(l.lower,elbow,wrist)
       l.hand.position.copy(wrist)
       l.cuff.position.lerpVectors(elbow,wrist,.65);l.cuff.quaternion.copy(l.lower.quaternion)
       continue
     }
     const hip=new T.Vector3(s*.166+.034*shift*gait,-.207+dy,s*.047*wave*gait)
     const ankle=new T.Vector3(s*.176,-.739+lift*(.17+.115*run)*gait+air*(.136+s*.07+clamp(vy*.01,-.05,.05)),travel*gait+air*s*.15)
     if(relaxed){
       // Lift one knee on takeoff, then extend the feet for touchdown.
       // Only the airborne foot changes during a grounded stride.
       ankle.y+=upstroke*(s>0?.16:.024)-downstroke*.105+lift*gait*run*.052
       ankle.z+=s*.127*upstroke-.13*downstroke*s-lift*gait*run*.085
       hip.x+=.04*lean+.02*sway
     }
     if(player.attraction){
       const mode=player.attraction.pose
       if(!mode)ankle.set(s*.19,-.37,.54)
       if(mode==='ladder')ankle.set(s*.21,-.51+s*.22*Math.sin(player.attraction.point.y*4),.26)
     }
     if(player.swim)ankle.set(s*.17,-.43+s*.15*Math.sin(player.swim.t*6),-.46)
     if(tuck){ankle.y+=tuck*(.4+s*.1);ankle.z+=tuck*.26}
     if(brace>0){ankle.y+=brace*(.18+.07*s);ankle.z+=brace*(prone?-.19:.18)}
     if(kneel>0)ankle.z+=s*.5*kneel
     if(slip)ankle.z+=.21*slip*s
     if(slide){
       hip.y-=.47*slide
       ankle.lerp(new T.Vector3(s*.22,-.74,.61+s*.14),slide)
     }
     if(vault){ankle.y+=vault*.4;ankle.z+=vault*(s*.27+.15)}
     if(balance){
       ankle.x-=footing.side*.081
       ankle.z-=footing.front*.058
     }
     if(burden)ankle.x+=s*.044
     if(wall)ankle.set(s*.19-.074*wall.side,-.48-.2*climb*s,clamp(wall.depth-.137,.214,.386))
     if(s<0&&kick){
       ankle.lerp(new T.Vector3(-.15,a.linked?.37:.04,a.linked?1.02:.86),kick)
       ankle.y+=Math.sin(kick*Math.PI)*.17
     }
     const mid=hip.clone().lerp(ankle,.5)
     const leg=ankle.clone().sub(hip)
     const bend=Math.sqrt(Math.max(.001,.297**2-leg.lengthSq()/4))
     mid.addScaledVector(new T.Vector3(0,leg.z,-leg.y).normalize(),bend)
     segment(l.thigh,hip,mid);segment(l.calf,mid,ankle)
     l.boot.position.copy(ankle)
     l.boot.rotation.set((s<0?-kick*1.1:0)+lift*gait*(.55-.9*u)+air*.24+.21*upstroke-.32*downstroke,0,0)
   }
   if(!seed)blend.apply(pos,rotation,false)
 }
 return {advance,pose,transfer:blend.begin,reset}
}

// Only mesh transforms are blended. The physics handoff still happens on
// one simulation tick, independently of how often the scene is rendered.
function poseBlend(hero,spine,neck,head,limbs,rig){
 const saved=[]
 function add(mesh,local=false,bone=false){
   saved.push({mesh,local,bone,position:new T.Vector3(),rotation:new T.Quaternion(),length:0})
 }
 add(hero);add(spine,true);add(neck,true);add(head,true)
 for(const l of limbs){
   add(l.upper||l.thigh,false,true);add(l.lower||l.calf,false,true)
   add(l.hand||l.boot)
   if(l.arm)add(l.cuff)
 }
 const torso=new T.Quaternion(),inverse=new T.Quaternion(),point=new T.Vector3(),orientation=new T.Quaternion()
 const local=(joint,physical)=>joint.local||joint.mesh.parent===rig&&!physical
 let duration=0,elapsed=0
 function begin(pos,q,physical){
   elapsed=0;duration=physical?.22:.105
   inverse.copy(q).invert()
   for(const joint of saved){
     const {mesh,position,rotation}=joint
     position.copy(mesh.position);rotation.copy(mesh.quaternion)
     joint.length=mesh.scale.y
     if(!local(joint,physical)){
       position.sub(pos).applyQuaternion(inverse)
       rotation.premultiply(inverse)
     }
     // The procedural capsules point down their +Y axis. The ragdoll
     // joints use -Y. Align those symmetric surfaces before interpolation.
     if(joint.bone)rotation.multiply(flip)
   }
 }
 function apply(pos,q,physical){
   if(elapsed>=duration)return
   torso.copy(q)
   const t=elapsed/duration,amount=1-t*t*(3-2*t)
   for(const joint of saved){
     const {mesh,position,rotation,length}=joint
     point.copy(position);orientation.copy(rotation)
     if(!local(joint,physical)){
       point.applyQuaternion(torso).add(pos)
       orientation.premultiply(torso)
     }
     mesh.position.lerp(point,amount)
     if(mesh===head)mesh.position.setLength(.44)
     mesh.quaternion.slerp(orientation,amount)
     if(joint.bone)mesh.scale.y+=(length-mesh.scale.y)*amount
   }
 }
 const flip=new T.Quaternion(1,0,0,0)
 return {begin,apply,advance(dt){elapsed+=dt},clear(){duration=0}}
}
