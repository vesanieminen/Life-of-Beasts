import * as T from 'three'
const tau=2*Math.PI, clamp=T.MathUtils.clamp
const up=new T.Vector3(0,1,0)
function segment(mesh,a,b){
 const axis=b.clone().sub(a)
 mesh.position.lerpVectors(a,b,.5)
 mesh.scale.y=axis.length()*.5+.068
 mesh.quaternion.setFromUnitVectors(up,axis.normalize())
}
export function createGait({scene,hero,head,limbs,group,egg,cyl,box}){
 const rig=group(scene)
 for(const l of limbs){
   if(l.arm)continue
   l.thigh=egg(rig,0x64623c,0,0,0,.151,.22,.155)
   l.calf=egg(rig,0x565637,0,0,0,.137,.2,.14)
   l.boot=group(rig)
   cyl(l.boot,0xb29b73,0,.112,0,.151,.082)
   box(l.boot,0xec3933,0,0,.045,.29,.221,.436,.098)
   box(l.boot,0xfff6df,0,-.085,.045,.296,.092,.45,.045)
   egg(l.boot,0xfff6df,0,-.006,.176,.144,.084,.109)
 }
 let weight=0,run=0,land=0,air=0,time=0,phase=0
 function advance(distance,dt,onFloor,impact){
   const speed=distance/dt
   time+=dt
   if(onFloor&&air>.35)land=clamp(-impact/9,0,1)
   land*=Math.exp(-dt*12)
   air+=((onFloor?0:1)-air)*.23
   weight+=(clamp(speed/2.5,0,1)-weight)*.2
   run+=(clamp((speed-3)/4,0,1)-run)*.12
   if(onFloor)phase=(phase+Math.min(.1,distance)/(1.55+.46*weight+.93*run))%1
   return phase*tau
 }
 function pose(pos,rotation,physical,hang,vy){
   hero.position.copy(pos);hero.quaternion.copy(rotation)
   rig.visible=!physical
   for(const l of limbs){
     l.g.visible=physical||l.arm
     l.g.position.copy(l.b.position);l.g.quaternion.copy(l.b.quaternion)
   }
   if(physical){head.rotation.set(0,0,0);return}
   rig.position.copy(pos);rig.quaternion.copy(rotation)
   const gait=weight*(1-air),stride=1.55+.46*weight+.93*run
   const stance=.50-.19*run,reach=stride*stance*.5
   const wave=Math.cos(tau*phase),shift=Math.sin(tau*phase)
   const rise=-Math.cos(2*tau*(phase-.09))*(.035+.026*run)*gait
   const dy=rise-.105*land+.008*Math.sin(time*3)*(1-weight)
   hero.translateX(.035*shift*gait);hero.translateY(dy)
   hero.rotateY(-wave*gait*.15)
   hero.rotateZ(-.058*shift*gait)
   hero.rotateX(gait*(.1+.14*run)+land*.23)
   head.rotation.set(-gait*.085,wave*gait*.1,shift*gait*.032)
   for(const l of limbs){
     const s=l.side
     const cycle=(phase+(s<0?.5:0))%1
     const u=clamp((cycle-stance)/(1-stance),0,1)
     // The stance foot travels backwards exactly one unit per unit of body travel.
     const travel=cycle<stance?reach-stride*cycle:reach*(2*u*u*(3-2*u)-1)
     const lift=Math.sin(u*Math.PI)
     if(l.arm){
       if(l.reach||l.item||hang)continue
       const pivot=new T.Vector3(s*.342,.19,0).applyQuaternion(hero.quaternion).add(hero.position)
       const swing=(travel/reach)*gait*(.68+.26*run)
       l.g.quaternion.copy(hero.quaternion).multiply(new T.Quaternion().setFromEuler(new T.Euler(swing-.1-air*.48,0,s*(.22+air*.78))))
       l.g.position.copy(pivot).add(new T.Vector3(0,-.277,0).applyQuaternion(l.g.quaternion))
       continue
     }
     const hip=new T.Vector3(s*.166+.034*shift*gait,-.207+dy,s*.047*wave*gait)
     const ankle=new T.Vector3(s*.176,-.739+lift*(.17+.115*run)*gait+air*(.136+s*.07+clamp(vy*.01,-.05,.05)),travel*gait+air*s*.15)
     const mid=hip.clone().lerp(ankle,.5)
     const leg=ankle.clone().sub(hip)
     const bend=Math.sqrt(Math.max(.001,.297**2-leg.lengthSq()/4))
     mid.addScaledVector(new T.Vector3(0,leg.z,-leg.y).normalize(),bend)
     segment(l.thigh,hip,mid);segment(l.calf,mid,ankle)
     l.boot.position.copy(ankle)
     l.boot.rotation.x=lift*gait*(.55-.9*u)+air*.24
   }
 }
 return {advance,pose}
}
