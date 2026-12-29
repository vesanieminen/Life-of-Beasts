import {AABB} from 'cannon-es'

// A fall can bring a fighter within arm's reach of several panels.
// Find an exposed edge with room to hang, never a seam or a cloud.
const room=new AABB()
export function battleLedge({pos,core},tiles){
 const {world}=core
 let best,reach=1.02
 for(const {g,b,w,d} of tiles){
   const {x,y,z}=g.position
   if(!b.world||!g.visible||y<-.18||pos.y<y-.94||pos.y>y+.54)continue
   const dx=pos.x-x,dz=pos.z-z
   const ax=Math.max(-w/2,Math.min(w/2,dx)),az=Math.max(-d/2,Math.min(d/2,dz))
   const gap=Math.hypot(dx-ax,dz-az)
   if(gap<.36||gap>reach)continue
   const nx=(dx-ax)/gap,nz=(dz-az)/gap
   const ox=ax+nx*.54,oz=az+nz*.54
   room.lowerBound.set(x+ox-.48,Math.min(pos.y-.86,y-1.15),z+oz-.48)
   room.upperBound.set(x+ox+.48,Math.max(pos.y+1.29,y+1),z+oz+.48)
   if(world.broadphase.aabbQuery(world,room).some(o=>o!==b&&o.collisionFilterGroup===1&&o.collisionFilterMask))continue
   reach=gap
   best={b,ox,oz,nx,nz,time:0}
 }
 return best
}

// Follow the supporting panel. Jump lifts the body vertically until
// the feet clear the lip, then pushes inward through normal collisions.
export function holdLedge({pos,core,doll},grip,jump,dt){
 const {b,ox,oz,nx,nz}=grip,v=core.velocity
 const {x,y,z}=b.piece.g.position
 grip.time+=dt
 if(!b.world||y<-.18||grip.time>(grip.pull?2.2:1.65)||Math.hypot(x+ox-pos.x,z+oz-pos.z)>.94)return false
 if(jump&&!grip.pull&&pos.y<y+.88){
   grip.pull=true
   const speed=Math.sqrt(-2*core.world.gravity.y*(y+1.73-pos.y))
   doll.launch(b.velocity.x,b.velocity.y+speed,b.velocity.z,0)
 }
 if(grip.pull){
   if(pos.y>y+.92){
     doll.launch(b.velocity.x-nx*6.6,v.y,b.velocity.z-nz*6.6,0)
     return false
   }
   if(v.y<=0)return false
 }else v.y=b.velocity.y+(y-.27-pos.y)*11
 v.x=b.velocity.x+(x+ox-pos.x)*14
 v.z=b.velocity.z+(z+oz-pos.z)*14
 return true
}
