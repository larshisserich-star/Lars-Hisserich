/* Rauchtest mit Schein-Datenbank (tests/seed.js): node netzwerk-radar/tests/smoke.js
   Prüft: Seite lädt in Echt und Simulation ohne Fehler, alle Menüseiten, Firmenseite, Personenprofil, Sprachwahl in den Einstellungen. Keine Bilder. */
const {chromium}=require('playwright'); const path=require('path'); const fs=require('fs');
const SEED=fs.readFileSync(path.join(__dirname,'seed.js'),'utf8');
const mock=`(()=>{const store=(${SEED})(); window.__store=store;
 const coll=n=>({get:async()=>({docs:Object.entries(store).filter(([k])=>k.startsWith(n+'/')&&k.split('/').length===2).map(([k,v])=>({id:k.split('/')[1],data:()=>JSON.parse(JSON.stringify(v))}))})});
 const doc=p=>({get:async()=>({exists:p in store,data:()=>JSON.parse(JSON.stringify(store[p]))}),set:async d=>{store[p]=JSON.parse(JSON.stringify(d))},delete:async()=>{delete store[p]}});
 window.claude={use:async n=>n==='db'?{collection:coll,doc}:n==='user'?{can:async()=>true}:n==='sample'?Object.assign(async()=>({text:''}),{json:async()=>({aufhaenger:"x",angebote:["talent"],betreff:"B",text:"KI-Text"})}):null};
 try{localStorage.setItem('jlu-ich','Lars');localStorage.setItem('nr-lang','de')}catch(e){}})()`;
(async()=>{ const b=await chromium.launch(), errs=[];
  const p=await b.newPage({viewport:{width:1440,height:900}}), chk=(ok,msg)=>{ if(!ok) errs.push(msg) };
  p.on('pageerror',e=>errs.push(e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push('console: '+m.text()) });
  await p.addInitScript(mock); await p.goto('file://'+path.join(__dirname,'..','index.html')); await p.waitForTimeout(500);
  for(const mode of ['echt','sim']){ await p.evaluate(m=>document.querySelector(`[data-mode="${m}"]`).click(),mode); await p.waitForTimeout(150);
    const views=await p.$$eval('.nav a[data-v]',a=>a.map(x=>x.dataset.v)); chk(views.length>=6,mode+': Menü zu kurz: '+views);
    chk(views.join()==='heute,funnel,projekte,netzwerk,aufgaben,einstellungen',mode+': Menü: '+views); chk(await p.$$eval('.nav .navg',a=>a.length)===4,mode+': Gruppenköpfe');
    for(const v of views){ await p.evaluate(v=>{location.hash='#'+v},v); await p.waitForTimeout(120);
      chk(await p.evaluate(()=>document.getElementById('view').textContent.trim().length>10),mode+' '+v+': leer') }
    await p.evaluate(()=>{ const f=F.find(x=>(x.ansprechpartner||[]).length)||F[0]; location.hash='#firma-'+encodeURIComponent(f.id) }); await p.waitForTimeout(150);
    chk(await p.evaluate(()=>!!document.querySelector('.fm-kopf')),mode+': Firmenseite fehlt');
    await p.evaluate(()=>{ location.hash='#netzwerk' }); await p.waitForTimeout(100);
    if(await p.$('[data-person]')){ await p.click('[data-person]'); await p.waitForTimeout(100); chk(await p.evaluate(()=>document.getElementById('dlg').open),mode+': Personenprofil öffnet nicht'); await p.evaluate(()=>document.getElementById('dlg').close()) }
    else chk(false,mode+': Netzwerk ohne Personen');
    await p.evaluate(()=>{ location.hash='#funnel' }); await p.waitForTimeout(100); chk(await p.evaluate(()=>document.querySelectorAll('.fn-col').length===5),mode+': Funnel ohne 5 Spalten') }
  await p.evaluate(()=>{ document.querySelector('[data-mode="echt"]').click(); location.hash='#einstellungen' }); await p.waitForTimeout(150);
  await p.selectOption('#set-lang','en'); await p.waitForTimeout(150);
  chk(await p.evaluate(()=>LANG==='en'&&localStorage.getItem('nr-lang')==='en'&&document.title.startsWith('Network Radar')&&!document.querySelector('[data-lang]')),'Sprachwahl in den Einstellungen');
  await p.evaluate(()=>{ document.querySelector('[data-mode="sim"]').click(); location.hash='#netzwerk' }); await p.waitForTimeout(120);
  chk(await p.evaluate(()=>document.querySelector('[data-act=nperson]').disabled),'Person hinzufügen in Simulation nicht deaktiviert');
  await p.evaluate(()=>{ document.querySelector('[data-mode="echt"]').click() }); await p.waitForTimeout(120);
  await p.click('[data-act=nperson]'); await p.waitForTimeout(100); chk(await p.evaluate(()=>document.getElementById('dlg').open&&!!document.getElementById('np2-n')),'Dialog Person hinzufügen öffnet nicht');
  await p.evaluate(()=>{ document.getElementById('np2-n').value='Test Person'; document.getElementById('np2-q').value='a@b.de'; document.querySelector('[data-act=nperson-save]').click() }); await p.waitForTimeout(80);
  chk(await p.evaluate(()=>!Object.keys(window.__store).some(k=>k.startsWith('protokoll/')&&window.__store[k].warum==='von Hand hinzugefügt')),'@ wurde nicht abgelehnt');
  await p.evaluate(()=>{ document.getElementById('np2-q').value='Messe'; document.querySelector('[data-act=nperson-save]').click() }); await p.waitForTimeout(150);
  chk(await p.evaluate(()=>Object.values(window.__store).some(v=>v&&(v.ansprechpartner||[]).some(a=>a.name==='Test Person'&&a.quelle_lauf==='hand'))&&Object.keys(window.__store).some(k=>k.startsWith('protokoll/'))&&document.getElementById('view').textContent.includes('Test Person')),'Person nicht gespeichert oder nicht in der Liste');
  await p.click('#bell'); await p.waitForTimeout(100);
  await b.close(); console.log(errs.length?'FEHLER:\n'+errs.join('\n'):'Keine Fehler.'); process.exit(errs.length?1:0) })();
