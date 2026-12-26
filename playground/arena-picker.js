import * as T from 'three'

// Render the real arena into a small offscreen target only when the selection
// changes. Never install preview bodies or advance the live match clock.
export function setupPicker(arenas,renderer){
 const $=id=>document.getElementById(id)
 const select=$('level'),canvas=$('arenaView'),ctx=canvas.getContext('2d')
 const rules=$('rules')
 const tips={
   meteor:'Dodge the red circles. Meteors blast through the floor. Last survivor wins.',
   bomb:'Tag a rival to pass the bomb before it explodes. Last survivor wins.',
   crown:'Hold the crown for 12 seconds in total. Hit the leader to steal it.',
   smash:'Break the floor with kicks and knock rivals into the sea. Last survivor wins.'
 }
 rules.onchange=()=>$('ruleTip').textContent=tips[rules.value]
 rules.onchange()
 const {width,height}=canvas
 const {maps,firstNew}=arenas
 for(let id=1;id<maps.length;id++){
   const m=maps[id]
   select.add(new Option(m.name+(m.xl?' · XL':''),id))
 }
 const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,240)
 const sun=new T.DirectionalLight(0xfffaf0,2.4)
 sun.position.set(-5,9,4)
 scene.add(sun,new T.HemisphereLight(0xe6fcff,0xa6c8ea,1.95))
 const water=new T.Mesh(new T.PlaneGeometry(200,200),new T.MeshBasicMaterial({color:0x28bdd2}))
 water.rotation.x=-Math.PI/2;water.position.y=-1;scene.add(water)
 const waves=new T.InstancedMesh(new T.BoxGeometry(),new T.MeshBasicMaterial({color:0x77e2e8}),420)
 const transform=new T.Matrix4()
 for(let i=0;i<420;i++){
   const radius=4+38*(i/420)**2
   transform.makeScale(.38+i%6*.24,.02,.1).setPosition(Math.sin(i*2.4)*radius,-.96,Math.cos(i*2.4)*radius)
   waves.setMatrixAt(i,transform)
 }
 scene.add(waves)
 let target
 const pixels=new Uint8Array(width*height*4),image=ctx.createImageData(width,height)
 function preview(id){
   const {root,tiles}=arenas.load(id)
   const original=root.parent,visible=root.visible
   const bounds=new T.Box3()
   // Fit the projected corners of playable tiles, excluding distant scenery.
   camera.position.set(44,100,77);camera.lookAt(0,0,0);camera.updateMatrixWorld()
   for(const {g,w,d} of tiles){
     for(const sx of [-1,1])for(const sz of [-1,1]){
       const corner=g.position.clone()
       corner.x+=sx*w/2;corner.z+=sz*d/2
       bounds.expandByPoint(corner.applyMatrix4(camera.matrixWorldInverse))
     }
   }
   const size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3())
   const ratio=width/height,half=Math.max(size.y,size.x/ratio)*.57
   camera.left=center.x-half*ratio;camera.right=center.x+half*ratio
   camera.top=center.y+half;camera.bottom=center.y-half
   camera.updateProjectionMatrix()
   if(!target){
     target=new T.WebGLRenderTarget(width,height,{samples:2})
     target.texture.colorSpace=T.SRGBColorSpace
   }
   const previous=renderer.getRenderTarget()
   try{
     root.visible=true;scene.add(root)
     renderer.setRenderTarget(target);renderer.render(scene,camera)
     renderer.readRenderTargetPixels(target,0,0,width,height,pixels)
     const stride=width*4
     for(let i=0;i<height;i++)image.data.set(pixels.subarray(i*stride,(i+1)*stride),(height-1-i)*stride)
     ctx.putImageData(image,0,0)
   }finally{
     renderer.setRenderTarget(previous);original.add(root);root.visible=visible
   }
 }
 function update(){
   const value=Number(select.value),id=value>0?value:value===-2?firstNew:1
   if(value===0){
     $('arenaName').textContent='All arenas'
     $('arenaNo').textContent='Shuffle · '+(maps.length-1)
     $('arenaTip').textContent='Play every arena once in random order, then reshuffle.'
     $('arenaDrop').hidden=true
     const sheet=document.createElement('canvas'),out=sheet.getContext('2d')
     sheet.width=width;sheet.height=height
     out.fillStyle='#153554';out.fillRect(0,0,width,height)
     ;[1,11,7,18].forEach((choice,i)=>{
       preview(choice)
       out.drawImage(canvas,i%2*(width/2+2),Math.floor(i/2)*(height/2+2),width/2-2,height/2-2)
     })
     ctx.drawImage(sheet,0,0)
     return
   }
   const m=maps[id]
   $('arenaName').textContent=m.name
   $('arenaNo').textContent=value>0?id+' / '+(maps.length-1):'First of '+(maps.length-id)
   $('arenaTip').textContent=m.tip
   $('arenaDrop').hidden=!m.drops
   preview(id)
 }
 function cycle(dir){
   select.selectedIndex=(select.selectedIndex+select.length+dir)%select.length
   update()
 }
 $('arenaPrev').onclick=()=>cycle(-1)
 $('arenaNext').onclick=()=>cycle(1)
 select.onchange=update
 $('setup').addEventListener('keydown',e=>{
   if(e.target!==select||!['ArrowRight','ArrowLeft'].includes(e.code))return
   e.preventDefault();cycle(e.code==='ArrowRight'?1:-1)
 })
 return update
}
