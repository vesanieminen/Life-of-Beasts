const fs=require('fs'),{chromium}=require('playwright')
;(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',args:['--no-sandbox','--enable-unsafe-swiftshader']})
 try{
 const p=await browser.newPage({viewport:{width:1024,height:660}})
 await p.setContent(fs.readFileSync('shell.html','utf8').replace('SCRIPT',''))
 const code=fs.readFileSync('game.js','utf8')+`
 window.verify=()=>{
 const check=(v,m)=>{if(!v)throw Error(m)}
 const pads=[]
 navigator.getGamepads=()=>pads
 let t=10
 function button(i,key,v,dt=16){
   const pad=pads[i]??={connected:true,axes:[0,0,0,0],buttons:Array.from({length:17},()=>({pressed:false}))}
   pad.buttons[key].pressed=v;poll(t+=dt)
 }
 function add(i){button(i,9,true);button(i,9,false)}
 const run=n=>{while(n--)tick()}
 const base=world.bodies.length
 add(1);add(3);add(4);add(7)
 check(players.length===4&&!paused,'join')
 run(40)
 pads[3].axes[1]=-1;poll(t+=16);run(65);pads[3].axes[1]=0;poll(t+=16);run(20)
 check(players[1].pos.z<3.6&&players[0].pos.z>4.9,'independent controls')
 button(3,7,true);run(20)
 check(players[1].limbs.some(l=>l.item),'grab '+players[1].pos+' '+props[1].b.position+' '+players[1].limbs.map(l=>l.b.position.toString()))
 pads[3]=null;poll(t+=16)
 check(players.length===3&&world.constraints.length===12,'disconnect cleanup')
 add(3);check(players[3].slot===1,'reuse')
 button(1,8,true);button(1,8,true,1000);button(1,8,false)
 check(players.length===3&&players[0].controller===4,'first player left')
 add(1);run(30);frame(t+=20)
 }
 window.cleanup=()=>{
 navigator.getGamepads=()=>[]
 poll(6000)
 if(players.length!==1||world.constraints.length!==4)throw Error('cleanup')
 toggleArrows();keys.add('ArrowUp');for(let i=0;i<42;i++)tick()
 if(players[1].pos.z>4)throw Error('arrows')
 toggleArrows()
 }
 `
 await p.addScriptTag({content:require('esbuild').buildSync({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,write:false}).outputFiles[0].text.replaceAll('requestAnimationFrame(frame)','void 0')})
 await p.evaluate(()=>verify())
 await p.screenshot({path:'../four.png'})
 await p.evaluate(()=>cleanup())
 console.log('Passed four controllers, movement, grip disconnect, leave, rejoin, keyboard')
 }finally{await browser.close()}
})()
