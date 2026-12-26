require('./browser-scenarios.cjs')(`
 import {cottages as addresses} from './catalog.js'
 import {loadPlayers as loadSaved} from './progress.js'
 $('explore').click()
 const a=players[0],flats=addresses.filter(h=>h.apartment),{homes,site}=bay
 const check=(v,m)=>{if(!v)throw Error(m)}
 const run=n=>{for(let i=0;i<n;i++)tick()}
 const choose=id=>$('careerBody').querySelector('[data-choice="'+id+'"]').click()
 window.gameScenarios={
   walk(){
     a.spawn({x:-50,z:-41,h:0,yaw:0})
     keys.add('KeyW')
     for(let i=0;i<230&&a.pos.z>-48.95;i++)tick()
     keys.clear()
     check(a.pos.y>4.3&&a.pos.z< -48.6,'walk up ramp '+a.pos.toString())
     keys.add('KeyA')
     for(let i=0;i<120&&a.pos.x>-55;i++)tick()
     keys.clear()
     check(homes.near(a),'walk to balcony '+a.pos.toString())
     a.spawn({x:-55,z:-49,h:0})
     check(!homes.near(a),'arcade below is not the doorstep')
   },
   apartments(){
     a.profile.earn(1000)
     $('pause').click();$('showCareer').click()
     check(flats.length===2,'two flats')
     for(const h of flats){
       check(!a.profile.purchase('furniture',h.id+':stereo'),'must buy apartment first')
       choose(h.id)
       check($('careerBody').innerText.includes('Buy apartment'),'apartment offer')
       choose('buy')
       for(const id of ['bed','stereo','lamp','plant','arcade','second','tank','pad','garden']){
         choose(id)
         if(id!=='second')choose('buy')
       }
       const rooms=homes.rooms.filter(r=>r.home===h)
       check(rooms.length===8&&rooms.every(r=>r.active&&r.part.hp&&r.b.world===world&&r.b.aabb.lowerBound.y>=h.floor-.01),'physical furniture on upper floor')
       choose('roof');check(a.pos.y>8,'roof travel')
       choose('first');choose('visit')
       check(homes.near(a)&&a.pos.y>4.4,'arrive on balcony')
       const saved=loadSaved()
       check(saved[0].ownsHome(h.id)&&saved[0].furnished(h.id,'stereo')&&saved[0].upgraded(h.id,'pad')&&!saved[1].ownsHome(h.id),'saved per-player furniture')
     }
     $('panelBack').click();$('resume').click()
     keys.add('KeyW');run(67);keys.clear()
     check(a.pos.y>4&&a.pos.z< -51,'enter furnished studio '+a.pos.toString())
     const h=flats[1]
     for(const q of site.pieces)if(q.kind==='balcony'&&q.g.position.x>-50&&q.g.position.z===-49)wreck.hit(q.bodies[0],q.max,q.g.position)
     wreck.flush(activeProps,players,bay.broken)
     check(!homes.visit(a,h).includes('arrived'),'missing balcony blocks travel')
     rebuild(true)
     check(homes.visit(a,h).includes('arrived'),'restored apartment')
   }
 }
`)
