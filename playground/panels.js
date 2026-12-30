// The outermost cells also own any overhang, so a projecting windowsill
// doesn't get trimmed flush. Collision and support use the original grid.
export function panels(x,y,z,w,h,d,build){
 function divide(center,length){
   const count=Math.ceil(length/2.4),size=length/count,start=center-length/2
   return Array.from({length:count},(_,i)=>({
     center:start+(i+.5)*size,size,
     lo:i?start+i*size:-Infinity,hi:i+1<count?start+(i+1)*size:Infinity
   }))
 }
 const xs=divide(x,w),ys=divide(y,h),zs=divide(z,d),cells=[]
 for(const Y of ys)for(const X of xs)for(const Z of zs){
   const part=build(X.center,Y.center,Z.center,X.size,Y.size,Z.size)
   cells.push({X,Y,Z,part})
 }
 function pick(x,y,z){
   return cells.find(({X,Y,Z})=>x>=X.lo&&x<X.hi&&y>=Y.lo&&y<Y.hi&&z>=Z.lo&&z<Z.hi).part
 }
 // When a neighbor breaks away, a cut through two overlapping layers
 // exposes two different colors on the same end face. Stagger just the
 // internal trim joints. Both pieces share the new cut, so an intact wall
 // has neither a gap nor an overlap. Leave the first layer on the grid.
 function joints(axis,center,length,u,v,width,height){
   axis[0].start=-Infinity
   axis[axis.length-1].end=Infinity
   for(let i=1;i<axis.length;i++){
     const cell=axis[i],cut=cell.lo
     cell.start=axis[i-1].end=cut
     const room=length/2-Math.abs(center-cut)
     if(room<=.0001)continue
     const layers=cell.layers??=[]
     let used=0
     for(const layer of layers){
       if(Math.abs(u-layer.u)<(width+layer.width)/2&&Math.abs(v-layer.v)<(height+layer.height)/2)
         used|=1<<layer.slot
     }
     let slot=0
     while(used&(1<<slot)&&slot<8)slot++
     // Keep narrow slivers on their own side of the joint.
     const step=Math.min(.008,room/6)
     cell.start=axis[i-1].end=cut+Math.ceil(slot/2)*(slot%2?step:-step)
     layers.push({u,v,width,height,slot})
   }
 }
 function split(x,y,z,w,h,d,visit,paint=false){
   if(paint){
     joints(xs,x,w,y,z,h,d)
     joints(ys,y,h,x,z,w,d)
     joints(zs,z,d,x,y,w,h)
   }
   for(const {X,Y,Z,part} of cells){
     const x0=Math.max(x-w/2,paint?X.start:X.lo),x1=Math.min(x+w/2,paint?X.end:X.hi)
     const y0=Math.max(y-h/2,paint?Y.start:Y.lo),y1=Math.min(y+h/2,paint?Y.end:Y.hi)
     const z0=Math.max(z-d/2,paint?Z.start:Z.lo),z1=Math.min(z+d/2,paint?Z.end:Z.hi)
     if(x1-x0>.0001&&y1-y0>.0001&&z1-z0>.0001)
       visit(part,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0)
   }
 }
 return {cells,pick,split}
}
