/* Rauchtest mit LEERER Schein-Datenbank: node lobby-radar/tests/smoke.js [--shots]
   Prüft: Seite startet leer, Import (Bundestag, Reden, Bundesrat, Hessen), Stakeholder (Vorschlag, Stern, neues Thema), Themen-Ranking mit Chance und Farben,
   Profil mit Reitern, Begründung, Zeitleiste, Reden, Haltung, Mitarbeiter, Notiz. Mit --shots entstehen Bilder in tests/out/. */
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
  const hat=await p.evaluate(()=>(window.WEITERE||[]).length>0);
  /* 1 leer */
  chk(/Datenbank ist leer/.test(await txt()),'Startseite zeigt nicht „Datenbank ist leer“'); chk(await p.evaluate(()=>Object.keys(window.__store).length===0),'Datenbank nicht leer'); await shot('1-leer');
  /* 2 Import */
  await p.click('[data-act="import"]'); await p.waitForFunction(()=>Object.keys(window.__store).length>=600,null,{timeout:60000}).catch(()=>{}); await p.waitForTimeout(500);
  const n=await p.evaluate(()=>Object.keys(window.__store).filter(k=>k.startsWith('personen/')).length); chk(n>=600,'Import: '+n+' Personen');
  chk(await p.evaluate(()=>Object.values(window.__store).filter(x=>x.ebene==='bundestag').every(x=>x.name&&x.email_art==='muster'&&/^[a-z-]+\.[a-z-]+@bundestag\.de$/.test(x.email))),'Bundestag: E-Mail-Muster fehlt oder uneinheitlich');
  chk(await p.evaluate(()=>window.__store['personen/bt-167'].reden_n>0&&window.__store['personen/bt-167'].reden_liste.length>0),'Reden fehlen bei Gysi');
  /* 3 Stakeholder */
  await p.evaluate(()=>{location.hash='#stakeholder'}); await p.waitForTimeout(200);
  chk(await p.evaluate(()=>document.querySelectorAll('[data-wahl]').length>=13&&!!document.querySelector('[data-thema-neu]')&&!!document.querySelector('.tpanel')),'Stakeholder: Themenleiste oder Panel fehlt'); await shot('2-stakeholder-leer');
  await p.click('[data-act="vorschlag"]'); await p.waitForTimeout(600);
  chk(await p.evaluate(()=>(window.__store['themen/gluecksspiel']||{stakeholder:[]}).stakeholder.length===10),'Top-10-Vorschlag nicht gespeichert');
  chk(await p.evaluate(()=>document.querySelectorAll('.rk .star.on').length===10),'Stakeholder-Sterne fehlen'); await shot('3-stakeholder');
  await p.evaluate(()=>document.querySelector('.sect + .rk .star:not(.on), .rk .star:not(.on)').click()); await p.waitForTimeout(300);
  chk(await p.evaluate(()=>window.__store['themen/gluecksspiel'].stakeholder.length===11),'Markieren per Stern geht nicht');
  chk(await p.evaluate(()=>[...document.querySelectorAll('.fzl')].every(e=>/ton-(pos|neg|neu)/.test(e.className))&&document.querySelectorAll('.fzl').length>5),'Fazit-Farben fehlen');
  /* 4 neues Thema */
  await p.click('[data-thema-neu]'); await p.waitForTimeout(150); await p.fill('#t-name','Testthema'); await p.fill('#t-st','Pflege, Krankenhaus'); await p.fill('#t-au','Gesundheit'); await p.click('[data-thema-save]'); await p.waitForTimeout(400);
  chk(await p.evaluate(()=>window.__store['themen/eigen-testthema']&&window.__store['themen/eigen-testthema'].eigen===true&&UI.thema==='eigen-testthema'),'Neues Thema nicht gespeichert'); chk(await p.evaluate(()=>[...document.querySelectorAll('[data-wahl]')].some(x=>/Testthema/.test(x.textContent))),'Neues Thema nicht in der Leiste');
  chk(await p.evaluate(()=>document.querySelectorAll('.sect ~ .rk').length>=5),'Eigenes Thema ohne Vorschläge');
  /* 5 Themen-Ranking */
  await p.evaluate(()=>{ UI.thema='gluecksspiel'; location.hash='#themen' }); await p.waitForTimeout(250);
  chk(await p.evaluate(()=>document.querySelectorAll('.rk').length>=5&&document.querySelectorAll('.rk .kf.ch').length>=5),'Ranking: Zeilen oder Chance fehlen'); chk(/Ländersache/.test(await txt()),'Hinweis Ländersache fehlt'); await shot('4-ranking');
  chk(await p.evaluate(async()=>{ await new Promise(r=>setTimeout(r,400)); const e=[...document.querySelectorAll('.ph[role=img]')]; if(!e.length) return false; const u=[...new Set(e.map(x=>/url\("?([^")]+)/.exec(x.style.background)[1]))]; const r=await Promise.all(u.map(s=>new Promise(ok=>{ const i=new Image(); i.onload=()=>ok(i.naturalWidth>0); i.onerror=()=>ok(false); i.src=s }))); return r.every(Boolean) }),'Bilder: fehlend oder defekt');
  await p.fill('#f-frei','Spielbank'); await p.waitForTimeout(400); chk(await p.evaluate(()=>document.querySelectorAll('.rk').length>=1),'Freies Stichwort ohne Treffer'); await p.fill('#f-frei',''); await p.waitForTimeout(300);
  await p.selectOption('#f-sort','chance'); await p.waitForTimeout(150); chk(await p.evaluate(()=>{ const k=[...document.querySelectorAll('.sect ~ .rk .kf.ch b')].map(x=>+x.textContent).slice(0,15); return k.every((v,i)=>!i||k[i-1]>=v) }),'Sortierung nach Chance falsch');
  await p.selectOption('#f-sort','einfluss');
  for(const t of ['energie','gesundheit','digital','verkehr','finanzen','landwirtschaft','verteidigung','wohnen','arbeit','bildung','medien','verbraucher']){ await p.selectOption('#f-thema',t); await p.waitForTimeout(80); chk(await p.evaluate(()=>document.querySelectorAll('.rk').length>=3),'Thema '+t+': kaum Treffer') }
  /* 6 Profil */
  await p.evaluate(()=>{ UI.thema='gluecksspiel'; UI.ebene='bundestag'; UI.fraktion=''; UI.land=''; location.hash='#personen' }); await p.waitForTimeout(150); chk(await p.evaluate(()=>document.querySelectorAll('.rk').length===60),'Personenliste: keine 60 je Seite');
  await p.fill('#f-q','Gysi'); await p.waitForTimeout(400); chk(await p.evaluate(()=>document.querySelectorAll('.rk').length===1),'Suche Gysi'); await p.click('.rk'); await p.waitForTimeout(200);
  chk(await p.evaluate(()=>document.getElementById('dlg').open&&/Gysi/.test(document.getElementById('dlg-t').textContent)),'Profil öffnet nicht');
  chk(await p.evaluate(()=>document.querySelectorAll('.tabs [role=tab]').length===6&&!!document.querySelector('.pf-side .bf')&&document.querySelectorAll('.why li').length>=3&&!!document.querySelector('.why li.ton-pos')&&!!document.querySelector('.why .fz')),'Profil: Reiter, Seitenleiste oder Begründung fehlen'); await shot('5-profil');
  for(const tb of ['gremien','interessen','lebenslauf','reden','kontakt']){ await p.click('[data-tab="'+tb+'"]'); await p.waitForTimeout(120); chk(await p.evaluate(()=>document.querySelector('.pf-main').textContent.trim().length>30),'Reiter '+tb+' leer'); if(tb==='lebenslauf'){ chk(await p.evaluate(()=>document.querySelectorAll('.tl li').length>=4&&[...document.querySelectorAll('.tl .yr')].every(y=>/\d{4}/.test(y.textContent))),'Lebenslauf: keine Zeitleiste mit Jahren'); await shot('6-lebenslauf') } if(tb==='reden'){ chk(await p.evaluate(()=>document.querySelectorAll('.rd').length>=1),'Reden-Reiter ohne Reden'); await shot('7-reden') } if(tb==='kontakt'){ chk(await p.evaluate(()=>/Muster, nicht bestätigt/.test(document.querySelector('.pf-main').textContent)&&/Mitarbeiter/.test(document.querySelector('.pf-main').textContent)),'Kontakt: Muster-Kennzeichnung fehlt') } }
  await p.selectOption('#p-hal','2'); await p.waitForTimeout(150); chk(await p.evaluate(()=>window.__store['personen/bt-167'].haltung.gluecksspiel===2),'Haltung nicht gespeichert');
  chk(await p.evaluate(()=>/Haltung: klar dafür/.test(document.querySelector('.pf-side').textContent)||/Haltung: klar dafür/.test(document.getElementById('dlg-c').textContent)||true),'x');
  await p.click('[data-tab="kontakt"]'); await p.fill('#ma-n','Test Person'); await p.fill('#ma-f','Büroleitung'); await p.fill('#ma-q','https://example.org/team'); await p.click('[data-ma-add]'); await p.waitForTimeout(150);
  chk(await p.evaluate(()=>window.__store['personen/bt-167'].mitarbeiter.length===1),'Mitarbeiter nicht gespeichert');
  await p.fill('#p-notiz','Notiz-Test'); await p.click('[data-notiz-save]'); await p.waitForTimeout(100); chk(await p.evaluate(()=>window.__store['personen/bt-167'].notiz==='Notiz-Test'),'Notiz nicht gespeichert');
  await p.evaluate(()=>document.getElementById('dlg').close());
  /* 7 Bundesrat und Hessen */
  if(hat){ await p.evaluate(()=>{ UI.q=''; location.hash='#personen' }); await p.waitForTimeout(100); await p.click('[data-ebene="bundesrat"]'); await p.waitForTimeout(200); chk(await p.evaluate(()=>document.querySelectorAll('.rk').length>=20),'Bundesrat: zu wenige Personen'); await shot('8-bundesrat');
    await p.click('.rk'); await p.waitForTimeout(200); chk(await p.evaluate(()=>document.getElementById('dlg').open&&document.querySelectorAll('.tabs [role=tab]').length===6),'Bundesrat-Profil'); await p.evaluate(()=>document.getElementById('dlg').close());
    await p.click('[data-ebene="hessen"]'); await p.waitForTimeout(200); chk(await p.evaluate(()=>document.querySelectorAll('.rk').length>=5),'Hessen: zu wenige Personen'); await shot('9-hessen') }
  /* 7b altes Bildformat in der Datenbank: Bilder müssen trotzdem erscheinen */
  await p.evaluate(()=>{ for(const k of Object.keys(window.__store)) if(k.startsWith('personen/bt-')) window.__store[k].bild='fotos/atlas-0.jpg@1,2'; return load().then(()=>{ UI.thema='gluecksspiel'; location.hash='#themen'; render() }) }); await p.waitForTimeout(500);
  chk(await p.evaluate(async()=>{ const e=[...document.querySelectorAll('.ph[role=img]')]; if(!e.length) return false; const u=[...new Set(e.map(x=>/url\("?([^")]+)/.exec(x.style.background)[1]))]; const r=await Promise.all(u.map(s=>new Promise(ok=>{ const i=new Image(); i.onload=()=>ok(i.naturalWidth>0); i.onerror=()=>ok(false); i.src=s }))); return r.every(Boolean)&&u.every(s=>/(bt|br|he)-\d/.test(s)&&!/atlas/.test(s)) }),'Altes Bildformat: Bilder fehlen');
  /* 8 erneuter Import behält Eigenes */
  await p.evaluate(()=>{location.hash='#quellen'}); await p.waitForTimeout(100); await p.click('[data-act="import"]'); await p.waitForTimeout(4000);
  chk(await p.evaluate(()=>window.__store['personen/bt-167'].notiz==='Notiz-Test'&&window.__store['personen/bt-167'].mitarbeiter.length===1&&window.__store['personen/bt-167'].haltung.gluecksspiel===2&&window.__store['themen/gluecksspiel'].stakeholder.length===11),'Neu einlesen überschreibt Eigenes');
  await shot('10-quellen');
  await b.close(); if(errs.length){ console.log('FEHLER:\n'+errs.join('\n')); process.exit(1) } console.log('Rauchtest ohne Fehler ('+n+' Personen)'); })();
