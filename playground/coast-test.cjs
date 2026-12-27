require('./browser-scenarios.cjs')(`
 $('explore').click()
 const check=(v,m)=>{if(!v)throw Error(m)}
 const stepN=n=>{while(n--)tick()}
 const {site,valley}=bay,a=players[0]
 window.gameScenarios={
   roads(){
     for(const [x,z,u,v] of [[-72,-31,-72,-66],[68,-41,68,-60],[-14,-60,-14,-83],[-42,-83,41,-83]]){
       const n=Math.hypot(u-x,v-z)*2
       for(let j=0;j<=n;j++)check(site.at(x+(u-x)*j/n,z+(v-z)*j/n)?.hp,'road gap '+x+' '+j)
     }
     check(!site.at(-7,-94)&&!site.at(18,-94),'two river channels')
     a.spawn({x:-7,z:-94,h:0});stepN(66)
     check(a.swim,'river swimming')
     a.spawn({x:5,z:-71.14,h:0});stepN(3)
     check(interaction(a)?.label==='Start mill'&&visit(a),'engage')
     stepN(42)
     check(valley.running&&valley.wheel.rotation.z>.1,'powered sails')
     const c=valley.console
     wreck.hit(c.bodies[0],c.max,c.g.position);stepN(4)
     check(!valley.running&&!c.hp,'damage cuts mill power')
     rebuild(true);check(c.hp&&!valley.running,'restore')
   },
   four(){
     const team=[join(null,true),join(2),join(3)]
     for(let i=11;i<=14;i++){
       menu.show('Harbor map');$('openTravel').click()
       $('travel').querySelectorAll('button')[i].click()
       check(!paused,'blocked stop '+i)
       stepN(14)
       check(players.every(p=>p.pos.z< -56&&p.pos.y>.68&&p.pos.y<1.6&&!p.swim&&players.every(q=>q===p||p.pos.distanceTo(q.pos)>1.2)),'unsafe landing '+i)
     }
     team.forEach(leave)
   }
 }
`)
