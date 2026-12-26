const fs=require('fs')
const bank=Object.fromEntries(fs.readdirSync('sounds').filter(f=>f.endsWith('.mp3')).sort().map(f=>[f.slice(0,-4),fs.readFileSync('sounds/'+f).toString('base64')]))
let js=require('esbuild').buildSync({define:{AUDIO_BANK:JSON.stringify(bank)},entryPoints:['game.js'],bundle:true,minify:true,write:false}).outputFiles[0].text
let font=fs.readFileSync('node_modules/@fontsource/nunito/files/nunito-latin-900-normal.woff2').toString('base64')
fs.writeFileSync('../TumbleBay.html',fs.readFileSync('shell.html','utf8').replace('</script>',()=>'</script><!--'+fs.readFileSync('Notices.txt','utf8').replaceAll('--','- -')+'-->').replace('FONTDATA',font).replace('SCRIPT',()=>js.replace(/<\/script/gi,'<\\/script')))
