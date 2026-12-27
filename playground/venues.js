import {sound} from './audio.js'
import {clearReach} from './combat.js'

export function venues({root,site,solid,paint,block,post,ball,sign,group,box,egg,power}){
 const navy=0x143954,teal=0x008f82,cream=0xffefc4,red=0xe83e42,gold=0xffc634
 const counter=(x,z)=>site.pieces.find(q=>q.kind==='counter'&&q.g.position.x===x&&q.g.position.z===z)
 const diner=counter(16,8),clinic=counter(2,-12),market=counter(-16,-11)
 function board(q,text,c){
   const {x,z}=q.g.position
   paint(q);block(c,x,.58,z+.81,1.96,.5,.12)
   sign(text,x,.58,z+.878,1.9,c)
 }
 board(diner,'BAY DINER',teal)
 board(market,'GROCERIES',0x116c42)
 board(clinic,'HOSPITAL',red)
 // Side tables, bed and a rack of fruit give each counter a landmark.
 for(const x of [19.9,21.3]){
   solid('cafe table',x,.51,6.4,1.21,1.02,1.11)
   post(teal,x,.45,6.4,.15,.9);post(cream,x,.94,6.4,.65,.16)
   post(0xffffff,x,1.06,6.4,.37,.075)
   for(let j=0;j<3;j++)post(j===1?red:gold,x,1.15+.09*j,6.4,.24,.1)
 }
 solid('hospital bed',-2.85,.48,-13,1.42,.96,2.77,'metal',5)
 block(teal,-2.85,.5,-13,1.42,.73,2.77)
 block(cream,-2.85,.92,-13,1.44,.15,2.77)
 block(0xffffff,-2.85,1.06,-13.93,1.04,.18,.61)
 for(const i of [0,1])block(red,-2.85,1.01,-12.56,i?.25:.84,.03,i?.84:.25)
 solid('grocery rack',-20.8,.59,-11.3,1.4,1.18,2.17)
 block(0xae5b29,-20.8,.52,-11.3,1.4,1.04,2.17)
 for(let i=0;i<4;i++)for(let j=0;j<6;j++)ball([red,gold,0xace249][Math.floor(j/2)],-21.28+.32*i,1.14,-12.15+.34*j,.164)
 const arcade=solid('arcade cabinet',19.94,1.19,9.3,1.51,2.38,1.03,'metal',5)
 block(0x48237d,19.94,1.19,9.3,1.51,2.38,1.03)
 block(navy,19.94,1.4,9.83,1.37,1.46,.06)
 block(0x922b94,19.94,2.15,9.84,1.39,.38,.16);sign('FLASH!',19.94,2.15,9.94,1.36,0x922b94)
 block(gold,19.94,.81,9.9,1.51,.1,.38)
 const lamps=[]
 for(let i=0;i<5;i++){
   const x=19.94+(i-2)*.24
   ball(i===2?0x43ef9a:0xef6b6c,x,1.3,9.87,.095)
   lamps.push(egg(arcade.g,0xffffee,x-19.94,.42,.604,.105,.115,.084))
 }
 paint(null)
 const data=Array.from({length:4},()=>({}))
 let clock=0,light=0,pin=-1
 const marker=group(root)
 for(const s of [-1,1])box(marker,0xffcb29,s*.2,0,0,.54,.19,.19).rotation.z=s*.74
 function reset(){
   pin=-1;clock=0;marker.visible=false
   for(const q of data)Object.assign(q,{food:0,basket:false,cool:0,round:0,wait:0})
 }
 function update(players,dt){
   clock+=dt
   light=Math.floor(clock*5)%8
   if(light>4)light=8-light
   for(const [i,l] of lamps.entries())l.visible=i===light&&power.live()
   for(const q of data){
     q.food=Math.max(0,q.food-dt)
     q.cool=Math.max(0,q.cool-dt)
     q.wait=Math.max(0,q.wait-dt)
   }
 }
 function interaction(p,fx,announce){
   if(p.car||p.disabled||p.swim||p.holder||p.citizen||p.attraction||p.pos.y<.2)return
   const q=data[p.slot]
   const near=part=>part.hp&&p.pos.z>part.g.position.z+.5&&p.pos.distanceTo(part.bodies[0].position)<2.36&&clearReach(p,part.bodies[0].position,part.bodies[0])
   const action=(label,use,hasPower=true)=>hasPower?{label,use}:{label:'Power out',use:()=>announce('Check Mains by Garage')}
   function notify(title){
     sound('bell',.56,1,p.pan);fx.burst(p.pos,'score',.9);announce(p.profile.name+' · '+title)
   }
   if(near(market))return action(q.basket?'Deliver to Bay Diner':'Buy groceries · 3',()=>{
     if(q.basket)return announce('Take your groceries to Surf Club')
     if(!p.profile.spend(3))return announce('You need 3 coins')
     q.basket=true;notify('Groceries for Bay Diner at Surf Club')
   },power.trading())
   if(near(diner))return action(q.basket?'Supply diner · +12':q.food?'Meal · '+Math.ceil(q.food)+'s':'Eat lunch · 4',()=>{
     if(q.basket){
       q.basket=false;p.profile.earn(12,'diner');notify('Delivered groceries · +12');return
     }
     if(q.food)return
     if(!p.profile.spend(4))return announce('You need 4 coins')
     q.food=60;notify('Lunch · 15% faster for 60s')
   },power.trading())
   if(near(clinic))return action(q.cool?'Checkup · '+Math.ceil(q.cool)+'s':'Free checkup',()=>{
     if(q.cool)return
     p.guard=15;q.cool=50;notify('Guard for 15s · Attacking ends it')
   })
   if(near(arcade))return action(q.wait?'Next round · '+Math.ceil(q.wait):'Hit center · '+q.round+'/3',()=>{
     if(q.wait)return
     if(light!==2){q.round=0;sound('clang',.46,.75);announce('Miss · Tap when the center light flashes');return}
     if(++q.round===3){q.round=0;q.wait=20;p.profile.earn(8,'arcade');notify('Flash! · +8 coins')}
     else{q.wait=.3;sound('bell',.45,1.4);announce(q.round+'/3 · Hit the center again')}
   },power.live())
 }
 return {get pin(){return pin},set pin(i){pin=i},marker,data,arcade,diner,market,clinic,interaction,update,reset}
}
