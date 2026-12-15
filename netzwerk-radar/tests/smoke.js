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
    await p.evaluate(()=>{ location.hash='#funnel' }); await p.waitForTimeout(100); chk(await p.evaluate(()=>document.querySelectorAll('.fn-col').length===6&&document.querySelectorAll('.fn-card[draggable=true]').length>0&&!!document.querySelector('.fn-trash')),mode+': Funnel ohne 6 Spalten, ziehbare Karten oder Papierkorb');
    await p.evaluate(()=>{ location.hash='#heute' }); await p.waitForTimeout(100); chk(await p.evaluate(()=>document.querySelectorAll('#rd-svgw .rd-dot').length>0&&!!document.querySelector('[data-rdf]')),mode+': Radar ohne Punkte');
    chk(await p.evaluate(()=>{ const d=document.querySelector('#rd-svgw .rd-dot'); d.dispatchEvent(new MouseEvent('click',{bubbles:true})); return location.hash.startsWith('#firma-') }),mode+': Radar-Punkt öffnet Firmenseite');
    await p.waitForTimeout(100); chk(await p.evaluate(()=>/Firmeninfo/.test(document.getElementById('view').textContent)&&!/Details und Bearbeit/.test(document.body.textContent)&&!!document.querySelector('[data-ch=status]')),mode+': Firmenseite ohne Firmeninfo oder mit Details-Knopf') 
    chk(await p.evaluate(()=>!!document.querySelector('.fm-head h2')&&!!document.querySelector('[data-fm-entw]')),mode+': Firmenkopf oder E-Mail-Entwurf-Knopf fehlt');
    await p.evaluate(()=>document.querySelector('[data-fm-entw]').click()); await p.waitForTimeout(100);
    chk(await p.evaluate(()=>document.getElementById('dlg').open&&!!document.querySelector('.ent .ent-v')),mode+': Entwurf-Dialog öffnet nicht');
    await p.evaluate(()=>{ const i=document.querySelectorAll('[data-ent]')[1]; if(i) i.click() }); await p.waitForTimeout(80);
    chk(await p.evaluate(()=>document.getElementById('dlg').open),mode+': Entwurf-Dialog nach Auswahl zu'); await p.evaluate(()=>document.getElementById('dlg').close());
    await p.evaluate(()=>{ location.hash='#heute' }); await p.waitForTimeout(100);
    chk(await p.evaluate(()=>!!document.querySelector('#radar .rd-sweep')&&!!document.querySelector('#radar .rd-ring')&&!document.querySelector('#radar [fill^="#"],#radar [stroke^="#"]')),mode+': Radar ohne Strahl oder mit festen Farben');
    chk(await p.evaluate(()=>{ const k=["Noch nicht angeschrieben","Angeschrieben","Nachgefasst","Antwort erhalten","Gespräch vereinbart","Absage"], m=FN_KURZ(); return k.every(x=>m[x]&&m[x].length<=11) }),mode+': Chip-Wörter im Funnel zu lang'); }
  { const mv=(id,to,g)=>p.evaluate(async([id,to,g])=>{ await fnMove(id,to,g); return true },[id,to,g]);
    await p.evaluate(()=>{ document.querySelector('[data-mode="echt"]').click(); location.hash='#funnel' }); await p.waitForTimeout(150);
    await p.evaluate(()=>{ document.addEventListener('dragstart',e=>{ const c=e.target.closest('.fn-card'); if(c) window.__ds=c.dataset.fn },true) });
    await p.dragAndDrop('.fn-col[data-fn-drop="ziel"] .fn-card','.fn-col[data-fn-drop="shortlist"]'); await p.waitForTimeout(250);
    const did=await p.evaluate(()=>window.__ds); let st=await p.evaluate(id=>({...window.__store['firmen/'+id]}),did);
    chk(st.status==='shortlist'&&/^Funnel: /.test((st.updates||[]).slice(-1)[0].text)&&st.status_seit,'Funnel Echt: Ziehen nicht gespeichert');
    await p.evaluate(()=>fnUndo()); chk(await p.evaluate(id=>window.__store['firmen/'+id].status==='ziel'&&!(window.__store['firmen/'+id].updates||[]).length,did),'Funnel Echt: Rückgängig');
    await mv('f3','gespraech'); chk(await p.evaluate(()=>{ const x=window.__store['firmen/f3']; return x.status==='kontakt'&&x.stufe==='Im Gespräch' }),'Funnel Echt: Stufe');
    await mv('f2','nein','kein Bedarf'); chk(await p.evaluate(()=>{ const x=window.__store['firmen/f2']; return x.status==='nein'&&x.status_grund==='kein Bedarf'&&!!window.__store['firmen/f2'] }),'Funnel Echt: Nicht interessant');
    await p.evaluate(()=>{ document.querySelector('[data-mode="sim"]').click() }); await p.waitForTimeout(100);
    await mv('f3','zusage'); chk(await p.evaluate(()=>{ const x=window.__store['firmen/f3']; return x.sim&&x.sim.stufe==='Zusage'&&x.stufe==='Im Gespräch'&&x.status==='kontakt' }),'Funnel Simulation: nur sim-Felder');
    await p.evaluate(()=>{ document.querySelector('[data-mode="echt"]').click() }); await p.waitForTimeout(100) }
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
