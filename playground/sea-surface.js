import {bounds,inner} from './countryside.js'
import * as T from 'three'

// One small tile, shared by the overcast sky and reflected cloud banks.
// Interpolate a periodic lattice once instead of hashing every pixel.
export function cloudMap(){
 const size=128,image=new Uint8Array(size*size)
 const smooth=t=>t*t*(3-2*t)
 const lerp=(a,b,t)=>a+(b-a)*t
 function noise(x,z,n){
   x*=n;z*=n
   const i=Math.floor(x),j=Math.floor(z),u=smooth(x-i),v=smooth(z-j)
   function point(x,y){
     const f=Math.sin(x%n*31.61+y%n*41.11+n*17.54)*4173.116
     return f-Math.floor(f)
   }
   return lerp(lerp(point(i,j),point(i+1,j),u),lerp(point(i,j+1),point(i+1,j+1),u),v)
 }
 for(let i=0;i<image.length;i++){
   const x=(i%size)/size,z=Math.floor(i/size)/size
   image[i]=255*(.54*noise(x,z,6)+.28*noise(x,z,12)+.13*noise(x,z,24)+.05*noise(x,z,48))
 }
 const texture=new T.DataTexture(image,size,size,T.RedFormat)
 texture.wrapS=texture.wrapT=T.RepeatWrapping
 texture.minFilter=T.LinearMipMapLinearFilter;texture.magFilter=T.LinearFilter
 texture.generateMipmaps=true;texture.needsUpdate=true
 return texture
}

// Each intact metre of ground contributes one texel. Damage and repairs
// update only their cells. The filtered edge becomes foam in the sea shader.
function shoreline(site){
 const left=bounds.left-2,top=bounds.top-2,width=bounds.right-left+2,depth=bounds.bottom-top+2
 const pixels=new Uint8Array(width*depth)
 const map=new T.DataTexture(pixels,width,depth,T.RedFormat)
 // Bake the rural coast once. A crater only affects the four two-metre
 // cells sharing a modified vertex. Leave a border of open sea.
 const land=site.countryside
 function sample(x,z,w,d){
   let changed=false
   for(let j=z;j<z+d;j++)for(let i=x;i<x+w;i++){
     if(inner(i+.5,j+.5))continue
     const idx=(j-top)*width+(i-left),value=land.height(i+.5,j+.5)==null?0:255
     if(pixels[idx]!==value){pixels[idx]=value;changed=true}
   }
   if(changed)map.needsUpdate=true
 }
 sample(bounds.left,bounds.top,width-4,depth-4)
 land.shore=(x,z)=>sample(x-2,z-2,4,4)
 map.magFilter=map.minFilter=T.LinearFilter
 const shores=site.land.filter(part=>part.g.position.y<1).concat(site.pieces.filter(p=>p.kind==='sailboat'))
 for(const part of shores){
   const {w,d,g}=part.floor||{w:5,d:2,g:part.g}
   const {x,z}=g.position
   const a=Math.round(x-w/2)-left,b=Math.round(x+w/2)-left
   const c=Math.round(z-d/2)-top,e=Math.round(z+d/2)-top
   let visible
   const edge={set visible(on){
     if(on===visible)return
     visible=on
     for(let j=c;j<e;j++)pixels.fill(on?255:0,width*j+a,width*j+b)
     map.needsUpdate=true
   }}
   edge.visible=!!part.hp
   part.extras.push(edge)
 }
 return {shore:{value:map},shoreDomain:{value:new T.Vector4(left,top,width,depth)}}
}

export function seaSurface(site,clock,waves){
 const material=new T.MeshPhongMaterial({color:0x13bcd0,shininess:52,specular:0x6596a1})
 const sky={topColor:{value:new T.Color()},horizon:{value:new T.Color()},disk:{value:new T.Vector3()},
   bank:{value:null},cloud:{value:0},night:{value:0},drift:{value:0}}
 function reflect(uniforms){
   for(const k in sky)sky[k].value=uniforms[k].value
 }
 let coast
 material.onBeforeCompile=shader=>{
   coast??=shoreline(site)
   Object.assign(shader.uniforms,sky,coast,{tide:clock})
   // Analytic derivatives replace three finite-difference wave samples.
   const terms=waves.map(([a,x,z,w])=>`{
     vec2 k=vec2(${x},${z});
     float phi=dot(k,position.xz+modelMatrix[3].xz)+${w}*tide;
     level+=${a}*sin(phi);
     slope+=${a}*cos(phi)*k;
   }`).join('\n')
   shader.vertexShader='uniform float tide;varying vec3 ocean;\n'+shader.vertexShader
     .replace('#include <beginnormal_vertex>',`
       float level=0.;
       vec2 slope=vec2(0.);
       ${terms}
       vec3 objectNormal=normalize(vec3(-slope.x,1.,-slope.y));`)
     .replace('#include <begin_vertex>',`
       vec3 transformed=position+vec3(0.,level,0.);
       ocean=(modelMatrix*vec4(transformed,1.)).xyz;`)
   shader.fragmentShader=`
     uniform vec3 topColor,horizon,disk;
     uniform float cloud,night,tide,drift;
     uniform sampler2D bank,shore;
     uniform vec4 shoreDomain;
     varying vec3 ocean;
   `+shader.fragmentShader.replace('#include <opaque_fragment>',`
     vec3 eye=normalize(cameraPosition-ocean);
     vec3 n=inverseTransformDirection(normal,viewMatrix);
     vec3 skyRay=reflect(-eye,n);
     float fresnel=1.-clamp(dot(n,eye),0.,1.);
     vec3 reflected=mix(horizon,topColor,smoothstep(-.075,.42,skyRay.y));
     vec2 p=ocean.xz;
     float ripple=texture2D(bank,p*vec2(.051,.114)+vec2(.018,-.016)*tide).r;
     float cloudBank=texture2D(bank,.13*skyRay.xz/max(.22,skyRay.y+.18)+vec2(drift,drift*.36)).r;
     reflected=mix(reflected,horizon,smoothstep(.57,.71,cloudBank)*.75);
     float light=max(0.,dot(disk,skyRay));
     float glint=smoothstep(.91,.995,light+.16*(ripple-.5));
     float crest=smoothstep(.725,.783,ripple-.32*n.z+.17*(ocean.y+.98));
     vec3 gleam=mix(vec3(1.,.85,.51),vec3(.55,.79,1.),night);
     outgoingLight*=vec3(.82,.93,1.)*(1.-.33*night-.13*cloud);
     outgoingLight=mix(outgoingLight,reflected,.13+.65*fresnel*fresnel);
     outgoingLight+=gleam*(1.-cloud)*(.75*glint+.23*crest);
     vec2 edgeUV=(p-shoreDomain.xy)/shoreDomain.zw;
     float beach=texture2D(shore,edgeUV).r;
     float suds=smoothstep(.04,.18,beach+.38*(ripple-.51)+.31*(ocean.y+.98));
     float bubbles=smoothstep(.025,.4,beach)*suds;
     if(cloud>.01){
       vec2 cell=p*1.13;
       vec2 randomPoint=fract(floor(cell)*vec2(.1031,.11369));
       randomPoint+=dot(randomPoint,randomPoint.yx+19.19);
       float seed=fract(randomPoint.x*randomPoint.y);
       float age=fract(seed+1.53*tide);
       float ring=length(fract(cell)-.5+.33*vec2(fract(seed*9.)-.5,fract(seed*6.)-.5));
       float drop=(1.-smoothstep(.006,.035,abs(ring-.32*age)))*(1.-age);
       bubbles+=drop*cloud*.74*(1.-smoothstep(8.,26.,vViewPosition.z));
     }
     outgoingLight=mix(outgoingLight,horizon*.63+vec3(.22,.37,.31)*(1.-night*.78),min(1.,bubbles));
     #include <opaque_fragment>
   `)
 }
 return {material,reflect}
}
