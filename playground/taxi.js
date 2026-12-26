import * as T from 'three'
import {rotation} from './harbor-jobs.js'
import {sound} from './audio.js'

// A shared cab fare runs alongside the featured job. Only the kart that
// picked up the passenger can deliver it. The next pickup moves across town.
export function taxi({root,site,group,box,cyl,egg}){
 const stops=[
   ['Promenade',-2,7],['West End',-28,1.52],['Old Town',-13,-22.55],
   ['Garage',17,-22.55],['East End',34.55,-5],['Surf Club',22,17]
 ].map(([name,x,z])=>({name,x,z}))
 for(const stop of stops){
   const {x,z}=stop
   stop.tiles=[site.at(x,z)]
   for(const a of [-1.2,1.2])for(const b of [-1.2,1.2])stop.tiles.push(site.at(x+a,z+b))
 }
 const navy=0x152847,yellow=0xffd12b,mint=0x22ffd7,orange=0xff7c1c,white=0xfffcde
 const marker=group(root),base=new T.MeshBasicMaterial({color:yellow})
 const ring=new T.Mesh(new T.RingGeometry(1.48,2.1,48),base)
 ring.rotation.x=-Math.PI/2;marker.add(ring)
 const checks=new T.RingGeometry(1.59,1.98,32,2)
 const indices=[]
 for(let i=0;i<64;i++)if((i+Math.floor(i/32))%2)indices.push(...checks.index.array.slice(6*i,6*i+6))
 checks.setIndex(indices)
 const band=new T.Mesh(checks,new T.MeshBasicMaterial({color:navy}))
 band.rotation.x=-Math.PI/2;band.position.y=.008;marker.add(band)
 function sign(title,color){
   const label=document.createElement('canvas')
   label.width=256;label.height=128
   const c=label.getContext('2d')
   c.fillStyle='#152847';c.beginPath();c.roundRect(0,0,256,105,24);c.fill()
   c.beginPath();c.moveTo(98,102);c.lineTo(128,128);c.lineTo(158,102);c.fill()
   c.fillStyle=color;c.font='900 79px sans-serif';c.textAlign='center';c.fillText(title,128,81)
   const map=new T.CanvasTexture(label);map.colorSpace=T.SRGBColorSpace
   const badge=new T.Sprite(new T.SpriteMaterial({map}))
   badge.scale.set(2.36,1.18,1);badge.position.y=2.86;marker.add(badge)
   return badge
 }
 const pickup=sign('TAXI','#ffdc30'),drop=sign('STOP','#22ffd7')
 const duck=group(root)
 egg(duck,yellow,0,.24,0,.32,.26,.34)
 egg(duck,white,0,.22,.186,.244,.203,.152)
 egg(duck,yellow,0,.56,.11,.286,.28,.284)
 egg(duck,orange,0,.53,.355,.142,.054,.14)
 for(const s of [-1,1]){
   egg(duck,navy,s*.113,.612,.362,.033)
   egg(duck,yellow,s*.277,.286,-.02,.105,.15,.22).rotation.x=.37
 }
 cyl(duck,navy,0,.826,.105,.177,.095,.209)
 cyl(duck,white,0,.881,.105,.213,.045)
 box(duck,orange,0,.803,.29,.21,.03,.146,.014)
 let from,to,draw,ride,time=0,radius=2,maxSpeed=2.5
 const intact=stop=>stop.tiles.every(tile=>tile?.hp)
 function next(except){
   for(let i=0;i<2*stops.length;i++){
     const stop=draw()
     if(stop!==except&&intact(stop))return stop
   }
 }
 function show(){
   const stop=ride?to:from
   marker.visible=duck.visible=!!(from&&to)
   if(!marker.visible)return
   marker.position.set(stop.x,.092,stop.z)
   pickup.visible=!ride;drop.visible=!!ride
   base.color.setHex(ride?mint:yellow)
   // Experienced drivers have to line up a tighter stop. The visible
   // drop-off circle and the gameplay radius shrink together.
   const extra=ride?ride.driver.profile.level('taxi')-1:0
   radius=2-extra*.18;maxSpeed=2.5-extra*.3
   ring.scale.setScalar(radius/2);band.scale.setScalar(radius/2)
   if(ride){
     ride.g.add(duck)
     duck.position.set(0,.582,-.933);duck.scale.setScalar(.78)
   }else{
     root.add(duck)
     duck.position.set(stop.x,.1,stop.z);duck.scale.setScalar(1.52)
   }
 }
 function reset(){
   ride=null;time=0;from=stops[0];draw=rotation(stops,from);to=next(from)
   show()
 }
 function cancel(car){
   if(car!==ride)return
   ride=null;show()
 }
 function update(fleet,dt,fx,announce){
   if(!from||!to){
     if(stops.filter(intact).length<2)return
     from=next();to=next(from);show()
   }
   time+=dt
   if(!intact(from)||!intact(to)){
     if(!intact(from))from=next(to)
     if(!intact(to))to=next(from)
     if(!from||!to)ride=null
     show()
     if(!ride)return
   }
   duck.rotation.y=ride?Math.PI+Math.sin(time*4)*.36:Math.sin(time*2.6)*.64
   duck.rotation.z=Math.sin(time*6)*.085
   duck.position.y=(ride?.59:.16)+Math.sin(time*5)*(ride?.018:.06)
   for(const car of fleet){
     const p=car.driver
     if(car.kind!=='kart'||!p||car.exit||car.blocked||ride&&ride!==car)continue
     const {x,z,name}=ride?to:from
     const d=Math.hypot(car.b.position.x-x,car.b.position.z-z)
     if(ride)p.hint='Taxi → '+name+' · '+Math.ceil(d)+' m'
     if(d>radius||!car.ground||car.b.position.y>1.1)continue
     if(car.b.velocity.length()>maxSpeed){p.hint=ride?'Stop to drop off':'Stop for a taxi fare';continue}
     if(ride){
       const payment=p.profile.earn(20,'taxi')
       fx.burst(p.pos,'score',1.45);sound('bell',.42,1.42,p.pan)
       announce('P'+(p.slot+1)+' · Taxi to '+name+' · +'+payment+' coins')
       ride=null;from=next(to);to=next(from)
     }else{
       ride=car
       fx.burst(p.pos,'wind',.86);sound('bell',.29,1.15,p.pan)
       announce('P'+(p.slot+1)+' · Taxi to '+to.name)
     }
     show();break
   }
 }
 function radar(c){
   if(!marker.visible)return
   c.save();c.translate(marker.position.x,marker.position.z)
   c.fillStyle='#152847';c.fillRect(-3.1,-3.1,6.2,6.2)
   c.fillStyle=ride?'#22ffd7':'#ffdc30'
   for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j++)if((i+j)%2===0)c.fillRect(i*1.72-.86,j*1.72-.86,1.72,1.72)
   c.restore()
 }
 return {reset,cancel,update,radar,get ride(){return ride},get stop(){return ride?to:from}}
}
