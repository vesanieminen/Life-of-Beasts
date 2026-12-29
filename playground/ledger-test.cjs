require('./browser-scenarios.cjs')(`
 $('explore').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const [p,q]=profiles,a=players[0],{trade,site}=bay
 const breakIt=(part,amount=part.max)=>{
   wreck.hit(part.bodies[0],amount,part.g.position)
   wreck.flush(activeProps,players,bay.broken)
 }
 window.gameScenarios={
   shops(){
     reset()
     check([...trade.stores.keys()].every(id=>trade.open(id)),'operating at start')
     p.earn(1000)
     menu.show('My Bay','Paused')
     $('careerTabs').lastElementChild.click()
     const invest=()=>$('careerBody').querySelector('[data-choice="invest"]').click()
     invest()
     check(p.ownsBusiness('market')&&p.coins===880&&!q.ownsBusiness('market'),'player purchase')
     check(!p.purchase('businesses','market'),'duplicate purchase')
     $('careerBody').querySelector('[data-choice="fashion"]').click()
     invest()
     check(p.coins===560&&p.ownsBusiness('fashion'),'second shop')
     menu.show('')
     const before=q.coins,runs=p.stats.completed
     for(let i=0;i<60*90+1;i++)trade.update(players,step,announce)
     check(p.coins===586&&p.stats.completed===runs&&q.coins===before,'individual passive income')
     const counter=trade.stores.get('market').counter
     breakIt(counter)
     check(!trade.open('market'),'counter closed')
     trade.update(players,60,announce)
     check(p.coins===606,'closed market')
     site.restore(counter)
     trade.update(players,60,announce)
     check(p.coins===632&&loadPlayers()[0].ownsBusiness('market'),'reopened')
   },
   autosave(){
     reset()
     const key='tumble-bay-world-v1',{history,landscape:land}=bay
     const saved=()=>new Map(JSON.parse(localStorage.getItem(key)))
     const parts=site.pieces.filter(p=>p.saveId&&p.hp>2).slice(0,4096)
     for(const part of parts)part.hp--
     site.at(144,0).dig({x:144,z:0},7)
     const [q,depth]=land.edits.entries().next().value
     history.update(2)
     check(parts.length===4096&&saved().size>=parts.length+1,'large damage snapshot')
     // Count scans directly so timing and storage speed cannot hide the work.
     let scans=0
     const sources=[site.damaged,land.edits]
     for(const source of sources){
       const iterate=source[Symbol.iterator]
       source[Symbol.iterator]=function(){scans++;return iterate.call(this)}
     }
     try{
       land.change(q,depth)
       for(let i=0;i<30;i++)history.update(2)
       check(scans===0,'unchanged autosaves skip both collections')
       land.change(q,depth+1);land.update();history.update(2)
       check(scans>0&&saved().get('earth:'+q)===depth+1,'new depth at same cell')
     }finally{for(const source of sources)delete source[Symbol.iterator]}
     const part=parts[0],put=Storage.prototype.setItem
     part.hp--
     try{
       Storage.prototype.setItem=()=>{throw Error('quota')}
       history.update(2)
       check(!history.ok,'failed write')
     }finally{Storage.prototype.setItem=put}
     history.update(2)
     check(history.ok&&saved().get(part.saveId)===part.hp,'retry unchanged revision')
     land.reset();history.update(2)
     check(!saved().has('earth:'+q),'crater reset saved')
     reset()
   },
   world(){
     reset()
     const key='tumble-bay-world-v1'
     const {counter}=trade.stores.get('surf'),piece=site.pieces.find(p=>p.kind==='wall'&&p.hp)
     const hp=piece.hp
     breakIt(counter);breakIt(piece,1)
     bay.history.update(3)
     check(JSON.parse(localStorage.getItem(key)).length>=2,'written')
     const saved=localStorage.getItem(key)
     const coins=p.coins
     freePlay(0);freePlay(-1)
     check(!counter.hp&&!counter.g.visible&&!counter.bodies[0].world&&piece.hp===hp-1&&piece.mark?.visible,'destruction & partial damage')
     check(p.coins===coins&&!trade.open('surf')&&bay.crews.pending>0,'no duplicate rewards and crew returns')
     rebuild(true);check(counter.hp&&piece.hp===hp&&!localStorage.getItem(key),'explicit rebuild')
     localStorage.setItem(key,'{bad')
     freePlay(-1)
     check(counter.hp&&piece.hp===hp,'invalid save safe')
     localStorage.setItem(key,saved)
     bay.resume(players)
     check(!counter.hp,'reopen')
     site.restore(counter)
     window.dispatchEvent(new Event('pagehide'))
     check(JSON.parse(localStorage.getItem(key)).length===1,'repair saved on leave')
     reset()
   }
 }
`)
