/* Gemeinsame Hilfe: Fotos zu Bildsammlungen (Atlas) zusammensetzen. Artefakte laden keine fremden Bilder.
   atlas(prefix, [{key, datei}]) schreibt fotos/<prefix>-N.jpg (7×15 Köpfe je 120×160) und gibt {key: "fotos/<prefix>-N.jpg@Spalte,Zeile,7,15"} zurück. */
const fs=require('fs'), path=require('path'), {execFileSync}=require('child_process');
const C=7, R=15, TW=120, TH=160, per=C*R, dir=path.join(__dirname,'..','fotos');
module.exports=function atlas(prefix,liste){ fs.mkdirSync(dir,{recursive:true}); for(const f of fs.readdirSync(dir)) if(f.startsWith(prefix+'-')) fs.rmSync(path.join(dir,f));
  const out={}; for(let a=0;a*per<liste.length;a++){ const teil=liste.slice(a*per,a*per+per);
    execFileSync('montage',[...teil.map(x=>x.datei),'-geometry',TW+'x'+TH+'+0+0','-gravity','north','-resize',TW+'x'+TH+'^','-extent',TW+'x'+TH,'-tile',C+'x','-strip','-quality','80',path.join(dir,prefix+'-'+a+'.jpg')],{stdio:'inherit'});
    teil.forEach((x,k)=>{ out[x.key]='fotos/'+prefix+'-'+a+'.jpg@'+(k%C)+','+Math.floor(k/C)+','+C+','+R }) }
  return out };
