import {sound} from './audio.js'
import {clearReach} from './combat.js'

// A damaged breaker isolates the load even when the upstream line is live.
// Auxiliary generation bypasses the main switch, not a local safety cutout.
export function utilities({site,solid,block,post,group,box,paint,sign,wreck,trouble}){
 const boxes=[],timbers=[],ink=0x143352,gold=0xffc635,red=0xe7463b
 const states={grid:true,shops:true,lifts:true,backup:false}
 function cabinet(id,x,z,title){
   const part=solid('breaker',x,.9,z,1.3,1.8,.85,'metal',5)
   block(ink,x,.9,z,1.3,1.8,.85)
   block(0x447294,x,.86,z+.42,1.16,1.34,.1)
   block(gold,x,1.83,z,1.42,.15,.96)
   sign(title,x,1.49,z+.49,1.22,ink)
   for(let n=0;n<3;n++)block(ink,x,.26+n*.09,z+.49,.59,.049,.044)
   for(const s of [-1,1])post(ink,x+s*.47,1.97,z,.083,.32)
   const lever=group(part.g,0,.03,.5)
   box(lever,ink,0,0,.12,.19,.12,.35)
   box(lever,red,0,0,.34,.56,.17,.13)
   const lamp=group(part.g,.43,.27,.54)
   box(lamp,0x33ff9f,0,0,0,.15,.15,.1)
   boxes.push({id,title,part,lever,lamp})
   return part
 }
 const mains=cabinet('grid',27.5,-5.85,'MAINS')
 const shops=cabinet('shops',-25.9,-9,'SHOPS')
 const lifts=cabinet('lifts',65,-63,'LIFTS')
 const backup=cabinet('backup',69,-96,'BACKUP')
 const live=()=>!!(mains.hp&&states.grid||backup.hp&&states.backup)
 const trading=()=>!!(live()&&states.shops&&shops.hp)
 const powered=()=>!!(live()&&states.lifts&&lifts.hp)
 // The neighboring cottages have wooden batten siding on both sides
 // of the lane. Radiant heat crosses a short gap after a sustained burn.
 for(let i=0;i<6;i++)for(const side of [-1,1]){
   const x=-36+i*12+3.83*side,z=-25.73
   const frame=site.pieces.find(p=>p.kind==='wall'&&p.g.position.y<2&&Math.abs(p.g.position.x-x)<1.36&&Math.abs(p.g.position.z-z)<1.61)
   const part=solid('timber shutter',x,1.42,z,.66,2.52,.25,'wood',6,frame)
   block(0xb8552a,x,1.42,z,.66,2.52,.25)
   for(let j=0;j<7;j++)block(0xe69846,x,.41+j*.34,z+.15,.62,.22,.11)
   timbers.push({part,frame})
 }
 paint(null)
 let old=true
 function reset(){
   Object.assign(states,{grid:true,shops:true,lifts:true,backup:false})
   old=true
 }
 function update(players,dt,fx,announce){
   if(old!==live()){
     old=live()
     announce(old?'Power restored':'Blackout · Mains by Garage · Backup at port')
     sound(old?'bell':'clang',.65,old?.95:.63)
   }
   for(const q of boxes){
     q.lever.rotation.x=states[q.id]?-.68:.68
     q.lamp.visible=!!(q.part.hp&&states[q.id]&&(q.id==='backup'||live()))
   }
   if(!trouble.fires.size)return
   for(const {part,frame} of timbers){
     const f=trouble.fires.get(part)
     if(!f||f.age<2.5||f.jumped)continue
     f.jumped=true
     if(frame?.hp)wreck.hit(frame.bodies[0],3,part.g.position)
     if(!f.hops)continue
     const other=timbers.find(b=>b.part!==part&&b.part.hp&&b.part.g.position.distanceTo(part.g.position)<4.8)
     if(!other)continue
     trouble.ignite(other.part,f.hops-1)
     fx.burst(other.part.g.position,'hit',1.45)
     announce('Cottage fire · Use the hose or soak the shutters')
   }
 }
 function interaction(p,fx,announce){
   const near=q=>q.part.hp&&p.pos.distanceTo(q.part.bodies[0].position)<2.06&&clearReach(p,q.part.bodies[0].position,q.part.bodies[0])
   const q=boxes.find(near)
   if(q)return {label:q.title+' · Switch '+(states[q.id]?'off':'on'),use(){
     states[q.id]=!states[q.id]
     sound('clang',.55,1.16,p.pan)
     announce(q.title+' · '+(states[q.id]?'On':'Off'))
   }}
   if(trouble.fires.size){
     const burn=timbers.find(t=>trouble.fires.has(t.part)&&near(t))
     if(burn)return {label:'Soak shutters',use(){
       trouble.extinguish(burn.part);fx.burst(burn.part.g.position,'splash',1);sound('water',.55,.93,p.pan)
     }}
   }
 }
 function radar(c,large){
   if(!large&&live()&&trading()&&powered())return
   for(const {part,id} of boxes){
     const {x,z}=part.g.position
     c.fillStyle=part.hp&&states[id]?'#0c816b':'#c43527'
     c.fillRect(x-1.6,z-1.6,3.2,3.2);c.fillStyle='#ffef95'
     c.font='900 3px sans-serif';c.textAlign='center';c.fillText('ϟ',x,z+1.1)
   }
 }
 return {mains,shops,lifts,backup,timbers,live,trading,powered,interaction,update,reset,radar,
   fault(){
     const q=timbers.find(({part},i)=>i%2&&i<timbers.length-1&&part.hp)
     if(!q||trouble.fires.has(q.part))return
     trouble.ignite(q.part,2);states.grid=false
     return q.part
   }}
}
