import {Vec3} from 'cannon-es'
import {clearReach} from './combat.js'
import {sound} from './audio.js'

// Stable resident identities follow the route order. People sharing a
// household know about one another's rescues, injuries and errands.
const names=['Nori','Rio','Pip','Cleo','Oak','Fern','Lark','Juno','Sky','Tess','Kit']
const households=[
 ['Marin','East Quay',[0,1]],['Vale','Lemon Cove',[2,10]],
 ['Sun','Honey Hill',[3,9]],['Reed','Mint Lodge',[4,5]],['Finn','Rose House',[6,7,8]]
]
const events={
 greet:[1,'You said hello'],help:[2,'You delivered a letter'],rescue:[3,'You came to the rescue'],
 hit:[-4,'You knocked me down'],grab:[-2,'You grabbed me'],drop:[-2,'You threw me'],
 apology:[2,'You made amends'],scare:[-1,'You scared me'],comfort:[2,'You calmed me down'],
 grateful:[1,'You helped my family'],worried:[-1,'You hurt my family']
}
const key=slot=>'bay-neighbors-v1-'+(slot+1)
const hex=n=>'#'+n.toString(16).padStart(6,'0')
function load(slot,people){
 let rows
 try{rows=JSON.parse(localStorage.getItem(key(slot)))}catch{}
 return people.map((_,i)=>{
   const row=rows?.[i]
   if(!Number.isInteger(row?.score)||Math.abs(row.score)>5||!Object.hasOwn(events,row.event))
     return {score:0,event:''}
   return {score:row.score,event:row.event}
 })
}
function relation(row){
 return row.score>=3?'Friend':row.score<=-2?'Rival':row.event?'Neighbor':'Stranger'
}
const pos=w=>w.g.position
function location(w){
 if(w.district)return w.location||w.district
 if(w.activity==='At home')return w.home
 const {x,z}=pos(w)
 if(w.activity==='Shopping')return x<0?'Market':'Bay Threads'
 if(w.activity==='Going home'||w.activity==='To shop'||w.activity==='To work'||w.custody||w.injured||w.fright||w.activity==='Walking'){
   if(z< -21)return 'North Row'
   if(z>19)return x<0?'West Dock':'East Dock'
   if(Math.abs(x)>34)return x<0?'West Quay':'East Quay'
   if(Math.abs(x)<6)return 'Town Square'
   return x<0?'West Street':'East Street'
 }
 return w.job
}
const eye=new Vec3()
function reachable(p,w){
 const v=pos(w)
 eye.set(v.x,v.y+.94,v.z)
 return clearReach(p,eye)
}
export function neighbors({town,group,box,root}){
 const people=town.citizens||town.people
 const memories=Array.from({length:4},(_,slot)=>load(slot,people))
 const notes=[],hello=[],favors=[],lastAttack=new WeakMap()
 let now=0
 function record(slot,w,event){
   const row=memories[slot][w.i]
   row.score=Math.min(5,Math.max(-5,row.score+events[event][0]))
   row.event=event
 }
 function remember(p,w,event){
   if(!memories[p?.slot]||!Object.hasOwn(events,event))return
   record(p.slot,w,event)
   if(event==='hit'||event==='rescue'){
     for(const i of w.household)if(i!==w.i)record(p.slot,people[i],event==='hit'?'worried':'grateful')
   }
   try{localStorage.setItem(key(p.slot),JSON.stringify(memories[p.slot]))}catch{}
 }
 for(const [family,home,members] of households)for(const i of members)
   Object.assign(people[i],{name:names[i],family,home,household:members})
 for(const w of people){
   const i=w.i
   w.relation=p=>relation(memories[p?.slot]?.[i]||{score:0})
   w.remember=(p,event)=>remember(p,w,event)
   const marker=w.letter=group(root)
   box(marker,0xfffcdd,0,0,0,.81,.52,.11)
   for(const s of [-1,1])box(marker,0xf59534,s*.181,.083,.061,.45,.074,.032).rotation.z=s*.62
   box(marker,0xee4451,0,-.013,.09,.16,.16,.03).rotation.z=Math.PI/4
   marker.visible=false
 }
 function reset(){
   now=0;notes.length=0
   for(const w of people)w.letter.visible=false
   for(let i=0;i<4;i++){hello[i]=new Map();favors[i]=new Map()}
 }
 reset()
 function list(player=0){
   const slot=typeof player==='number'?player:player.slot
   const note=notes[slot]
   return people.map(w=>{
     const row=memories[slot][w.i]
     const memory=note?.from===w?'Letter for '+note.to.name:note?.to===w?'Bring my letter here':
       events[row.event]?.[1]||'We haven’t met'
     return {id:w.i,name:w.name,home:w.home,family:w.family,job:w.job,location:location(w),
       activity:w.carriedBy?'Carried':w.injured?'Needs rescue':w.activity,
       relation:relation(row),score:row.score,memory,color:hex(w.color),skin:hex(w.skin),x:pos(w).x,z:pos(w).z}
   })
 }
 function interaction(p,fx,announce){
   if(p.disabled||p.citizen||p.holder||p.captive||p.haul||p.weapon)return
   const {slot}=p
   let who,near=2.16
   for(const w of people){
     if(!w.g.visible||w.custody||w.injured)continue
     const v=pos(w),d=Math.hypot(p.pos.x-v.x,p.pos.z-v.z)
     if(Math.abs(p.pos.y-v.y-.95)<.81&&d<near&&reachable(p,w)){near=d;who=w}
   }
   if(!who)return
   const w=who,note=notes[slot]
   const helloAgain=now<(hello[slot].get(w)||0)
   const family=w.household
   const relative=people[family[(family.indexOf(w.i)+1)%family.length]]
   const ask=!note&&helloAgain&&w.relation(p)!=='Rival'&&now>=(favors[slot].get(w)||0)
   const deliver=note?.to===w
   const apologize=!helloAgain&&memories[slot][w.i].score<0
   const action=w.fright?'Reassure':deliver?'Deliver to':ask?'Take letter to':apologize?'Apologize to':helloAgain?'Talk to':'Greet'
   return {label:action+' '+(ask?relative.name:w.name),use(){
     if(w.custody||w.injured||!w.g.visible||!reachable(p,w))return
     let message
     if(w.fright){
       w.fright=0
       if(!helloAgain)w.remember(p,'comfort')
       message='Thanks for checking on me!'
     }else if(deliver){
       w.remember(p,'help');note.from.remember(p,'help');notes[slot]=null
       message='A letter from '+note.from.name+'! Thank you.'
       fx.burst(pos(w),'score',.74)
     }else if(ask){
       notes[slot]={from:w,to:relative}
       favors[slot].set(w,now+180)
       message='Find '+relative.name+' at '+location(relative)+'. Check People on the map.'
     }else if(apologize){
       w.remember(p,'apology')
       message=w.relation(p)==='Rival'?'I still need some time.':'Thanks. Let’s start over.'
     }else{
       if(!helloAgain)w.remember(p,'greet')
       message=note?.from===w?note.to.name+' is at '+location(note.to)+'.':
         w.relation(p)==='Rival'?'Give me some space.':w.relation(p)==='Friend'?'Good to see you again, '+p.profile.name+'!':
         'I work at '+w.job+'. '+relative.name+' and I live at '+w.home+'.'
     }
     if(!helloAgain)hello[slot].set(w,now+45)
     w.wave=1.38;w.wait=1.05
     announce(w.name+' · '+message);sound('pop',.32,1.31,p.pan)
   }}
 }
 function update(players,dt){
   now+=dt
   for(const w of people){
     const marker=w.letter
     marker.visible=!w.custody&&!w.injured&&w.g.visible&&players.some(p=>notes[p.slot]?.to===w)
     if(marker.visible){
       marker.position.copy(pos(w));marker.position.y+=2.9+.11*Math.sin(now*4)
       marker.rotation.y=now*2
     }
   }
   // A swing that misses a bystander can still scare them. The rescue
   // system handles direct impacts, including reputation, separately.
   for(const p of players){
     const a=p.attack
     if(!a?.spent||lastAttack.get(p)===a)continue
     lastAttack.set(p,a)
     for(const w of people){
       if(!w.g.visible||w.custody||w.injured||w.fright||Math.abs(p.pos.y-pos(w).y-1)>1.3)continue
       const x=pos(w).x-p.pos.x,z=pos(w).z-p.pos.z,d=Math.hypot(x,z)
       if(d<1.88||d>3.32||x*Math.sin(p.face)+z*Math.cos(p.face)<d*.64||!reachable(p,w))continue
       w.fright=1.08;w.fleeX=x/d;w.fleeZ=z/d
       w.remember(p,'scare')
     }
   }
 }
 return {list,interaction,update,reset}
}
