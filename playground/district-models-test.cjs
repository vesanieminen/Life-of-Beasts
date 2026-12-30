// The district skips whole models only when their bounds exclude both
// the current camera and the shared shadow pass. Check the actual geometry,
// including moving parts, then exercise the lazy update across local views.
require('./browser-scenarios.cjs')(`
 $('explore').click()
 const root=bay.root
 const check=(ok,message)=>{if(!ok)throw Error(message)}
 const glass=root.children.find(m=>m.userData.selectGlass)
 const intactGlass=glass.instanceMatrix.array.slice()
 window.gameScenarios={
   glazing(){
     const pv=new T.Matrix4(),clip=new T.Frustum(),buffers=new Set()
     const matrix=new T.Matrix4(),other=new T.Matrix4(),box=new T.Box3()
     const plane=new T.Box3(new T.Vector3(-.5,-.5,0),new T.Vector3(.5,.5,0))
     const eye=new T.PerspectiveCamera(49,1.6,.05,160)
     let submitted=0
     for(let i=0;i<16;i++){
       // Visit the fourth slot first, then turn every camera independently.
       const slot=3-i%4
       eye.position.set(44*Math.sin(i),4+slot*2,53*Math.cos(i))
       eye.rotation.set(-.22,i*.96,0)
       eye.updateMatrixWorld()
       pv.multiplyMatrices(eye.projectionMatrix,eye.matrixWorldInverse)
       clip.setFromProjectionMatrix(pv)
       glass.userData.selectGlass(clip,slot,pv)
       const buffer=glass.instanceMatrix
       buffers.add(buffer)
       let next=0
       for(let j=0;j<intactGlass.length;j+=16){
         matrix.fromArray(intactGlass,j)
         const visible=clip.intersectsBox(box.copy(plane).applyMatrix4(matrix))
         const same=next<glass.count&&matrix.equals(other.fromArray(buffer.array,16*next))
         check(!visible||same,'missing glass')
         if(same)next++
       }
       check(next===glass.count,'wrong pane order')
       submitted+=next
       const version=buffer.version
       glass.userData.selectGlass(clip,slot,pv)
       check(buffer.version===version,'stationary glass upload')
     }
     check(buffers.size===4&&submitted>0&&submitted<intactGlass.length/2,'glass not culled separately')
   },
   bounds(){
     const sphere=new T.Sphere()
     for(let step=0;step<7;step++){
       for(let i=0;i<35;i++)tick()
       bay.pose(players)
       root.updateMatrixWorld(true)
       let models=0,meshes=0
       for(const g of root.children){
         const radius=g.userData.viewRadius
         if(!radius)continue
         models++
         g.traverse(m=>{
           if(!m.geometry)return
           check(m.frustumCulled,'uncullable child '+m.name)
           if(!m.geometry.boundingSphere)m.geometry.computeBoundingSphere()
           sphere.copy(m.geometry.boundingSphere).applyMatrix4(m.matrixWorld)
           const reach=sphere.center.distanceTo(g.position)+sphere.radius
           check(reach<=radius,'outside model '+[g.name,g.position.toArray(),m.name,reach,radius])
           meshes++
         })
       }
       check(models>250&&meshes>1500,'insufficient model coverage '+[models,meshes])
     }
   },
   shadowLists(){
     const map=renderer.shadowMap,auto=map.autoUpdate,needs=map.needsUpdate
     const matrix=new T.Matrix4(),bounds=new T.Box3()
     const revisions=new Map(),placed=new T.Matrix4()
     let movingCulled=0
     let packed=0,dynamic=0,behind=0,reused=0,culled=0
     map.autoUpdate=false
     try{
       for(let turn=0;turn<12;turn++){
         const slot=Math.floor(turn/2)%4
         scene.userData.viewport=slot
         camera.position.set(6*slot,5,8)
         camera.rotation.set(-.3,slot*1.52,0)
         camera.updateMatrixWorld()
         map.needsUpdate=true
         scene.onBeforeRender(renderer,scene,camera)
         const frustum=sun.shadow.getFrustum()
         const view=new T.Frustum().setFromProjectionMatrix(
           new T.Matrix4().multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse))
         for(const m of root.children){
           if(!m.visible||!m.castShadow||!m.userData.districtBatch)continue
           const size=m.userData.boxPacket||m.userData.shapePacket||1
           const color=m.instanceMatrix,n=m.count
           const owner=root.children.find(x=>x.geometry===m.geometry&&x.castShadow&&x.select)
           const source=owner.source
           const total=(source?.count??n)+owner.shadowOnly
           if(total<16)continue
           // Independent eight-corner transform, including casters behind
           // P1 and skipping the gap between the two packed lists.
           const required=[]
           let next=0
           m.instanceMatrix=source?.matrix??color
           for(let i=0;i<total;i++){
             if(size>1&&m.instanceMatrix.array[i]<0)continue
             m.getMatrixAt(i,matrix)
             bounds.copy(m.geometry.boundingBox).applyMatrix4(matrix)
             if(size>1&&i<source.count){
               const kept=next<n&&color.array[next]===m.instanceMatrix.array[i]
               check(kept||!view.intersectsBox(bounds),'lost visible shape')
               if(kept)next++
               else culled++
             }else if(owner.moving){
               const kept=next<n&&placed.fromArray(color.array,next*16).equals(matrix)
               if(kept){
                 for(let k=0;k<3;k++)check(m.instanceColor.array[3*next+k]===source.color.array[3*i+k],'mismatched prop tint')
                 next++
               }else{
                 check(!view.intersectsBox(bounds),'lost visible prop on shadow refresh')
                 movingCulled++
               }
             }
             if(frustum.intersectsBox(bounds)){
               required.push(size>1?m.instanceMatrix.array[i]:matrix.clone())
               if(i>=(source?.count??n))behind++
             }
           }
           check(size===1&&!owner.moving||next===n,'unexpected color order')
           m.instanceMatrix=color
           m.onBeforeShadow()
           const depth=m.instanceMatrix,end=m.count*size
           check(depth.meshPerAttribute===color.meshPerAttribute,'shadow divisor')
           check(end<=depth.count*(size>1?16:1),'shadow overflow')
           if(size>1){
             packed+=total-end
             if(turn%2){
               check(revisions.get(depth)===depth.version,'unchanged city uploaded twice')
               reused++
             }
             revisions.set(depth,depth.version)
           }else dynamic+=total-end
           let at=0
           for(let i=0;i<end;i++){
             if(size>1){
               if(depth.array[i]===required[at])at++
             }else{
               m.getMatrixAt(i,matrix)
               if(required[at]?.equals(matrix))at++
             }
           }
           check(at===required.length,'lost or reordered caster')
           m.onAfterShadow()
           check(m.count===n&&m.instanceMatrix===color,'lost color list')
         }
         scene.onAfterRender(renderer,scene,camera)
       }
       check(movingCulled>0,'no shadow-only props skipped in color pass')
       check(packed>0&&dynamic>0&&behind>0&&reused>0&&culled>0,'missing sun coverage')
     }finally{
       map.autoUpdate=auto;map.needsUpdate=needs
     }
   },
   packets(){
     const map=renderer.shadowMap,auto=map.autoUpdate,needs=map.needsUpdate
     let partial=0,tail=0
     const shapes=new Set()
     map.autoUpdate=false
     try{
       for(let turn=0;turn<20;turn++){
         scene.userData.viewport=turn%4
         camera.position.set(0,5,8)
         camera.rotation.set(-.3,turn*.49,0)
         camera.updateMatrixWorld()
         map.needsUpdate=turn%3===0
         scene.onBeforeRender(renderer,scene,camera)
         for(const m of root.children){
           const size=m.userData.boxPacket||m.userData.shapePacket
           if(!m.visible||!size)continue
           const n=m.count,ids=m.instanceMatrix.array
           check(m.instanceMatrix.meshPerAttribute*size===16,'wrong matrix divisor')
           if(m.userData.shapePacket){
             const slot=m.geometry.attributes.shapeSlot
             check(size===4&&slot.array.every((v,i)=>v===Math.floor(i*4/slot.count)),'bad slot')
             shapes.add(m.geometry.type)
           }
           m.onBeforeRender()
           const end=size*m.count
           check(m.count===Math.ceil(n/size)&&ids.length>=end,'incomplete packet')
           for(let i=0;i<n;i++)check(ids[i]>=0&&Number.isInteger(ids[i]),'invalid box index')
           for(let i=n;i<end;i++)check(ids[i]===-1,'visible stale slot')
           if(end>n)partial++
           m.onAfterRender()
           check(m.count===n,'logical box count')
           if(m.castShadow&&map.needsUpdate){
             m.onBeforeShadow()
             check(m.count*size<=m.instanceMatrix.array.length,'shadow range')
             if(m.userData.boxPacket){
               const {index,attributes,drawRange}=m.geometry
               check(drawRange.count===size*36,'box shadow range')
               const depth=index.array.subarray(drawRange.start,drawRange.start+drawRange.count)
               check(new Set(depth).size===8*size,'shadow should reuse box corners')
               for(let i=0;i<depth.length;i++){
                 const p=attributes.position.array,a=index.array[i]*3,b=depth[i]*3
                 check(Math.floor(index.array[i]/24)===Math.floor(depth[i]/24)&&
                   p[a]===p[b]&&p[a+1]===p[b+1]&&p[a+2]===p[b+2],'shadow triangle changed')
               }
             }
             if(m.count*size>end){
               check(m.instanceMatrix.array[end]>=0,'missing first shadow-only box')
               tail++
             }
             m.onAfterShadow()
             check(m.count===n&&(!m.userData.boxPacket||m.geometry.drawRange.count===size*18),'restore color range')
           }
         }
         scene.onAfterRender(renderer,scene,camera)
       }
       check(partial&&tail,'incomplete packet coverage')
       check(shapes.has('CylinderGeometry')&&shapes.has('SphereGeometry'),'missing curved shapes')
     }finally{
       map.autoUpdate=auto;map.needsUpdate=needs
     }
   },
   stationary(){
     const frustum=T.Frustum.prototype,intersects=frustum.intersectsBox
     const auto=renderer.shadowMap.autoUpdate
     renderer.shadowMap.autoUpdate=false
     renderer.shadowMap.needsUpdate=false
     let tests=0
     frustum.intersectsBox=function(box){tests++;return intersects.call(this,box)}
     function view(slot,x){
       scene.userData.viewport=slot
       camera.position.set(x,5,8);camera.lookAt(x,0,0);camera.updateMatrixWorld()
       tests=0
       scene.onBeforeRender(renderer,scene,camera)
       const indexed=root.children.some(m=>m.visible&&m.userData.districtBatch&&m.count&&m.userData.boxPacket===16)
       scene.onAfterRender(renderer,scene,camera)
       check(indexed,'no shared box table in view')
       return tests
     }
     try{
       const first=view(1,0)
       check(first>100&&view(2,15)>100,'initial cell tests missing')
       check(view(1,0)<first/10,'still camera repeated cell tests')
       check(view(2,17)>100,'moving camera kept stale cells')
       const tile=bay.site.at(0,0)
       wreck.hit(tile.bodies[0],tile.max,tile.g.position)
       wreck.flush(activeProps,players,bay.broken)
       check(view(1,0)>100,'damage missed on idle camera')
       bay.site.restore(tile)
       check(view(1,0)>100,'repair missed on idle camera')
     }finally{
       frustum.intersectsBox=intersects
       renderer.shadowMap.autoUpdate=auto
     }
   },
   cameras(){
     const g=root.children.find(m=>m.visible&&m.userData.viewRadius&&!m.userData.fixedModel)
     const update=g.updateWorldMatrix
     let calls=0
     g.updateWorldMatrix=function(...args){calls++;return update.apply(this,args)}
     scene.updateMatrixWorld(true)
     scene.matrixWorldAutoUpdate=false
     renderer.shadowMap.autoUpdate=false
     function view(slot,away,shadow=false){
       camera.position.copy(g.position)
       camera.position.z+=away?-40:20
       camera.rotation.set(0,0,0)
       camera.updateMatrixWorld()
       renderer.shadowMap.needsUpdate=shadow
       scene.userData.viewport=slot
       scene.onBeforeRender(renderer,scene,camera)
       scene.onAfterRender(renderer,scene,camera)
     }
     scene.userData.pose=1
     view(0,true)
     check(calls===0,'updated an unseen model')
     view(1,false)
     check(calls===1,'second camera missed model')
     view(2,true);view(3,false)
     check(calls===1,'duplicate pose work')
     scene.userData.pose++
     g.position.copy(sun.target.position)
     view(0,true,true)
     check(calls===2,'first camera lost an off-screen shadow caster')
     view(1,false)
     check(calls===2,'shadow pose was not reused')
   }
 }
`)
