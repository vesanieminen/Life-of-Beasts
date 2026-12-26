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
