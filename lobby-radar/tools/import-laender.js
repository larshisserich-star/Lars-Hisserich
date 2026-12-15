#!/usr/bin/env node
/* Bundesrat (bundesrat.de) und Hessische Landesregierung (hessen.de) -> daten/weitere.js (window.WEITERE) und Bildsammlungen.
   Aufruf: node lobby-radar/tools/import-laender.js <roh-Ordner>   (lädt selbst per curl; Cache in <roh>/laender)
   Nichts wird erfunden. Die Seiten nennen keine persönlichen E-Mail-Adressen: email bleibt leer. */
const fs=require('fs'), path=require('path'), {execFileSync}=require('child_process'); const R=path.join(process.argv[2]||'roh','laender'); fs.mkdirSync(R,{recursive:true});
const get=(url,name)=>{ const f=path.join(R,name); if(!fs.existsSync(f)||!fs.statSync(f).size){ try{ execFileSync('curl',['-sS','-m','60','-L','-o',f,url],{stdio:'inherit'}) }catch(e){ try{fs.rmSync(f)}catch(_){} return '' } } return fs.existsSync(f)?fs.readFileSync(f,'utf8'):'' };
const dec=s=>String(s||'').replace(/&nbsp;/g,' ').replace(/&#x007C;/g,'|').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&#39;|&apos;/g,"'").replace(/&amp;/g,'&');
const txt=h=>dec(String(h).replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g,'').replace(/<br\s*\/?>/gi,'\n').replace(/<\/(p|li|h\d|div)>/gi,'\n').replace(/<[^>]+>/g,'')).replace(/[ \t]+/g,' ').replace(/\n\s*\n+/g,'\n').trim();
const slug=s=>s.normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^-|-$/g,'');
const titelRe=/^((?:(?:Prof\.|Dr\.|h\.\s?c\.|mult\.|Dipl\.-\w+\.?|Dr\.-Ing\.)\s*)+)/;
const teile=n=>{ n=n.trim(); const m=titelRe.exec(n), titel=m?m[1].trim():'', rest=n.slice(m?m[0].length:0).trim(), w=rest.split(/\s+/); return {titel,vorname:w.slice(0,-1).join(' '),nachname:w.slice(-1)[0]||''} };
/* Vorab parallel laden (Server ist langsam): Länderseiten, dann alle Personenseiten. Cache in <roh>/laender, Wiederholung bei Fehlern. */
const holen=(paare)=>{ const liste=path.join(R,'_liste.txt'); fs.writeFileSync(liste,paare.map(([u,n])=>u+' '+n).join('\n')); try{ execFileSync(path.join(__dirname,'curl-parallel.sh'),[R,liste],{stdio:'inherit'}) }catch(e){} };
holen(Array.from({length:16},(_,i)=>['https://www.bundesrat.de/DE/bundesrat/mitglieder/mitglieder-node.html?param1=state-'+(i+1),'br-state-'+(i+1)+'.html']));
const vorab=[]; for(let s=1;s<=16;s++){ const f=path.join(R,'br-state-'+s+'.html'); if(!fs.existsSync(f)) continue; for(const m of fs.readFileSync(f,'utf8').matchAll(/<h2>\s*<a href="(https:\/\/www\.bundesrat\.de\/SharedDocs\/personen\/[^"]+)"[^>]*>([^<]*?)&nbsp;/g)) vorab.push([m[1],'brp-'+slug(dec(m[2]).trim())+'.html']) }
holen(vorab);
const personen=[], fotos=[]; const img=(url,key)=>{ const f=path.join(R,'img-'+key+'.jpg'); if(fs.existsSync(f)&&fs.statSync(f).size>500){ try{ execFileSync('identify',[f],{stdio:'pipe'}); fotos.push({key,datei:f}); return true }catch(e){} } return false };
/* ---------- Bundesrat: 16 Länder ---------- */
const seen=new Set();
for(let s=1;s<=16;s++){ const h=get('https://www.bundesrat.de/DE/bundesrat/mitglieder/mitglieder-node.html?param1=state-'+s,'br-state-'+s+'.html');
  for(const m of h.matchAll(/<div class="row vcard">([\s\S]*?)<\/li>/g)){ const b=m[1], lnk=/<a href="(https:\/\/www\.bundesrat\.de\/SharedDocs\/personen\/[^"]+)"/.exec(b); if(!lnk||seen.has(lnk[1])) continue; seen.add(lnk[1]);
    const nm=/<h2>\s*<a[^>]*>([^<]*?)&nbsp;&#x007C;&nbsp;<span class="organization-name">([^<]*)<\/span>/.exec(b); if(!nm) continue;
    const name=dec(nm[1]).trim(), partei=dec(nm[2]).trim(), land=txt((/<p class="state">([^<]*)/.exec(b)||[,''])[1]), funktion=txt((/<h3>([\s\S]*?)<\/h3>/.exec(b)||[,''])[1]).replace(/\n/g,'; '), ph=/<img src="([^"]+)"/.exec(b);
    const id='br-'+slug(name), t=teile(name); const seite=get(lnk[1],'brp-'+slug(name)+'.html'); let gremien=[], bio='', rolleBR='';
    if(seite){ const body=(/<div class="large-9[\s\S]*?<\/div>/.exec(seite)||[seite])[0], t2=txt(seite);
      const kopf=t2.slice(t2.indexOf(name.replace(/^(Dr\.|Prof\.)\s*/,'')) ); const zeilen=kopf.split('\n');
      for(const z0 of zeilen){ const z=z0.trim(); let mm; if((mm=/^(Stellvertretendes Mitglied|Mitglied) des Bundesrates für das Land/.exec(z))) rolleBR=z; else if((mm=/^(Stellvertretendes Mitglied|Mitglied|Vorsitzende[r]?|Stellvertretende[r]? Vorsitzende[r]?) (?:des|der) (.*(?:[Aa]usschuss\w*.*|[Kk]ammer.*))$/.exec(z))) gremien.push({name:mm[2].replace(/^(des|der) /,'').replace(/^Ausschusses/,'Ausschuss').replace(/ausschusses/g,'ausschuss'),rolle:mm[1],url:''}) }
      const zp=t2.indexOf('Zur Person'); if(zp>=0){ const rest=t2.slice(zp+10); const ende=rest.search(/\n(Zum Seitenanfang|Kontakt|Seite drucken|Weitere Informationen|Zuletzt|Service)/); bio=(ende>0?rest.slice(0,ende):rest.slice(0,3000)).trim() } }
    personen.push({id,ebene:'bundesrat',quelle_id:lnk[1],name,vorname:t.vorname,nachname:t.nachname,titel:t.titel,fraktion:'Bundesrat',partei,land,wahlkreis:'',gewaehlt:'',geboren:(/Geboren am (\d\d\.\d\d\.\d{4})/.exec(bio)||[,''])[1],beruf:'',rolle:funktion,
      bild:'',bild_quelle:ph?dec(ph[1]):'',profil:lnk[1],homepage:'',web:[],gremien:[...(rolleBR?[{name:'Bundesrat',rolle:rolleBR.replace(/ für das Land.*/,''),url:''}]:[]),...gremien],bio,interessen:[],email:'',email_art:'fehlt',mitarbeiter:[]}) } }
/* ---------- Hessen: Landesregierung ---------- */
for(const [seite,datei] of [['ministerpraesident-staatsministerinnen-und-staatsminister','he-min.html'],['staatssekretaerinnen-und-staatssekretaere','he-sts.html']]){
  const h=get('https://www.hessen.de/regierung/landesregierung/'+seite,datei); const main=(/<main[\s\S]*?<\/main>/.exec(h)||[h])[0];
  const stuecke=main.split(/(?=<img[^>]*alt="Portraitfoto von )/).slice(1);
  for(const s of stuecke){ const nm=/alt="Portraitfoto von ([^"]+)"/.exec(s), src=/data-src="([^"]+)"/.exec(s); if(!nm) continue; const name=dec(nm[1]).trim(), t=teile(name), tx=txt(s);
    const fk=/\n(Minister(?:in)?|Ministerpräsident(?:in)?|Staatssekretär(?:in)?|Chef der Staatskanzlei|Chefin der Staatskanzlei)\n/.exec(tx), satz=/ ist ((?:Hessische[rn]?|Hessens|Staatssekretär|der|die)[^\n]*?)\.(?:\n|$)/.exec(tx);
    if(personen.some(p=>p.id==='he-'+slug(name))) continue;
    personen.push({id:'he-'+slug(name),ebene:'hessen',quelle_id:seite,name,vorname:t.vorname,nachname:t.nachname,titel:t.titel,fraktion:'Landesregierung Hessen',partei:'',land:'Hessen',wahlkreis:'',gewaehlt:'',geboren:'',beruf:'',
      rolle:satz?(name+' ist '+satz[1]).replace(/^.*? ist /,''):(fk?fk[1]:''),bild:'',bild_quelle:src?'https://www.hessen.de'+dec(src[1]):'',profil:'https://www.hessen.de/regierung/landesregierung/'+seite,homepage:'',web:[],gremien:[],bio:'',interessen:[],email:'',email_art:'fehlt',mitarbeiter:[]}) } }
/* ---------- Fotos ---------- */
const atlas=require('./bilder.js'); const m1=[], m2=[];
holen(personen.filter(p=>p.bild_quelle).map(p=>[p.bild_quelle,'img-'+p.id+'.jpg']));
for(const p of personen){ if(img(p.bild_quelle,p.id)) (p.ebene==='bundesrat'?m1:m2).push({key:p.id,datei:path.join(R,'img-'+p.id+'.jpg')}) }
const b1=m1.length?atlas('br',m1):{}, b2=m2.length?atlas('he',m2):{}; for(const p of personen) p.bild=b1[p.id]||b2[p.id]||'';
fs.writeFileSync(path.join(__dirname,'..','daten','weitere.js'),'/* Bundesrat (bundesrat.de) und Hessische Landesregierung (hessen.de). Erzeugt von tools/import-laender.js. Keine persönlichen E-Mail-Adressen veröffentlicht. */\nwindow.WEITERE='+JSON.stringify(personen)+';\n');
const n=e=>personen.filter(p=>p.ebene===e); console.log('Bundesrat',n('bundesrat').length,'(mit Bild',n('bundesrat').filter(p=>p.bild).length+', mit Lebenslauf',n('bundesrat').filter(p=>p.bio).length+', mit Ausschuss',n('bundesrat').filter(p=>p.gremien.length>1).length+')','Hessen',n('hessen').length,'(mit Bild',n('hessen').filter(p=>p.bild).length+')');
