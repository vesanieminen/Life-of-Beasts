import * as T from 'three'

// One clock and sky for the whole split screen. Keep the sky at optical
// infinity so a player on the lighthouse sees the same moon as the docks.
export function daylight(scene,sun,ambient){
 const colors=[0x52bbff,0x7358ba,0x111740, 0xbdeeff,0xffbd83,0x4c5798,
   0xfff4dd,0xffa464,0xc0cfff, 0xfffaff,0xffdaee,0xacbfff,
   0xffddb4,0xffa276,0xde98cb, 0xa2b4d2,0xdbe9f5].map(c=>new T.Color(c))
 const uniforms={topColor:{value:new T.Color()},horizon:{value:scene.fog.color},
   disk:{value:new T.Vector3()},night:{value:0},cloud:{value:0}}
 const sky=new T.Mesh(new T.SphereGeometry(143,40,20),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms,
   vertexShader:`
    varying vec3 v;
    void main(){
      v=position;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
    }`,
   fragmentShader:`
    varying vec3 v;
    uniform vec3 topColor,horizon,disk;
    uniform float night,cloud;
    void main(){
      vec3 d=normalize(v);
      vec3 c=mix(horizon,topColor,smoothstep(-.075,.42,d.y));
      float a=length(d-disk);
      vec3 glow=mix(vec3(1.,.52,.11),vec3(.39,.55,1.),night);
      float halo=.5*exp(-a*7.)+.18*exp(-a*22.);
      c+=glow*halo*(1.-cloud);
      float radius=mix(.064,.046,night);
      float cover=1.-smoothstep(radius-.001,radius+.001,a);
      c=mix(c,mix(vec3(1.,.94,.56),vec3(.86,.95,1.),night),cover*(1.-cloud));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
 }))
 sky.frustumCulled=false;sky.renderOrder=-10;scene.add(sky)
 const points=[],lines=[]
 // Deterministic scenery. It must not consume job, spawn or map randomness.
 const frac=x=>x-Math.floor(x)
 for(let i=1;i<=640;i++){
   const h=.025+.975*frac(i*.75487766),r=Math.sqrt(1-h*h)
   points.push(125*r*Math.cos(i*2.4),125*h,125*r*Math.sin(i*2.4))
 }
 const stars=new T.Points(new T.BufferGeometry().setAttribute('position',new T.Float32BufferAttribute(points,3)),
   new T.PointsMaterial({color:0xfff8d8,size:1.75,sizeAttenuation:false,transparent:true,fog:false,depthWrite:false}))
 scene.add(stars)
 const rain=new T.LineSegments(new T.BufferGeometry(),new T.LineBasicMaterial({
   color:0xd9f4ff,transparent:true,depthWrite:false
 }))
 rain.frustumCulled=false;scene.add(rain)
 function makeRain(roofs){
   for(let i=1;i<=6800;i++){
     const x=frac(i*.75487766)*105-52,z=frac(i*.569840296)*111-64
     if(roofs.some(b=>Math.abs(x-b.x)<b.w/2+.24&&Math.abs(z-b.z)<b.d/2+.24))continue
     const y=frac(i*.4357529)*16
     lines.push(x,y,z,x+.04,y-.29,z)
   }
   rain.geometry.setAttribute('position',new T.Float32BufferAttribute(lines,3))
 }
 let last=-1
 function update(bay,mode,weather){
   if(!bay){
     if(!sky.visible)return
     sky.visible=stars.visible=rain.visible=false
     sun.color.setHex(0xfff4dd);sun.intensity=2.1
     ambient.color.setHex(0xfffaff);ambient.groundColor.setHex(0xffddb4);ambient.intensity=1.8
     scene.fog.color.setHex(0xbdeeff);scene.fog.far=90
     return
   }
   const t=bay.time
   const phase=mode==='noon'?0:mode==='sunset'?.336:mode==='night'?.5:frac(t/480)
   const hour=Math.min(phase,1-phase)
   const dusk=T.MathUtils.smoothstep(hour,.19,.336),night=T.MathUtils.smoothstep(hour,.336,.41)
   const season=frac(t/480)
   const storm=bay.events?.storm
   const cloud=weather==='rain'||storm?1:weather==='clear'?0:
     T.MathUtils.smoothstep(season,.105,.132)*(1-T.MathUtils.smoothstep(season,.19,.22))
   function tint(color,index){
     return color.copy(colors[index]).lerp(colors[index+1],dusk).lerp(colors[index+2],night)
   }
   sky.visible=true
   tint(uniforms.topColor.value,0).lerp(colors[15],cloud*.67)
   tint(scene.fog.color,3).lerp(colors[16],cloud*(.7-.58*night))
   scene.fog.far=90-20*cloud
   tint(sun.color,6);sun.intensity=(2.1-.29*dusk-.86*night)*(1-.41*cloud)
   tint(ambient.color,9);tint(ambient.groundColor,12);ambient.intensity=1.8-.42*dusk-.17*night
   if(storm){sky.material.uniforms.topColor.value.lerp(colors[2],.54);sun.intensity+=storm.flash*.92}
   uniforms.night.value=night;uniforms.cloud.value=cloud*.95
   const side=Math.sin(phase*Math.PI*2)
   uniforms.disk.value.set(side*.39-.25*night,.92-.82*dusk+.06*night,-1).normalize()
   stars.visible=night>0;stars.material.opacity=.88*night*(1-cloud)
   bay.lights(dusk*(.55+night*.45))
   rain.visible=cloud>0
   if(rain.visible&&t!==last){
     if(!lines.length)makeRain(bay.buildings)
     const attr=rain.geometry.attributes.position
     for(let i=1;i<lines.length;i+=6){
       const y=frac((lines[i]-t*12)/16)*16
       attr.array[i]=y;attr.array[i+3]=y-.29
     }
     attr.needsUpdate=true;last=t
   }
   rain.material.opacity=cloud*.41
 }
 update(null)
 return {update,center(camera){if(stars.visible)stars.position.copy(camera.position)}}
}
