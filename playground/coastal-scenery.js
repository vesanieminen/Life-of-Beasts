import * as T from 'three'

// All foliage belongs to the same breakable part as its trunk. One leaf
// geometry and one clock for the entire district, including the islets.
export function coastalScenery({root,add,ball,block,post,wood,cream,gold,red,ink}){
 const leaf=new T.SphereGeometry(1,6,4),p=leaf.attributes.position
 for(let i=0;i<p.count;i++){
   const x=p.getX(i)
   p.setY(i,p.getY(i)-x*x*.84)
   p.setZ(i,p.getZ(i)*(1-x*.34))
 }
 leaf.computeVertexNormals()
 const time={value:0},gust={value:0}
 function compile(shader){
   shader.uniforms.leafTime=time;shader.uniforms.gust=gust
   shader.vertexShader='uniform float leafTime, gust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     vec3 transformed=position;
     float phase=dot(instanceMatrix[3].xyz,vec3(.47,.81,.21));
     float wave=sin(leafTime*2.24+phase)+.46*sin(leafTime*3.1+phase*.89);
     float flex=(position.x+1.)*(.08+.18*gust);
     transformed.y+=flex*wave;
     transformed.z+=flex*(.42*wave+gust);
   `)
 }
 function finish(){
   const depth=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking})
   depth.onBeforeCompile=compile
   for(const mesh of root.children)if(mesh.geometry===leaf){
     mesh.material.onBeforeCompile=compile
     mesh.customDepthMaterial=depth
   }
 }
 function palm(x,y,z,s){
   post(wood,x,y+1.6*s,z,.244*s,3.2*s)
   for(let j=0;j<4;j++)post(0xd98645,x,y+(.44+j*.65)*s,z,.26*s,.111*s)
   for(let i=0;i<10;i++){
     const a=i*2.4+x,b=i%2,r=b?.71:1
     add(leaf,[0x119362,0x6acd45,0x0ba777,0x9fe154][i%4],x+Math.cos(a)*r*s,
       y+(3.33+b*.46)*s,z-Math.sin(a)*r*s,(r+.19)*s,.248*s,.45*s,a,b?.43:-.28)
   }
   for(const d of [-1,1])ball(0x9d542e,x+d*.245*s,y+3.16*s,z+.26*s,.265*s)
 }
 function tree(x,z,s){
   const garden=z< -33&&z> -69&&x<0
   if(z>16||x>55&&z>0||z===-48||z===-52)palm(x,0,z,s)
   else{
     const colors=garden?[0xea6e97,0xff97ab,0xffc7cf]:[0x1caa64,0x49c760,0x90d947]
     post(wood,x,1.23*s,z,.26*s,2.46*s)
     for(const [i,[dx,y]] of [[-.7,2.6],[.72,2.9],[0,3.8]].entries())
       ball(colors[i],x+dx*s,y*s,z,1.23*s,1.46*s,1.28*s)
     for(let i=0;i<7;i++){
       const a=i*2.4+x,k=i%3
       const u=x+Math.sin(a)*(k===2?1.27:1.55)*s,v=z+1.18*Math.cos(a)*s
       ball(garden?cream:k?red:gold,u,(2.75+k*.47)*s,v,.163*s)
       add(leaf,garden?0xff94be:0x148b51,u+.087*s,(2.95+k*.47)*s,v,.19*s,.057*s,.103*s,0,.49)
     }
   }
   // A tuft and small wildflowers leave the road and walking paths clear.
   for(let i=0;i<6;i++){
     const a=i*2.4+z,r=(.32+.14*(i%3))*s
     add(leaf,i%2?0x47ac45:0x299655,x+r*Math.cos(a),.21*s,z-r*Math.sin(a),.36*s,.12*s,.18*s,a,.54)
   }
   for(const i of [-1,1]){
     const u=x+.45*i*s,v=z+.42*s
     ball(i<0?cream:0xff784d,u,.31*s,v,.185*s,.112*s,.185*s)
     ball(gold,u,.4*s,v,.08*s)
   }
 }
 const shape=new T.Shape()
 shape.moveTo(0,0);shape.lineTo(1,0);shape.quadraticCurveTo(.28,.48,0,1);shape.closePath()
 const sail=new T.ExtrudeGeometry(shape,{depth:.077,bevelEnabled:false,curveSegments:5})
 function sailboat(x,z,i){
   const accent=[0xff6651,0x1870bd,0x00b598,0xffb521][i%4]
   ball(accent,x,-.78,z,2.7,.84,1.15)
   ball(cream,x,-.29,z,2.14,.47,.94)
   post(wood,x,1.86,z,.082,4.4)
   add(sail,cream,x+.09,.49,z,2.03,3.28,1)
   add(sail,accent,x-.1,.51,z,1.58,2.49,1,Math.PI)
   block(wood,x+.96,.46,z,2.28,.089,.092)
   block(accent,x-.52,3.89,z,.96,.35,.08)
   for(const side of [-1,1])ball(ink,x+side*1.29,-.29,z,.32,.26,.89)
 }
 return {tree,palm,sailboat,finish,weather(t,w){time.value=t;gust.value=w}}
}
