/* Baut eine Testkopie: Original + (wahlweise) Tarnung + Schadensmodell + Testzugang window.__e */
const fs=require('fs'),path=require('path');
module.exports=function(src,three,ziel,{schaden=true,tarnung=false,k=null}={}){
  const h=path.join(__dirname,'..','..');
  let html=fs.readFileSync(src,'utf8');
  const rep=(a,b)=>{if(html.split(a).length!==2)throw new Error('Einhängepunkt nicht eindeutig: '+a);html=html.replace(a,()=>b);};
  let js='',init='';
  if(tarnung){js+=fs.readFileSync(path.join(h,'tarnung','tarnung.js'),'utf8')+'\n';init+='TARN.init();';
    html=html.replace('</style>',()=>fs.readFileSync(path.join(h,'tarnung','tarnung.css'),'utf8')+'\n</style>');}
  if(schaden){js+=fs.readFileSync(path.join(h,'schaden','schaden.js'),'utf8')+'\n';init+='SCHADEN.init();';}
  if(k)init+='Object.assign(SCHADEN.K,'+JSON.stringify(k)+');';
  rep('function boot(data){',js+'window.__e=s=>eval(s);\nfunction boot(data){');
  rep('initLoadout();buildHangar();resize();',init+'initLoadout();buildHangar();resize();');
  html=html.replace(/<script src="https:\/\/cdnjs[^>]*><\/script>/,()=>'<script>'+fs.readFileSync(three,'utf8')+'</script>');
  fs.writeFileSync(ziel,html);return ziel;
};
