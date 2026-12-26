require('./browser-scenarios.cjs')(`
 $('explore').click()
 const {bank,law}=bay,a=players[0],bag=bank.bag
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stepBank=dt=>bank.update(dt,players,fxPool,announce)
 function stand(p,x,z){
   p.spawn({x,z,h:0});p.turnWith(p,Math.PI-p.face)
 }
 const use=p=>bank.use(p,fxPool,announce)
 function openVault(p){
   stand(p,-27,-14.53)
   for(let i=0;i<2;i++){
     let n=80
     while(!bank.prompt(p).includes('now')&&n-->0)stepBank(.06)
     check(n>0&&use(p),'catch dial '+i+' '+bank.task+' '+bank.prompt(p))
     if(!i){use(p);check(!bag.b.world,'double tap bypassed lock')}
   }
   check(bank.task.includes('Grab')&&bag.b.world===world&&activeProps.includes(bag),'physical bag')
 }
 function carry(p){
   for(const q of players)if(q!==p)stand(q,-23,-10)
   stand(p,-27,-13.18)
   a.place(bag.b,-27,.5,-14.08)
   const grips=p.arrows?['KeyJ','KeyL']:['KeyQ','KeyE']
   for(const k of grips)keys.add(k)
   for(let i=0;i<24;i++)tick()
   check(p.limbs.some(l=>l.item===bag.b)&&bank.target===bank.drop,'grab with two hands '+bank.task)
 }
 function deliver(p){
   const delta=V(bank.drop.x-p.pos.x,0,bank.drop.z-p.pos.z)
   for(const q of [p.core,...p.limbs.map(l=>l.b),bag.b]){
     q.position.vadd(delta,q.position);q.aabbNeedsUpdate=true
   }
   stepBank(.01);keys.clear()
   check(!bank.active&&!bag.b.world&&!activeProps.includes(bag)&&!p.limbs.some(l=>l.item===bag.b),'release and cleanup')
 }
 function begin(){
   keys.clear();reset()
   check(bank.start(players,announce)&&!bank.start(players,announce),'one active mission')
   check(!use(a),'no remote alarm')
   stand(a,-29.14,-12.75)
   check(interaction(a)?.label==='Cut alarm'&&visit(a)&&bank.task.includes('Vault'),'alarm prompt')
 }
 window.gameScenarios={
   solo(){
     begin()
     const wallet=a.profile.coins
     stand(a,-27,-14.55)
     check(bank.prompt(a).includes('Wait')&&use(a)&&bank.task.includes('91s'),'red timing penalty')
     openVault(a);carry(a)
     check(law.stars(a)===3,'police alerted to carrier')
     deliver(a);stepBank(1)
     check(a.profile.coins===wallet+95,'one solo payment')
   },
   crew(){
     const p=join(null,true);begin()
     const wallets=players.map(q=>q.profile.coins)
     stand(p,-24.86,-12.73)
     check(bank.prompt(p).includes('Lookout')&&use(p)&&bank.task.includes('115s')&&!use(p),'single radio call')
     openVault(p);carry(a)
     keys.clear();tick()
     check(bank.target===bag.b.position,'loose bag tracked')
     carry(p);deliver(p)
     check(players.every((q,i)=>q.profile.coins===wallets[i]+95),'crew payout once per slot')
     leave(p)
   },
   shelter(){
     begin();stand(a,-27,-14.53)
     for(let i=0;i<500;i++){
       tick()
       if(bank.prompt(a).includes('now'))use(a)
     }
     check(bag.b.world&&!law.jailed(a),'protected while turning the vault dial')
     const floor=bay.site.at(bank.drop.x,bank.drop.z)
     wreck.hit(floor.bodies[0],floor.max,floor.g.position)
     wreck.flush(activeProps,players,bay.broken);tick()
     check(bay.site.at(bank.drop.x,bank.drop.z)?.hp,'safe delivery after dock damage')
     reset()
   },
   cleanup(){
     begin();openVault(a);carry(a)
     const wallet=a.profile.coins
     stepBank(130);keys.clear()
     check(!bank.active&&!bag.b.world&&!activeProps.includes(bag)&&a.profile.coins===wallet,'timeout returns bag without pay')
     begin();openVault(a);freePlay()
     check(!bank.active&&!bag.b.world&&!activeProps.includes(bag),'no bag on the pier')
     freePlay(-1);begin()
     wreck.hit(bank.vault.bodies[0],bank.vault.max,bank.vault.g.position)
     wreck.flush(activeProps,players,bay.broken);stepBank(.1)
     check(!bank.active&&!bank.start(players,announce)&&a.profile.coins===wallet,'smashed vault blocks heist')
     reset()
   }
 }
`)
