// Split a box and its trim on the same planes. The outermost cells also own
// any overhang, so a projecting windowsill doesn't get trimmed flush.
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
 function split(x,y,z,w,h,d,visit){
   for(const {X,Y,Z,part} of cells){
     const x0=Math.max(x-w/2,X.lo),x1=Math.min(x+w/2,X.hi)
     const y0=Math.max(y-h/2,Y.lo),y1=Math.min(y+h/2,Y.hi)
     const z0=Math.max(z-d/2,Z.lo),z1=Math.min(z+d/2,Z.hi)
     if(x1-x0>.0001&&y1-y0>.0001&&z1-z0>.0001)
       visit(part,(x0+x1)/2,(y0+y1)/2,(z0+z1)/2,x1-x0,y1-y0,z1-z0)
   }
 }
 return {cells,pick,split}
}
