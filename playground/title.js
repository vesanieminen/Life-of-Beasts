import * as T from 'three'

// A separate, static title scene keeps the game frozen behind the menu.
// Reframe the pier for each aspect ratio and redraw only on entry or resize.
export function makeTitle({mascot,props,group,box,egg,cyl,mesh}){
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(36,1,.08,120)
 const sky=document.createElement('canvas');sky.width=2;sky.height=256
 const ctx=sky.getContext('2d'),wash=ctx.createLinearGradient(0,0,0,256)
 wash.addColorStop(0,'#2ea9f9');wash.addColorStop(.47,'#b9f4ff');wash.addColorStop(1,'#93e4ff')
 ctx.fillStyle=wash;ctx.fillRect(0,0,2,256)
 scene.background=new T.CanvasTexture(sky);scene.background.colorSpace=T.SRGBColorSpace
 scene.fog=new T.Fog(0xc0f4ff,12,56)
 const ivory=0xfffae9,red=0xff3d35,blue=0x1870a3,gold=0xffb420,brown=0x99502d,navy=0x19334e
 scene.add(new T.HemisphereLight(0xfffaff,0xffdbac,1.98))
 const light=new T.DirectionalLight(0xfff6d8,2.38)
 light.position.set(-5,8,5);light.castShadow=true
 Object.assign(light.shadow.camera,{left:-7,right:7,top:7,bottom:-7,near:.1,far:23})
 light.shadow.mapSize.set(1536,1536);light.shadow.normalBias=.012;scene.add(light)
 box(scene,0x06bfd2,0,-.82,-12,150,.14,100).castShadow=false
 for(let i=0;i<145;i++)box(scene,i%3?0x69eaec:ivory,Math.cos(i*44)*17,-.74,-.7-i*.106,.29+i%5*.23,.013,.067).castShadow=false
 for(let i=-6;i<=6;i++){
   const x=i*6,z=-30-Math.abs(i%3)*3
   egg(scene,0x53b09c,x,-2,z,7,5+(i*i)%5,7)
   egg(scene,0x8dd872,x,1,z,5,3+(i*i)%5,6)
 }
 for(let i=-5;i<6;i++)for(let j=-2;j<=2;j++){
   egg(scene,ivory,i*8+j*1.35,3.8+(i*i%7)-Math.abs(j)*.34,-21+i%3,2.18,1.61-Math.abs(j)*.48,1.8)
 }
 const town=group(scene,0,-.32,-15)
 box(town,0xf2bc74,0,0,0,25,.86,5)
 for(let i=-5;i<=5;i++){
   const x=i*2.18,h=1.4+(i*i%4)*.35
   const c=[0xffae57,0xff7370,0x12c6ae,0xffd251][(i+5)%4]
   box(town,ivory,x,h/2,.27,2,h,2)
   box(town,c,x,h,.27,2.15,.35,2.3)
   box(town,c,x,h+.25,.27,1.88,.27,1.9)
   for(let j=-1;j<=1;j++)box(town,blue,x+j*.58,h-.65,1.29,.34,.57,.1)
   egg(town,0x41b64f,x+1,h+.25,-1,.86,1.18,1)
 }
 const island=group(scene,0,0,-12)
 island.scale.setScalar(.81)
 egg(island,0xffc777,0,-.9,0,4.35,1.1,3)
 egg(island,0x83ce53,0,-.38,0,3.92,1.1,2.87)
 for(let i=0;i<5;i++)cyl(island,i%2?red:ivory,0,1.04+i*.71,0,.86-i*.073,.72,.79-i*.073)
 cyl(island,navy,0,4.27,0,.77,.17)
 cyl(island,gold,0,4.71,0,.46,.74)
 for(const s of [-1,1])cyl(island,navy,s*.42,4.7,.16,.047,.8)
 cyl(island,red,0,5.25,0,.78,.51,.035)
 egg(island,navy,0,5.55,0,.082)
 for(let i=0;i<3;i++)egg(island,0x209265,1+i*.7,.6,0,.83,1.14-i*.16,.73)
 for(let i=0;i<2;i++)box(island,navy,0,1.55+i*1.46,.82-i*.14,.25,.43,.09)
 const boat=group(scene,0,-.56,-6.8)
 cyl(boat,red,0,0,0,.83,.47,1.13).scale.z=.54
 cyl(boat,ivory,0,.25,0,1.13,.14,1.18).scale.z=.54
 cyl(boat,brown,0,1.28,0,.032,2.2)
 for(let i=0;i<2;i++){
   const s=i?1:-1
   const sail=new T.Shape()
   sail.moveTo(.06*s,.48);sail.lineTo(.9*s,.48);sail.lineTo(.06*s,i?2.36:1.88)
   const cloth=mesh(boat,new T.ShapeGeometry(sail),i?ivory:gold,0,0,0)
   cloth.material=new T.MeshStandardMaterial({color:i?ivory:gold,side:T.DoubleSide})
 }
 const dock=group(scene)
 dock.rotation.y=-.19
 for(let i=0;i<23;i++){
   const z=-1.52+i*.34
   box(dock,[0xf1ad64,0xffc774,0xf2b56c][i%3],0,-.106,z,21,.21,.337,.017)
   for(let j=-3;j<=3;j++)cyl(dock,0xb97844,j*2.55,.002,z,.017,.007)
 }
 const bollard=group(dock)
 for(let i=0;i<2;i++){
   const x=i*1.12,h=1.2-i*.23
   cyl(bollard,brown,x,h*.5,0,.215,h)
   cyl(bollard,ivory,x,h-.02,0,.233,.12)
   for(let j=0;j<3;j++)cyl(bollard,0xffd889,x,h-.25-j*.053,0,.225,.048)
 }
 for(let j=0;j<8;j++){
   const tube=new T.TorusGeometry(.35,.113,12,10,Math.PI/4+.002)
   mesh(bollard,tube,j%2?ivory:red,0,.58,.235).rotation.z=j*Math.PI/4+.39
 }
 const toy=props[0].g.clone();dock.add(toy)
 const crate=props[3].g.clone();dock.add(crate)
 const hero=group(scene);hero.add(mascot);hero.rotation.y=-.36
 const bunting=group(scene,0,0,-3)
 for(let i=0;i<30;i++){
   const x=(i-14)*.72,y=.032*x*x
   box(bunting,brown,x,y,0,.78,.025,.02).rotation.z=.064*x
   const flag=mesh(bunting,new T.ConeGeometry(.314,.56,3),[red,gold,0x129cb0,ivory][i%4],x,y-.27,0)
   flag.rotation.z=Math.PI+.064*x
 }
 return function draw(renderer,aspect){
   const narrow=aspect<.84
   const distance=narrow?9:5.26
   const width=distance*.65*aspect
   hero.position.set(narrow?0:width*.201,0,0)
   camera.position.set(0,narrow?2.27:1.68,distance)
   camera.lookAt(0,narrow?1.07:1.14,0)
   camera.aspect=aspect;camera.updateProjectionMatrix()
   bollard.position.set(hero.position.x+.97,0,-1.19)
   toy.position.set(hero.position.x+.93,.46,.23);toy.rotation.z=-.49
   crate.position.set(hero.position.x-1.26,.4,-1.04);crate.scale.setScalar(.8);crate.rotation.y=.23
   island.position.x=(distance+12)*.65*aspect*(narrow?.32:.402)
   town.position.x=-11
   boat.position.x=(distance+6.8)*.65*aspect*(narrow?-.26:.021)
   bunting.position.set(width*.32,narrow?3.73:3.26, -3)
   renderer.setScissorTest(false)
   renderer.setViewport(0,0,innerWidth,innerHeight)
   renderer.shadowMap.needsUpdate=true
   renderer.render(scene,camera)
 }
}
