import {setHidden} from './split-hud.js'
import {Vec3} from 'cannon-es'

// Camera, reticle and weapon all use the same eye ray. The actual shot
// still has to get from the wrist to the muzzle without crossing cover.
export function sight(p,yaw,pitch){
 const {x,y,z}=p.pos,c=Math.cos(pitch)
 return {eye:new Vec3(x,y+(p.swim?.22:p.car?.64:.73),z),
   direction:new Vec3(-Math.sin(yaw)*c,-Math.sin(pitch),-Math.cos(yaw)*c),yaw,pitch}
}
export function cameraView(camera,p){
 const {eye,yaw,pitch}=p.sight()
 camera.position.copy(eye)
 const f=p.car?.airborne&&p.car.flight
 // Give the pilot a readable horizon in a bank while leaving free look
 // available. The outer camera remains level for passengers in chase view.
 camera.rotation.set(-pitch+(f?f.nose*.74:0),yaw,f?-f.bank*.63:0,'YXZ')
}

// Keep viewport-local graphics separate from the shared scene. The
// viewport origin is at the bottom left, the HUD origin at the top left.
export function viewHUD(toggle){
 const button=document.getElementById('pov')
 button.onclick=()=>{toggle();button.blur()}
 const sights=Array.from({length:4},()=>{
   const el=document.createElement('div')
   el.className='reticle';el.hidden=true;el.setAttribute('aria-hidden','true')
   el.innerHTML='<i></i><i></i><i></i><i></i><b></b>'
   document.body.append(el)
   return el
 })
 return (i,p,x,y,w,h,blind)=>{
   if(i===0&&p){
     const pressed=String(p.firstPerson)
     if(button.getAttribute('aria-pressed')!==pressed)button.setAttribute('aria-pressed',pressed)
   }
   const el=sights[i]
   setHidden(el,!p?.firstPerson||p.out||blind||!!p.car||!!p.attraction||!!p.swim)
   if(el.hidden)return
   el.style.left=x+w/2+'px';el.style.bottom=y+h/2+'px'
   el.classList.toggle('armed',!!p.weapon||!!p.spent)
   el.classList.toggle('success',p.hitMark>0)
   el.style.setProperty('--gap',(p.aiming?5:9)+Math.round((p.cooldown||0)*13)+'px')
 }
}
