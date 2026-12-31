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

// Multisampling can pick up the vertical wall between two flush slabs,
// particularly looking nearly parallel to a seam. Keep the exposed sides
// and suppress only fully covered ones. This runs once when building the
// district. Four bits in the last texel correspond to local +X,-X,+Z,-Z.
export function pavementEdges(map){
 const lines=new Map(),data=map.image.data
 const key=v=>Math.round(v*10000)
 let uploaded=false
 map.onUpdate=()=>{uploaded=true}
 function add(id,m,part){
   const deck=part.kind==='mountain road'||part.kind==='ridge bridge'
   // Include the base slabs and the thin paint clipped to their tiles.
   if(!deck&&(!part.floor||part.floor.terrain||(m[5]>.09&&m[5]!==1.24)))return
   // The deck can climb along local X and turn through a right angle.
   // Use its actual upper rim, including rotation about the slab center.
   for(const axis of [0,8]){
     const along=8-axis,across=Math.abs(m[axis])>Math.abs(m[axis+2])?0:2
     const u=2-across
     if(Math.abs(m[axis+u])>1e-6||Math.abs(m[along+across])>1e-6)return
     const mid=m[12+u]+m[4+u]/2,span=Math.abs(m[along+u])/2
     const lo=key(mid-span),hi=key(mid+span)
     const grade=m[along+1]/m[along+u]
     for(const sign of [1,-1]){
       const plane=m[12+across]+(m[4+across]+sign*m[axis+across])/2
       const y=m[13]+(m[5]+sign*m[axis+1])/2
       const line=[across,key(plane),key(y-grade*mid),key(grade),key(m[5])].join()
       let sides=lines.get(line)
       if(!sides)lines.set(line,sides=[[],[]])
       const bit=(axis?4:1)*(sign===1?1:2)
       sides[sign*m[axis+across]>0?1:0].push({id,bit,lo,hi,part})
     }
   }
 }
 class Cover{
   constructor(index,bit,neighbors){
     this.index=index;this.bit=bit;this.neighbors=neighbors
   }
   set visible(on){
     const {index,bit,neighbors}=this
     if(on&&neighbors)on=neighbors.every(p=>p.g.visible)
     const mask=data[index]-1
     if(!!(mask&bit)===on)return
     data[index]=1+(mask^bit)
     // Do not turn the initial upload into a partial one if damage is
     // restored before the first frame. Later changes touch one texel.
     if(uploaded){
       map.addUpdateRange(index-3,4)
       map.needsUpdate=true
     }
   }
 }
 function cover(edges,opposite){
   let i=0
   for(const {lo,hi,id,part,bit} of edges){
     while(i<opposite.length&&opposite[i].hi<=lo)i++
     let end=lo,j=i
     while(j<opposite.length&&opposite[j].lo<=end&&end<hi)
       end=Math.max(end,opposite[j++].hi)
     if(end<hi)continue
     const index=id*16+15
     data[index]+=bit
     // At T junctions, losing any tile along the edge reveals the wall.
     const neighbors=j===i+1?null:opposite.slice(i,j).map(e=>e.part).filter(p=>p!==part)
     const wall=new Cover(index,bit,neighbors)
     for(let k=i;k<j;k++)if(opposite[k].part!==part)opposite[k].part.extras.push(wall)
   }
 }
 function finish(){
   for(const [a,b] of lines.values()){
     if(!a.length||!b.length)continue
     a.sort((x,y)=>x.lo-y.lo);b.sort((x,y)=>x.lo-y.lo)
     cover(a,b);cover(b,a)
   }
   lines.clear()
 }
 return {add,finish}
}
