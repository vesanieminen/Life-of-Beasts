// Lay a set of rectangular strips once, even at T-junctions and crossings.
// Keep the original centerlines for traffic, lane markings and the map.
// The caller still splits the visible surface at destructible tile edges.
export function pave(strips,paint){
 function cut(left,right,back,front,index){
   if(right-left<.0001||front-back<.0001)return
   for(let i=index-1;i>=0;i--){
     const [x,z,w,d]=strips[i]
     const l=Math.max(left,x-w/2),r=Math.min(right,x+w/2)
     const b=Math.max(back,z-d/2),f=Math.min(front,z+d/2)
     if(l>=r||b>=f)continue
     cut(left,right,back,b,i)
     cut(left,right,f,front,i)
     cut(left,l,b,f,i)
     cut(r,right,b,f,i)
     return
   }
   paint((left+right)/2,(back+front)/2,right-left,front-back)
 }
 strips.forEach(([x,z,w,d],i)=>cut(x-w/2,x+w/2,z-d/2,z+d/2,i))
}
