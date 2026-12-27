import * as T from 'three'
import {Body,RaycastResult,Vec3} from 'cannon-es'
import {sound} from './audio.js'

// Face a gap or a crack to spend one nut from the same supply as recycling.
// No job or payout is triggered. A rebuilt piece can drop at most one nut.
export function repairs({root,site,recycle,world,group}){
 const aim=new Vec3(),ray=new RaycastResult()
 function supportedBy(part){
   if(!part.hp&&part.canSupport)return part.canSupport()
   return part.supports?part.supports.some(s=>s.hp):!part.base||part.base.hp
 }
 function nearest(p,pieces){
   if(p.car||p.disabled||p.holder||p.captive||p.out||p.pos.y<.2)return
   const fx=Math.sin(p.face),fz=Math.cos(p.face)
   let best,score=Infinity
   for(const part of pieces){
     if(part.hp===part.max||!(part.base||part.supports||part.kind==='land'||part.kind==='dock'))continue
     const {x,y,z}=part.g.position,dx=x-p.pos.x,dz=z-p.pos.z,dy=y-p.pos.y
     if(dx*dx+dz*dz>9||Math.abs(dy)>4.5)continue
     // Aim just in front of the player so turning in place selects a
     // neighboring panel. Prefer the foundation over its fallen fixtures.
     const supported=supportedBy(part)
     const d=(dx-1.25*fx)**2+(dz-1.25*fz)**2+.36*dy*dy+(supported?0:30)
     if(d>=score)continue
     aim.set(x,part.floor?y+.1:y,z)
     if(world.raycastClosest(p.pos,aim,{collisionFilterMask:1},ray)&&ray.body.piece!==part)continue
     best={part,supported};score=d
   }
   return best
 }
 function bounds(b){
   if(b.aabbNeedsUpdate)b.updateAABB()
   return b.aabb
 }
 function occupied(part){
   const {lowerBound:l,upperBound:u}=bounds(part.bodies[0])
   // Permit resting contact but never insert a solid into a player, ragdoll,
   // parcel, car or loose prop. Check again at the actual button press.
   return world.bodies.some(b=>{
     if(b.type===Body.STATIC)return false
     const {lowerBound:a,upperBound:c}=bounds(b)
     return c.x>l.x+.01&&a.x<u.x-.01&&c.y>l.y+.01&&a.y<u.y-.01&&c.z>l.z+.01&&a.z<u.z-.01
   })
 }
 // Automatic crews use the same last-moment checks as a manual fix.
 function canRestore(part){
   const supported=supportedBy(part)
   return !!supported&&!!(part.hp||!occupied(part))
 }
 function inspect(p,pieces=site.pieces){
   const target=nearest(p,pieces)
   if(!target)return
   const {part,supported}=target
   const name=part.kind==='land'?'ground':part.kind
   const reason=!supported?'Repair support first':!part.hp&&occupied(part)?'Clear the '+name:!recycle.stock?'Collect 1 scrap':''
   return {part,name,reason}
 }
 const labels=new Map(),claimed=new Set()
 const label=t=>t?t.reason||'Fix '+t.name+' · 1 scrap':''
 function prompt(p){
   // Consume the preview's label once during this frame's HUD pass.
   const text=labels.get(p)
   labels.delete(p)
   return text??label(inspect(p))
 }
 function use(p,fx,announce){
   const t=inspect(p)
   if(!t)return false
   if(t.reason){announce(t.reason);return false}
   if(!recycle.spend())return false
   site.restore(t.part)
   sound('bell',.32,1.3,p.pan)
   fx.burst(t.part.g.position,'score',1.25)
   announce('P'+(p.slot+1)+' repaired '+t.name+' · '+recycle.stock+'/3 scrap')
   return true
 }
 // A transparent preview matches the collider. The floating spanner stays
 // readable from every player's camera, including a view along a thin wall.
 const cube=new T.BoxGeometry(),edges=new T.EdgesGeometry(cube)
 const badge=document.createElement('canvas')
 badge.width=badge.height=96
 const c=badge.getContext('2d')
 c.fillStyle='#153352';c.beginPath();c.arc(48,48,46,0,Math.PI*2);c.fill()
 c.lineWidth=5;c.strokeStyle='white';c.beginPath();c.arc(48,48,39,0,Math.PI*2);c.stroke()
 c.translate(48,48);c.rotate(Math.PI/4);c.fillStyle='white'
 c.beginPath();c.arc(0,-12,16,-Math.PI/3,Math.PI*4/3);c.lineTo(-8,-9);c.lineTo(8,-9);c.fill()
 c.lineWidth=13;c.lineCap='round';c.beginPath();c.moveTo(0,0);c.lineTo(0,22);c.stroke()
 const map=new T.CanvasTexture(badge);map.colorSpace=T.SRGBColorSpace
 const previews=Array.from({length:4},()=>{
   const g=group(root),panel=group(g)
   const fill=new T.Mesh(cube,new T.MeshBasicMaterial({transparent:true,opacity:.22,depthWrite:false}))
   const rim=new T.LineSegments(edges,new T.LineBasicMaterial())
   const icon=new T.Sprite(new T.SpriteMaterial({map,depthWrite:false}))
   panel.add(fill,rim);g.add(icon);g.visible=false
   return {g,panel,fill,rim,icon}
 })
 function reset(){claimed.clear();labels.clear();for(const {g} of previews)g.visible=false}
 function pose(players,time){
   reset()
   const seen=new Set()
   // Each view needs its own range and aim check. Share the intact-piece
   // scan across players, and still recheck the full site on a repair input.
   const candidates=players.length>1?site.pieces.filter(part=>part.hp!==part.max):site.pieces
   for(const p of players){
     const t=inspect(p,candidates)
     labels.set(p,label(t))
     if(t&&!t.reason)claimed.add(t.part)
     if(!t||seen.has(t.part))continue
     const {g,panel,fill,rim,icon}=previews[seen.size]
     seen.add(t.part)
     const {lowerBound:l,upperBound:u}=bounds(t.part.bodies[0])
     g.visible=true;g.position.set((l.x+u.x)/2,(l.y+u.y)/2,(l.z+u.z)/2)
     panel.scale.set(u.x-l.x+.04,u.y-l.y+.04,u.z-l.z+.04)
     const color=t.reason?0xffbe55:0x64ffca
     for(const m of [fill,rim,icon])m.material.color.setHex(color)
     icon.position.y=panel.scale.y/2+.63+.08*Math.sin(time*4)
   }
 }
 return {prompt,use,pose,reset,canRestore,claimed:part=>claimed.has(part)&&recycle.stock>0}
}
