require('./browser-scenarios.cjs')(`
 $('explore').click()
 const {site,landscape:land}=bay
 const player=players[0],run=n=>{while(n--)tick()}
 const check=(v,m)=>{if(!v)throw Error(m)}
 const ray=new C.RaycastResult()
 const approx=(a,b,t=.00002)=>Math.abs(a-b)<t
 function testHeight(x,z){
   const y=land.height(x,z)
   const hit=world.raycastClosest(V(x,y+.13,z),V(x,y-.15,z),{collisionFilterMask:1},ray)
   check(hit&&approx(ray.hitPointWorld.y,y),'contact height '+[x,z,y,ray.hitPointWorld.y])
 }
 window.gameScenarios={
   patchBuffers(){
     const grids=new Map()
     let shared=0
     for(const p of site.pieces)if(p.floor?.terrain){
       const geo=p.g.geometry,key=p.floor.w+'x'+p.floor.d
       const first=grids.get(key)
       if(!first){grids.set(key,geo);continue}
       check(first.index===geo.index,'uniform grid indices shared')
       check(first.attributes.position.array!==geo.attributes.position.array&&
         first.attributes.normal.array!==geo.attributes.normal.array,'digging affects only local terrain')
       shared++
     }
     check(shared>0,'found matching terrain patches')
   },
   patchViews(){
     const p=site.at(144,0),g=p.g,geo=g.geometry,pos=geo.attributes.position
     const centre=geo.boundingBox.getCenter(new T.Vector3())
     const eye=new T.OrthographicCamera(-32,32,1,-1,.1,200)
     const test={info:{render:{frame:0}}}
     function draw(){
       test.info.render.frame++
       eye.updateMatrixWorld()
       g.onBeforeRender(test,scene,eye)
       const {start,count}=geo.drawRange
       g.onAfterRender()
       check(!geo.drawRange.start&&geo.drawRange.count===Infinity,'restore terrain range')
       return {start,count}
     }
     eye.position.copy(centre);eye.position.y+=80
     eye.up.set(0,0,-1);eye.lookAt(centre)
     const slice=draw()
     check(slice.start>0&&slice.count>0&&slice.start+slice.count<geo.index.count,'trim both ends of a patch')
     eye.top=32;eye.bottom=-32;eye.updateProjectionMatrix()
     check(draw().count===geo.index.count,'second view sees all rows')
     // Look just below the current low point. Digging must expose the
     // new slope even if the previous view omitted the whole patch.
     let low=0
     for(let i=1;i<pos.count;i++)if(pos.getY(i)<pos.getY(low))low=i
     const at=new T.Vector3().fromBufferAttribute(pos,low)
     eye.position.set(centre.x,at.y-.5,centre.z+80)
     eye.rotation.set(0,0,0);eye.top=.1;eye.bottom=-.1;eye.updateProjectionMatrix()
     check(!draw().count,'patch above camera')
     p.dig(at,7)
     check(draw().count>0,'crater enters view')
     land.reset()
     check(!draw().count,'restored patch above camera')
   },
   distantRegrowth(){
     const p=site.pieces.find(p=>p.floor?.terrain&&p.g.children[0]?.count>70)
     const grass=p.g.children[0],bound=p.g.userData.fieldBounds
     const m=new T.Matrix4()
     grass.getMatrixAt(0,m)
     const center=new T.Vector3().setFromMatrixPosition(m)
     function distant(){
       grass.onBeforeRender(null,null,{position:new T.Vector3(1300,50,1300)})
       check(!grass.count,'distant grass hidden')
     }
     function nearby(){
       grass.onBeforeRender(null,null,{position:center})
       check(grass.count===grass.instanceMatrix.count,'all blades reconsidered up close')
       for(const s of [grass.boundingSphere,p.g.geometry.boundingSphere])
         check(s.radius>0&&bound.center.distanceTo(s.center)+s.radius<=bound.radius+.0001,'combined field bound')
     }
     distant()
     p.dig(center,7)
     nearby()
     distant()
     land.reset()
     nearby()
   },
   acreage(){
     const links=20*7*2+16*7+36*7+40*8*2
     const old=site.land.reduce((n,p)=>n+p.floor.w*p.floor.d,0)-links
     let dry=0,peak=0,flat=0,city=0
     for(let x=-399.5;x<400;x++)for(let z=-431.5;z<368;z++){
       const y=land.height(x,z)
       if(y==null||site.at(x,z)?.floor?.terrain!==true)continue
       dry++
       peak=Math.max(peak,y)
       if(land.city.districts.some(d=>Math.abs(x-d.x)<d.w/2&&Math.abs(z-d.z)<d.d/2)){city++;continue}
       if(Math.hypot(land.surface(x+.5,z)-y,land.surface(x,z+.5)-y)<.003)flat++
     }
     const scale=(old+links+dry)/old
     check(scale>=10&&scale<=20,'land ratio '+scale)
     check(peak>38&&flat<(dry-city)*.09,'elevation '+peak+' flat '+flat+' dry '+dry)
     check(city>=9*88*62,'tenfold city including the original waterfront '+city)
     check(new Set(land.lots.map(q=>q.biome)).size===8&&land.lots.length>100,'more rural buildings')
     for(const lot of land.lots){
       for(const q of land.lots)check(lot===q||Math.hypot(lot.x-q.x,lot.z-q.z)>=32,'spacing')
       for(const x of [-6,0,6])for(const z of [-6,0,6])
         check(approx(site.height(lot.x+x,lot.z+z),lot.y),'foundation '+lot.index)
       check(lot.roofs.every(p=>p.hp&&!p.overload)&&lot.walls.every(p=>p.hp),'intact')
     }
   },
   continuity(){
     let checked=0
     for(let i=0;i<1900;i++){
       const x=365*Math.sin(i*1.72),z=361*Math.cos(i*1.35)-32,y=land.height(x,z)
       if(y==null||site.occupied(x,z)||!site.at(x,z)?.floor.terrain)continue
       testHeight(x,z);checked++
     }
     check(checked>550,'cover all regions '+checked)
     for(const path of land.roads)for(const {x,z} of path){
       const h=site.height(x,z)
       check(Number.isFinite(h),'road ends '+[x,z])
       for(const [a,b] of [[.5,0],[-.5,0],[0,.5],[0,-.5]])
         check(approx(h,site.height(x+a,z+b),.18),'road step '+[x,z,h,site.height(x+a,z+b)])
     }
     for(const [x,z] of [[112,0],[-112,0],[4,-128],[40,64],[-88,136],[-48,246]])
       for(let d=-3;d<=3;d++)check(approx(site.height(x+(x===4||x===40?d:0),z+(x===4||x===40?0:d)),z>64?3:0),'join '+[x,z,d])
   },
   bridgeBanks(){
     // Sample the heightfield itself. site.height returns the deck even
     // when an underlying terrain triangle pokes through a shoulder.
     for(const z of [136,246])for(let x=-88;x<=-48;x+=2)for(let d=-4;d<=4;d+=2){
       const y=land.surface(x,z+d)
       check(x===-88||x===-48?approx(y,3):y<3,'bank intersects bridge at '+[x,z+d,y])
     }
   },
   runAcross(){
     // Cross both a level causeway seam and a sloping patch boundary.
     player.spawn({x:105,z:0,yaw:-Math.PI/2});run(19)
     keys.add('KeyW');let n=1080
     while(player.pos.x<149&&n-->0){
       tick()
       const {x,y,z}=player.pos
       check(y>site.height(x,z)+.56&&y<site.height(x,z)+1.55&&!player.swim,'following hill '+player.pos)
     }
     keys.clear()
     check(n>0&&player.pos.y>5,'reach ridge '+player.pos)
     player.spawn({x:4,z:-145,yaw:0});run(18)
     player.action('Space');run(19)
     check(player.pos.y>site.height(4,-145)+1.7,'jump uphill '+player.pos)
     run(128)
     check(approx(player.pos.y,site.height(player.pos.x,player.pos.z)+.87,.13),'settle on slope '+player.pos)
   },
   sprintJump(){
     player.spawn({x:4,z:-141,yaw:0});run(23)
     player.running=true;keys.add('KeyW');run(61)
     const before=player.core.velocity.y
     check(before>1.1,'uphill run '+before)
     player.action('Space');run(19)
     keys.clear();player.running=false
     const height=player.pos.y-land.surface(player.pos.x,player.pos.z)
     check(height>1.7,'jump clearance while gaining height '+height)
     run(128)
     const {x,y,z}=player.pos
     check(approx(y,land.height(x,z)+.87,.14),'sprint landing '+player.pos)
   },
   damage(){
     const x=144,z=0,p=site.at(x,z),y=land.height(x,z),v=V(x,y,z),outside=land.height(x+6,z)
     check(p?.floor?.terrain,'terrain seam')
     wreck.hit(p.bodies[0],6,v);wreck.flush(activeProps,players,bay.broken)
     const after=land.height(x,z)
     check(after<y-.9&&land.height(x+6,z)===outside,'localized crater')
     for(const i of [-1.34,-.06,.06,1.34])for(const j of [-.2,.2])testHeight(x+i,z+j)
     bay.history.write()
     site.reset()
     check(land.height(x,z)===y,'rebuild')
     bay.history.read()
     check(land.height(x,z)===after,'height reload')
     testHeight(x-.08,z+.03)
     rebuild(true);run(4)
     check(land.height(x,z)===y&&land.edits.size===0,'clear shared edits')
   }
 }
`)
