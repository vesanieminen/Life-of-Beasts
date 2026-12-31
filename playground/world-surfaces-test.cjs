const fs=require('node:fs')

// Keep the construction matrices in the test bundle only. A scan of the
// rendered scene alone would miss pieces hidden by the current camera.
const capture={
 name:'world-surfaces',
 setup(build){
   build.onLoad({filter:/\/bay\.js$/},({path})=>({
     contents:fs.readFileSync(path,'utf8').replace('batches.clear()','window.sceneryBoxes=new Map(batches)')
   }))
 }
}
require('./browser-scenarios.cjs')(`
 import {panels as splitPanels} from './panels.js'
 import {pave as coverStreets} from './pavement.js'
 $('explore').click()
 const eps=.0001
 function check(ok,msg){if(!ok)throw Error(msg)}
 function surfaces(){
   const boxes=[]
   function add(geo,matrix,paint,kind){
     const m=matrix.elements
     if(geo.type!=='BoxGeometry'||m[1]||m[2]||m[4]||m[6]||m[8]||m[9])return
     const {width,height,depth}=geo.parameters
     boxes.push([m[12],m[13],m[14],Math.abs(m[0]*width)/2,Math.abs(m[5]*height)/2,Math.abs(m[10]*depth)/2,paint.getHex(),kind])
   }
   for(const [geo,list] of window.sceneryBoxes)for(const [matrix,color,part] of list)add(geo,matrix,color,part.kind)
   check(boxes.length>100000,'incomplete district coverage')
   // Repeated static geometry adds unnecessary triangles even when the paint matches.
   const seen=new Set()
   for(const box of boxes){
     const key=box.slice(0,6).map(v=>Math.round(v/eps)).join()
     check(!seen.has(key),'duplicate solid '+box)
     seen.add(key)
   }
   bay.root.updateMatrixWorld(true)
   bay.root.traverseVisible(m=>{
     if(m.isMesh&&!m.isInstancedMesh&&m.material.color)add(m.geometry,m.matrixWorld,m.material.color,m.name||'prop')
   })
   // Group by outward normal and plane. Sweep in the first tangent
   // direction. A shared edge or opposite normals are legitimate joins.
   const examples=new Map()
   let pairs=0
   for(let axis=0;axis<3;axis++)for(const side of [-1,1]){
     const planes=new Map(),u=(axis+1)%3,v=(axis+2)%3
     for(const box of boxes){
       const plane=Math.round((box[axis]+side*box[axis+3])/eps)
       if(!planes.has(plane))planes.set(plane,[])
       planes.get(plane).push(box)
     }
     for(const list of planes.values()){
       if(list.length<2)continue
       list.sort((a,b)=>(a[u]-a[u+3])-(b[u]-b[u+3]))
       for(let i=0;i<list.length-1;i++){
         const a=list[i],end=a[u]+a[u+3]
         for(let j=i+1;j<list.length;j++){
           const b=list[j]
           if(b[u]-b[u+3]>=end-eps)break
           if(a[6]===b[6]||Math.abs(a[v]-b[v])>=a[v+3]+b[v+3]-eps)continue
           pairs++
           const key=[axis,a[6],b[6]].join()
           if(!examples.has(key))examples.set(key,['xyz'[axis],side,a,b])
         }
       }
     }
   }
   check(!pairs,pairs+' conflicting faces '+JSON.stringify([...examples.values()].slice(0,12)))
 }
 function joins(){
   const strips=[[0,0,6,2],[0,0,2,6],[0,0,2,6],[4,0,2,2]]
   const tiles=[]
   let area=0
   coverStreets(strips,(x,z,w,d)=>{
     for(const [a,b,c,e] of tiles)
       check(Math.abs(x-a)>=(w+c)/2-eps||Math.abs(z-b)>=(d+e)/2-eps,'double paving')
     tiles.push([x,z,w,d])
     area+=w*d
   })
   check(area===24,'missing asphalt at intersection')
   for(let axis=0;axis<3;axis++){
     const shape=[0,0,0,1,1,1]
     shape[axis+3]=4
     const grid=splitPanels(...shape,(...cell)=>cell)
     function joint(paint){
       const halves=[]
       grid.split(...shape,(owner,...box)=>{
         check(grid.pick(...box)===owner,'changed damage owner')
         halves.push([box[axis]-box[axis+3]/2,box[axis]+box[axis+3]/2])
       },paint)
       const [[start,end],[next,last]]=halves
       check(Math.abs(start+2)<eps&&Math.abs(last-2)<eps&&Math.abs(next-end)<eps,'trim gap or overlap')
       return end
     }
     const cuts=[joint(true),joint(true),joint(true)]
     check(new Set(cuts).size===3&&cuts[0]===0&&joint(false)===0,'paint and collision cuts')
   }
 }
 function ridgeJoins(){
   // Every sloping panel must terminate on its own two-metre grid
   // lines at the driving surface, including where the grade changes.
   let road=0,bridge=0
   for(const [geo,list] of window.sceneryBoxes)for(const [matrix,color,part] of list){
     if(part.kind!=='mountain road'&&part.kind!=='ridge bridge')continue
     if(geo.type!=='BoxGeometry'||color.getHex()!==0x52667f||!matrix.elements[1])continue
     const north=part.kind==='ridge bridge',body=part.bodies[0]
     const normal=new T.Vector3(0,1,0).applyQuaternion(body.quaternion)
     for(const side of [-1,1]){
       const end=new T.Vector3(side*.5,.5,0).applyMatrix4(matrix).sub(body.position)
       check(Math.abs(end.x-(north?0:side))<eps&&Math.abs(end.z-(north?side:0))<eps,
         part.kind+' deck edge off grid at '+body.position)
       check(Math.abs(end.dot(normal)-body.shapes[0].halfExtents.y)<eps,'deck height at '+body.position)
     }
     if(north)bridge++
     else road++
   }
   check(road===78&&bridge===48,'incomplete pass coverage '+road+' / '+bridge)
 }
 window.gameScenarios={joins,ridgeJoins,surfaces}
`,[capture])
