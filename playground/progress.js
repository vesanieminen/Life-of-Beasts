import {categories,costumes,slots} from './costumes.js'
import {cottages,vehicles,furniture,levelFor,rewards} from './catalog.js'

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
 ['food','Pizza run'],['build','Crane crew'],['pet','Lost pup'],['crash','Road rescue']
])
// IDs follow the original bay.js star order. Keep these positions stable
// across rebuilds, even if a landmark moves.
export const starNames=['Town square','West street','East street','Rescue','Market',
 'Surf Club','West rooftop','East rooftop','West Dock','East Dock',
 'NE shore','NW shore','Footbridge','Lighthouse','Ferry pier']
const validStar=n=>Number.isInteger(n)&&n>=0&&n<starNames.length
const count=n=>Number.isSafeInteger(n)&&n>=0?n:0
const setOf=(list,valid)=>new Set(Array.isArray(list)?list.filter(valid):[])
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
function bestLevel(c){return levelFor(Math.max(0,...Object.values(c.runs)))}
function available(owned,stars,career,i,n){
 if(!Number.isInteger(n)||n<0||n>=categories[slots[i]].length)return false
 if(n===costumes.Dragon[i])return bestLevel(career)>=rewards[3].target
 if(n===costumes.Starbound[i])return stars>=(rewards.find(r=>r.index===i)||rewards[2]).target
 return !stock.has(id(i,n))||owned.has(id(i,n))
}
// Old local saves are repaired on read. A portable replacement must be
// complete and valid before it can touch another player's save.
export function validProfile(data){
 const counts=['coins','win','repair','drive','completed']
 if(!data||typeof data!=='object'||Object.keys(data).length!==counts.length+5||
   !counts.every(k=>Number.isSafeInteger(data[k])&&data[k]>=0)||
   !validList(data.owned,stock.size,key=>stock.has(key))||
   !validList(data.stars,starNames.length,validStar)||
   !validList(data.jobs,jobNames.size,id=>jobNames.has(id))||
   data.completed<data.jobs.length||!!data.completed!==!!data.jobs.length||
   !validCareer(data.career,data.jobs,data.completed))return false
 const owned=new Set(data.owned)
 return Array.isArray(data.look)&&data.look.length===slots.length&&slots.every((_,i)=>available(owned,data.stars.length,data.career,i,data.look[i]))
}
export function importedProfile(data,version){
 if(version===1&&Array.isArray(data?.jobs)&&!Object.hasOwn(data,'career'))data={...data,career:legacyCareer(data.jobs)}
 else if(version!==2)return null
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
 let career=validCareer(data?.career,[...jobs],totals.completed)?data.career:legacyCareer([...jobs])
 const owns=(i,n)=>available(owned,stars.size,career,i,n)
 const level=id=>levelFor(career.runs[id]||0)
 const bonus=id=>jobNames.has(id)?(level(id)-1)*5:0
 function purchase(kind,key){
   const item=offers.get(kind)?.get(key)
   if(!item||coins<item.price||career[kind].includes(key)||item.home&&!career.homes.includes(item.home))return false
   coins-=item.price;career[kind].push(key);save()
   return true
 }
 const initial=data?.look??legacy
 let look=slots.map((_,i)=>owns(i,initial?.[i])?initial[i]:0)
 function snapshot(){
   return {coins,owned:[...owned],look:look.slice(),stars:[...stars],jobs:[...jobs],career:structuredClone(career),...totals}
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
   coins=next.coins;look=next.look.slice();career=structuredClone(next.career)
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
 return {owns,wear,quote,buy,snapshot,replace,purchase,level,bonus,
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
     save(level(job)>before?jobNames.get(job)+' · Level '+level(job):null)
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
   get stats(){return {...totals,stars:[...stars],jobs:[...jobs],pieces:owned.size,stock:stock.size,best:bestLevel(career)}},
   get coins(){return coins},get look(){return look},get saved(){return saved}
 }
}
export function loadPlayers(){
 const legacy=read('bay-wardrobe-v1')
 return Array.from({length:4},(_,i)=>profile(i,legacy?.[i]))
}
