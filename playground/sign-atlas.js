import * as T from 'three'

// Store nearby signs in one mesh per district. Every cut across a wall
// still owns its own four corners, so punching out a panel leaves a hole.
export function signAtlas(root){
 const pages=[]
 const cols=3,rows=16,stepX=528,stepY=112
 function add(canvas,background,x,y,w){
   let page=pages.at(-1)
   if(!page||page.count===cols*rows){
     const surface=document.createElement('canvas')
     surface.width=cols*stepX;surface.height=rows*stepY
     page={surface,ctx:surface.getContext('2d'),count:0,cells:new Map()}
     pages.push(page)
   }
   const i=page.count++,ox=i%cols*stepX,oy=Math.floor(i/cols)*stepY
   // Leave a margin of the sign's own paint around the type at lower mips.
   page.ctx.fillStyle='#'+background.toString(16).padStart(6,'0')
   page.ctx.fillRect(ox,oy,stepX,stepY)
   page.ctx.drawImage(canvas,ox+8,oy+8)
   return (part,a,b,z,width,height)=>{
     const cell=Math.floor(a/42)*1024+Math.floor(z/42)
     if(!page.cells.has(cell))page.cells.set(cell,[])
     const item={on:true,coords:[],uv:[],update:null}
     page.cells.get(cell).push(item)
     const scale=canvas.width/w
     for(const dx of [-width/2,width/2])for(const dy of [-height/2,height/2]){
       item.coords.push(a+dx,b+dy,z)
       const u=(ox+stepX/2+(a+dx-x)*scale)/page.surface.width
       const v=1-(oy+stepY/2-(b+dy-y)*scale)/page.surface.height
       item.uv.push(u,v)
     }
     part.extras.push({set visible(on){
       if(on===item.on)return
       item.on=on;item.update?.()
     }})
   }
 }
 function build(){
   for(const {surface,cells} of pages){
     const map=new T.CanvasTexture(surface);map.colorSpace=T.SRGBColorSpace
     const material=new T.MeshBasicMaterial({map})
     for(const signs of cells.values()){
       const g=new T.BufferGeometry()
       g.setAttribute('position',new T.Float32BufferAttribute(signs.flatMap(s=>s.coords),3))
       g.setAttribute('uv',new T.Float32BufferAttribute(signs.flatMap(s=>s.uv),2))
       g.setIndex(new T.Uint16BufferAttribute(signs.length*6,1))
       function update(){
         let count=0
         for(let i=0;i<signs.length;i++)if(signs[i].on){
           const n=i*4
           g.index.array.set([n,n+2,n+1,n+1,n+2,n+3],count)
           count+=6
         }
         g.setDrawRange(0,count);g.index.needsUpdate=true
       }
       for(const entry of signs)entry.update=update
       update()
       root.add(new T.Mesh(g,material))
     }
   }
 }
 return {add,build}
}
