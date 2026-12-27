import {games} from './courts.js'

const $=id=>document.getElementById(id)
const cooperative=id=>id==='zombies'||id==='survival'
const untimed=new Set(['survival','bowling','kart','carts'])
export const timed=id=>!untimed.has(id)
export function makeCup(options){
 const {mode,rounds,scoring}=options
 if(!rounds)return null
 const pool=Object.keys(games).filter(id=>id!==mode)
 const order=[mode],count=Math.min(pool.length+1,Math.abs(rounds))
 while(order.length<count){
   if(rounds<0)order.push(mode)
   else order.push(...pool.splice(Math.floor(Math.random()*pool.length),1))
 }
 // Points follow seats so a late arrival can take over a CPU's place.
 const table=new Map()
 let index=0,settled=false
 const final=()=>index===order.length-1
 const progress=()=> 'Cup '+(index+1)+'/'+order.length
 function rules(){
   const mode=order[index]
   return {...options,mode,limit:timed(mode)?options.seconds:0}
 }
 function advance(){
   if(!settled||final())return false
   index++;settled=false
   return true
 }
 function finish(roster,winners,message,name){
   if(settled)return
   settled=true
   const award=scoring==='wins'?1:scoring==='double'&&final()?6:3
   const co=cooperative(order[index])
   const tie=!winners.length&&!co
   for(const p of roster){
     if(p.slot>=4)continue // Enemy waves are never tournament seats.
     const previous=table.get(p.slot)?.points||0
     const add=winners.includes(p)?award:tie&&scoring!=='wins'?1:0
     table.set(p.slot,{label:name(p),points:previous+add,add,color:p.color})
   }
   for(const [slot,row] of table)if(!roster.some(p=>p.slot===slot))row.add=0
   const rows=[...table.values()].sort((a,b)=>b.points-a.points)
   const top=rows.filter(r=>r.points===rows[0].points)
   const winner=top.length>1?'Cup tied':top[0].label+' wins the cup!'
   $('cupRound').textContent=progress()+'  ·  '+games[order[index]].name
   $('cupTitle').textContent=final()?winner:message
   $('cupTable').replaceChildren(...rows.map(row=>{
     const li=document.createElement('li')
     li.style.setProperty('--swatch',row.color)
     for(const col of [row.label,row.add?'+'+row.add:'–',row.points]){
       const field=document.createElement('span')
       field.textContent=col;li.append(field)
     }
     return li
   }))
   $('cupNext').textContent=final()?'Play another cup':'Next · '+games[order[index+1]].name
   $('cupTip').textContent=final()?message:games[order[index+1]].tip
   $('cupResult').hidden=false
 }
 return {order,table,progress,finish,advance,rules,final,get index(){return index}}
}
