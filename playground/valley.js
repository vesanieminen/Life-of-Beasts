import {sound} from './audio.js'

// The two branches of the river are sea-level channels. A run of short
// planks keeps the walkways at the same height as the approach roads.
export function valley({root,site,solid,paint,tree,group,box,block,ball,post,streets,sign}){
 const rice=0xffefbf,red=0xe5463e,wood=0x9a542e,deep=0x134d53,gold=0xffb52b
 for(const [x,z,w,d] of [[-.5,-83,77,6.6],[-14,-74.35,6.4,10.7]]){
   streets.push([x,z,w,d])
   block(0xe4b46c,x,.021,z,w,.03,d)
 }
 for(let x=-38;x<38;x+=3)block(rice,x,.043,-83,1.64,.01,.14)
 for(const [x,z,w,d] of [[-7,-83,8,7],[18,-83,6,7],[-7,-103,8,3],[18,-73,6,3]]){
   for(let i=0;i<w;i++)block(0xd07843,x-w/2+i+.5,.058,z,.95,.016,d)
   for(const s of [-1,1])for(let i=0;i<w;i+=2){
     const a=x-w/2+i+1,b=z+s*(d/2-.16)
     solid('bridge rail',a,.48,b,2,.96,.21)
     block(rice,a,.89,b,2,.17,.22);post(wood,a,.45,b,.114,.98);ball(red,a,1,b,.14)
   }
   paint(null)
 }
 // Each apple tree, row and pine is attached to one ground tile.
 for(let i=0;i<4;i++)for(let j=0;j<2;j++)tree(-35+4*i,-72-4*j,.78+j*.18)
 for(let j=0;j<6;j++)for(let i=0;i<5;i++){
   const x=-1.8+i*3.67+.94*Math.sin(j*4+i),z=-89.5-j*3.99+.79*Math.sin(i-j)
   if(Math.abs(x-5)<2.5||Math.abs(z+103)<1.76)continue
   const h=3+1.6*(1+Math.cos(6.7*i+2.9*j))
   solid('fir',x,h*.26,z,.47,h*.52,.47)
   post(wood,x,h*.26,z,.225,h*.52)
   for(let k=0;k<4;k++)ball([0x0d6258,0x148465,0x28ad73,0x6ac76c][k],x,(.42+.16*k)*h,z,1.5-k*.275,h*.23,1.5-k*.275)
 }
 for(const x of [-36,-32,-18,-14,22,25,32,36])tree(x,-108,.83)
 for(const x of [-36,-14,23,36])tree(x,-89,.86)
 for(let i=0;i<6;i++)for(let j=0;j<3;j++){
   const x=23+i*2.35,z=-72.8-j*2.24
   paint(site.at(x,z));block(wood,x,.038,z,1.78,.07,2.1)
   for(let n=0;n<6;n++){
     const a=x+(n%2-.5)*.8,b=z+.58*(Math.floor(n/2)-1)
     post(0xb3942a,a,.4,b,.054,.78)
     ball(n%3?0xffcc37:0xffe682,a,.79,b,.135,.29,.145)
   }
 }
 paint(null)
 // The mill turns the grindstone only once its brake has been released.
 const mill=solid('mill tower',5,1.65,-75,3,3.3,3,'stone',7)
 post(rice,5,1.65,-75,1.65,3.3)
 const top=solid('mill cap',5,4.52,-75,2.8,2.44,2.8,'stone',6,mill)
 post(rice,5,4.52,-75,1.46,2.44)
 for(let i=0;i<5;i++)post(red,5,5.75+.27*i,-75,1.95-i*.35,.31)
 const wheel=group(top.g,0,.2,1.83)
 for(let i=0;i<4;i++){
   const arm=group(wheel);arm.rotation.z=i*Math.PI/2
   box(arm,wood,0,1.87,0,.135,3.69,.13)
   box(arm,rice,-.341,2.35,0,.57,2.62,.092)
   for(let k=0;k<5;k++)box(arm,red,-.34,1.14+k*.59,.06,.65,.076,.057)
 }
 ball(gold,5,4.72,-73,.35)
 const console=solid('mill brake',5,.61,-72.8,1.2,1.22,.62,'metal',4)
 block(deep,5,.61,-72.8,1.2,1.22,.62)
 sign('MILL',5,.76,-72.46,1.14,deep)
 const lever=group(console.g,0,.67,0)
 box(lever,red,0,.2,0,.13,.5,.13)
 box(lever,gold,0,.53,0,.44,.17,.22)
 paint(null)
 let engaged=false,spin=0
 function interaction(p,fx,announce){
   if(!console.hp||!top.hp||p.pos.distanceTo(console.bodies[0].position)>2.35)return
   return {label:engaged?'Brake mill':'Start mill',use(){
     engaged=!engaged;sound('clang',.46,.92,p.pan)
     announce(engaged?'Windmill running':'Windmill brake set')
   }}
 }
 function update(players,dt){
   if(!console.hp||!top.hp)engaged=false
   lever.rotation.z=engaged?-.71:.71
   spin+=((engaged?1.57:0)-spin)*dt*2
   wheel.rotation.z+=spin*dt
 }
 function reset(){engaged=false;spin=wheel.rotation.z=0}
 return {interaction,update,reset,wheel,console,get running(){return engaged}}
}
