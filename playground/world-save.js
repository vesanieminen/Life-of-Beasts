import {Body} from 'cannon-es'
import {unmountScenery} from './breakables.js'

// The local party shares a harbor. Save the difference from an intact map.
// IDs use the original location, never Cannon's transient body IDs or the
// order of unrelated pieces. Furniture comes from individual save slots.
const key='tumble-bay-world-v1'
export function worldSave(site,homes,crews,wreck){
 const index=new Map(),skip=new Set(homes.rooms.map(r=>r.part))
 const live=new Map()
 for(const p of site.pieces){
   const b=p.bodies[0]
   if(skip.has(p)||p.cargo||p.vehicle||b.type!==Body.STATIC&&p.kind!=='door'||
     ['test wall','barricade','fuel drum'].includes(p.kind))continue
   const base=p.kind+':'+b.position.toArray().map(n=>Math.round(n*100)).join(',')
   let id=base,n=1
   while(index.has(id))id=base+'#'+n++
   index.set(id,p);p.saveId=id
 }
 let delay=0,previous='',ok=true,savedDamage=-1,savedEarth=-1
 function write(){
   delay=0
   // Autosave runs even when a large, damaged world hasn't changed.
   // Avoid rebuilding and serializing its entire diff on those ticks.
   if(ok&&savedDamage===site.damageVersion&&savedEarth===site.countryside.editVersion)return
   live.clear()
   for(const p of site.damaged)if(p.saveId&&p.hp<p.max)live.set(p.saveId,p.hp)
   for(const [q,depth] of site.countryside.edits)live.set('earth:'+q,depth)
   const next=JSON.stringify([...live])
   savedDamage=site.damageVersion;savedEarth=site.countryside.editVersion
   if(previous===next&&ok)return
   try{
     if(live.size)localStorage.setItem(key,next)
     else localStorage.removeItem(key)
     ok=true
   }catch{ok=false}
   previous=next
 }
 function read(){
   savedDamage=savedEarth=-1;previous='';delay=0
   let rows
   try{
     const raw=localStorage.getItem(key)
     rows=raw&&raw.length<5000000?JSON.parse(raw):[]
   }catch{ok=false;rows=[...live]}
   if(!Array.isArray(rows)||rows.length>site.pieces.length+site.countryside.values.length)return 0
   const gone=[]
   let count=0
   for(const pair of rows){
     if(!Array.isArray(pair)||pair.length!==2)continue
     const [id,hp]=pair,p=index.get(id)
     if(typeof id==='string'&&id.startsWith('earth:')){
       site.countryside.change(Number(id.slice(6)),hp)
       continue
     }
     if(!p||!Number.isInteger(hp)||hp<0||hp>=p.max||p.hp!==p.max)continue
     p.hp=hp;count++
     if(hp){wreck.markDamage(p);continue}
     for(const b of p.bodies)if(b.world)gone.push(b)
     p.g.visible=false
     for(const extra of p.extras)extra.visible=false
     // Never replay an explosion, reward, sound or mission trigger on load.
     crews.broken(p)
   }
   if(gone.length)unmountScenery(gone[0].world,gone)
   site.countryside.update()
   return count
 }
 return {write,read,get ok(){return ok},update(dt){if((delay+=dt)>=2)write()}}
}
