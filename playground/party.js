import * as C from 'cannon-es'
import * as T from 'three'
import {clearReach,unlink} from './combat.js'
import {sound} from './audio.js'

// One set of world-space objective meshes, shared by every split-screen view.
export function partyGames({scene,world,group,egg,cyl,arenas,wreck,fx,knockOut}){
 const gold=0xffbc0a,fire=0xff4c11
 const crown=group(scene),bomb=group(scene),rock=group(scene),target=group(scene)
 cyl(crown,gold,0,0,0,.49,.25,.57)
 cyl(crown,0xd97514,0,-.12,0,.52,.06)
 for(let i=0;i<6;i++){
   const angle=i*Math.PI/3,x=.45*Math.sin(angle),z=.45*Math.cos(angle)
   cyl(crown,gold,x,.32,z,.23,.49,.044)
   egg(crown,0xffec6c,x,.57,z,.085)
   egg(crown,i%2?0x08d6ff:0xf12d65,x*1.22,.04,z*1.22,.105)
 }
 const arrow=new T.Mesh(new T.ConeGeometry(.31,.53,5),new T.MeshBasicMaterial({color:0xffe627,depthTest:false,transparent:true,depthWrite:false}))
 arrow.rotation.z=Math.PI;arrow.position.y=1.28;arrow.renderOrder=8
 crown.add(arrow)
 egg(bomb,0x243050,0,0,0,.54)
 cyl(bomb,0x424e6b,0,.49,0,.21,.23)
 cyl(bomb,gold,0,.68,0,.044,.21)
 const spark=egg(bomb,fire,0,.84,0,.16)
 for(const x of [-.18,.18])egg(bomb,0xfffcf2,x,.06,.47,.09,.16,.08)
 const core=new T.Mesh(new T.IcosahedronGeometry(.86,1),new T.MeshStandardMaterial({color:0x822d25,flatShading:true}))
 rock.add(core)
 for(let i=0;i<10;i++){
   const a=i*2.4
   egg(rock,i%2?fire:gold,.48*Math.sin(a),.58,.48*Math.cos(a),.36,.98+(i%3)*.51,.36)
 }
 function ring(r,color){
   const mesh=new T.Mesh(new T.RingGeometry(r-.12,r,56),new T.MeshBasicMaterial({color,side:T.DoubleSide}))
   mesh.rotation.x=-Math.PI/2;target.add(mesh);return mesh
 }
 ring(2.8,fire);ring(2.62,0xfff974);ring(.5,fire)
 const inner=ring(2.4,0xff5421)
 const probe=new C.RaycastResult()
 let game
 function clear(){game=null;crown.visible=bomb.visible=rock.visible=target.visible=false}
 clear()
 function start(mode){
   clear()
   game={mode,shooting:mode==='ladder'||mode==='quickdraw',tags:[0,0,0,0],owner:null,next:4.5,fuse:14,lock:0,times:[0,0,0,0],time:0}
 }
 function ground(x,z,top){
   const from=new C.Vec3(x,top,z),to=new C.Vec3(x,-.7,z)
   if(world.raycastClosest(from,to,{collisionFilterMask:1},probe))return probe.hitPointWorld.clone()
 }
 function nearestFloor(x,z){
   let best,r=Infinity
   for(const {g} of [...arenas.tiles,...arenas.layout.clouds]){
     if(!g.visible||g.position.y<-.3)continue
     const d=Math.hypot(g.position.x-x,g.position.z-z)
     if(d<r){best=g.position;r=d}
   }
   return best
 }
 function give(p){
   game.owner=p;game.lock=game.time+1
   fx.burst(p.pos,'score',.82);sound('bell',.23,1.4,p.pan)
 }
 function steal(p,q){
   if(p.team&&p.team===q.team)return
   if(game?.mode==='crown'&&game.owner===q&&game.time>=game.lock)give(p)
 }
 function explode(at,actors,props){
   sound('boom',.94,.86);fx.burst(at,'score',2.2);fx.burst(at,'land',3.3)
   const touched=new Set()
   for(const b of [...arenas.layout.bodies,...props.map(o=>o.b)]){
     if(!b.world||touched.has(b.piece))continue
     if(b.aabbNeedsUpdate)b.updateAABB()
     const lo=b.aabb.lowerBound,hi=b.aabb.upperBound
     const d=Math.hypot(...['x','y','z'].map(k=>Math.max(0,lo[k]-at[k],at[k]-hi[k])))
     if(d>3)continue
     touched.add(b.piece);wreck.hit(b,d<.9?8:3,at)
   }
   for(const p of actors){
     if(p.out)continue
     const v=p.pos.vsub(at),d=v.length()
     if(d>4.8)continue
     unlink(p);p.releaseProps()
     const power=1-d/5
     v.y=0;v.normalize()
     p.doll.launch(v.x*power*15,4+power*9,v.z*power*15,7)
     p.fall(.58);p.flash=.25
   }
 }
 function meteor(actors,props){
   const t=game.time
   if(!target.visible&&t>=game.next){
     const p=actors[Math.floor(Math.random()*actors.length)]
     const pos=ground(p.pos.x,p.pos.z,p.pos.y+.1)||nearestFloor(p.pos.x,p.pos.z)
     if(!pos)return
     target.position.copy(pos);target.position.y+=.11
     target.visible=true;game.impact=t+1.85
     sound('bell',.34,.66)
   }
   if(!target.visible)return
   const left=game.impact-t
   inner.scale.setScalar(Math.max(.01,left/1.85))
   target.scale.setScalar(.96+.04*Math.cos(t*22))
   rock.visible=left<.92
   rock.position.copy(target.position);rock.position.y+=.52+14*(1-(1-Math.min(1,left/.92))**2)
   rock.rotation.y=t*10
   if(left<=0){
     explode(target.position,actors,props)
     target.visible=rock.visible=false;game.next=t+Math.max(1.2,3.8-t*.03)
   }
 }
 function potato(actors,props,dt){
   if(!game.owner||game.owner.out){
     give(actors[Math.floor(Math.random()*actors.length)])
     game.fuse=14
   }
   const owner=game.owner
   if(game.time>=game.lock){
     const next=actors.find(p=>p!==owner&&(!owner.team||owner.team!==p.team)&&p.pos.distanceTo(owner.pos)<1.55&&clearReach(owner,p.pos))
     if(next)give(next)
   }
   const before=game.fuse
   game.fuse-=dt
   if(Math.ceil(before)!==Math.ceil(game.fuse))sound('pop',.45,game.fuse<4?2:1)
   bomb.visible=true;bomb.position.copy(game.owner.pos);bomb.position.y+=1.69
   bomb.rotation.y=game.time*3
   spark.scale.setScalar(.14+.09*Math.sin(game.time*21))
   bomb.scale.setScalar(.87+(game.fuse<4?.17:.05)*Math.cos(game.fuse*12.566))
   if(game.fuse<=0){
     const p=game.owner,at=p.pos.clone()
     knockOut(p);explode(at,actors,props)
     game.owner=null;bomb.visible=false
   }
 }
 const clock=p=>p.team?p.team-1:p.slot
 function chase(actors,dt){
   const t=game.time
   if(game.owner?.out)game.owner=null
   if(!game.owner){
     const spot=ground(0,0,12)||nearestFloor(0,0)
     if(!spot){crown.visible=false;return}
     crown.position.copy(spot);crown.position.y+=1
     const close=actors.filter(p=>p.pos.distanceTo(crown.position)<1.67&&clearReach(p,crown.position))
     if(close.length)give(close[Math.floor(Math.random()*close.length)])
   }
   if(game.owner){
     if(game.owner.holder)steal(game.owner.holder,game.owner)
     crown.position.copy(game.owner.pos);crown.position.y+=1.43
     game.times[clock(game.owner)]+=dt
   }
   arrow.visible=!game.owner
   crown.visible=true;crown.rotation.y=t*3;crown.position.y+=.1*Math.cos(t*4)
   if(game.owner&&game.times[clock(game.owner)]>=12)return game.owner
 }
 function tag(p){
   if(!game?.shooting||p.out||game.winner)return
   const n=++game.tags[clock(p)]
   game.leader=p
   if(n===(game.mode==='quickdraw'?1:4))game.winner=p
 }
 function step(actors,props,time,dt){
   if(game.winner)return game.winner
   if(actors.length<2)return
   game.time=time
   if(game.mode==='meteor')meteor(actors,props)
   if(game.mode==='bomb')potato(actors,props,dt)
   if(game.mode==='crown')return chase(actors,dt)
 }
 function status(){
   if(!game)return ''
   const alert=game.alert?' · '+game.alert:''
   const id=game.owner?(game.owner.cpu?'CPU ':'P')+(game.owner.slot+1):''
   if(game.mode==='quickdraw')return 'Quick Draw · First hit wins'
   if(game.mode==='ladder'){
     const p=game.leader
     return 'Blaster Ladder · '+(p?(p.team?p.team===1?'Red':'Blue':(p.cpu?'CPU ':'P')+(p.slot+1))+' '+game.tags[clock(p)]+'/4':'Four hits to win')
   }
   if(game.mode==='meteor')return (target.visible?'Meteor incoming!':'Meteor Shower')+alert
   if(game.mode==='bomb')return (id?id+' · Bomb '+Math.ceil(game.fuse)+'s':'Hot Potato')+alert
   if(game.mode==='crown')return (id?id+' · Crown '+Math.min(12,game.times[clock(game.owner)]).toFixed(1)+' / 12s':'Grab the crown!')+alert
   return game.alert||''
 }
 return {start,clear,step,status,steal,tag,level:p=>game.tags[clock(p)],
   get marker(){return crown.visible?crown.position:bomb.visible?bomb.position:target.visible?target.position:null},
   get current(){return game}}
}
