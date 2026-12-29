require('./browser-scenarios.cjs')(`
 $('explore').click()
 const run=n=>{while(n--)tick()}
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stores=bay.cityBuildings,p=players[0],all=stores.plots
 const shop=all.find(q=>q.kind==='supermarket'),flat=all.find(q=>q.kind==='apartment')
 const item=name=>shop.stock.find(q=>q.product===name)
 const hit=part=>wreck.hit(part.bodies[0],part.max,part.g.position)
 const stand=(p,q,store=shop)=>{
   const {x,z}=q.part.g.position
   p.spawn({x,z:z+1.46,h:store.y,yaw:0})
 }
 window.gameScenarios={
   buildings(){
     check(all.length>=20&&new Set(all.map(q=>q.kind)).size===8,'building mix')
     const ray=new C.RaycastResult()
     for(const q of all){
       const {x,y,z}=q
       check(q.w>=18&&q.d>=16&&q.door.entry?.hp,'usable building '+q.kind)
       check(q.roofs.every(r=>r.canSupport?.()&&r.hp>0),'structure '+q.kind)
       check(q.walls.every(w=>w.base?.hp||w.supports?.length),'supports '+q.kind)
       for(const dx of [-.8,0,.8])check(!world.raycastClosest(V(x+dx,y+1,z+q.d/2+2),V(x+dx,y+1,z),
         {collisionFilterMask:1},ray),'entrance '+q.kind)
       const aim=new T.Vector3(x,y+1.3,z+q.d/2-4.5)
       const dir=new T.Vector3(0,Math.sin(.205),Math.cos(.205))
       check(bay.cameraDistance(aim,dir,10.6)<4.5,'clear of awning '+q.kind)
       if(q.stairs)for(const h of [y,q.stairs.h]){
         for(const dz of [-3.95,3.95])check(!world.raycastClosest(V(x,h+1,z+dz),V(x-2.6,h+1,z+dz),
           {collisionFilterMask:1},ray),'west doorway '+q.kind)
         check(!world.raycastClosest(V(x,h+1,z),V(x+2.9,h+1,z),{collisionFilterMask:1},ray),'east doorway')
       }
     }
   },
   stairs(){
     const {x,y,z,stairs:s}=flat
     p.spawn({x,z:z+10,h:y,yaw:0})
     keys.add('KeyW');run(170);keys.clear()
     check(p.pos.z<z+3&&p.pos.y>y,'walk in')
     p.spawn({x:s.x,z:s.bottom+1.15,h:y,yaw:0})
     keys.add('KeyW');run(320);keys.clear()
     check(p.pos.z<s.top-.25&&p.pos.y>s.h+.6,'walk upstairs '+p.pos)
     keys.add('KeyS');run(320);keys.clear()
     check(p.pos.z>s.bottom+.25&&p.pos.y<y+1.35,'walk downstairs '+p.pos)
   },
   shopping(){
     const q=join(null,true),till=item('Pay here')
     const apples=item('Apples'),milk=item('Milk')
     p.profile.earn(12,'diner')
     const before=p.profile.coins
     stand(p,apples);check(interaction(p)?.label.includes('Apples'),'apple display')
     visit(p);check(stores.baskets.get(p).items.has(apples),'add produce')
     visit(p);check(!stores.baskets.has(p),'put it back')
     visit(p);stand(p,milk);visit(p)
     check(p.profile.coins===before&&stores.baskets.get(p).items.size===2,'basket before payment')
     stand(q,milk);visit(q)
     stand(q,till);visit(q)
     check(!q.profile.coins&&stores.baskets.has(q),'insufficient funds')
     stand(p,till)
     check(interaction(p)?.label.includes('4 coins'),'bill total')
     visit(p);visit(p)
     check(p.profile.coins===before-4&&bay.venues.data[p.slot].food===60,'paid once and applied lunch')
     check(stores.baskets.has(q)&&!stores.baskets.has(p)&&!bay.venues.data[q.slot].food,'separate baskets')
     q.spawn();stores.update(players)
     check(!stores.baskets.has(q),'exit cancels pending sale')
     const bakery=all.find(q=>q.kind==='bakery')
     stand(p,bakery.stock.find(q=>q.product==='Cupcakes'),bakery);visit(p)
     check(p.profile.coins===before-7,'bakery purchase')
   },
   regional(){
     reset()
     const hall=bay.landscape.city.hall
     const foods=hall.stock.filter(q=>q.service==='food'),lanes=hall.stock.filter(q=>q.service==='checkout')
     check(hall.w*hall.d>=4*shop.w*shop.d&&new Set(foods.map(q=>q.product)).size===32&&lanes.length===4,'regional selection')
     p.profile.earn(250)
     const before=p.profile.coins
     let bill=0
     for(const q of foods){
       stand(p,q,hall)
       check(visit(p)&&stores.baskets.get(p)?.items.has(q),'reachable '+q.product)
       bill+=q.price
     }
     for(const q of lanes){
       stand(p,q,hall)
       check(interaction(p)?.label.includes(bill+' coins'),'checkout access '+q.part.g.position.toArray())
     }
     hit(lanes[0].part);run(2)
     stand(p,lanes[1],hall)
     check(visit(p)&&!stores.baskets.has(p)&&p.profile.coins===before-bill,'second till after damage')
     rebuild(true)
   },
   destruction(){
     // Keep the projection fixed through damage and repair. Every cached
     // viewport must drop only the glass from the collapsed building.
     const glass=bay.root.children.find(m=>m.userData.selectGlass)
     const pv=new T.Matrix4(),frustum=new T.Frustum()
     camera.position.set(flat.x,flat.y+8,flat.z+flat.d+8)
     camera.lookAt(flat.x,flat.y+3,flat.z)
     camera.updateMatrixWorld()
     pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse)
     frustum.setFromProjectionMatrix(pv)
     function panes(){
       const counts=[]
       for(let i=0;i<4;i++){
         glass.userData.selectGlass(frustum,i,pv)
         counts.push(glass.count)
       }
       check(counts.every(n=>n===counts[0]),'stale window list')
       return counts[0]
     }
     const complete=panes()
     const tile=flat.roofs[0]
     hit(tile);hit(shop.checkout);run(1)
     check(!tile.hp&&flat.roofs.filter(q=>!q.hp).length===1,'localized roof damage')
     stand(p,item('Apples'));check(interaction(p)?.label==='Checkout closed','broken register')
     for(const part of flat.walls)if(part.base?.floor)hit(part)
     run(2)
     check(flat.roofs.every(q=>!q.hp)&&flat.stairs.deck.every(q=>!q.hp),'storey collapse')
     check(panes()<complete,'floating glass after collapse')
     rebuild(true)
     check(panes()===complete,'missing glass on rebuild')
     check(shop.checkout.hp&&flat.roofs.every(q=>q.hp&&q.bodies[0].world),'restore')
   }
 }
`)
