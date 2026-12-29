import * as T from 'three'
import {unlink} from './combat.js'
import {sound} from './audio.js'
import {inkOn} from './catalog.js'
import {playCPU} from './cpu.js'

const value=id=>document.getElementById(id).value
export function battleKit({scene,world,arenas,party,weapons,fx}){
 const gravity=world.gravity.y,altered=new Map()
 const tags=[],danger=weather(scene,fx)
 let moving=[]
 function settings(){
   const preset=value('preset')
   return {preset,cpu:+value('cpu'),skill:+value('cpuSkill'),teams:+value('teams'),gravity:+value('gravity'),
     decks:preset==='mayhem'?+value('decks'):1,gear:value('gear'),danger:value('danger')}
 }
 function clear(){
   danger.clear()
   for(const [part,max] of altered)part.max=max
   altered.clear()
   world.gravity.y=gravity
   moving=[]
   for(const tag of tags)if(tag)tag.visible=false
 }
 function reset(m,roster){
   world.gravity.y=-m.gravity
   moving=arenas.layout.bodies.filter(b=>b.piece.vehicle||b.angularVelocity.y)
   if(m.decks!==1)for(const {g} of arenas.tiles){
     const part=g.piece
     altered.set(part,part.max)
     part.hp=part.max=m.decks===0?1:part.max*2
   }
   for(const p of roster){
     if(!p.cpu&&!p.team)continue
     const tag=tags[p.slot]??=makeTag(scene)
     tag.draw(p)
   }
   if(m.danger!=='off')danger.reset(arenas.tiles)
 }
 function prepare(m,active,dt){
   const game=party.current
   if(m.danger!=='off')danger.step(m,arenas.tiles,active,game,dt)
   for(const p of active)if(p.cpu)playCPU(p,m,active,arenas.tiles,weapons.rack,party,moving)
 }
 function after(m,survivors){
   if(!m.teams&&!m.cpu&&!m.local)return
   for(const tag of tags)if(tag)tag.visible=false
   for(const p of survivors){
     if(!p.cpu&&!p.team)continue
     const tag=tags[p.slot],hp=m.local?.hp?.get(p)
     if(hp!==tag.hp||p.color!==tag.color)tag.draw(p,hp)
     tag.visible=true
     tag.position.copy(p.pos)
     tag.position.y+=m.local?.giant===p?3.72:party.current.owner===p?3.15:1.88
   }
 }
 return {settings,clear,reset,prepare,after}
}

function makeTag(scene){
 const canvas=document.createElement('canvas')
 canvas.width=192;canvas.height=64
 const c=canvas.getContext('2d'),map=new T.CanvasTexture(canvas)
 map.colorSpace=T.SRGBColorSpace
 const tag=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
 tag.scale.set(1.46,.49,1);scene.add(tag);tag.visible=false
 tag.draw=(p,hp)=>{
   tag.hp=hp;tag.color=p.color
   c.clearRect(0,0,192,64)
   c.fillStyle=p.team===1?'#ca3942':p.team===2?'#166cb3':p.color
   c.beginPath();c.roundRect(5,5,182,54,27);c.fill()
   c.lineWidth=5;c.strokeStyle='#fffaf0';c.stroke()
   c.fillStyle=p.team?'white':inkOn(p.color);c.font='900 38px Bay,sans-serif'
   const text=hp?(p.cpu?(p.slot<4?'CPU':'Foe'):'P'+(p.slot+1))+' · '+hp+' HP':(p.cpu?'CPU ':'P')+(p.slot+1)
   c.textAlign='center';c.fillText(text,96,45,158)
   map.needsUpdate=true
 }
 return tag
}

// One instanced draw for all surface effects. Follow actual deck transforms
// instead of stretching a flat hazard across missing, raised or sinking tiles.
function weather(scene,fx){
 const stripes=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial(),512)
 stripes.frustumCulled=false;stripes.visible=false;scene.add(stripes)
 const pen=new T.Object3D(),color=new T.Color(),hit=new Set()
 let span,next,sign
 function clear(){stripes.visible=false;hit.clear()}
 function reset(tiles){
   span=1+Math.max(...tiles.map(t=>Math.abs(t.g.position.x)+t.w/2))
   next=5;sign=1
 }
 function mark(x,y,z,w,d,angle,c){
   const i=stripes.count
   if(i>=stripes.instanceMatrix.count)return
   pen.position.set(x,y,z);pen.scale.set(w,.08,d);pen.rotation.y=angle
   pen.updateMatrix();stripes.setMatrixAt(i,pen.matrix);stripes.setColorAt(i,color.setHex(c))
   stripes.count++
 }
 function step(m,tiles,actors,game,dt){
   stripes.count=0
   const t=m.time,age=t-next,speed=Math.max(6,span*.7)
   const surge=m.danger!=='gale'&&age>=-1.6
   const x=(Math.max(0,age)*speed-span)*sign
   const windTime=(t+2)%10,wind=m.danger!=='surge'&&windTime>=7
   const dir=Math.floor((t+2)/10)%2?-1:1
   const gust=wind&&windTime>8
   game.alert=surge?'Jump the tide '+(sign>0?'→':'←'):wind?(gust?'Crosswind ':'Wind incoming ')+(dir>0?'→':'←'):''
   game.surge=surge?{x,sign,speed}:null
   game.gust=gust?dir:0
   if(wind&&windTime-dt<7||surge&&age-dt< -1.6)sound('bell',.32,.82)
   for(const {g,w,d} of tiles){
     if(!g.visible||g.position.y<-.3)continue
     const {x:a,y,z}=g.position
     if(wind&&w>1.3&&d>1){
       const cx=a+dir*(w-1.1)*((t*(gust?1.6:.6))%1-.5)
       for(const side of [-1,1])mark(cx,y+.09,z+.2*side,.61,.12,side*dir*.76,gust?0xfffaff:0xffcb29)
     }
     if(!surge||Math.abs(a-x)>w/2+.24)continue
     mark(x,y+.13,z,.59,d,0,0x04bfff)
     mark(x,y+.22,z,.23,d,0,0xfff477)
     for(const p of actors){
       const h=p.pos.y-y
       if(hit.has(p)||h<0||h>1.52||Math.abs(p.pos.x-x)>.49||Math.abs(p.pos.z-z)>d/2+.1)continue
       hit.add(p);unlink(p);p.releaseProps()
       p.doll.launch(sign*8.6,6.8,0,5);p.fall(.42);p.flash=.23
       fx.burst(p.pos,'hit',1.25);sound('clang',.46,1.42,p.pan)
     }
   }
   if(gust)for(const p of actors){
     const v=p.core.velocity
     if(!p.holder&&v.x*dir<9)v.x+=dir*dt*56
   }
   if(surge&&age*speed>span*2){next=t+6;sign*=-1;hit.clear()}
   stripes.visible=!!stripes.count
   if(stripes.visible)stripes.instanceMatrix.needsUpdate=stripes.instanceColor.needsUpdate=true
 }
 return {step,clear,reset}
}
