require('./browser-scenarios.cjs')(`
{
 $('explore').click()
 const root=bay.root,check=(ok,msg)=>{if(!ok)throw Error(msg)}
 const draw=(x,y,z)=>{
   camera.position.set(x,y+1,z+4);camera.lookAt(x,y,z)
   renderer.shadowMap.enabled=false;renderer.setSize(300,192)
   renderer.render(scene,camera)
 }
 // Inspect live draws, not the cached full list of scenery transforms.
 function shown(x,y,z){
   const matrix=new T.Matrix4()
   for(const g of root.children){
     if(!g.isInstancedMesh||!g.visible)continue
     for(let i=0;i<g.count;i++){
       g.getMatrixAt(i,matrix)
       const m=matrix.elements
       if(Math.abs(x-m[12])<.001&&Math.abs(y-m[13])<.001&&Math.abs(z-m[14])<.001)return true
     }
   }
   return false
 }
 function remove(part){
   const b=part.bodies[0]
   wreck.hit(b,part.hp,b.position);wreck.flush(activeProps,players,bay.broken)
   check(!part.hp&&!b.world,'piece still in the world')
 }
 window.gameScenarios={
   shop(){
     const terminal=[9.73,1.407,7.75],bag=[8.306,1.33,7.82]
     draw(...terminal)
     check(bay.shop.open&&shown(...terminal)&&shown(...bag),'missing counter details')
     remove(bay.shop.till);draw(...terminal)
     check(!bay.shop.open&&!shown(...terminal)&&!shown(...bag),'floating register')
     bay.site.restore(bay.shop.till);draw(...terminal)
     check(bay.shop.open&&shown(...terminal)&&shown(...bag),'register not rebuilt')
   },
   flats(){
     const panel=x=>bay.site.pieces.find(k=>k.kind==='wall'&&k.g.position.distanceTo(new T.Vector3(x,6.3,-55.83))<.001)
     const left=panel(-56),right=panel(-54),a=[-56,6.3,-55.639],b=[-54,6.3,-55.639]
     draw(...a)
     check(left&&right&&shown(...a)&&shown(...b),'paired prints')
     remove(left);draw(...a)
     check(!shown(...a)&&shown(...b)&&right.hp>0,'wrong print removed')
     bay.site.restore(left);draw(...a)
     check(shown(...a)&&shown(...b),'studio art not restored')
   }
 }
}
`)
