/* Testkopie bauen: node build.js <original.html> <three.min.js> <ziel.html> [--alles]
   ohne --alles: Original + TARN + HANGAR. Mit --alles: erst land/einbau.js (LAND, Schaden, Flak), dann HANGAR dazu. */
const fs=require('fs'),path=require('path'),cp=require('child_process');
const [,, src,three,out,flag]=process.argv,root=path.join(__dirname,'..','..');
const lies=p=>fs.readFileSync(path.join(root,p),'utf8');
let html;
if(flag==='--alles'){cp.execFileSync('node',[path.join(root,'land/einbau.js'),src,out],{stdio:'pipe'});html=fs.readFileSync(out,'utf8');}
else html=fs.readFileSync(src,'utf8');
const rep=(a,b)=>{if(!html.includes(a))throw new Error('Einhängepunkt fehlt: '+a.slice(0,60));html=html.replace(a,()=>b);};
if(html.includes('const HANGAR=')){}
else if(flag==='--alles'){
  rep('const LAND=(()=>{',lies('hangar/hangar.js')+'\nconst LAND=(()=>{');
  rep('LAND.init();','HANGAR.init();LAND.init();');
  rep('</style>',lies('hangar/hangar.css')+'\n</style>');
}else{
  rep('function boot(data){',lies('tarnung/tarnung.js')+lies('hangar/hangar.js')+'\nfunction boot(data){');
  rep('initLoadout();buildHangar();resize();','TARN.init();HANGAR.init();initLoadout();buildHangar();resize();');
  rep('</style>',lies('tarnung/tarnung.css')+lies('hangar/hangar.css')+'\n</style>');
}
html=html.replace(/<script src="https:\/\/cdnjs[^>]*><\/script>/,()=>'<script>'+fs.readFileSync(three,'utf8')+'</script>');
fs.writeFileSync(out,html);
