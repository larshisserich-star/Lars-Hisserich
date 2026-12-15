#!/usr/bin/env node
/* Wandelt die öffentlichen Bundestags-XML (tools/hole-bundestag.sh) in lobby-radar/daten/bundestag.js um.
   Aufruf: node lobby-radar/tools/import-mdb.js <roh-Ordner>
   Nichts wird erfunden: Felder, die der Bundestag nicht liefert, bleiben leer. E-Mail ist ein MUSTER (nicht bestätigt). */
const fs=require('fs'), path=require('path'); const R=process.argv[2]||'roh';
const dec=s=>String(s||'').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&apos;|&#39;/g,"'").replace(/&amp;/g,'&');
const cd=s=>String(s||'').replace(/^<!\[CDATA\[/,'').replace(/\]\]>$/,'');
const plain=h=>dec(cd(h)).replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|li|h3)>/gi,'\n').replace(/<[^>]+>/g,'').replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n').trim();
const tag=(x,t)=>{ const m=new RegExp('<'+t+'(?:\\s[^>]*)?>([\\s\\S]*?)</'+t+'>').exec(x); return m?dec(cd(m[1])).trim():'' };
const idx=fs.readFileSync(path.join(R,'index.xml'),'utf8'); const foto={};
for(const m of idx.matchAll(/<mdb fraktion="[^"]*"><mdbID status="Aktiv">(\d+)<\/mdbID>[\s\S]*?<\/mdb>/g)){ const f=/<mdbFotoGrossURL>([^<]*)</.exec(m[0]); foto[m[1]]=f?dec(f[1]):'' }
const asc=s=>s.normalize('NFD').replace(/ß/g,'ss').replace(/ä/gi,'ae').replace(/ö/gi,'oe').replace(/ü/gi,'ue').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z]+/g,'-').replace(/^-|-$/g,'');
/* Fotos: ATLAS_C×ATLAS_R Köpfe je Bildsammlung (fotos/atlas-N.jpg), Reihenfolge = Bundestags-ID aufsteigend. Artefakte laden keine fremden Bilder und 630 Einzeldateien wären unhandlich. */
const {execFileSync}=require('child_process'); const ATLAS_C=7, ATLAS_R=15, TW=120, TH=160, per=ATLAS_C*ATLAS_R, fdir=path.join(__dirname,'..','fotos'), bild={};
const mitFoto=fs.readdirSync(path.join(R,'fotos')).map(f=>/^bt-(\d+)\.jpg$/.exec(f)).filter(Boolean).map(m=>+m[1]).sort((a,b)=>a-b);
fs.rmSync(fdir,{recursive:true,force:true}); fs.mkdirSync(fdir,{recursive:true});
for(let a=0;a*per<mitFoto.length;a++){ const ids=mitFoto.slice(a*per,a*per+per);
  execFileSync('montage',[...ids.map(i=>path.join(R,'fotos','bt-'+i+'.jpg')),'-geometry',TW+'x'+TH+'+0+0','-gravity','north','-resize',TW+'x'+TH+'^','-extent',TW+'x'+TH,'-tile',ATLAS_C+'x','-strip','-quality','80',path.join(fdir,'atlas-'+a+'.jpg')],{stdio:'inherit'});
  ids.forEach((id,k)=>{ bild[id]='fotos/atlas-'+a+'.jpg@'+(k%ATLAS_C)+','+Math.floor(k/ATLAS_C) }) }
const out=[];
for(const f of fs.readdirSync(path.join(R,'bio')).sort()){ const x=fs.readFileSync(path.join(R,'bio',f),'utf8'), id=f.replace('.xml','');
  if(!/<mdbInfo>/.test(x)) continue;
  const gremien=[]; for(const g of x.matchAll(/<mdb\w+Gremien title="([^"]*)">([\s\S]*?)<\/mdb\w+Gremien>/g)) for(const n of g[2].matchAll(/<gremiumName>([^<]*)<\/gremiumName>(?:<gremiumURL>([^<]*)<\/gremiumURL>)?/g)) gremien.push({name:dec(n[1]),rolle:dec(g[1]),url:n[2]||''});
  const voa=cd((/<mdbVeroeffentlichungspflichtigeAngaben>([\s\S]*?)<\/mdbVeroeffentlichungspflichtigeAngaben>/.exec(x)||[,''])[1]);
  const interessen=[]; for(const s of voa.split(/<h3>/).slice(1)){ const t=s.split('</h3>'); const text=plain(t[1]||''); if(text) interessen.push({abschnitt:plain(t[0]),text}) }
  const web=[...x.matchAll(/<mdbSonstigeWebsiteTitel>([^<]*)<\/mdbSonstigeWebsiteTitel><mdbSonstigeWebsiteURL>([^<]*)</g)].map(m=>({titel:dec(m[1]),url:dec(m[2])}));
  const vor=tag(x,'mdbVorname'), nach=tag(x,'mdbZuname'), titel=tag(x,'mdbAkademischerTitel');
  out.push({id:'bt-'+id, ebene:'bundestag', quelle_id:id, name:[titel,vor,nach].filter(Boolean).join(' '), vorname:vor, nachname:nach, titel,
    fraktion:tag(x,'mdbFraktion'), partei:tag(x,'mdbPartei'), land:tag(x,'mdbLand'), wahlkreis:(tag(x,'mdbWahlkreisName')?tag(x,'mdbWahlkreisNummer')+' '+tag(x,'mdbWahlkreisName'):''), gewaehlt:tag(x,'mdbGewaehlt'),
    geboren:tag(x,'mdbGeburtsdatum'), beruf:tag(x,'mdbBeruf'), bild:bild[+id]||'', bild_quelle:foto[id]||'', profil:tag(x,'mdbBioURL'), homepage:tag(x,'mdbHomepageURL'), web,
    gremien, bio:plain(tag(x,'mdbBiografischeInformationen')).replace(/\[Anmerkung der Redaktion[^\]]*\]/,'').trim(), interessen,
    email:asc(vor.split(' ')[0])+'.'+asc(nach)+'@bundestag.de', email_art:'muster', mitarbeiter:[] });
}
const dest=path.join(__dirname,'..','daten','bundestag.js');
fs.writeFileSync(dest,'/* Öffentliche Stammdaten des Deutschen Bundestags (bundestag.de, XML-Schnittstelle). Erzeugt von tools/import-mdb.js. E-Mail = Muster, nicht bestätigt. */\nwindow.MDB='+JSON.stringify(out)+';\n');
const fr={}; out.forEach(p=>fr[p.fraktion]=(fr[p.fraktion]||0)+1);
console.log(out.length+' Personen, '+out.filter(p=>p.bild).length+' mit Bild, '+out.filter(p=>p.interessen.length).length+' mit Angaben, '+(fs.statSync(dest).size/1e6).toFixed(2)+' MB',fr);
