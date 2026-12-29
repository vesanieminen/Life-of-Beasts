// Rigid batches must match Three's expanded, transformed triangles exactly.
// Match both local vehicle parts and nested world-space equipment.
require('./browser-scenarios.cjs')(`
 import {rigidGeometry,rigidDraw} from './rigid-model.js'
 const checkRigid=(ok,msg)=>{if(!ok)throw Error(msg)}
 function compareRigid(nested){
   const g=group(new T.Group(),2,3,4)
   g.rotation.y=.72
   const mount=nested?group(g,-1,.3,2):g
   const wheel=cyl(mount,blue,.1,-.2,0,.7,.25)
   wheel.rotation.z=Math.PI/2
   box(mount,red,0,1.3,1,.62,1.1,.33,.15).rotation.x=.84
   egg(mount,gold,.4,1,-1,.2,.3,.5)
   const result=rigidGeometry(g,nested)
   let offset=0
   mount.traverse(o=>{
     if(!o.isMesh)return
     const copy=o.geometry.index?o.geometry.toNonIndexed():new T.BufferGeometry().copy(o.geometry)
     copy.applyMatrix4(nested?o.matrixWorld:o.matrix)
     for(const name of ['position','normal','uv']){
       const actual=result.attributes[name],source=copy.attributes[name]
       checkRigid(source.array.every((v,i)=>Object.is(v,actual.array[offset*actual.itemSize+i])),name+' mismatch')
     }
     const color=o.material.color.toArray().map(Math.fround)
     for(let i=0;i<copy.attributes.position.count;i++){
       checkRigid(color.every((v,j)=>v===result.attributes.color.array[(offset+i)*3+j]),'wrong tint')
     }
     offset+=copy.attributes.position.count
   })
   checkRigid(!result.index&&result.attributes.position.count===offset,'triangle order')
   const draw=rigidDraw(result)
   checkRigid(draw?.index.count===offset&&new Set(draw.index.array).size<offset,'no shared draw vertices')
   const expanded=draw.toNonIndexed()
   for(const name of Object.keys(result.attributes)){
     const a=result.attributes[name],b=expanded.attributes[name]
     checkRigid(draw.attributes[name]===a&&a.array.every((v,i)=>Object.is(v,b.array[i])),'indexed '+name)
   }
   result.attributes.position.needsUpdate=true
   checkRigid(!rigidDraw(result),'dents must use independent triangle normals')
   const other=rigidGeometry(g,nested)
   for(const name of Object.keys(result.attributes)){
     const a=result.attributes[name].array,b=other.attributes[name].array
     checkRigid(a.buffer!==b.buffer&&a.every((v,i)=>Object.is(v,b[i])),'shared vehicle buffers')
   }
 }
 window.gameScenarios={
   transforms(){compareRigid(false);compareRigid(true)},
   models(){
     $('explore').click()
     const fleet=bay.cars.fleet
     const k=fleet.find(k=>k.kind==='pickup')
     const [a,b]=k.wheels.map(w=>w.wheel)
     checkRigid(a!==b&&a.children[0].geometry===b.children[0].geometry,'matching tire models')
     a.rotation.x+=1
     checkRigid(a.rotation.x!==b.rotation.x,'independent wheel rotations')
     const shells=fleet.map(k=>k.shell.children[0].geometry)
     checkRigid(new Set(shells).size===shells.length,'deformable shells must stay private')
     const residents=bay.town.citizens
     const coats=residents.map(p=>p.g.children[0].children[0].geometry)
     checkRigid(coats.length>6&&new Set(coats).size===6,'one coat model per palette')
   }
 }
`)
