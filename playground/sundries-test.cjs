require('./browser-scenarios.cjs')(`
 $('explore').click()
 const a=players[0],{sundries,seaLife}=bay,{props:items,drawers}=sundries
 const run=n=>{while(n-->0)tick()}
 const check=(v,m)=>{if(!v)throw Error(m)}
 window.gameScenarios={
   dresser(){
     const q=drawers[0]
     a.spawn({x:q.x,z:q.z+2.06,yaw:0,h:0});run(19)
     check(interaction(a)?.label==='Open drawer'&&visit(a),'open interaction '+a.pos)
     const first=q.b.position.z;run(12)
     check(q.b.position.z>first+.12&&q.b.velocity.z>1,'physical runners')
     run(24);sundries.pose()
     check(q.tray.position.z>.8&&interaction(a)?.label==='Close drawer'&&visit(a),'open and close')
     run(42);check(Math.abs(q.b.position.z-first)<.01,'closed')
     wreck.hit(q.b,5,q.b.position);wreck.flush(activeProps,players,bay.broken)
     check(!q.part.hp&&!q.base.world&&!q.b.world&&!sundries.interaction(a),'broken cabinet')
     rebuild(true);run(4);check(q.base.world&&q.b.world,'rebuild')
   },
   throw(){
     check(items.length===10&&items.every(o=>o.b.piece.cargo===o&&o.b.world===world&&activeProps.includes(o)),'new active props')
     const chair=items.find(o=>o.b.piece.kind==='chair')
     a.spawn({x:chair.x,z:chair.z+1.12,h:0,yaw:0});run(16)
     keys.add('KeyQ');keys.add('KeyE');run(34)
     check(a.limbs.some(l=>l.item===chair.b)&&chair.b.position.y>1.1,'pick up chair '+chair.b.position)
     a.action('KeyT');run(2);keys.clear()
     check(chair.b.velocity.z< -7&&!a.limbs.some(l=>l.item===chair.b),'throw chair')
   },
   buoyancy(){
     const b=items.find(o=>o.b.piece.kind==='cooler').b
     // The south causeway occupies 36.5..43.5. Use open water east of it.
     a.place(b,45,1,39);b.velocity.set(2,-4,0)
     run(89)
     let min=0,max=-10
     for(let i=0;i<206;i++){
       tick()
       min=Math.min(min,b.position.y);max=Math.max(max,b.position.y)
     }
     check(min> -1.6&&max<-.42&&max-min>.16&&b.position.x>45,'buoyant cooler '+[min,max,b.position])
     a.spawn({x:45,z:39,h:-2.1,yaw:0});run(10);keys.add('KeyD');run(40);keys.clear()
     seaLife.pose(4)
     check(a.swim&&seaLife.wake.count>=2&&a.pos.y<-.5,'swimmer wake '+seaLife.wake.count)
     check(surface.children.every(g=>!g.visible),'wave surface active')
     freePlay();tick();check(surface.children.every(g=>g.visible),'flat water restored')
   }
 }
`)
