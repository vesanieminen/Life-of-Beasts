import {categories,costumes,slots} from './costumes.js'

// The shop only sells additions to the original wardrobe. Each set consists
// of the very same pieces sold separately, so a partially owned set gets
// cheaper automatically. Item numbers in each category are append-only.
const sets=['Buccaneer','Moonwalker','Bumblebee']
const prices=[
 [20,15,10,10,20],
 [25,20,15,15,25],
 [15,15,10,10,15]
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
function profile(slot,legacy){
 const key='bay-player-v1-'+(slot+1),data=read(key)
 const owned=new Set(Array.isArray(data?.owned)?data.owned.filter(key=>stock.has(key)):[])
 let coins=Number.isSafeInteger(data?.coins)&&data.coins>=0?data.coins:0
 let saved=true
 function owns(i,n){
   return Number.isInteger(n)&&n>=0&&n<categories[slots[i]].length&&
     (!stock.has(id(i,n))||owned.has(id(i,n)))
 }
 const initial=data?.look??legacy
 let look=slots.map((_,i)=>owns(i,initial?.[i])?initial[i]:0)
 function save(){
   // One write for the balance, inventory and equipped look. Never persist
   // just the debit if storage is unavailable or out of space.
   try{
     localStorage.setItem(key,JSON.stringify({coins,owned:[...owned],look}))
     saved=true
   }catch{saved=false}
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
 return {owns,wear,quote,buy,
   earn(amount){coins=Math.min(Number.MAX_SAFE_INTEGER,coins+amount);save()},
   get coins(){return coins},get look(){return look},get saved(){return saved}
 }
}
export function loadPlayers(){
 const legacy=read('bay-wardrobe-v1')
 return Array.from({length:4},(_,i)=>profile(i,legacy?.[i]))
}
