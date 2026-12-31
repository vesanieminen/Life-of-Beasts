// Look along the seams at shallow angles, with normal antialiasing on.
// Shadowless noon isolates the vertical face samples from actual shadows.
require('./browser-scenarios.cjs')(`
 import {pavementEdges as joinEdges} from './pavement.js'
 function check(ok,msg){if(!ok)throw Error(msg)}
 function splitEdge(){
   const data=new Float32Array(16*4),map=new T.DataTexture(data,16,1,T.RGBAFormat,T.FloatType)
   const edges=joinEdges(map)
   function slab(id,x,z,depth){
     const m=new T.Matrix4().makeScale(2,.02,depth).setPosition(x,0,z)
     m.toArray(data,id*16)
     const part={floor:{},g:{visible:true},extras:[]}
     edges.add(id,m.elements,part)
     return on=>{
       part.g.visible=on
       for(const extra of part.extras)extra.visible=on
     }
   }
   slab(0,0,0,2)
   const a=slab(1,2,-.5,1),b=slab(2,2,.5,1)
   slab(3,-2,0,1) // covers only half the west edge
   edges.finish()
   check(data[15]===2,'only east side should be buried')
   a(false)
   check(data[15]===1&&!map.updateRanges.length,'must upload the entire damaged district on first use')
   map.onUpdate()
   b(false);a(true)
   check(data[15]===1,'partially rebuilt edge is exposed')
   b(true)
   check(data[15]===2&&map.updateRanges.some(r=>r.start===12&&r.count===4),'missing wall texel')
 }
 function roadPixels(){
   $('explore').click()
   sky.update(bay,'noon',false)
   bay.pose(players)
   for(const p of players)p.pose()
   camera.aspect=1.6;camera.updateProjectionMatrix()
   renderer.setPixelRatio(1);renderer.setSize(640,400,false)
   renderer.shadowMap.autoUpdate=false
   const context=renderer.getContext()
   function sample([x,y,z,tx,ty,tz],left,top,w,h){
     camera.position.set(x,y,z);camera.lookAt(tx,ty,tz)
     renderer.shadowMap.needsUpdate=false
     renderer.render(scene,camera)
     const pixels=new Uint8Array(w*h*4)
     context.readPixels(left,400-top-h,w,h,context.RGBA,context.UNSIGNED_BYTE,pixels)
     check(!context.getError(),'WebGL error reading road surface')
     return pixels
   }
   function asphalt(name,pixels){
     // The asphalt is uniform except for slight distance fog. White
     // and gold road paint, including its antialiased edge, is brighter.
     let dark=0,road=0
     for(let i=0;i<pixels.length;i+=4){
       if(pixels[i]>112)continue
       if(Math.abs(pixels[i]-91)>2||Math.abs(pixels[i+1]-107)>2||Math.abs(pixels[i+2]-127)>2)dark++
       road++
     }
     check(road>pixels.length*.22,name+' camera missed the asphalt')
     check(!dark,name+' showed '+dark+' internal face samples')
   }
   const street=()=>sample([-43,12,-65,-43,0,-75],245,151,146,219)
   asphalt('Highlands',street())
   asphalt('College Green',sample([-96,14,-98,-98,13,-108],264,283,151,112))
   // Put the camera in a missing slab to see the newly exposed cut.
   // Isolate visibility here to avoid moving particles across the sample.
   const tile=bay.site.at(-43,-74),{x,z}=tile.g.position
   const cut=()=>sample([x,-.44,z,x,-.44,z-1],304,184,32,32)
   const closed=cut()
   tile.g.visible=false
   for(const extra of tile.extras)extra.visible=false
   const opened=cut()
   check(opened.some((v,i)=>v!==closed[i]),'missing wall after breaking road')
   check(opened.every((v,i)=>v===opened[i%4]),'exposed wall is not solid')
   bay.site.restore(tile)
   check(cut().every((v,i)=>v===closed[i]),'internal wall remained after repair')
   asphalt('Repaired street',street())
 }
 window.gameScenarios={splitEdge,roadPixels}
`)
