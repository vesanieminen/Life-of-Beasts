import * as T from 'three'

// Reuse the game's context without disturbing the paused frame. Read back
// only after the user changes a menu selection or turns the preview.
export function makePreview(renderer,canvas){
 const {width,height}=canvas,ctx=canvas.getContext('2d')
 let target,pixels,image
 return (scene,camera)=>{
   if(!target){
     target=new T.WebGLRenderTarget(width,height,{samples:2})
     target.texture.colorSpace=T.SRGBColorSpace
     pixels=new Uint8Array(width*height*4)
     image=ctx.createImageData(width,height)
   }
   const previous=renderer.getRenderTarget(),alpha=renderer.getClearAlpha()
   try{
     renderer.setClearAlpha(0)
     renderer.setRenderTarget(target);renderer.render(scene,camera)
     renderer.readRenderTargetPixels(target,0,0,width,height,pixels)
     const stride=width*4
     for(let i=0;i<height;i++)image.data.set(pixels.subarray(i*stride,(i+1)*stride),(height-1-i)*stride)
     ctx.putImageData(image,0,0)
   }finally{renderer.setRenderTarget(previous);renderer.setClearAlpha(alpha)}
 }
}
