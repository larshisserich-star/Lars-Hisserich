/* Rauchtest mit LEERER Schein-Datenbank: node lobby-radar/tests/smoke.js [--shots]
   Prüft: Seite startet leer, Import schreibt alle Abgeordneten, alle Seiten, Themen-Ranking (mit Glücksspiel und freiem Stichwort),
   Profil-Dialog, Mitarbeiter und Notiz speichern. Mit --shots entstehen Bilder in tests/out/. */
const {chromium}=require('playwright'); const path=require('path'); const fs=require('fs');
const SHOTS=process.argv.includes('--shots'), OUT=path.join(__dirname,'out'); if(SHOTS) fs.mkdirSync(OUT,{recursive:true});
const mock=`(()=>{const store={}; window.__store=store;
 const coll=n=>({get:async()=>({docs:Object.entries(store).filter(([k])=>k.startsWith(n+'/')&&k.split('/').length===2).map(([k,v])=>({id:k.split('/')[1],data:()=>JSON.parse(JSON.stringify(v))}))})});
 const doc=p=>({get:async()=>({exists:p in store,data:()=>JSON.parse(JSON.stringify(store[p]))}),set:async d=>{store[p]=JSON.parse(JSON.stringify(d))},delete:async()=>{delete store[p]}});
 window.claude={use:async n=>n==='db'?{collection:coll,doc}:n==='user'?{can:async()=>true}:null};})()`;
(async()=>{ const b=await chromium.launch(), errs=[]; const p=await b.newPage({viewport:{width:1440,height:900}}), chk=(ok,m)=>{ if(!ok) errs.push(m) };
  p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error'&&!/Failed to load resource|ERR_/.test(m.text())) errs.push('console: '+m.text()) });
  await p.addInitScript(mock); await p.goto('file://'+path.join(__dirname,'..','index.html')); await p.waitForTimeout(400);
  const shot=async n=>{ if(SHOTS) await p.screenshot({path:path.join(OUT,n+'.png')}) }, txt=()=>p.evaluate(()=>document.getElementById('view').textContent);
  /* 1 leer */
  chk(/Datenbank ist leer/.test(await txt()),'Startseite zeigt nicht „Datenbank ist leer“'); chk(await p.evaluate(()=>Object.keys(window.__store).length===0),'Datenbank nicht leer'); await shot('1-leer');
  /* 2 Import */
  await p.click('[data-act="import"]'); await p.waitForFunction(()=>Object.keys(window.__store).length>=600,null,{timeout:30000}).catch(()=>{}); await p.waitForTimeout(300);
  const n=await p.evaluate(()=>Object.keys(window.__store).length); chk(n>=600&&n<=700,'Import: '+n+' Personen'); chk(await p.evaluate(()=>Object.values(window.__store).every(x=>x.ebene==='bundestag'&&x.name&&x.email_art==='muster')),'Felder fehlen oder E-Mail nicht als Muster markiert');
  chk(await p.evaluate(()=>/Abgeordnete im Bundestag/.test(document.getElementById('view').textContent)),'Überblick nach Import ohne Zahlen'); await shot('2-ueberblick');
  /* 3 alle Seiten */
  for(const v of ['start','themen','personen','quellen']){ await p.evaluate(v=>{location.hash='#'+v},v); await p.waitForTimeout(150); chk((await txt()).trim().length>40,v+': leer') }
  /* 4 Themen-Ranking Glücksspiel */
  await p.evaluate(()=>{location.hash='#themen'}); await p.waitForTimeout(150);
  chk(await p.evaluate(()=>UI.thema==='gluecksspiel'&&document.querySelectorAll('.rk').length>=5),'Glücksspiel: zu wenige Ränge'); chk(/Ländersache/.test(await txt()),'Glücksspiel: Hinweis Ländersache fehlt');
  chk(await p.evaluate(()=>{ const k=[...document.querySelectorAll('.rk .kf b')].map(x=>+x.textContent); return k.every((v,i)=>!i||k[i-1]>=v||document.querySelectorAll('.rk').length>15) }),'Ranking nicht absteigend');
  chk(await p.evaluate(()=>/Gysi|Laschet|Raue/.test([...document.querySelectorAll('.rk .nm')].map(x=>x.textContent).join())),'Glücksspiel: bekannte Interessen-Treffer fehlen (Gysi, Laschet, Raue)'); await shot('3-gluecksspiel');
  chk(await p.evaluate(async()=>{ const e=[...document.querySelectorAll('.ph[role=img]')]; if(!e.length) return false; const u=[...new Set(e.map(x=>/url\("?([^")]+)/.exec(x.style.background)[1]))]; const r=await Promise.all(u.map(s=>new Promise(ok=>{ const i=new Image(); i.onload=()=>ok(i.naturalWidth>0); i.onerror=()=>ok(false); i.src=s }))); return r.every(Boolean) }),'Bilder: fehlend oder defekt');
  chk(await p.evaluate(()=>/Noch leer/.test(document.getElementById('view').textContent)),'Anknüpfungspunkte: leerer Zustand fehlt');
  /* 5 freies Stichwort und Filter */
  await p.fill('#f-frei','Spielbank'); await p.waitForTimeout(400); chk(await p.evaluate(()=>UI.frei==='Spielbank'&&document.querySelectorAll('.rk').length>=1),'Freies Stichwort ohne Treffer');
  await p.fill('#f-frei',''); await p.waitForTimeout(300); await p.selectOption('#f-thema','gesundheit'); await p.waitForTimeout(150);
  chk(await p.evaluate(()=>document.querySelectorAll('.rk').length===15),'Gesundheit: nicht 15 Ränge'); await p.selectOption('#f-fr','AfD'); await p.waitForTimeout(150);
  chk(await p.evaluate(()=>[...document.querySelectorAll('.rk .nm .fr')].every(x=>x.textContent==='AfD')),'Fraktionsfilter greift nicht');
  for(const t of ['energie','digital','verkehr','finanzen','landwirtschaft','verteidigung','wohnen','arbeit','bildung','medien','verbraucher']){ await p.selectOption('#f-fr',''); await p.selectOption('#f-thema',t); await p.waitForTimeout(80); chk(await p.evaluate(()=>document.querySelectorAll('.rk').length>=3),'Thema '+t+': kaum Treffer') }
  /* 6 Personen + Profil */
  await p.evaluate(()=>{location.hash='#personen'}); await p.waitForTimeout(150); chk(await p.evaluate(()=>document.querySelectorAll('.rk').length===60),'Personenliste: keine 60 je Seite');
  await p.fill('#f-q','Gysi'); await p.waitForTimeout(400); chk(await p.evaluate(()=>document.querySelectorAll('.rk').length===1),'Suche Gysi'); await p.click('.rk'); await p.waitForTimeout(150);
  chk(await p.evaluate(()=>document.getElementById('dlg').open&&/Gysi/.test(document.getElementById('dlg-t').textContent)),'Profil öffnet nicht'); chk(await p.evaluate(()=>/Muster, nicht bestätigt/.test(document.getElementById('dlg-c').textContent)),'Profil: Mail-Muster nicht gekennzeichnet'); await shot('4-profil');
  await p.fill('#ma-n','Test Person'); await p.fill('#ma-f','Büroleitung'); await p.fill('#ma-q','https://example.org/team'); await p.click('[data-ma-add]'); await p.waitForTimeout(150);
  chk(await p.evaluate(()=>window.__store['personen/bt-167'].mitarbeiter.length===1),'Mitarbeiter nicht gespeichert');
  await p.fill('#p-notiz','Notiz-Test'); await p.click('[data-notiz-save]'); await p.waitForTimeout(100); chk(await p.evaluate(()=>window.__store['personen/bt-167'].notiz==='Notiz-Test'),'Notiz nicht gespeichert');
  await p.evaluate(()=>document.getElementById('dlg').close());
  /* 7 erneuter Import behält Notizen */
  await p.evaluate(()=>{location.hash='#start'}); await p.waitForTimeout(100); await p.click('[data-act="import"]'); await p.waitForTimeout(2500);
  chk(await p.evaluate(()=>window.__store['personen/bt-167'].notiz==='Notiz-Test'&&window.__store['personen/bt-167'].mitarbeiter.length===1),'Neu einlesen überschreibt Notiz oder Mitarbeiter');
  await p.evaluate(()=>{location.hash='#quellen'}); await p.waitForTimeout(100); await shot('5-quellen'); await p.evaluate(()=>{location.hash='#personen'}); await p.waitForTimeout(200); await shot('6-personen');
  await b.close(); if(errs.length){ console.log('FEHLER:\n'+errs.join('\n')); process.exit(1) } console.log('Rauchtest ohne Fehler ('+n+' Personen)'); })();
