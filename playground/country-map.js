import {span} from './ocean.js'
import {bounds,side,cell} from './countryside.js'
const $=id=>document.getElementById(id)
const ink='#173654',cream='#fff9e6',gold='#ffd051'
const hex=color=>'#'+color.toString(16).padStart(6,'0')
const clamp=(v,min,max)=>Math.min(max,Math.max(min,v))
const whole={x:0,z:-32},harbor={x:0,z:-37}
const inside=p=>Math.abs(p.x)<102&&p.z>=-120&&p.z<=58

// Sample the rendered landscape just once. A relief tint makes hills
// readable at both scales. Draw the continuous road paths over the water
// after sampling, so bridges don't disappear along a riverbank.
function terrainImage(landscape){
 const image=document.createElement('canvas'),n=side-1,step=cell
 image.width=image.height=n
 const c=image.getContext('2d'),texture=c.createImageData(n,n),d=texture.data
 const h=new Float32Array(n*n)
 for(let row=0;row<n;row++)for(let col=0;col<n;col++){
   const x=(col+.5)*step-400,z=(row+.5)*step-432,i=row*n+col
   const y=landscape.height(x,z)
   if(y==null)continue
   // Each pixel samples the center of a cell. Rounding the position to
   // its nearest vertex selects the southeast corner, even west of zero.
   // Read that tint directly to avoid a second height and shore test.
   const color=landscape.colors[(row+1)*side+col+1]
   h[i]=y
   d[i*4]=color>>16;d[i*4+1]=(color>>8)&255;d[i*4+2]=color&255;d[i*4+3]=255
 }
 for(let i=0;i<h.length;i++){
   const j=i*4
   if(!d[j+3])continue
   const coast=!d[j-1]||!d[j+7]||!d[j-4*n+3]||!d[j+4*n+3]
   const slope=h[i+1]+h[i+n]-h[i-1]-h[i-n]
   const tint=coast?1:clamp(1+.11*slope/step,.67,1.29)
   for(let k=0;k<3;k++)d[j+k]=coast?[250,224,155][k]:d[j+k]*tint
 }
 c.putImageData(texture,0,0)
 c.setTransform(1/step,0,0,1/step,400/step,432/step)
 drawRoads(c,landscape,false)
 return image
}
function drawRoads(c,landscape,detail){
 c.save();c.lineJoin=c.lineCap='round'
 c.beginPath()
 for(const path of landscape.roads){
   c.moveTo(path[0].x,path[0].z)
   for(const p of path)c.lineTo(p.x,p.z)
 }
 c.strokeStyle='#416466';c.lineWidth=detail?8.2:9.4;c.stroke()
 c.strokeStyle='#f6d991';c.lineWidth=6.9;c.stroke()
 if(detail){c.setLineDash([3,5]);c.strokeStyle=cream;c.lineWidth=.85;c.stroke()}
 c.restore()
}
function dot(c,x,y,r,color,border=ink){
 c.beginPath();c.arc(x,y,r,0,Math.PI*2);c.fillStyle=color;c.fill()
 c.lineWidth=r*.32;c.strokeStyle=border;c.stroke()
}

export function countryMap(landscape,pier){
 let terrain
 const {city}=landscape,lots=landscape.lots.concat(city.plots),all=[...city.stops,...landscape.stops,pier]
 function base(c,focus,scale,mini){
   terrain??=terrainImage(landscape)
   c.drawImage(terrain,-400,-432,800,800)
   const range=122/scale
   if(!mini&&scale>1.1){
     drawRoads(c,landscape,true)
     for(const {x,z,part,biome} of landscape.plants){
       if(!part?.hp||part.floor||Math.abs(x-focus.x)>range||Math.abs(z-focus.z)>range)continue
       if(part.kind==='outcrop')dot(c,x,z,1.48,'#a5afbb','#415971')
       else dot(c,x,z,1.81,biome==='alpine'?'#f5faff':'#79cd75','#166051')
     }
   }
   if(!mini)for(const [q,depth] of landscape.edits){
     const x=bounds.left+q%side*cell,z=bounds.top+Math.floor(q/side)*cell
     if(Math.abs(x-focus.x)>range||Math.abs(z-focus.z)>range)continue
     if(landscape.height(x,z)==null)c.fillStyle='#208eb0'
     else if(depth>=90)c.fillStyle='#99503599'
     else continue
     c.fillRect(x-cell/2,z-cell/2,cell,cell)
   }
   const {plaza}=city
   c.fillStyle='#ded1af';c.fillRect(plaza.x-plaza.w/2,plaza.z-plaza.d/2,plaza.w,plaza.d)
   c.fillStyle='#596f89';c.fillRect(216,32,31,16)
   c.fillStyle='#6eb65f';c.fillRect(256,30,23,20)
   for(const d of city.districts){
     if(Math.abs(d.x-focus.x)>range+d.w/2||Math.abs(d.z-focus.z)>range+d.d/2)continue
     c.fillStyle='#ded1af';c.fillRect(d.x-d.w/2,d.z-d.d/2,d.w,d.d)
     c.fillStyle='#596f89'
     for(const x of d.xs)c.fillRect(x-4,d.z-d.d/2+3,8,d.d-6)
     for(const z of d.zs)c.fillRect(d.x-d.w/2+3,z-4,d.w-6,8)
   }
   c.fillStyle='#6eb65f'
   for(const park of city.parks)c.fillRect(park.x-13,park.z-11,26,22)
   for(const lot of lots){
     const {x,z,w,d,roofColor,roofs,walls}=lot
     if(!w||!d||Math.abs(x-focus.x)>range+w||Math.abs(z-focus.z)>range+d)continue
     const roof=roofs?.some(p=>p.hp)
     if(!roof&&!walls?.some(p=>p.hp))continue
     c.fillStyle=ink;c.fillRect(x-w/2-.4,z-d/2-.4,w+.8,d+.8)
     c.fillStyle=roof?hex(roofColor):'#d9b894';c.fillRect(x-w/2,z-d/2,w,d)
     if(scale>1){c.fillStyle=cream;c.fillRect(x-.79,z+d/2-.56,1.58,1.13)}
   }
   if(!mini&&scale>1){
     c.textAlign='center';c.font='900 4px Bay, sans-serif'
     for(const {x,z,kind} of [...city.parks,{x:267,z:38,kind:'playground'}]){
       if(kind!=='playground'&&kind!=='court')continue
       c.strokeStyle=ink;c.lineWidth=1.1;c.fillStyle=cream
       c.strokeText('Playground',x,z+1,24);c.fillText('Playground',x,z+1,24)
     }
     for(const q of city.plots){
       if(!q.walls.some(p=>p.hp)||Math.abs(q.x-focus.x)>range||Math.abs(q.z-focus.z)>range)continue
       c.strokeStyle=ink;c.lineWidth=1.1;c.fillStyle=cream
       c.strokeText(q.name,q.x,q.z+1,29);c.fillText(q.name,q.x,q.z+1,29)
     }
   }
   if(mini)for(const p of all){
     if(Math.hypot(p.x-focus.x,p.z-focus.z)>50)continue
     dot(c,p.x,p.z,2.52,gold)
     dot(c,p.x,p.z,.86,ink)
   }
 }

 // Work in chart coordinates for labels. The same bounds are used for
 // touch selection, independent of canvas resolution or viewport size.
 function show(canvas,players,draw){
   const c=canvas.getContext('2d'),unit=canvas.width/240,h=canvas.height/unit
   const controls=$('chartViews'),info=$('chartNote'),near=$('chartNear')
   const stopsOnScreen=[]
   let index=players.findIndex(p=>!inside(p.pos))
   let view=index<0?'harbor':'world'
   if(index>=0&&city.areas.some(d=>Math.abs(players[index].pos.x-d.x)<d.w/2&&Math.abs(players[index].pos.z-d.z)<d.d/2))view='city'
   if(players.some(p=>Math.max(Math.abs(p.pos.x),Math.abs(p.pos.z+32))>400||
     Math.hypot(p.pos.x-pier.x,p.pos.z-pier.z)<18))view='ocean'
   if(index<0)index=0
   function redraw(){
     const ocean=view==='ocean',metro=view==='city',local=view==='harbor',wide=!local&&view!=='near'
     const stops=ocean?[pier]:metro?city.stops:wide?landscape.stops:all
     const scale=ocean?(h-7)/span:metro?.435:wide?.248:local?1.09:1.55
     const player=players[index],focus=local?harbor:metro?{x:25,z:-34}:wide?whole:player.pos
     const project=p=>({x:120+(p.x-focus.x)*scale,y:h/2+(p.z-focus.z)*scale})
     stopsOnScreen.length=0
     c.setTransform(unit,0,0,unit,0,(canvas.height-canvas.width)/2)
     draw(c,focus,scale,wide)
     controls.hidden=false
     canvas.dataset.view=view
     for(const b of controls.children)b.setAttribute('aria-pressed',String(b.value===view))
     near.textContent=players.length===1?'Nearby':'Near P'+(player.slot+1)+'▸'
     $('storeRoute').hidden=!local;$('key').hidden=wide;info.hidden=local
     if(local){canvas.onclick=null;return}
     c.setTransform(unit,0,0,unit,0,0)
     c.lineJoin='round';c.textAlign='center';c.textBaseline='middle'
     c.font='900 7.7px Bay, sans-serif'
     function label(text,x,y,color){
       c.strokeStyle=ink;c.lineWidth=2.35;c.strokeText(text,x,y)
       c.fillStyle=color;c.fillText(text,x,y)
     }
     function pin(p,i){
       const {x,y}=project(p)
       if(x<3||x>237||y<3||y>h-3)return
       const width=c.measureText(p.name).width/2+3
       const labelX=clamp(x,width+2,238-width)
       const labelY=y<19||y<h-17&&wide&&p.z>=-32?y+11:y-11
       if(i!==-1){
         dot(c,x,y,4.27,gold)
         dot(c,x,y,1.41,ink)
       }
       label(p.name,labelX,labelY,i===-1?cream:'#fff5be')
       stopsOnScreen.push({i,x,y,labelY,left:labelX-width,right:labelX+width,
         top:Math.min(y,labelY)-6,bottom:Math.max(y,labelY)+6})
     }
     if(wide)pin({...harbor,name:'Tumble Bay'},-1)
     stops.forEach(pin)
     // Nearby teammates share a tag even when four travel spawns
     // are closer together than a single pixel on the world chart.
     const teams=[]
     for(const p of players){
       const {x,y}=project(p.pos)
       if(x<0||x>240||y<0||y>h)continue
       const same=teams.find(t=>Math.hypot(x-t.x,y-t.y)<12)
       if(same)same.list.push(p)
       else teams.push({x,y,list:[p]})
     }
     for(const {x,y,list} of teams){
       for(const [j,p] of list.entries())dot(c,x+(j-(list.length-1)/2)*5.35,y,2.94,p.color,cream)
       const tag='P'+list.map(p=>p.slot+1).join('·'),w=c.measureText(tag).width/2+1
       // Keep seat tags clear of station names and pins as parties split up.
       const offset=w+list.length*2.7+4
       const [tx,ty]=[[x,y+11],[x,y-11],[x-offset,y],[x+offset,y],[x,y-22],[x,y+22]].find(([u,v])=>
         u>w&&u<240-w&&v>6&&v<h-6&&!stopsOnScreen.some(p=>
           u+w>p.left&&u-w<p.right&&Math.abs(v-p.labelY)<10||
           Math.abs(u-p.x)<w+5&&Math.abs(v-p.y)<9))||[clamp(x,w,240-w),y>h-16?y-11:y+11]
       label(tag,tx,ty,cream)
     }
     if(wide){
       label('N ↑',15,12,cream)
       const metres=ocean?250:metro?50:100
       c.fillStyle=cream;c.fillRect(8,h-10,scale*metres,1.35)
       label(metres+' m',8+scale*metres/2,h-16,cream)
       info.textContent=ocean?'Board a gold ship or sail across the map edge.':'Tap a stop to travel or Tumble Bay to zoom in.'
     }else{
       const closest=stops.concat({name:'Promenade',x:0,z:22})
         .map(p=>({p,d:Math.hypot(p.x-focus.x,p.z-focus.z)})).sort((a,b)=>a.d-b.d)[0]
       info.textContent='P'+(player.slot+1)+' · '+closest.p.name+' is '+Math.round(closest.d)+' m away'
     }
     canvas.onclick=e=>{
       const bounds=canvas.getBoundingClientRect()
       const x=240*(e.clientX-bounds.left)/bounds.width,y=h*(e.clientY-bounds.top)/bounds.height
       const match=stopsOnScreen.find(p=>Math.hypot(p.x-x,p.y-y)<7)||
         stopsOnScreen.find(p=>x>=p.left&&x<=p.right&&y>=p.top&&y<=p.bottom)
       if(!match)return
       if(match.i<0){view='harbor';redraw();return}
       canvas.dispatchEvent(new CustomEvent('travelstop',{detail:stops[match.i]}))
     }
   }
   for(const b of controls.children)b.onclick=()=>{
     if(view==='near'&&b.value==='near')index=(index+1)%players.length
     view=b.value;redraw()
   }
   redraw()
 }
 return {base,show}
}
