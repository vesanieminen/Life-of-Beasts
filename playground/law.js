import * as T from 'three'
import {Body,Vec3} from 'cannon-es'
import {sound} from './audio.js'

const navy=0x17365a,blue=0x1675d6,white=0xfffae9,gold=0xffce33,red=0xfe4353
const x=31,z=-48,front=z+5
const distance=(a,b)=>Math.hypot(a.x-b.x,a.z-b.z)
const gatePoint={x,z:front},lever={x:x+3.4,z:front+.68}
const codes=['ABC','BCA','ACB','CBA','BAC','CAB']

// The gate and all four walls use the same breakable bodies as the town.
// Damaged bars stay down until the city is repaired. Every prisoner can
// attempt the code, climb out, or follow a teammate through a breach.
function prison({root,site,world,group,body,solid,setOwner,sign,box,cyl,egg}){
 for(const side of [-1,1])for(let i=-2;i<=2;i++)for(const turn of [false,true]){
   const gate=!turn&&side===1&&i===0
   const a=x+(turn?side*5:i*2),b=z+(turn?i*2:side*5)
   let base
   for(let level=0;level<2;level++){
     if(gate&&!level)continue
     const h=level?4.125:1.375
     base=solid('cell bars',a,h,b,turn?.38:2,2.75,turn?2:.38,'metal',4,base)
     const g=group(base.g)
     if(turn)g.rotation.y=Math.PI/2
     box(g,level?navy:0x839bb5,0,level?1.18:-1.12,0,2,.48,.42)
     box(g,level?blue:navy,0,-1.27,0,1.96,.2,.39)
     for(let j=-2;j<=2;j++)box(g,navy,j*.4,0,0,.104,2.75,.104)
     if(!level)box(g,0x6799ba,0,.12,0,2,.134,.15)
     if(gate){
       box(g,navy,0,.1,0,5.25,1.21,.56)
       sign('HARBOR JAIL',x,h+.1,b+.292,5.12,navy)
       for(const s of [-1,1])egg(g,s<0?red:blue,s*2.35,.86,0,.23)
     }
   }
 }
 setOwner(null)
 const b=body(0,x,1.38,front,2,2.76,.36),door=group(root,x,1.38,front)
 b.type=Body.KINEMATIC;b.updateMassProperties()
 const gate=site.support(site.add('cell gate',b,door,'metal',6))
 for(let i=-2;i<=2;i++)box(door,blue,i*.39,0,0,.115,2.71,.15)
 for(const h of [-1.23,0,1.23])box(door,navy,0,h,0,2,.21,.23)
 box(door,gold,0,0,0,.48,.48,.26,.075)
 const pads=[]
 for(const [a,d,letter,tint] of [[-3.68,1.3,'A',red],[0,-3.47,'B',blue],[3.68,1.3,'C',0x1ba571]]){
   const pad={x:x+a,z:z+d,letter}
   const g=group(root,pad.x,.07,pad.z),part=site.at(pad.x,pad.z)
   part.extras.push(g);pad.floor=part
   cyl(g,navy,0,0,0,.88,.08);cyl(g,tint,0,.05,0,.77,.04)
   const el=document.createElement('canvas');el.width=el.height=128
   const c=el.getContext('2d')
   c.fillStyle='#153754';c.beginPath();c.arc(64,64,61,0,Math.PI*2);c.fill()
   c.fillStyle='#'+tint.toString(16);c.beginPath();c.arc(64,64,53,0,Math.PI*2);c.fill()
   c.fillStyle='white';c.font='900 84px sans-serif';c.textAlign='center';c.fillText(letter,64,94)
   const map=new T.CanvasTexture(el);map.colorSpace=T.SRGBColorSpace
   const marker=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
   marker.scale.setScalar(.91);marker.position.y=1.48;g.add(marker)
   pads.push(pad)
 }
 const release=group(root,lever.x,0,lever.z)
 const wall=site.pieces.find(t=>t.kind==='cell bars'&&t.g.position.x===x+4&&t.g.position.z===front&&t.g.position.y<2)
 wall.extras.push(release)
 box(release,navy,0,1,-.28,.76,1.18,.49,.08)
 box(release,gold,0,1.33,0,.54,.34,.15,.058)
 box(release,red,0,.84,.03,.35,.37,.22,.07)
 const lock=box(door,red,0,.01,-.16,.22,.25,.13)
 let open=0
 function slide(height){
   b.position.y=door.position.y=1.38+height;b.aabbNeedsUpdate=true
 }
 function update(dt,players){
   open=Math.max(0,open-dt)
   if(!gate.hp)return
   if(!open&&door.position.y>1.39){
     // Don't close the gate on someone or loose cargo.
     if(players.some(p=>distance(p.pos,gatePoint)<1.54))open=.5
     else for(const q of world.broadphase.mobile||world.bodies){
       if(q.type===Body.DYNAMIC&&q.position.y<3.6&&distance(q.position,gatePoint)<1.15+q.boundingRadius){
         open=.5;break
       }
     }
   }
   const y=door.position.y-1.38
   slide(T.MathUtils.clamp(y+(open?1:-1)*dt*5.7,0,2.81))
   lock.visible=!open
 }
 return {gate,pads,wall,update,get open(){return open>0||!gate.hp},
   unlock(){open=7},reset(){open=0;slide(0)}}
}

// A chase has its own colored patrol, independent of scripted incidents.
// Park inactive bodies below the map so they can't obstruct a road or ray.
function patrol({root,body,site,group,box,cyl,egg},slot){
 const g=group(root),b=body(0,0,-89,0,1.95,1.52,2.45)
 g.userData.viewRadius=8
 b.type=Body.KINEMATIC;b.updateMassProperties()
 const part=site.add('patrol',b,g,'metal',6),hull=group(g)
 const badge=new T.MeshStandardMaterial()
 egg(hull,white,0,0,0,1.02,.81,1.39)
 egg(hull,0x3e97c4,0,.17,.43,.98,.69,1.04)
 egg(hull,navy,0,-.29,.21,1.035,.575,1.27)
 box(hull,blue,0,.1,-1.73,.46,.45,2.29,.06)
 box(hull,white,0,.43,-2.62,.19,.95,.46,.059)
 const blades=group(hull,0,1.07,0)
 cyl(hull,navy,0,.93,0,.123,.36)
 cyl(blades,gold,0,.01,0,.18,.16)
 for(const s of [-1,1]){
   box(blades,navy,1.23*s,0,0,2.46,.061,.17)
   box(blades,gold,2.39*s,0,0,.28,.072,.18)
   box(hull,navy,s*.65,-.99,0,.136,.128,2.32,.052)
   for(const a of [-1,1])box(hull,navy,s*.65,-.72,.61*a,.1,.57,.11)
   const disk=cyl(hull,white,s*1.011,0,.06,.265,.084)
   disk.material=badge;disk.rotation.z=Math.PI/2
   cyl(hull,gold,s*1.065,0,.06,.137,.05).rotation.z=Math.PI/2
 }
 const lights=[red,blue].map((c,i)=>{
   const m=box(hull,c,i*.64-.32,.78,.28,.48,.19,.26)
   m.material=new T.MeshBasicMaterial({color:c});return m
 })
 const glow=group(root),beam=new T.Mesh(new T.ConeGeometry(1,1,24,1,true),
   new T.MeshBasicMaterial({color:0xffe270,transparent:true,opacity:.115,depthWrite:false,side:T.DoubleSide}))
 const ring=new T.Mesh(new T.RingGeometry(.87,1,32),new T.MeshBasicMaterial({color:gold,side:T.DoubleSide}))
 ring.rotation.x=-Math.PI/2;glow.add(beam,ring)
 function park(){
   b.collisionFilterMask=0;b.position.set(0,-89,0);b.aabbNeedsUpdate=true
   g.position.copy(b.position);g.visible=!!part.hp;glow.visible=false
 }
 function place(a,y,d){
   b.position.set(a,y,d);b.aabbNeedsUpdate=true;g.position.copy(b.position)
 }
 function deploy(p){
   badge.color.set(p.color)
   if(!part.hp)site.restore(part)
   b.collisionFilterMask=-1;place(p.pos.x+(slot%2?-8:8),Math.max(14,p.pos.y+6),p.pos.z-16)
   g.visible=true
 }
 function draw(t,r,ground,hot){
   blades.rotation.y=t*34
   lights[0].visible=!!(Math.floor(t*9)%2);lights[1].visible=!lights[0].visible
   const length=Math.max(.2,g.position.y-.75-ground)
   glow.visible=!!part.hp
   glow.position.set(g.position.x,ground,g.position.z)
   beam.scale.set(r,length,r);beam.position.y=length/2
   ring.scale.setScalar(r);ring.material.color.setHex(hot?red:gold)
 }
 park()
 return {g,b,part,glow,park,place,deploy,draw}
}

export function lawEnforcement(options){
 const {world,site}=options,jail=prison(options),records=new Map()
 const units=Array.from({length:4},(_,i)=>patrol(options,i))
 const from=new Vec3(),to=new Vec3()
 let clock=0,serial=0
 const jailed=p=>!!records.get(p)?.term
 const stars=p=>records.get(p)?.stars||0
 function leave(p){
   records.get(p)?.unit.park();records.delete(p)
 }
 function reset(){
   records.clear();clock=serial=0;jail.reset()
   units.forEach(unit=>unit.park())
 }
 function report(p,n=1,reason='Wanted'){
   if(!p||!units[p.slot]||jailed(p)||!Number.isFinite(n)||n<=0)return false
   let s=records.get(p)
   if(!s){
     const unit=units[p.slot]
     s={stars:0,age:0,hold:0,scan:0,unit,wait:0,covered:false}
     records.set(p,s);unit.deploy(p)
     sound('whip',.32,.9,p.pan)
   }
   if(s.stars<3)s.hold=0
   s.stars=Math.min(3,s.stars+Math.ceil(n));s.hidden=0;s.reason=reason
   return true
 }
 function label(p){
   const s=records.get(p)
   if(!s)return ''
   if(s.term){
     const task=jail.open?'Run out the gate':s.index===3?'Use gate':'Press '+s.code.slice(s.index).split('').join(' → ')
     return 'Jail '+Math.ceil(s.term)+'s · '+task
   }
   const status=s.wait?'Backup coming':s.hold?'Caught in '+Math.ceil((1-s.hold)*s.grace)+'s':
     s.hidden?'Lose a star in '+Math.ceil(7-s.hidden)+'s':s.age<2?s.reason:'Evade the light'
   return '★'.repeat(s.stars)+' · '+status
 }
 function move(p,inside){
   const a=x+(p.slot-1.5)*1.65,d=inside?z:front+1.82
   const tile=site.at(a,d)
   if(!tile.hp)site.restore(tile)
   p.spawn({x:a,z:d,h:0,yaw:inside?0:Math.PI})
 }
 function arrest(p,s,announce){
   s.unit.park();s.term=15+5*s.stars;s.stars=0;s.index=0
   s.code=codes[(serial+p.slot)%codes.length];serial++
   move(p,true);announce(p.profile.name+' arrested · Follow the jail code')
   sound('hit',.38,.67,p.pan)
 }
 function nearby(p){
   if(p.disabled||p.holder||p.captive||p.pos.y<.25||p.pos.y>2.2)return
   if(jailed(p)){
     const pad=jail.pads.find(t=>t.floor.hp&&distance(p.pos,t)<1.38)
     if(pad)return {label:'Press '+pad.letter,pad}
     if(!jail.open&&distance(p.pos,gatePoint)<1.65&&p.pos.z<front)return {label:'Unlock gate'}
   }else if(!jail.open&&jail.wall.hp&&p.pos.z>front&&distance(p.pos,lever)<1.45)return {label:'Free prisoners'}
 }
 function use(p,fx,announce){
   const action=nearby(p)
   if(!action)return false
   const s=records.get(p)
   if(action.pad){
     const next=action.pad.letter===s.code[s.index]
     s.index=next?s.index+1:0
     if(next)fx.burst(p.pos,'score',.5)
     else announce('Wrong button · Restart the code')
     sound('pop',.35,next?1+s.index*.22:.57,p.pan)
   }else if(s?.term&&s.index!==3)announce('Enter the three letters first')
   else{
     jail.unlock();announce('Jail gate open · 7 seconds')
     sound('bell',.46,.83,p.pan)
   }
   return true
 }
 function chase(p,s,dt,fx,announce){
   const {unit,stars}=s,v=unit.b.position
   if(!unit.part.hp){
     if(!s.wait){s.wait=4;unit.park()}
     s.wait-=dt
     if(s.wait<=0){s.wait=s.hold=s.age=s.scan=0;unit.deploy(p)}
     return
   }
   s.age+=dt;s.scan-=dt
   const pace=p.car?4.41+stars*1.43:3.2+stars*1.02
   const range=distance(v,p.pos),speed=Math.min(range/dt,pace)
   const dx=(p.pos.x-v.x)/Math.max(.01,range),dz=(p.pos.z-v.z)/Math.max(.01,range)
   if(range>.3)unit.g.rotation.y=Math.atan2(dx,dz)
   if(s.scan<=0){
     s.scan=.107
     // Sample roofs and other cover. Sky patrols track a vehicle's driver
     // without counting the vehicle itself as a hiding place.
     from.set(v.x,Math.max(35,p.pos.y+16),v.z)
     to.set(v.x,-1,v.z)
     s.ground=-.87
     world.raycastAll(from,to,{collisionFilterMask:1},ray=>{
       if(ray.body.piece?.kind!=='patrol')s.ground=Math.max(s.ground,ray.hitPointWorld.y+.095)
     })
     s.covered=!!p.swim&&p.pos.y< -1.6
     from.set(v.x,v.y-.87,v.z)
     world.raycastAll(from,p.pos,{collisionFilterMask:1},ray=>{
       if(ray.body.piece?.kind==='patrol'||ray.body===p.car?.b)return
       s.covered=true;ray.abort()
     })
   }
   const desired=Math.max(p.pos.y+5.73,s.ground+5.8)
   unit.place(v.x+dx*speed*dt,v.y+T.MathUtils.clamp(desired-v.y,-dt*5.9,dt*11),v.z+dz*speed*dt)
   const velocity=p.core.velocity,running=Math.hypot(velocity.x,velocity.z)
   const gaining=running>pace&&velocity.x*dx+velocity.z*dz>pace*.8
   const radius=1.44+.36*stars,exposed=!s.covered&&!gaining&&range<=radius&&s.age>2
   unit.draw(clock,radius,s.ground,exposed)
   // A sprint, even carrying the bank bag, can break a three-star lock.
   // Slow the capture while moving to allow for turns and a short stumble.
   s.grace=running>2.8?7.4:5-stars*.3
   s.hold=exposed?s.hold+dt/s.grace:Math.max(0,s.hold-dt*1.8)
   if(s.hold>=1){arrest(p,s,announce);return}
   s.hidden=s.age>2&&(s.covered||range>10)?s.hidden+dt:0
   if(s.hidden>=7){
     s.hidden=0;s.stars--
     if(!s.stars){leave(p);announce(p.profile.name+' lost the police');fx.burst(p.pos,'wind',.74)}
   }
 }
 function update(dt,players,fx,announce){
   clock+=dt;jail.update(dt,players)
   for(const [p,s] of records){
     if(!players.includes(p)){leave(p);continue}
     if(!s.term){chase(p,s,dt,fx,announce);continue}
     s.term-=dt
     if(Math.abs(p.pos.x-x)>5.49||Math.abs(p.pos.z-z)>5.49){
       leave(p);report(p,2,'Jailbreak');announce(p.profile.name+' escaped!')
     }else if(s.term<=0){
       leave(p);move(p,false);announce(p.profile.name+' served their time')
     }
   }
 }
 function radar(c){
   c.fillStyle='#17365a';c.fillRect(x-4,z-3,8,6)
   c.fillStyle='white'
   for(let i=-2;i<=2;i+=2)c.fillRect(x+i-.4,z-2,.8,4)
   for(const s of records.values())if(s.stars&&!s.wait){
     const p=s.unit.b.position
     c.beginPath();c.arc(p.x,p.z,1.73,0,Math.PI*2)
     c.fillStyle=Math.floor(clock*6)%2?'#ff3a52':'#128bff';c.fill()
     c.strokeStyle='white';c.lineWidth=.47;c.stroke()
   }
 }
 return {report,jailed,stars,label,leave,reset,update,prompt:p=>nearby(p)?.label,use,radar,jail,units}
}
