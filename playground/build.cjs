const fs=require('fs')
function bank(folder){
 return Object.fromEntries(fs.readdirSync(folder).filter(f=>f.endsWith('.mp3')).sort()
   .map(f=>[f.slice(0,-4),fs.readFileSync(folder+'/'+f).toString('base64')]))
}
let js=require('esbuild').buildSync({define:{AUDIO_BANK:JSON.stringify(bank('sounds')),MUSIC_BANK:JSON.stringify(bank('music'))},entryPoints:['game.js'],bundle:true,minify:true,write:false}).outputFiles[0].text
let font=fs.readFileSync('node_modules/@fontsource/nunito/files/nunito-latin-900-normal.woff2').toString('base64')
fs.writeFileSync('../TumbleBay.html',fs.readFileSync('shell.html','utf8').replace('</script>',()=>'</script><!--'+fs.readFileSync('Notices.txt','utf8').replaceAll('--','- -')+'-->').replace('FONTDATA',font).replace('SCRIPT',()=>js.replace(/<\/script/gi,'<\\/script')))
