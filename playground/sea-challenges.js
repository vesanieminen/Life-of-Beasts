import * as T from 'three'
import {deck} from './ocean-fleet.js'
import {sound} from './audio.js'

const mint=0x40ffae,navy=0x133756,gold=0xffbb27
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
function shuffle(list){
 for(let i=list.length-1;i>0;i--){
   const j=Math.floor(Math.random()*(i+1))
   ;[list[i],list[j]]=[list[j],list[i]]
 }
 return list
}
function light(root,color,x,y,z,r){
 const mesh=new T.Mesh(new T.RingGeometry(r*.78,r,32),new T.MeshBasicMaterial({color,side:T.DoubleSide}))
 mesh.position.set(x,y,z);mesh.rotation.x=-Math.PI/2;root.add(mesh)
 return mesh
}

// Build the props only once. Each active ship has its own clock and crew,
// so local players can work together or board separate vessels.
export function challenge(ctx,ship){
 const {group,box,cyl,egg}=ctx
 const root=group(ship.g,0,deck,0)
 const game=ship.kind==='cargo'?memory():ship.kind==='trawl'?fishing():relay()
 function begin(){
   root.visible=true
   game.score=0;game.lock=0
   game.time=game.duration
   game.start()
 }
 function tick(dt,crew,fx){
   game.time=Math.max(0,game.time-dt)
   game.lock=Math.max(0,game.lock-dt)
   game.tick(dt,crew,fx)
 }
 function hint(){return game.hint()+' · '+game.score+'/'+game.goal+' · '+Math.ceil(game.time)+' s'}
 function memory(){
   const colors=[0xff542e,0x1d8dfe,gold],names=['Apple','Wave','Star']
   const crates=[]
   for(const z of [-3.6,.9,5.4])for(const x of [-2.64,2.64]){
     const g=group(root,x,0,z)
     box(g,navy,0,.135,0,1.9,.26,1.9)
     box(g,0xb96d33,0,.346,0,1.796,.19,1.796)
     const lid=group(g,0,.435,.89)
     box(lid,0xffcf78,0,0,-.89,1.81,.133,1.81)
     for(const a of [-1,1])box(lid,0x8c4c28,a*.59,.088,-.89,.137,.064,1.8)
     box(lid,gold,0,-.124,-1.796,.26,.38,.09)
     const icons=colors.map((c,i)=>{
       const icon=group(g,0,.81,0)
       if(!i){egg(icon,c,0,0,0,.552);box(icon,0x60cc4a,.19,.531,0,.496,.185,.16).rotation.z=.34}
       else if(i===1)for(let j=-1;j<=1;j++)egg(icon,c,j*.323,Math.sin(j*2)*.14,0,.279,.338,.355)
       else for(let j=0;j<3;j++)box(icon,c,0,0,0,1.12,.286,.28).rotation.z=j*Math.PI/3
       return icon
     })
     crates.push({x,z,lid,icons,ring:light(g,gold,0,.028,0,1.43)})
   }
   let first,second
   const reveal=(q,open)=>{
     q.lid.rotation.x=open?1.54:0
     q.icons.forEach((g,i)=>g.visible=open&&q.id===i)
     q.ring.material.color.setHex(q.done?mint:open?0xffffff:gold)
   }
   const game={duration:65,goal:3,crates,
     start(){
       first=second=null
       const order=shuffle([0,0,1,1,2,2])
       for(const q of crates){q.done=false;q.id=order.pop();reveal(q,false)}
     },
     hint:()=>second?'Try a new pair':first?'Find '+names[first.id]:'Match pairs of crates',
     prompt(v,p){
       if(game.lock)return
       const q=crates.find(c=>!c.done&&c!==first&&distance(v,c)<1.9)
       if(!q)return
       return {label:'Open crate',use(){
         if(game.lock||q.done||q===first)return
         reveal(q,true)
         if(!first){first=q;sound('crate',.44,1.4,p.pan);return}
         if(first.id!==q.id){second=q;game.lock=1.16;sound('pop',.45,.64,p.pan);return}
         first.done=q.done=true
         reveal(q,true);reveal(first,true)
         first=null;game.score++;sound('bell',.43,1.13,p.pan)
       }}
     },
     tick(){
       if(!game.lock&&second){reveal(first,false);reveal(second,false);first=second=null}
     }
   }
   return game
 }
 function fishing(){
   const fish=group(root,0,1.19,3.8)
   egg(fish,0xff8334,0,0,0,.726,.42,.338)
   box(fish,gold,-.713,0,0,.44,.429,.117).rotation.z=.78
   for(const s of [-1,1])egg(fish,navy,.343,.053,s*.282,.077)
   for(let j=-5;j<=5;j++)box(root,j?navy:mint,j*.777,.027,3.8,.65,.045,.27)
   const circle=light(root,mint,0,.069,3.8,1.15)
   const point={x:0,z:-1.73}
   light(root,gold,0,.038,point.z,2.04)
   for(const a of [-1,1]){
     cyl(root,navy,a*1.03,.82,3.8,.093,1.64)
     egg(root,mint,a*1.03,1.74,3.8,.206)
   }
   let phase,missed
   const game={duration:34,goal:3,point,
     start(){phase=Math.random()*Math.PI*2;game.ready=false},
     hint:()=>game.lock?missed?'Miss · −1.5 s':'Reeling in…':game.ready?'Catch now!':'Gold ring · Net in green',
     prompt(v,p){
       if(game.lock||distance(point,v)>2.24)return
       return {label:game.ready?'Catch now!':'Cast net',use(){
         if(game.lock)return
         missed=!game.ready
         if(game.ready){game.score++;game.lock=.82;sound('bell',.48,1.26,p.pan)}
         else{game.lock=.68;game.time-=1.5;sound('water',.52,.83,p.pan)}
       }}
     },
     tick(dt){
       phase+=dt*(1.46+game.score*.27)
       const x=fish.position.x=3.82*Math.sin(phase)
       fish.rotation.y=Math.cos(phase)>0?0:Math.PI
       fish.position.y=1.13+.23*Math.cos(phase*4)
       game.ready=!game.lock&&Math.abs(x)<1.03
       circle.material.color.setHex(game.ready?mint:navy)
       circle.scale.setScalar(game.ready?1.36:1)
     }
   }
   return game
 }
 function relay(){
   const pads=[]
   for(const [x,z] of [[-3.1,-4],[3.1,-4],[-3.1,5.8],[3.1,5.8],[0,.86]]){
     const ring=light(root,mint,x,.042,z,1.34)
     cyl(root,navy,x,.024,z,.744,.046)
     const lamp=group(root,x,1.68,z)
     box(lamp,mint,0,0,0,.493,.493,.493).rotation.z=Math.PI/4
     light(lamp,mint,0,0,0,.715)
     pads.push({x,z,ring,lamp})
   }
   let order
   const game={duration:28,goal:8,pads,
     start(){
       order=shuffle(pads.slice())
       const next=shuffle(pads.slice())
       if(next[0]===order.at(-1))next.reverse()
       order.push(...next)
       game.target=order[0]
     },
     hint:()=>'Run through mint lights',
     tick(dt,crew,fx){
       for(const pad of pads){
         const active=pad===game.target
         pad.lamp.visible=active
         pad.ring.material.color.setHex(active?mint:navy)
         pad.ring.scale.setScalar(active?1+.135*Math.sin(game.time*6):.84)
         if(active){pad.lamp.rotation.y+=dt*3;pad.lamp.position.y=1.77+.3*Math.sin(game.time*5)}
       }
       if(game.lock)return
       for(const [p,v] of crew){
         if(distance(v,game.target)>1.48)continue
         sound('bell',.43,1+game.score*.075,p.pan);fx.burst(p.pos,'score',.6)
         game.target=order[++game.score];game.lock=.22
         break
       }
     }
   }
   return game
 }
 root.visible=false
 return {game,begin,tick,hint,hide(){root.visible=false}}
}
