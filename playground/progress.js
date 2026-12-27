import {roles} from './shift-roles.js'
import {tuning} from './vehicle-upgrades.js'
import {businesses} from './businesses.js'
import {categories,costumes,slots} from './costumes.js'
import {cottages,vehicles,furniture,levelFor,rewards,colors,shapes,finishes,pearls,feats,upgrades} from './catalog.js'

// The shop only sells additions to the original wardrobe. Each set consists
// of the very same pieces sold separately, so a partially owned set gets
// cheaper automatically. Item numbers in each category are append-only.
const sets=['Buccaneer','Moonwalker','Bumblebee','Adventurer','Explorer']
const prices=[
 [20,15,10,10,20],
 [25,20,15,15,25],
 [15,15,10,10,15],
 [20,15,15,15,20],
 [25,25,15,20,25]
]
export const racks=[{title:'Costumes',items:sets.map(name=>({name,parts:costumes[name]}))}]
const stock=new Map()
const id=(i,n)=>slots[i]+':'+n
for(const [i,title] of ['Hats','Shirts','Pants','Shoes','Back gear'].entries()){
 const items=sets.map((set,j)=>{
   const n=costumes[set][i]
   stock.set(id(i,n),prices[j][i])
   return {name:categories[slots[i]][n],parts:slots.map((_,k)=>i===k?n:null)}
 })
 racks.push({title,items})
}

function read(key){
 try{return JSON.parse(localStorage.getItem(key))}catch{return null}
}
export const jobNames=new Map([
 ['delivery','Parcel delivery'],['recycle','Recycling'],['ducks','Duck patrol'],
 ['fire','Bucket brigade'],['dash','Harbor dash'],['hoops','Sky hoops'],['ball','Beach bowling'],
 ['taxi','Taxi ride'],['fish','Reel deal'],['move','Sofa shuffle'],['rescue','Fire brigade'],
 ['food','Pizza run'],['build','Crane crew'],['pet','Lost pup'],['crash','Road rescue'],
 ['garbage','Bin patrol'],['ambulance','Ambulance call'],['demolition','Wrecking crew'],['tow','Tow patrol'],
 ['farm','Harvest run'],['mail','Air mail'],['animals','Sky shepherd']
])
// The jobs already stored in every career determine its equipment. This
// gives returning players credit and avoids a second source of unlock flags.
export const professions=[
 {id:'boots',name:'Courier',gear:'Speed boots',effect:'Run 10% faster',jobs:['delivery','food','mail','taxi','dash']},
 {id:'harness',name:'Builder',gear:'Lift harness',effect:'50% lighter cargo',jobs:['build','move','tow','demolition','garbage','recycle']},
 {id:'springs',name:'Rescuer',gear:'Jump springs',effect:'Jump 10% higher',jobs:['rescue','fire','ambulance','crash','hoops']},
 {id:'gloves',name:'Ranger',gear:'Power gloves',effect:'Throw 15% faster',jobs:['fish','farm','animals','pet','ducks','ball']}
]
export const trainingGoal=5
const tracks=new Map(professions.map(t=>[t.id,t]))
const parts=new Map(tuning.map(t=>[t.id,t]))
const shops=new Map(businesses.map(t=>[t.id,t]))
// IDs follow the original bay.js star order. Keep these positions stable
// across rebuilds, even if a landmark moves.
export const starNames=['Town square','West street','East street','Rescue','Market',
 'Surf Club','West rooftop','East rooftop','West Dock','East Dock',
 'NE shore','NW shore','Footbridge','Lighthouse','Ferry pier']
const validStar=n=>Number.isInteger(n)&&n>=0&&n<starNames.length
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0
const setOf=(list,valid)=>new Set(Array.isArray(list)?list.filter(valid):[])
const shiftIds=new Set([...roles.map(r=>r.id),'train'])
const validShifts=s=>s&&typeof s==='object'&&!Array.isArray(s)&&
 Object.entries(s).every(([id,n])=>shiftIds.has(id)&&count(n)>0)
const increment=n=>Math.min(Number.MAX_SAFE_INTEGER,n+1)
const properties=cottages.flatMap(h=>furniture.map(f=>({...f,id:h.id+':'+f.id,home:h.id})))
const inventory={homes:cottages,vehicles,furniture:properties}
const offers=new Map(Object.entries(inventory).map(([kind,items])=>[kind,new Map(items.map(item=>[item.id,item]))]))
function legacyCareer(jobs){
 // Previous saves recorded the distinct jobs but no per-job counts.
 return {runs:Object.fromEntries(jobs.map(id=>[id,1])),homes:[],vehicles:[],furniture:[]}
}
function validList(items,limit,test){
 return Array.isArray(items)&&items.length<=limit&&new Set(items).size===items.length&&items.every(test)
}
function validCareer(c,jobs,total){
 if(!c||Object.keys(c).length!==4||!c.runs||typeof c.runs!=='object'||Array.isArray(c.runs)||
    Object.keys(c.runs).length!==jobs.length||!jobs.every(id=>count(c.runs[id]))||
    Object.values(c.runs).reduce((a,b)=>a+b,0)>total)return false
 for(const [kind,items] of offers)if(!validList(c[kind],items.size,id=>items.has(id)))return false
 return c.furniture.every(id=>c.homes.includes(offers.get('furniture').get(id).home))
}
// Each profile keeps body, paint and home upgrades separate from paid
// garments. Slot colors and original proportions remain the default.
const additions=()=>({businesses:[],tuning:{}})
const defaults=()=>({name:'',color:0,shape:0,paint:{},pearls:[],upgrades:[],...additions()})
function migrateDetails(d){
 if(!d||Object.keys(d).length!==6||Object.hasOwn(d,'businesses')||Object.hasOwn(d,'tuning'))return null
 return {...d,...additions()}
}
const validName=text=>typeof text==='string'&&text===text.trim()&&(!text||/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ._-]{0,13}$/u.test(text))
const validIndex=(n,list)=>Number.isInteger(n)&&n>=0&&n<list.length
const improvements=new Map(cottages.flatMap(h=>upgrades.map(u=>[h.id+':'+u.id,{...u,home:h.id}])))
function validDetails(d,c){
 if(!d||Object.keys(d).length!==8||!validName(d.name)||!validIndex(d.color,colors)||!validIndex(d.shape,shapes))return false
 if(!validList(d.businesses,shops.size,id=>shops.has(id))||!d.tuning||typeof d.tuning!=='object'||
   Array.isArray(d.tuning)||!Object.entries(d.tuning).every(([id,list])=>c.vehicles.includes(id)&&
     validList(list,parts.size,key=>parts.has(key))&&list.length))return false
 if(!validList(d.pearls,pearls.length,key=>pearls.some(t=>t.id===key))||
   !validList(d.upgrades,improvements.size,key=>c.homes.includes(improvements.get(key)?.home)))return false
 return d.paint&&typeof d.paint==='object'&&!Array.isArray(d.paint)&&Object.entries(d.paint).every(([id,a])=>
   c.vehicles.includes(id)&&Array.isArray(a)&&a.length===2&&validIndex(a[0],colors)&&a[0]>0&&validIndex(a[1],finishes))
}
function milestoneStats(totals,career,details){
 return {...totals,found:details.pearls.length,variety:Object.keys(career.runs).length}
}
function bestLevel(c){return levelFor(Math.max(0,...Object.values(c.runs)))}
function available(owned,stars,career,stats,i,n){
 if(!Number.isInteger(n)||n<0||n>=categories[slots[i]].length)return false
 const reward=feats.find(r=>r.index===i&&r.n===n)
 if(reward)return stats[reward.key]>=reward.target
 if(n===costumes.Dragon[i])return bestLevel(career)>=rewards[3].target
 if(n===costumes.Starbound[i])return stars>=(rewards.find(r=>r.index===i)||rewards[2]).target
 return !stock.has(id(i,n))||owned.has(id(i,n))
}
// Old local saves are repaired on read. A portable replacement must be
// complete and valid before it can touch another player's save.
export function validProfile(data){
 const counts=['coins','win','repair','drive','completed']
 if(!data||typeof data!=='object'||Object.keys(data).length!==counts.length+7||!validShifts(data.shifts)||
   !counts.every(k=>Number.isSafeInteger(data[k])&&data[k]>=0)||
   !validList(data.owned,stock.size,key=>stock.has(key))||
   !validList(data.stars,starNames.length,validStar)||
   !validList(data.jobs,jobNames.size,id=>jobNames.has(id))||
   data.completed<data.jobs.length||!!data.completed!==!!data.jobs.length||
   !validCareer(data.career,data.jobs,data.completed)||!validDetails(data.details,data.career))return false
 const owned=new Set(data.owned)
 return Array.isArray(data.look)&&data.look.length===slots.length&&slots.every((_,i)=>available(owned,data.stars.length,data.career,milestoneStats(data,data.career,data.details),i,data.look[i]))
}
export function importedProfile(data,version){
 if(version===1&&Array.isArray(data?.jobs)&&!Object.hasOwn(data,'career')){
   data={...data,career:legacyCareer(data.jobs)};version=2
 }
 if(version===2&&data&&!Object.hasOwn(data,'details'))data={...data,details:defaults()}
 else if(version===3&&data)data={...data,details:migrateDetails(data.details)}
 else if(version!==4&&version!==5)return null
 if(version!==5){
   if(!data||Object.hasOwn(data,'shifts'))return null
   data={...data,shifts:{}}
 }
 return validProfile(data)?data:null
}

function profile(slot,legacy){
 const key='bay-player-v1-'+(slot+1),data=read(key)
 const owned=setOf(data?.owned,key=>stock.has(key))
 const stars=setOf(data?.stars,validStar)
 const jobs=setOf(data?.jobs,id=>jobNames.has(id))
 const totals={win:count(data?.win),drive:count(data?.drive),repair:count(data?.repair),
   completed:jobs.size?Math.max(jobs.size,count(data?.completed)):0}
 let coins=count(data?.coins),saved=true,notify
 let shifts=validShifts(data?.shifts)?data.shifts:{}
 const completed=id=>shiftIds.has(id)?shifts[id]||0:0
 const rank=id=>completed(id)>=3?3:completed(id)>=1?2:1
 let career=validCareer(data?.career,[...jobs],totals.completed)?data.career:legacyCareer([...jobs])
 const loaded=migrateDetails(data?.details)||data?.details
 let details=validDetails(loaded,career)?loaded:defaults()
 function training(id){
   const trade=tracks.get(id)
   return trade?trade.jobs.reduce((n,key)=>n+(career.runs[key]||0),0):0
 }
 const equipped=id=>training(id)>=trainingGoal
 const tuned=(vehicle,id)=>career.vehicles.includes(vehicle)&&!!details.tuning[vehicle]?.includes(id)
 const owns=(i,n)=>available(owned,stars.size,career,milestoneStats(totals,career,details),i,n)
 const level=id=>levelFor(career.runs[id]||0)
 const bonus=id=>jobNames.has(id)?(level(id)-1)*5:0
 function purchase(kind,key){
   if(kind==='businesses'){
     const item=shops.get(key)
     if(!item||coins<item.price||details.businesses.includes(key))return false
     coins-=item.price;details.businesses.push(key);save()
     return true
   }
   if(kind==='upgrades'){
     const item=improvements.get(key)
     if(!item||coins<item.price||!career.homes.includes(item.home)||details.upgrades.includes(key))return false
     coins-=item.price;details.upgrades.push(key);save()
     return true
   }
   const item=offers.get(kind)?.get(key)
   if(!item||coins<item.price||career[kind].includes(key)||item.home&&!career.homes.includes(item.home))return false
   coins-=item.price;career[kind].push(key);save()
   return true
 }
 const initial=data?.look??legacy
 let look=slots.map((_,i)=>owns(i,initial?.[i])?initial[i]:0)
 function snapshot(){
   return {coins,shifts:{...shifts},owned:[...owned],look:look.slice(),stars:[...stars],jobs:[...jobs],career:structuredClone(career),details:structuredClone(details),...totals}
 }
 function replace(next){
   if(!validProfile(next))return false
   // The live profile is shared by the character, store and trophy case.
   // Commit first, then update that same object without replaying rewards.
   try{localStorage.setItem(key,JSON.stringify(next))}catch{return false}
   for(const [set,list] of [[owned,next.owned],[stars,next.stars],[jobs,next.jobs]]){
     set.clear()
     for(const value of list)set.add(value)
   }
   coins=next.coins;shifts={...next.shifts};look=next.look.slice();career=structuredClone(next.career);details=structuredClone(next.details)
   for(const key of Object.keys(totals))totals[key]=next[key]
   saved=true;notify?.(true)
   return true
 }
 function save(promotion){
   // One write for the balance, inventory and equipped look. Never persist
   // just the debit if storage is unavailable or out of space.
   try{
     localStorage.setItem(key,JSON.stringify(snapshot()))
     saved=true
   }catch{saved=false}
   notify?.(false,promotion)
 }
 function wear(next){
   if(next.length!==slots.length||!slots.every((_,i)=>owns(i,next[i])))return false
   look=next.slice();save()
   return true
 }
 function quote(item){
   const next=look.slice(),missing=[]
   let price=0
   item.parts.forEach((n,i)=>{
     if(n===null)return
     next[i]=n
     if(!owns(i,n)){
       const key=id(i,n)
       missing.push(key);price+=stock.get(key)
     }
   })
   return {next,price,missing,equipped:next.every((n,i)=>n===look[i])}
 }
 function buy(item){
   const {next,price,missing,equipped}=quote(item)
   if(equipped||!Number.isSafeInteger(price)||price>coins)return false
   coins-=price
   for(const key of missing)owned.add(key)
   return wear(next)
 }
 return {owns,wear,quote,buy,snapshot,replace,purchase,level,bonus,training,equipped,tuned,
   shifts:completed,rank,
   // Gameplay supplies the final payout, including rank and team bonuses.
   // Commit the count and the coins together, apart from the short jobs.
   payShift(id,amount){
     if(!shiftIds.has(id)||!Number.isSafeInteger(amount)||amount<0)return 0
     const payment=Math.min(Number.MAX_SAFE_INTEGER-coins,amount)
     coins+=payment
     shifts[id]=increment(completed(id))
     save()
     return payment
   },
   spend(price){
     if(!Number.isSafeInteger(price)||price<1||price>coins)return false
     coins-=price;save();return true
   },
   ownsBusiness:id=>details.businesses.includes(id),
   tune(vehicle,id){
     const item=parts.get(id)
     if(!item||coins<item.price||!career.vehicles.includes(vehicle)||tuned(vehicle,id))return false
     coins-=item.price
     ;(details.tuning[vehicle]??=[]).push(id)
     save();return true
   },
   get name(){return details.name||'P'+(slot+1)},
   get label(){return 'P'+(slot+1)+(details.name?' · '+details.name:'')},
   get safeLabel(){return this.label},
   get nickname(){return details.name},
   get color(){return details.color},
   get shape(){return details.shape},
   rename(text){
     if(!validName(text))return false
     details.name=text;save();return true
   },
   style(shape,color){
     if(!validIndex(color,colors)||!validIndex(shape,shapes))return false
     details.color=color;details.shape=shape;save();return true
   },
   paint(id){
     const choice=details.paint[id]
     if(!choice||!career.vehicles.includes(id))return null
     const color=colors[choice[0]][1]
     return {color,trim:[1,3,7,9,10].includes(choice[0])?0x162d58:0xfff4db,style:finishes[choice[1]]}
   },
   repaint(id,color,finish){
     if(!career.vehicles.includes(id)||!validIndex(color,colors)||!validIndex(finish,finishes))return false
     if(color)details.paint[id]=[color,finish]
     else delete details.paint[id]
     save();return true
   },
   upgraded:(home,id)=>details.upgrades.includes(home+':'+id),
   discovered:id=>details.pearls.includes(id),
   pearl(id){
     if(details.pearls.includes(id)||!pearls.some(t=>t.id===id))return false
     details.pearls.push(id);save();return true
   },
   ownsVehicle:id=>career.vehicles.includes(id),
   ownsHome:id=>career.homes.includes(id),
   furnished:(home,id)=>career.furniture.includes(home+':'+id),
   earn(amount,job){
     if(!count(amount))return 0
     const before=level(job)
     const payment=Math.min(Number.MAX_SAFE_INTEGER-coins,amount+bonus(job))
     coins+=payment
     if(jobNames.has(job)){
       jobs.add(job);totals.completed=increment(totals.completed)
       career.runs[job]=increment(career.runs[job]||0)
     }
     const trade=professions.find(t=>t.jobs.includes(job)&&training(t.id)===trainingGoal)
     const rank=level(job)>before?jobNames.get(job)+' · Level '+level(job):''
     save([rank,trade?.gear].filter(Boolean).join(' · ')||null)
     return payment
   },
   star(id){
     if(!validStar(id)||stars.has(id))return
     stars.add(id);save()
   },
   record(event){
     if(!['win','drive','repair'].includes(event))return
     totals[event]=increment(totals[event]);save()
   },
   onProgress(fn){notify=fn},
   get stats(){return {...milestoneStats(totals,career,details),pearls:details.pearls.slice(),stars:[...stars],jobs:[...jobs],pieces:owned.size,stock:stock.size,best:bestLevel(career)}},
   get coins(){return coins},get look(){return look},get saved(){return saved}
 }
}
export function loadPlayers(){
 const legacy=read('bay-wardrobe-v1')
 return Array.from({length:4},(_,i)=>profile(i,legacy?.[i]))
}
