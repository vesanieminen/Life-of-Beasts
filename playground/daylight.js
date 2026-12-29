import {cloudMap} from './sea-surface.js'
import * as T from 'three'

// One clock and sky for the whole split screen. Keep the sky at optical
// infinity so a player on the lighthouse sees the same moon as the docks.
export function daylight(scene,sun,ambient){
 // The shared sun follows the play area. A stationary player keeps a
 // texel-aligned shadow projection even while a teammate moves nearby.
 const original=sun.position.clone(),focus=new T.Vector3(),direction=new T.Vector3()
 const bounds=new T.Box3()
 scene.add(sun.target)
 function aim(players,phase,dusk,night){
   bounds.makeEmpty()
   for(const p of players)bounds.expandByPoint(p.pos)
   bounds.getCenter(focus)
   const size=bounds.getSize(direction)
   const span=Math.max(size.x,size.z)
   // Avoid stretching the map into blurry shadows when everyone travels
   // to different islands. Keep the primary player's area in focus.
   if(span>42)focus.copy(players[0].pos)
   const radius=span>42?17:Math.max(17,Math.ceil(span*.65+9))
   const lens=sun.shadow.camera
   if(lens.right!==radius){
     Object.assign(lens,{left:-radius,right:radius,top:radius,bottom:-radius})
     lens.updateProjectionMatrix()
   }
   const snap=2*radius/sun.shadow.mapSize.x
   // Leave room for one filtered texel where wall trim meets a facade.
   sun.shadow.normalBias=Math.min(.074,.012+snap*.7)
   focus.set(Math.round(focus.x/snap)*snap,Math.round(focus.y),Math.round(focus.z/snap)*snap)
   sun.target.position.copy(focus)
   if(!players.length){sun.position.copy(original);return}
   const side=Math.sin(phase*Math.PI*2)
   direction.set(-9+24*side,17-10*dusk+7*night,7-20*dusk+7*night).normalize()
   sun.position.copy(focus).addScaledVector(direction,31)
 }
 const colors=[0x52bbff,0x7358ba,0x111740, 0xbdeeff,0xffbd83,0x4c5798,
   0xfff4dd,0xffa464,0xc0cfff, 0xfffaff,0xffdaee,0xacbfff,
   0xffddb4,0xffa276,0xde98cb, 0xa2b4d2,0xdbe9f5].map(c=>new T.Color(c))
 const uniforms={bank:{value:cloudMap()},drift:{value:0},topColor:{value:new T.Color()},horizon:{value:scene.fog.color},
   disk:{value:new T.Vector3()},night:{value:0},cloud:{value:0}}
 const sky=new T.Mesh(new T.SphereGeometry(143,40,20),new T.ShaderMaterial({
   side:T.BackSide,depthWrite:false,uniforms,
   vertexShader:`
    varying vec3 v;
    void main(){
      v=position;
      gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);
      gl_Position.z=gl_Position.w;
    }`,
   fragmentShader:`
    varying vec3 v;
    uniform vec3 topColor,horizon,disk;
    uniform float night,cloud,drift;
    uniform sampler2D bank;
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
      vec2 uv=.13*d.xz/max(.22,d.y+.18)+vec2(drift,drift*.36);
      float n=texture2D(bank,uv).r;
      float cloudEdge=.565-.16*cloud;
      float puff=smoothstep(cloudEdge,cloudEdge+.083,n);
      vec3 silver=mix(vec3(1.,.995,.93),vec3(.36,.44,.61),cloud);
      vec3 shadow=mix(horizon,silver,.64)*mix(1.,.23,night);
      vec3 vapor=mix(shadow,horizon*.55,smoothstep(.64,.82,n));
      c=mix(c,vapor,puff*smoothstep(-.024,.14,d.y)*(.74+.25*cloud));
      gl_FragColor=vec4(c,1.);
      #include <colorspace_fragment>
    }`
 }))
 sky.frustumCulled=false;sky.renderOrder=2;scene.add(sky)
 const points=[]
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
 const fall={value:0},gust={value:0}
 rain.frustumCulled=false;scene.add(rain)
 // Keep every drop fixed in world coordinates across split views. Only
 // the falling phase and the wind change, with no CPU-side buffer upload.
 rain.material.onBeforeCompile=shader=>{
   shader.uniforms.fall=fall;shader.uniforms.gust=gust
   shader.vertexShader='uniform float fall, gust;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
     vec3 transformed = position;
     float height=mod(position.y-fall,20.);
     float trail=float(gl_VertexID%2);
     transformed.y=height-trail*(.3+.19*gust);
     transformed.x+=(10.-height)*gust*.055+trail*(.04+gust*.16);
   `)
 }
 function makeRain(roofs){
   // Only the first shower builds this buffer. Bucket the padded roofs
   // once so each drop checks just its four-metre cell, including eaves
   // that reach into the cell from a neighboring building.
   const cells=new Map(),lines=[]
   for(const {x,z,w,d} of roofs){
     const roof={x,z,dx:w/2+.63,dz:d/2+.2}
     if(x+roof.dx< -104||x-roof.dx>104||z+roof.dz< -144||z-roof.dz>78)continue
     for(let i=Math.floor((x-roof.dx)/4);i<=Math.floor((x+roof.dx)/4);i++)
       for(let j=Math.floor((z-roof.dz)/4);j<=Math.floor((z+roof.dz)/4);j++){
         const key=i*1024+j
         if(!cells.has(key))cells.set(key,[])
         cells.get(key).push(roof)
       }
   }
   for(let i=1;i<=26000;i++){
     const x=frac(i*.75487766)*208-104,z=frac(i*.569840296)*222-144
     const nearby=cells.get(Math.floor(x/4)*1024+Math.floor(z/4))
     if(nearby?.some(b=>Math.abs(x-b.x)<b.dx&&Math.abs(z-b.z)<b.dz))continue
     const y=frac(Math.sin(i*54.73)*2741.73)*20
     lines.push(x,y,z,x,y,z)
   }
   rain.geometry.setAttribute('position',new T.Float32BufferAttribute(lines,3))
 }
 let ocean,landscape,visibility=90
 function update(bay,mode,weather,players=[]){
   ocean=bay?.seaLife;landscape=bay?.landscape
   if(!bay){
     if(!sky.visible)return
     sky.visible=stars.visible=rain.visible=false
     aim([],0,0,0)
     sun.color.setHex(0xfff4dd);sun.intensity=2.1
     ambient.color.setHex(0xfffaff);ambient.groundColor.setHex(0xffddb4);ambient.intensity=1.8
     scene.fog.color.setHex(0xbdeeff);scene.fog.far=90
     return
   }
   const t=bay.time
   const phase=mode==='noon'?0:mode==='sunset'?.336:mode==='night'?.5:frac(t/480)
   const hour=Math.min(phase,1-phase)
   const dusk=T.MathUtils.smoothstep(hour,.19,.336),night=T.MathUtils.smoothstep(hour,.336,.41)
   aim(players,phase,dusk,night)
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
   visibility=scene.fog.far=90-20*cloud
   tint(sun.color,6);sun.intensity=(2.1-.29*dusk-.86*night)*(1-.41*cloud)
   tint(ambient.color,9);tint(ambient.groundColor,12);ambient.intensity=1.8-.42*dusk-.17*night
   if(storm){sky.material.uniforms.topColor.value.lerp(colors[2],.54);sun.intensity+=storm.flash*.92}
   uniforms.night.value=night;uniforms.cloud.value=cloud*.95
   uniforms.disk.value.subVectors(sun.position,sun.target.position).normalize()
   if(storm?.flash)scene.fog.color.lerp(colors[16],storm.flash*.37)
   stars.visible=night>0;stars.material.opacity=.88*night*(1-cloud)
   uniforms.drift.value=t*.0046
   ocean?.reflect(uniforms)
   bay.lights(dusk*(.55+night*.45),t,storm?1:cloud*.59)
   rain.visible=cloud>0
   if(rain.visible&&!rain.geometry.attributes.position)makeRain(bay.buildings)
   fall.value=(t*12)%20
   gust.value=storm?.95:cloud*(.32+.24*Math.sin(t*.72))
   rain.material.opacity=cloud*(storm?.57:.41)
 }
 update(null)
 return {update,center(camera){
   ocean?.center(camera)
   if(landscape){
     const {x,y,z}=camera.position
     const outside=Math.max(Math.abs(x)-86,Math.abs(z+32)-74)
     // Let the horizon open up over the fields without increasing
     // downtown draw distance for another split-screen camera.
     scene.fog.far=visibility+T.MathUtils.smoothstep(outside,0,70)*(visibility-45)
     // Reuse the fixed rain lattice in each viewport, recentering in
     // broad cells that overlap beyond the visible weather range.
     const a=Math.round(x/112)*112,b=Math.round((z+32)/112)*112
     rain.position.set(a,Math.max(0,Math.floor((y-8)/10)*10),b)
     rain.updateMatrixWorld()
   }
   if(stars.visible){stars.position.copy(camera.position);stars.updateMatrixWorld()}
   rain.visible=rain.material.opacity>0&&sky.visible&&camera.position.y> -1.3}}
}
