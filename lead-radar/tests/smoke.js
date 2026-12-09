/* Rauchtest mit Schein-Datenbank (tests/seed.js): node lead-radar/tests/smoke.js [--shots]
   Prüft: Seite lädt (Echt/Simulation) ohne Fehler, Postausgang-Verlauf, Anrede/Gruß, Glocke. Bilder nach tests/out/. */
const {chromium}=require('playwright'); const path=require('path'); const fs=require('fs');
const SEED=fs.readFileSync(path.join(__dirname,'seed.js'),'utf8'), shots=process.argv.includes('--shots'), out=path.join(__dirname,'out');
if(shots) fs.mkdirSync(out,{recursive:true});
const mock=`(()=>{const store=(${SEED})(); window.__store=store;
 const coll=n=>({get:async()=>({docs:Object.entries(store).filter(([k])=>k.startsWith(n+'/')&&k.split('/').length===2).map(([k,v])=>({id:k.split('/')[1],data:()=>JSON.parse(JSON.stringify(v))}))})});
 const doc=p=>({get:async()=>({exists:p in store,data:()=>JSON.parse(JSON.stringify(store[p]))}),set:async d=>{store[p]=JSON.parse(JSON.stringify(d))},delete:async()=>{delete store[p]}});
 window.claude={use:async n=>n==='db'?{collection:coll,doc}:n==='user'?{can:async()=>true}:n==='sample'?Object.assign(async()=>({text:''}),{json:async(p,o)=>{(window.__models=window.__models||[]).push(o&&o.model);return {aufhaenger:"x",angebote:["talent"],betreff:"B",text:"KI-Text"}}}):null};
 try{localStorage.setItem('jlu-ich','Lars');localStorage.setItem('lr-lang','de')}catch(e){}})()`;
(async()=>{ const b=await chromium.launch(), errs=[];
  for(const [name,opt] of [['desk',{viewport:{width:1440,height:900}}],['phone',{viewport:{width:390,height:844}}]]){
    const p=await b.newPage(opt), chk=(ok,msg)=>{ if(!ok) errs.push(name+': '+msg) }, snap=async s=>{ if(shots) await p.screenshot({path:`${out}/${name}-${s}.png`,fullPage:true}) };
    p.on('pageerror',e=>errs.push(name+': '+e.message)); p.on('console',m=>{ if(m.type()==='error') errs.push(name+' console: '+m.text()) });
    await p.addInitScript(mock); await p.goto('file://'+path.join(__dirname,'..','index.html')); await p.waitForTimeout(500);
    const views=await p.$$eval('.nav a[data-v]',a=>a.map(x=>x.dataset.v));
    for(const mode of ['echt','sim']){ await p.evaluate(m=>document.querySelector(`[data-mode="${m}"]`).click(),mode); await p.waitForTimeout(150);
      for(const v of views){ await p.evaluate(v=>{location.hash='#'+v},v); await p.waitForTimeout(120); await snap(mode+'-'+v) } }
    /* Postausgang: Ordner wechseln, Mail wählen, Verlauf mit Antwort */
    await p.evaluate(()=>{ document.querySelector('[data-mode="sim"]').click(); location.hash='#postausgang' }); await p.waitForTimeout(150);
    for(const f of ['entwurf','versendet','antwort','geplant','gespraeche']){ await p.click(`.mc-fol [data-pa="${f}"]`); chk(await p.$('.mc-fol [data-pa="'+f+'"][aria-pressed="true"]'),'Ordner '+f) }
    await p.click('.mc-i'); await p.waitForTimeout(100);
    chk(await p.evaluate(()=>document.querySelectorAll('.mc-read .mc-m').length>1&&!!document.querySelector('.mc-read .mc-m.ein')),'Verlauf zeigt keine Antwort im Thread');
    chk(await p.evaluate(()=>{ const g=[...document.querySelectorAll('.mc-gh')].map(x=>x.textContent); document.querySelector('.mc-fol [data-pa="gespraeche"]').click(); const o=[...document.querySelectorAll('.mc-sec span')].map(x=>x.textContent), ks=PA_ST().map(s=>s[3]), ix=o.map(t=>ks.indexOf(t)); return g.length===5&&o.length>1&&ix.every((v,i)=>v>=0&&(!i||v>ix[i-1])) }),'Gruppen oder Reihenfolge im Ordner Gespräche falsch');
    chk(await p.evaluate(()=>{ const n=()=>{ document.querySelector('.mc-fol [data-pa="entwurf"]').click(); return document.querySelectorAll('[data-act="approve"],[data-act="discard"]').length }; return n()===0 && !document.querySelector('.mc-fol [data-pa="freigegeben"]') }),'Simulation: Postausgang hat Freigeben/Verwerfen');
    await snap('sim-postausgang');
    await p.evaluate(()=>{ location.hash='#einstellungen' }); await p.waitForTimeout(120); chk(await p.evaluate(()=>document.querySelectorAll('.ios .ios-sw').length>=4&&!!document.getElementById('a-ki_entwuerfe')),'Einstellungen ohne Schalter');
    /* Anrede und Gruß der Entwürfe */
    chk(await p.evaluate(()=>{ const v=OB.drafts.filter(m=>m.kanal==="mail"&&m.virtuell); return v.length>0&&v.every(m=>/^Sehr geehrte(r Herr| Frau) \S/.test(m.text)&&m.text.includes("Liebe Grüße")&&m.text.includes("Team 3")) }),'Anrede oder Gruß falsch');
    /* Baukasten-Assistent: Person wählen, alle Schritte per Weiter, Text == vorlage(), Automatik */
    await p.evaluate(()=>{ location.hash='#baukasten' }); await p.waitForTimeout(150); chk(!(await p.$('.bk-steps')),'Assistent ohne Person sichtbar');
    await p.click('[data-bkp]'); await p.waitForSelector('.bk-steps'); chk(await p.evaluate(()=>{ const v=+$('#bk-num').dataset.v; return v>=0&&v<=100&&document.querySelectorAll('.bk-kf .kf').length===6 }),'Koeffizient 0-100 oder Faktoren fehlen'); let n=0; while(await p.$('[data-bkg="1"]')&&n++<20) await p.click('[data-bkg="1"]');
    chk(await p.evaluate(()=>{ const x=bkCur(), t=$('#bk-mail').textContent; return !!$('.bk-fin')&&/Sehr geehrte/.test(t)&&/Team 3/.test(t)&&bkView().text===vorlage(x.f,x.p).text&&bkView().checks.every(c=>c[1])&&$('.bk-st[aria-current="step"]')&&!!document.querySelector('a[href^="mailto:"]') }),'Assistent: Zusammenfassung, Vorschau oder Text weicht von vorlage() ab');
    await p.evaluate(()=>{ BAUKASTEN.tempo.langsam={pre:200,step:100} }); await p.click('[data-bk="run"]'); await p.waitForSelector('.bk-fin',{timeout:20000}); await snap('sim-baukasten');
    /* Glocke */
    await p.evaluate(()=>{ try{ localStorage.removeItem("lr-seen-sim") }catch(e){} location.hash="#heute"; render() }); await p.waitForTimeout(120);
    await p.click('#bell'); await p.waitForTimeout(100); chk(await p.evaluate(()=>!$('#notif').hidden&&$('#notif').querySelectorAll('.nf-i').length>=1),'Glocke öffnet nicht'); await snap('sim-glocke');
    const sw=await p.evaluate(()=>document.documentElement.scrollWidth); chk(sw<=opt.viewport.width,`waagerechtes Scrollen (${sw}px)`);
    await p.close() }
  await b.close(); console.log(errs.length?'FEHLER:\n'+errs.join('\n'):'Keine Fehler.'); process.exit(errs.length?1:0) })();
