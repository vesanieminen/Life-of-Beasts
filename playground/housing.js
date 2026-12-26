import * as T from 'three'
import {Body} from 'cannon-es'
import {cottages} from './catalog.js'

export {cottages}

const cream=0xfff5d6,wood=0xb75f31,ink=0x203456,gold=0xffc72a
const spot=(p,h)=>Math.hypot(p.pos.x-h.x,p.pos.z-h.z-h.d/2)
export function doorstep(p){
 return p&&!p.disabled&&!p.holder&&!p.car&&p.pos.y>.4&&p.pos.y<1.8?
   cottages.find(h=>spot(p,h)<2.1):undefined
}

export function housing({root,world,site,profiles=[],body,group,box,cyl,egg}){
 const rooms=[],signs=[]
 // Register every potential collider before the harbor broadphase is built.
 // Inactive pieces leave the world and cannot be selected by the repair tool.
 function furnishing(home,id,dx,dz,w,h,d){
   const x=home.x+dx,z=home.z+dz
   const b=body(0,x,h/2,z,w,h,d),g=group(root,x,h/2,z)
   const part=site.support(site.add(id,b,g,'wood',4))
   rooms.push({home,id,part,base:part.base,b,active:false})
   return group(g,0,-h/2,0)
 }
 function plaque(home){
   const z=home.z+home.d/2
   const wall=site.pieces.find(t=>t.kind==='lintel'&&Math.abs(t.g.position.x-home.x)<1.1&&Math.abs(t.g.position.z-z)<.6)
   if(!wall)return
   const canvas=document.createElement('canvas')
   canvas.width=512;canvas.height=120
   const ctx=canvas.getContext('2d')
   const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace
   const board=new T.Mesh(new T.PlaneGeometry(3.35,.785),new T.MeshBasicMaterial({map,transparent:true}))
   board.position.set(home.x,3.33,z+.24);root.add(board);wall.extras.push(board)
   let previous=''
   signs.push(()=>{
     const owners=profiles.flatMap((p,i)=>p.ownsHome(home.id)?['P'+(i+1)]:[])
     const label=owners.join(' + ')||'FOR SALE  ·  '+home.price+' COINS'
     if(previous===label)return
     previous=label
     ctx.fillStyle='#153554';ctx.beginPath();ctx.roundRect(2,2,508,116,29);ctx.fill()
     ctx.strokeStyle='#fff5d6';ctx.lineWidth=7;ctx.stroke()
     ctx.textAlign='center';ctx.fillStyle='#fff5d6';ctx.font='900 57px sans-serif'
     ctx.fillText(home.name,256,57,465)
     ctx.fillStyle=owners.length?'#81ffda':'#ffce38';ctx.font='900 37px sans-serif'
     ctx.fillText(label,256,101,451);map.needsUpdate=true
   })
 }
 for(const home of cottages){
   plaque(home)
   const edge=home.w/2-1.42
   const bed=furnishing(home,'bed',-edge,-.98,1.58,.85,2.77)
   box(bed,wood,0,.26,0,1.59,.48,2.79,.084)
   box(bed,wood,0,.65,-1.29,1.6,.93,.19,.082)
   box(bed,cream,0,.6,0,1.53,.28,2.7,.12)
   box(bed,home.roof,0,.725,.473,1.56,.234,1.8,.11)
   box(bed,home.color,0,.834,-.243,1.51,.06,.22,.025)
   box(bed,cream,0,.828,-.843,1.26,.215,.548,.105)
   const pot=furnishing(home,'plant',-edge,1.55,.76,1.75,.76)
   cyl(pot,0xcb6747,0,.347,0,.279,.62,.416)
   cyl(pot,cream,0,.58,0,.43,.127)
   cyl(pot,0x704125,0,.664,0,.39,.036)
   cyl(pot,wood,0,1.144,0,.057,.973)
   for(let i=0;i<7;i++){
     const stem=group(pot,0,1.54-i%3*.164,0);stem.rotation.y=i*2.39
     egg(stem,i%2?0x17a97b:0x77cd3d,.21,.172,0,.172,.434,.119).rotation.z=-.65-i%3*.35
   }
   const lamp=furnishing(home,'lampstand',edge,1.47,.65,2.2,.65)
   cyl(lamp,wood,0,.121,0,.352,.173)
   cyl(lamp,gold,0,.949,0,.057,1.82)
   egg(lamp,0xffdc71,0,1.635,0,.198)
   cyl(lamp,0xffda73,0,1.897,0,.483,.581,.279)
   for(const [y,r] of [[1.63,.489],[2.181,.289]])cyl(lamp,home.roof,0,y,0,r,.059)
   const arcade=furnishing(home,'arcade',edge,-1.69,1.41,2.23,1.12)
   box(arcade,ink,0,1.1,-.116,1.37,2.2,.854,.079)
   for(const s of [-1,1])box(arcade,home.roof,s*.639,1.122,0,.12,2.22,1.087,.044)
   box(arcade,0x71ddff,0,1.497,.327,1.059,.651,.058,.024)
   box(arcade,0x11af81,0,1.24,.374,1.055,.128,.03)
   for(const s of [-1,1]){
     box(arcade,cream,s*.33,1.684,.366,.256,.068,.024,.01)
     egg(arcade,s===1?0xff6452:gold,s*.242,1.387,.376,.112,.12,.026)
   }
   box(arcade,gold,0,2.027,.417,1.198,.205,.229,.034)
   box(arcade,cream,0,.989,.358,1.236,.161,.397,.042)
   cyl(arcade,ink,-.294,1.178,.432,.038,.234)
   egg(arcade,0xff4644,-.294,1.32,.432,.089)
   for(const x of [.174,.372])cyl(arcade,x<.2?gold:0xff4644,x,1.09,.451,.08,.063)
 }
 function empty(b){
   if(b.aabbNeedsUpdate)b.updateAABB()
   return world.bodies.every(q=>{
     if(q.type===Body.STATIC)return true
     if(q.aabbNeedsUpdate)q.updateAABB()
     return !q.aabb.overlaps(b.aabb)
   })
 }
 function sync(){
   signs.forEach(paint=>paint())
   for(const slot of rooms){
     const {home,id,b,base,part}=slot
     const bought=profiles.some(p=>p.furnished(home.id,id==='lampstand'?'lamp':id))
     if(bought&&slot.active)continue // Keep the current damage state.
     if(bought&&base?.hp&&empty(b)){
       slot.active=true;part.base=base;site.restore(part)
     }else{
       slot.active=false;part.base=null;part.g.visible=false;part.hp=0
       if(b.world)world.removeBody(b)
     }
   }
 }
 function radar(dot,c){
   for(const h of cottages){
     const owned=profiles.some(p=>p.ownsHome(h.id))
     dot(h,2.61,'#183656');dot(h,2.19,owned?'#67ffca':'#ffcf37')
     if(!c)continue
     c.fillStyle='#183656'
     c.beginPath();c.moveTo(h.x-1.68,h.z);c.lineTo(h.x,h.z-1.58);c.lineTo(h.x+1.68,h.z);c.fill()
     c.fillRect(h.x-1.11,h.z-.11,2.22,1.23)
   }
 }
 function visit(p,h){
   if(!p||!p.profile.ownsHome(h.id))return 'Join the open world to visit.'
   if(p.car||p.disabled||p.holder||p.captive||p.limbs.some(l=>l.item))return 'Stand up with both hands free to travel.'
   const z=h.z+h.d/2+1.51
   for(const offset of [0,-1.65,1.65]){
     const x=h.x+offset
     if(!site.at(x,z)?.hp)continue
     const clear=world.bodies.every(q=>{
       if(q===p.core||p.limbs.some(l=>l.b===q))return true
       if(q.aabbNeedsUpdate)q.updateAABB()
       const {lowerBound:l,upperBound:u}=q.aabb
       return u.y<.1||l.y>2.65||l.x>x+.65||l.z>z+.65||u.x<x-.65||u.z<z-.65
     })
     if(clear){
       p.spawn({x,z,h:0})
       return 'P'+(p.slot+1)+' arrived at '+h.name+'.'
     }
   }
   return 'Clear the doorstep or rebuild the area.'
 }
 return {near:p=>!!doorstep(p),sync,radar,visit,rooms}
}
