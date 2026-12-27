require('./browser-scenarios.cjs')(`
 import {neighbors as loadNeighborhood} from './neighbors.js'
 $('explore').click()
 const town=bay.town,neighbors=bay.neighbors,a=players[0],people=town.people
 function check(ok,msg){if(!ok)throw Error(msg)}
 const ask=()=>neighbors.interaction(a,fxPool,announce)
 function talk(w,x,action){
   w.g.position.set(x,.05,18)
   a.spawn({x:x+.7,z:18.7,h:0})
   const prompt=ask()
   check(prompt?.label===action,action+' got '+prompt?.label)
   prompt.use()
 }
 window.gameScenarios={
   letters(){
     reset()
     const [w,q]=people
     check(neighbors.list(0).every(r=>r.name&&r.family&&r.job&&r.location&&r.home&&r.relation==='Stranger'),'household list')
     talk(w,0,'Greet Nori')
     check(neighbors.list(0)[0].score===1,'first meeting')
     talk(w,0,'Take letter to Rio')
     neighbors.update(players,step)
     check(q.letter.visible&&neighbors.list(0)[0].memory==='Letter for Rio','letter marker')
     talk(q,4,'Deliver to Rio')
     neighbors.update(players,step)
     check(!q.letter.visible&&neighbors.list(0)[0].relation==='Friend','friendship')
     check(neighbors.list(1)[0].relation==='Stranger','separate slots')
     q.remember({slot:1},'hit')
     check(neighbors.list(1)[1].relation==='Rival'&&neighbors.list(1)[0].score===-1,'family remembers harm')
     q.remember(a,'rescue')
     check(neighbors.list(0)[0].score===4,'family gratitude')
     neighbors.reset()
     const restored=loadNeighborhood({town:{people:people.map(w=>({...w}))},root:new T.Group(),group,box})
     check(restored.list(0)[0].score===4&&restored.list(1)[1].relation==='Rival','persistent memory')
   },
   reactions(){
     reset()
     const w=people[2]
     w.g.position.set(0,.05,18)
     a.spawn({x:0,z:15.5,h:0,yaw:Math.PI})
     a.attack={spent:true}
     neighbors.update(players,step)
     check(w.fright&&neighbors.list(0)[2].score===-1,'near miss startles bystander')
     talk(w,0,'Reassure Pip')
     neighbors.update(players,step)
     check(!w.fright&&neighbors.list(0)[2].score===1,'comfort and single swing')
     a.attack=null
     w.custody=true
     const before=w.g.position.clone()
     town.update(players,.1,fxPool)
     check(!ask()&&before.equals(w.g.position)&&!w.sign.visible&&!w.book.visible,'rescue has priority')
     w.custody=false
   }
 }
`)
