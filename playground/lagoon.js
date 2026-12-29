import {pearls} from './catalog.js'
import {inner} from './countryside.js'
import {ocean,span} from './ocean.js'
import {seaSurface} from './sea-surface.js'
import * as T from 'three'
import {sound} from './audio.js'

// Each water row spans the original irregular grid. Intersect the six
// camera half-spaces with its entire range of z and wave heights to get
// a conservative x interval. Keep the original triangles and draw order.
function clipWater(sea,waves){
 const grid=sea.geometry,source=grid.index.array,n=grid.parameters.widthSegments
 const edge=Float32Array.from({length:n+1},(_,i)=>grid.attributes.position.getX(i))
 const height=waves.reduce((h,[a])=>h+Math.abs(a),0)
 const frustum=new T.Frustum(),pv=new T.Matrix4(),views=[]
 // The square grid uses identical x and z coordinates. Find the cell
 // containing x, retaining both outermost strips up to the far plane.
 function cell(x){
   let lo=0,hi=n
   while(hi-lo>1){
     const mid=(lo+hi)>>1
     if(edge[mid]>x)hi=mid
     else lo=mid
   }
   return lo
 }
 // Three binds the index buffer after this callback. Separate buffers
 // keep a stationary camera's selection valid when another player turns.
 sea.onBeforeRender=(_,scene,camera)=>{
   const slot=scene.userData.viewport||0
   const view=views[slot]??={
     index:new T.BufferAttribute(new Uint16Array(source.length),1).setUsage(T.DynamicDrawUsage),
     matrix:new T.Matrix4(),count:0
   }
   pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse).multiply(sea.matrixWorld)
   if(!view.matrix.equals(pv)){
     view.matrix.copy(pv)
     frustum.setFromProjectionMatrix(pv)
     const index=view.index
     let count=0
     for(let row=0;row<n;row++){
       let left=edge[0],right=edge[n]
       for(const plane of frustum.planes){
         const {x,y,z}=plane.normal
         // Include 5 cm for rounding at distant world coordinates.
         const best=plane.constant+Math.abs(y)*height+z*edge[z>0?row+1:row]+.05
         if(x>0)left=Math.max(left,-best/x)
         else if(x<0)right=Math.min(right,-best/x)
         else if(best<0){left=Infinity;break}
       }
       if(left>edge[n]||right<edge[0])continue
       const start=6*(row*n+cell(left)),end=6*(row*n+cell(right)+1)
       if(start>=end)continue
       index.array.set(source.subarray(start,end),count)
       count+=end-start
     }
     if(count){
       index.clearUpdateRanges()
       index.addUpdateRange(0,count)
       index.needsUpdate=true
     }
     view.count=count
   }
   grid.setIndex(view.index)
   grid.setDrawRange(0,view.count)
 }
}

// Only the current swimmer's viewport sees the submerged scenery.
export function lagoon({root,site,group,box,egg}){
 // The graphics and buoyancy share these wave trains. Evaluate the mesh
 // on the GPU once per view, and sample the field only at moving bodies.
 // Fit an integer number of wavelengths across the ocean so a wrap
 // leaves the waterline and its slope continuous in both directions.
 const unit=2*Math.PI/span,periodic=k=>Math.round(k/unit)*unit
 const waves=[[.125,.48,.21,1.8],[.073,-.33,.68,2.24],[.037,.85,-.44,2.67]]
   .map(([a,k,l,w])=>[a,periodic(k),periodic(l),w])
 const clock={value:0},trails=new Map(),foam=[]
 let dt=1/90
 const {material,reflect}=seaSurface(site,clock,waves)
 // Normal wave detail inside 42 m. Sparser rings reach past the fog
 // and far plane. Snap by two cells so the visible lattice never swims.
 const grid=new T.PlaneGeometry(108,108,108,108).rotateX(-Math.PI/2)
 const stretch=v=>{
   const d=Math.abs(v)
   const r=d<=34?d*1.25:d<=48?42.5+(d-34)*2.5:d<=53?77.5+(d-48)*5:164
   return Math.sign(v)*r
 }
 const attr=grid.attributes.position
 for(let i=0;i<attr.count;i++)attr.setXYZ(i,stretch(attr.getX(i)),0,stretch(attr.getZ(i)))
 const sea=new T.Mesh(grid,material)
 clipWater(sea,waves)
 function center(camera){
   const {x,z}=camera.position
   sea.position.x=Math.round(x/2.5)*2.5;sea.position.z=Math.round(z/2.5)*2.5
   sea.updateMatrixWorld()
 }
 sea.name='Lagoon';sea.position.y=-.98;sea.receiveShadow=true;root.add(sea)
 const wake=new T.InstancedMesh(new T.RingGeometry(.868,1,18,1,0,Math.PI),
   new T.MeshBasicMaterial({color:0xe2ffff,transparent:true,opacity:.72,side:T.DoubleSide,depthWrite:false}),64)
 wake.count=0;wake.frustumCulled=false;root.add(wake)
 const pen=new T.Object3D()
 function mount(surface,on){
   for(const g of surface.children)g.visible=!on
 }
 function level(x,z){
   let y=-.98
   for(const [a,k,l,w] of waves)y+=a*Math.sin(k*x+l*z+w*clock.value)
   return y
 }
 function trail(b,stern=0){
   const {x,z}=b.position,v=b.velocity
   if(Math.hypot(v.x,v.z)<.85||clock.value<(trails.get(b)||0))return
   trails.set(b,clock.value+(stern?.069:.119))
   if(foam.length>=64)foam.shift()
   const angle=Math.atan2(v.x,v.z)
   foam.push({x:x-Math.sin(angle)*stern,z:z-Math.cos(angle)*stern,angle,stern,birth:clock.value})
 }
 function step(delta){
   dt=delta;clock.value+=dt
   while(foam.length&&clock.value-foam[0].birth>1.16)foam.shift()
 }
 function wakes(){
   wake.count=foam.length
   for(let i=0;i<foam.length;i++){
     const {x,z,birth,angle,stern}=foam[i],age=clock.value-birth,r=.27+.57*age+stern*(.31+.27*age)
     pen.position.set(x,level(x,z)+.081,z)
     pen.rotation.set(-Math.PI/2,angle,0,'YXZ')
     pen.scale.set(r,.46*r,1);pen.updateMatrix();wake.setMatrixAt(i,pen.matrix)
   }
   if(foam.length)wake.instanceMatrix.needsUpdate=true
 }
 function reset(){
   trails.clear();foam.length=wake.count=clock.value=0
 }
 const {left,right,top,bottom}=ocean
 // A river bridge leaves room for swimmers below it. Bluewater's
 // low deck blocks the surface until a plank breaks away.
 function offshore(x,z){
   if(inner(x,z))return !site.at(x,z)
   if(site.countryside.height(x,z)!=null)return false
   const tile=site.at(x,z)
   return !tile?.hp||!tile.floor.pier
 }
 function float(b,fx){
   const {x,y,z}=b.position
   if(y>0||y< -4||b.loadedBy||b.teamLoad||!b.piece?.cargo||!offshore(x,z))return false
   const v=b.velocity,depth=level(x,z)+.12-y
   if(depth<-.36)return false
   if(v.y< -4.6){
     fx.burst(b.position,'splash',.68);sound('water',.48,1.17)
     v.y*=.31
   }
   // The spring balances gravity at the waterline. Drag is relative to
   // the traveling swell so a thrown crate slows down and keeps bobbing.
   v.y+=dt*(16+T.MathUtils.clamp(49*depth-9*v.y,-28,43))
   v.x+=dt*(.24*Math.cos(z*.44+clock.value)-1.44*v.x)
   v.z+=dt*(.28*Math.sin(x*.31+clock.value)-1.44*v.z)
   b.angularVelocity.scale(Math.exp(-2.2*dt),b.angularVelocity)
   trail(b)
   return true
 }
 const depths=group(root),fish=[],fog=new T.Fog(0x108294,3,26)
 depths.visible=false
 // A downward-facing surface keeps the sky out of the diver's camera.
 const width=right-left+320,depth=bottom-top+320,cx=(left+right)/2,cz=(top+bottom)/2
 const underside=new T.Mesh(new T.PlaneGeometry(width,depth),new T.MeshBasicMaterial({color:0x42c8d1}))
 underside.rotation.x=Math.PI/2;underside.position.set(cx,-1,cz)
 depths.add(underside)
 box(depths,0xd3c58f,cx,-6.79,cz,width,1,depth)
 const reefs=pearls.filter(p=>p.y<0).map(p=>[p.x,p.z])
 for(const [x,z] of reefs){
   const wreck=group(depths,x+2,-5.75,z-3)
   wreck.rotation.z=-.22
   box(wreck,0x985032,0,0,0,4,.65,1.8)
   for(let i=0;i<6;i++)for(const d of [-1,1])box(wreck,0xe29b59,-1.8+i*.72,.54,d*.87,.57,1.14,.18)
   box(wreck,0x743c30,0,1.5,0,.2,3,.2)
   box(wreck,0xffc346,.78,2.52,0,1.44,.6,.1)
   for(let i=0;i<18;i++){
     const a=i*2.39,r=3+i%7
     const coral=group(depths,x+Math.sin(a)*r,-6.18,z+Math.cos(a)*r)
     egg(coral,i%2?0x3e939a:0x317987,0,0,0,.8,.58,.76)
     for(const s of [-1,0,1])egg(coral,[0xfe767e,0xffb620,0xa958be][i%3],s*.34,.57,0,.16,1.13-.36*Math.abs(s),.16).rotation.z=-s*.49
   }
   for(let j=0;j<6;j++){
     const g=group(depths)
     egg(g,j%2?0xffbe29:0x36d8cf,0,0,0,.32,.17,.1)
     box(g,0xff743a,-.34,0,0,.18,.18,.09).rotation.z=.76
     egg(g,0x10385e,.19,.04,0,.04,.04,.11)
     fish.push({g,x,z,j})
   }
 }
 function pose(t){
   wakes()
   for(const {g,x,z,j} of fish){
     const a=t*.54+j*.44,r=3+j%3
     g.position.set(x+Math.sin(a)*r,-3.6+Math.sin(t+j),z+Math.cos(a)*r)
     g.rotation.y=a+Math.sin(t*7+j)*.12
   }
 }
 function draw(scene,camera,renderer,surface){
   const oldFog=scene.fog,oldSky=scene.background
   surface.visible=sea.visible=wake.visible=false;depths.visible=true
   scene.fog=fog;scene.background=fog.color
   renderer.render(scene,camera)
   scene.fog=oldFog;scene.background=oldSky
   surface.visible=sea.visible=wake.visible=true;depths.visible=false
 }
 function enter(p){
   if(!offshore(p.pos.x,p.pos.z))return false
   p.swim={breath:18,t:0,depth:-.97}
   p.core.velocity.scale(.26,p.core.velocity)
   return true
 }
 function paddle(p,x,z,dive,jump,dt){
   const {pos,core,swim:s}=p,v=core.velocity
   s.t+=dt
   if(pos.y< -1.6)s.breath=Math.max(0,s.breath-dt)
   else s.breath=Math.min(18,s.breath+dt*6)
   if(s.breath<=0)s.rise=true
   if(pos.y> -1.27&&s.breath>5)s.rise=false
   if(jump&&pos.y> -1.6){
     // Start the whole swimmer upward. Drag from submerged limbs made
     // otherwise identical jumps depend on the last stroke and solver order.
     p.swim=null;v.y=9.8
     for(const {b} of p.limbs)b.velocity.y=v.y
     sound('water',.4,1.27,p.pan)
     return
   }
   if(jump||s.rise)s.depth=-.94
   else if(dive)s.depth=Math.max(-5.34,s.depth-3.6*dt)
   const f=(p.running?6:4.7)/Math.max(1,Math.hypot(x,z))
   v.x+=(x*f-v.x)*.18;v.z+=(z*f-v.z)*.18
   // Keep divers in open water, including at the lip of an intact dock.
   const wall=(x,z)=>inner(x,z)?site.at(x,z)?.hp:!offshore(x,z)
   for(const axis of ['x','z']){
     const dx=axis==='x'?Math.sign(v.x)*.6:0,dz=axis==='z'?Math.sign(v.z)*.6:0
     if(wall(pos.x+dx,pos.z+dz))v[axis]=0
   }
   const bob=T.MathUtils.clamp((s.depth+2.6)/1.5,0,1)
   const target=s.depth+bob*(level(pos.x,pos.z)+.98)
   v.y+=(T.MathUtils.clamp((target-pos.y)*6,-4,5)-v.y)*.45+16*dt
   if(pos.y> -1.42)trail(core)
   p.hint=s.depth< -1.5?'Air '+Math.ceil(s.breath)+'s · Jump to surface':'Swim · Hold Tumble to dive · Jump ashore'
 }
 return {pose,draw,reflect,center,enter,offshore,paddle,reefs,step,reset,mount,float,level,trail,wake}
}
