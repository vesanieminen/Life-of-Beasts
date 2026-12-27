export const businesses=[
 {id:'market',name:'Market',price:120,income:6,x:-18,z:-11},
 {id:'surf',name:'Surf Club',price:180,income:10,x:18,z:8.5},
 {id:'garage',name:'Garage',price:250,income:14,x:18,z:-12},
 {id:'fashion',name:'Bay Threads',price:320,income:20,x:9,z:8.6}
]

// Use trading time, never the system clock. Players earn while present
// in the harbor and a damaged business cannot pay until it reopens.
export function tradeLedger(site,profiles,power){
 const stores=new Map(),progress=new Map()
 for(const shop of businesses){
   const parts=site.pieces.filter(q=>{
     const v=q.bodies[0].position
     return (q.kind==='counter'||q.kind==='roof')&&Math.abs(v.x-shop.x)<5.5&&Math.abs(v.z-shop.z)<4
   })
   const roofs=parts.filter(p=>p.kind==='roof')
   const counter=parts.find(p=>p.kind==='counter')
   stores.set(shop.id,{counter,roofs,tile:site.at(shop.x,shop.z)})
 }
 function open(id){
   const {tile,roofs,counter}=stores.get(id)
   return !!((!power||power.trading())&&tile.hp&&counter?.hp&&roofs.filter(p=>p.hp).length>=Math.ceil(roofs.length/2))
 }
 function elapsed(p,id){return progress.get(p)?.get(id)||0}
 function update(players,dt,announce){
   const notices=[]
   for(const {profile:p,slot} of players){
     let total=0
     for(const shop of businesses){
       const {id,income}=shop
       if(!p.ownsBusiness(id)){progress.get(p)?.delete(id);continue}
       if(!open(id))continue
       if(!progress.has(p))progress.set(p,new Map())
       const t=elapsed(p,id)+dt
       if(t>=60)total+=income
       progress.get(p).set(id,t>=60?t-60:t)
     }
     if(total){p.earn(total,'income');notices.push('P'+(slot+1)+' +'+total)}
   }
   if(notices.length)announce('Shop income · '+notices.join(' · '))
 }
 function radar(c){
   for(const {id,x,z} of businesses){
     if(!profiles.some(p=>p.ownsBusiness(id)))continue
     c.beginPath();c.arc(x+3,z,1.9,0,Math.PI*2);c.fillStyle=open(id)?'#ffe556':'#d18b96';c.fill()
     c.strokeStyle='#583234';c.lineWidth=.55;c.stroke()
   }
 }
 return {elapsed,update,open,stores,radar}
}

const colors=['#dd5c35','#028075','#315593','#9656ba']
function awning(i){
 const c=colors[i]
 return '<svg aria-hidden="true" viewBox="0 0 56 48"><path d="M7 18h42v25H7z" fill="#ffefba"/><path d="M13 24h13v13H13zm19 0h11v19H32z" fill="#82def6"/><path d="M4 15 11 5h34l7 10v4q-5 6-10 0-5 6-10 0-4 6-8 0-5 6-10 0-5 6-10 0Z" fill="'+c+'"/><path d="M14 15 18 5h7l-1 10v4q-5 6-10 0Zm18 0L31 5h7l4 10v4q-5 6-10 0Z" fill="white"/></svg>'
}
export function storefront(body,p,trade,selected,button){
 const choice=businesses.find(b=>b.id===selected)||businesses[0]
 const cards=businesses.map(({id,name,price,income},i)=>{
   const owned=p.ownsBusiness(id)
   const status=!owned?price+' coins':trade&&!trade.open(id)?'Closed':'Owned'
   return button(id,awning(i)+'<span>'+name+'</span><small>'+status+' · +'+income+'/min</small>',false,id===choice.id)
 }).join('')
 const have=p.ownsBusiness(choice.id),can=p.coins>=choice.price
 const cost=can?'Buy for '+choice.price:'Need '+(choice.price-p.coins)+' more'
 const sale=have?trade&&!trade.open(choice.id)?'Repairs needed':trade?'Next payment in '+Math.ceil(60-trade.elapsed(p,choice.id))+'s':'Owned':button('invest',cost,!can)
 body.innerHTML='<div class="bayChoices shops">'+cards+'</div><div class="shopIncome"><span>'+choice.name+' · '+choice.income+' coins/min</span>'+sale+'</div>'
 return 'Earn while playing in the bay. Check power and repair the counter, floor and at least half the roof.'
}
