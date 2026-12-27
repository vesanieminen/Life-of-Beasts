import * as T from 'three'
import {sound} from './audio.js'
import {batch} from './vehicles.js'

const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const live=0x44ffb7,next=0xffc539
const layout=[[32,0],[59,6],[89,-6],[118,2]]

// One guide per boat. The captain can follow the jumping dolphin or
// keep exploring. No travel, input or reward changes for a missed run.
export function dolphinRun({root,group,egg,seaLife},ships){
 const fleet=new Map(),hoop=new T.TorusGeometry(5.42,.253,8,48)
 function model(){
   const g=group(root),guide=group(g),blue=0x3c7ac1
   egg(guide,blue,0,0,0,.61,.58,1.56)
   egg(guide,0xf5fbff,0,-.216,.26,.526,.42,1.22)
   egg(guide,blue,0,-.09,1.45,.32,.184,.692)
   egg(guide,blue,0,.577,-.216,.091,.47,.362).rotation.x=-.48
   for(const s of [-1,1]){
     egg(guide,0x102f53,s*.433,.11,.876,.083)
     egg(guide,blue,s*.656,-.196,.134,.68,.083,.194).rotation.y=s*.66
     egg(guide,blue,s*.44,0,-1.55,.62,.096,.2).rotation.y=s*.345
   }
   batch(guide)
   const gates=layout.map(()=>{
     const ring=new T.Mesh(hoop,new T.MeshBasicMaterial({color:next}))
     g.add(ring)
     return ring
   })
   g.visible=false
   return {g,gates,guide}
 }

 function start(k){
   if(!k.water||!k.driver||k.speed<8||fleet.get(k)?.g.visible)return false
   const v=k.b.position,s=Math.sin(k.yaw),c=Math.cos(k.yaw),side=Math.random()<.5?1:-1
   const route=[]
   for(const [d,a] of layout){
     const x=v.x+s*d+c*a*side,z=v.z+c*d-s*a*side
     const edge=Math.max(Math.abs(x),Math.abs(z+32))
     if(edge<422||edge>842||ships.some(t=>distance(t.pos,{x,z})<64))return false
     route.push({x,z})
   }
   const run=fleet.get(k)||model()
   fleet.set(k,run)
   Object.assign(run,{index:0,time:16,captain:k.driver})
   run.g.visible=true
   run.guide.position.set(v.x+s*14,-.94,v.z+c*14)
   run.gates.forEach((g,i)=>{
     g.visible=true;g.rotation.y=k.yaw
     g.position.set(route[i].x,-.75,route[i].z)
     g.material.color.setHex(i?next:live)
   })
   sound('bell',.42,1.69,k.driver.pan)
   return true
 }
 function active(k){return fleet.get(k)?.g.visible}
 function target(k){
   const r=fleet.get(k)
   if(r?.g.visible)return r.gates[r.index].position
 }
 function reset(){for(const r of fleet.values())r.g.visible=false}
 function update(dt,fx,announce){
   for(const [k,r] of fleet){
     const {g,gates,guide,captain}=r
     if(!g.visible)continue
     const v=k.b.position
     let gate=gates[r.index]
     const d=distance(v,gate.position)
     r.time-=dt
     if(k.driver!==captain||d>78||r.time<=0){
       g.visible=false
       if(r.time<=0)announce('Time up · Dolphin dash')
       continue
     }
     if(d<5.4){
       gate.visible=false
       sound('bell',.54,1.18+r.index*.18,captain.pan);fx.burst(v,'score',1.31)
       gate=gates[++r.index]
       if(!gate){
         for(const p of [k.driver,...k.passengers])p.profile.earn(18)
         announce('Dolphin dash · +18 coins per rider')
         g.visible=false
         continue
       }
       gate.material.color.setHex(live)
     }
     const angle=Math.atan2(gate.position.x-v.x,gate.position.z-v.z)
     const t=(16-r.time)*4.37,sway=2.7*Math.sin(t*.79),lead=15,weight=1-Math.exp(-dt*9)
     const a=Math.sin(angle),b=Math.cos(angle),point=guide.position
     point.x+=(v.x+lead*a+sway*b-point.x)*weight
     point.z+=(v.z+lead*b-sway*a-point.z)*weight
     point.y=seaLife.level(point.x,point.z)+.89+2.18*Math.sin(t)
     guide.rotation.set(-.65*Math.cos(t),angle+.68*Math.cos(t*.79),.17*Math.sin(t),'YXZ')
     for(const p of [captain,...k.passengers])p.hint='Dolphin dash · Follow mint rings · '+r.index+'/4 · '+Math.ceil(r.time)+' s'
   }
 }
 return {start,active,update,reset,target}
}
