import * as T from 'three'
import {sound} from './audio.js'

// Only the current swimmer's viewport sees the submerged scenery.
export function lagoon({root,site,group,box,egg}){
 const depths=group(root),fish=[],fog=new T.Fog(0x108294,3,26)
 depths.visible=false
 // A downward-facing surface keeps the sky out of the diver's camera.
 const underside=new T.Mesh(new T.PlaneGeometry(300,300),new T.MeshBasicMaterial({color:0x42c8d1}))
 underside.rotation.x=Math.PI/2;underside.position.y=-1
 depths.add(underside)
 box(depths,0xd3c58f,0,-6.79,0,254,1,206)
 const reefs=[[-47,14],[38,39],[12,-58]]
 for(const [x,z] of reefs){
   const wreck=group(depths,x+2,-5.75,z-3)
   wreck.rotation.z=-.22
   box(wreck,0x985032,0,0,0,4,.65,1.8)
   for(let i=0;i<6;i++)for(const d of [-1,1])box(wreck,0xe29b59,-1.8+i*.72,.54,d*.87,.57,1.14,.18)
   box(wreck,0x743c30,0,1.5,0,.2,3,.2)
   box(wreck,0xffc346,.78,2.52,0,1.44,.6,.1)
   for(let i=0;i<18;i++){
     const a=i*2.39,r=3+i%7
     const coral=group(depths,x+Math.sin(a)*r,-6.18,z+Math.cos(a)*r)
     egg(coral,i%2?0x3e939a:0x317987,0,0,0,.8,.58,.76)
     for(const s of [-1,0,1])egg(coral,[0xfe767e,0xffb620,0xa958be][i%3],s*.34,.57,0,.16,1.13-.36*Math.abs(s),.16).rotation.z=-s*.49
   }
   for(let j=0;j<6;j++){
     const g=group(depths)
     egg(g,j%2?0xffbe29:0x36d8cf,0,0,0,.32,.17,.1)
     box(g,0xff743a,-.34,0,0,.18,.18,.09).rotation.z=.76
     egg(g,0x10385e,.19,.04,0,.04,.04,.11)
     fish.push({g,x,z,j})
   }
 }
 function pose(t){
   for(const {g,x,z,j} of fish){
     const a=t*.54+j*.44,r=3+j%3
     g.position.set(x+Math.sin(a)*r,-3.6+Math.sin(t+j),z+Math.cos(a)*r)
     g.rotation.y=a+Math.sin(t*7+j)*.12
   }
 }
 function draw(scene,camera,renderer,surface){
   const oldFog=scene.fog,oldSky=scene.background
   surface.visible=false;depths.visible=true
   scene.fog=fog;scene.background=fog.color
   renderer.render(scene,camera)
   scene.fog=oldFog;scene.background=oldSky
   surface.visible=true;depths.visible=false
 }
 function enter(p){
   if(site.at(p.pos.x,p.pos.z)||Math.abs(p.pos.x)>102||p.pos.z>78||p.pos.z< -144)return false
   p.swim={breath:18,t:0,depth:-.97}
   p.core.velocity.scale(.26,p.core.velocity)
   return true
 }
 function paddle(p,x,z,dive,jump,dt){
   const {pos,core,swim:s}=p,v=core.velocity
   s.t+=dt
   if(pos.y< -1.6)s.breath=Math.max(0,s.breath-dt)
   else s.breath=Math.min(18,s.breath+dt*6)
   if(s.breath<=0)s.rise=true
   if(pos.y> -1.27&&s.breath>5)s.rise=false
   if(jump&&pos.y> -1.6){
     // Start the whole swimmer upward. Drag from submerged limbs made
     // otherwise identical jumps depend on the last stroke and solver order.
     p.swim=null;v.y=9.8
     for(const {b} of p.limbs)b.velocity.y=v.y
     sound('water',.4,1.27,p.pan)
     return
   }
   if(jump||s.rise)s.depth=-.94
   else if(dive)s.depth=Math.max(-5.34,s.depth-3.6*dt)
   const f=(p.running?6:4.7)/Math.max(1,Math.hypot(x,z))
   v.x+=(x*f-v.x)*.18;v.z+=(z*f-v.z)*.18
   // Keep divers in open water, including at the lip of an intact dock.
   const wall=(x,z)=>Math.abs(x)>101||Math.abs(z)>77||site.at(x,z)?.hp
   for(const axis of ['x','z']){
     const dx=axis==='x'?Math.sign(v.x)*.6:0,dz=axis==='z'?Math.sign(v.z)*.6:0
     if(wall(pos.x+dx,pos.z+dz))v[axis]=0
   }
   v.y+=(T.MathUtils.clamp((s.depth-pos.y)*6,-4,5)-v.y)*.45+16*dt
   p.hint=s.depth< -1.5?'Air '+Math.ceil(s.breath)+'s · Jump to surface':'Swim · Hold Tumble to dive · Jump ashore'
 }
 return {pose,draw,enter,paddle,reefs}
}
