import {categories,costumes,slots} from './costumes.js'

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
 ['taxi','Taxi ride']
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
function available(owned,i,n){
 return Number.isInteger(n)&&n>=0&&n<categories[slots[i]].length&&
   (!stock.has(id(i,n))||owned.has(id(i,n)))
}
// Old local saves are repaired on read. A portable replacement must be
// complete and valid before it can touch another player's save.
export function validProfile(data){
 const validList=(items,limit,test)=>Array.isArray(items)&&items.length<=limit&&
   new Set(items).size===items.length&&items.every(test)
 const counts=['coins','win','repair','drive','completed']
 if(!data||typeof data!=='object'||Object.keys(data).length!==counts.length+4||
   !counts.every(k=>Number.isSafeInteger(data[k])&&data[k]>=0)||
   !validList(data.owned,stock.size,key=>stock.has(key))||
   !validList(data.stars,starNames.length,validStar)||
   !validList(data.jobs,jobNames.size,id=>jobNames.has(id))||
   data.completed<data.jobs.length||!!data.completed!==!!data.jobs.length)return false
 const owned=new Set(data.owned)
 return Array.isArray(data.look)&&data.look.length===slots.length&&slots.every((_,i)=>available(owned,i,data.look[i]))
}

function profile(slot,legacy){
 const key='bay-player-v1-'+(slot+1),data=read(key)
 const owned=setOf(data?.owned,key=>stock.has(key))
 const stars=setOf(data?.stars,validStar)
 const jobs=setOf(data?.jobs,id=>jobNames.has(id))
 const totals={win:count(data?.win),drive:count(data?.drive),repair:count(data?.repair),
   completed:jobs.size?Math.max(jobs.size,count(data?.completed)):0}
 let coins=count(data?.coins),saved=true,notify
 const owns=(i,n)=>available(owned,i,n)
 const initial=data?.look??legacy
 let look=slots.map((_,i)=>owns(i,initial?.[i])?initial[i]:0)
 function snapshot(){
   return {coins,owned:[...owned],look:look.slice(),stars:[...stars],jobs:[...jobs],...totals}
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
   coins=next.coins;look=next.look.slice()
   for(const key of Object.keys(totals))totals[key]=next[key]
   saved=true;notify?.(true)
   return true
 }
 function save(){
   // One write for the balance, inventory and equipped look. Never persist
   // just the debit if storage is unavailable or out of space.
   try{
     localStorage.setItem(key,JSON.stringify(snapshot()))
     saved=true
   }catch{saved=false}
   notify?.()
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
 return {owns,wear,quote,buy,snapshot,replace,
   earn(amount,job){
     if(!count(amount))return
     coins=Math.min(Number.MAX_SAFE_INTEGER,coins+amount)
     if(jobNames.has(job)){jobs.add(job);totals.completed=increment(totals.completed)}
     save()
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
   get stats(){return {...totals,stars:[...stars],jobs:[...jobs],pieces:owned.size,stock:stock.size}},
   get coins(){return coins},get look(){return look},get saved(){return saved}
 }
}
export function loadPlayers(){
 const legacy=read('bay-wardrobe-v1')
 return Array.from({length:4},(_,i)=>profile(i,legacy?.[i]))
}
