import {Color,DataTexture,LinearFilter,LinearMipmapLinearFilter,SRGBColorSpace} from 'three'

// The shell is a baked mesh. Map only the body panels onto a tiny palette
// strip. Lights, tires and upholstery sample its white end and retain their
// original vertex colors. The diagonal is continuous across panel seams.
function mapPanels(car){
 const factory=new Color(car.factory)
 const map=new DataTexture(new Uint8Array(256*4),256,1)
 map.colorSpace=SRGBColorSpace;map.generateMipmaps=true
 map.minFilter=LinearMipmapLinearFilter;map.magFilter=LinearFilter
 const value=new Color()
 for(const root of [car.shell,car.tool,car.scoop,...car.doors.map(d=>d.g)]){
   root?.traverse(m=>{
     const attrs=m.geometry?.attributes
     if(!attrs?.color||!attrs.uv)return
     const {color,position,uv}=attrs
     let used=false
     for(let i=0;i<color.count;i++){
       value.fromBufferAttribute(color,i)
       if(Math.abs(factory.r-value.r)+Math.abs(factory.g-value.g)+Math.abs(factory.b-value.b)>.0001){
         uv.setXY(i,0,.5);continue
       }
       used=true
       const x=position.getX(i)+root.position.x,z=position.getZ(i)+root.position.z,y=position.getY(i)
       uv.setXY(i,Math.max(.15,.5+(z+.493*y+.47*x)*.126),.5)
       color.setXYZ(i,1,1,1)
     }
     if(!used)return
     uv.needsUpdate=color.needsUpdate=true
     m.material.map=map;m.material.needsUpdate=true
   })
 }
 return map
}
export function finishVehicle(car,player){
 const finish=player?.profile?.paint?.(car.kind)??null
 car.artist=player?.slot
 if(!finish&&!car.finish)return
 car.factory??=car.paint
 car.palette??=mapPanels(car)
 car.finish=finish
 car.paint=finish?.color??car.factory
 const paint=car.palette.image.data
 for(let i=0;i<256;i++){
   const stripe=finish?.style==='stripe'&&i>=153&&i<166
   const rally=finish?.style==='rally'&&(i>=147&&i<163||i>=168&&i<174)
   const color=i<20?0xffffff:stripe||rally?finish.trim:car.paint
   paint[i*4]=color>>16;paint[i*4+1]=color>>8;paint[i*4+2]=color;paint[i*4+3]=255
 }
 car.palette.needsUpdate=true
}
