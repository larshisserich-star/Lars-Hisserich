// Browser-Test für den Land-Modus: baut eine Vorschau mit einbau.js und spielt sie durch.
// Aufruf: HF_ORIGINAL=/pfad/Himmelsfront.html node tests/spiel.js
'use strict';
const path=require('path'),fs=require('fs'),cp=require('child_process');
const {chromium}=require('playwright');
const SCRATCH=process.env.HF_SCRATCH||'/tmp/claude-0/s/866897421832/scratchpad';
const ORIG=process.env.HF_ORIGINAL||SCRATCH+'/hf-neu.html';
const THREE_JS=process.env.HF_THREE||SCRATCH+'/three/node_modules/three/build/three.min.js';
const SHOTS=SCRATCH+'/shots-b',OUT=SCRATCH+'/vorschau.html';
fs.mkdirSync(SHOTS,{recursive:true});
cp.execFileSync('node',[path.join(__dirname,'..','einbau.js'),ORIG,OUT],{stdio:'inherit'});

let fails=0;
const ok=(c,m,extra)=>{console.log((c?'ok   ':'FEHL ')+m+(extra!==undefined?'  '+JSON.stringify(extra):''));if(!c)fails++;};
const TYPES=(process.env.HF_TYPES||'leo2a6,leo2a8,merkava4,abrams,t90m,t14,m84as1,tiger1,tiger2').split(',');
const HUD=['#lFire','#lSight','#lRange','#lRminus','#lRplus','#lMenu','#lZoom','#lRadarBox','#lState','#lAmmo','#lCount'];

async function open(browser,vp,touch){
  const ctx=await browser.newContext({viewport:vp,hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  const page=await ctx.newPage();
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message+' '+(e.stack||'').split('\n')[1]));
  page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|fullscreen|pointer ?lock/i.test(m.text()))errors.push(m.text());});
  await page.route(/three(\.min)?\.js/,r=>r.fulfill({path:THREE_JS,contentType:'application/javascript'}));
  await page.route(/^https?:/,r=>/three/.test(r.request().url())?r.fallback():r.abort());
  await page.goto('file://'+OUT);
  await page.waitForFunction(()=>window.__land&&window.__game&&document.getElementById('loading').style.display==='none',null,{timeout:60000});
  await page.waitForTimeout(600);
  return{ctx,page,errors};
}
const st=p=>p.evaluate(()=>__land.state());
const shot=async(page,name)=>{await page.screenshot({path:SHOTS+'/'+name+'.png'});};
const settle=(page,ms)=>page.waitForTimeout(ms||500);
const box=(page,sel)=>page.evaluate(s=>{const e=document.querySelector(s);if(!e)return null;const c=getComputedStyle(e),r=e.getBoundingClientRect();
  if(c.display==='none'||c.visibility==='hidden'||r.width<2||r.height<2)return null;return{x:r.x,y:r.y,w:r.width,h:r.height};},sel);
async function overlaps(page,sels){
  const b=[];for(const s of sels){const r=await box(page,s);if(r)b.push([s,r]);}
  const bad=[],v=page.viewportSize();
  for(let i=0;i<b.length;i++){
    const [s,a]=b[i];if(a.x<-1||a.y<-1||a.x+a.w>v.width+1||a.y+a.h>v.height+1)bad.push(s+' ausserhalb');
    for(let j=i+1;j<b.length;j++){const c=b[j][1];const w=Math.min(a.x+a.w,c.x+c.w)-Math.max(a.x,c.x),h=Math.min(a.y+a.h,c.y+c.h)-Math.max(a.y,c.y);if(w>2&&h>2)bad.push(s+' / '+b[j][0]);}
  }
  return bad;
}
/* Menü im Hangar: sichtbare Bedienelemente dürfen sich nicht überdecken */
/* Sichtbarer Ausschnitt: an rollenden bzw. abschneidenden Eltern beschnitten */
async function menuOverlap(page){
  return page.evaluate(()=>{
    const vis=e=>{
      const r=e.getBoundingClientRect();let l=r.left,t=r.top,ri=r.right,b=r.bottom;
      for(let p=e.parentElement;p&&p!==document.body;p=p.parentElement){
        const c=getComputedStyle(p);if(c.overflowX==='visible'&&c.overflowY==='visible')continue;
        const q=p.getBoundingClientRect();l=Math.max(l,q.left);t=Math.max(t,q.top);ri=Math.min(ri,q.right);b=Math.min(b,q.bottom);
      }
      return{left:l,top:t,right:ri,bottom:b};
    };
    const els=[...document.querySelectorAll('#menu button,#menu select,#tarnPick,#planeInfo,#airName,#maker,#armorLegend,#armorInfo')].map(e=>({e,r:vis(e)})).filter(({e,r})=>{
      const c=getComputedStyle(e);return r.right-r.left>2&&r.bottom-r.top>2&&c.visibility!=='hidden'&&c.display!=='none'&&!e.closest('[hidden]');});
    const name=e=>e.id||e.textContent.slice(0,16),bad=[];
    for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){
      const A=els[i].e,B=els[j].e;if(A.contains(B)||B.contains(A))continue;
      const a=els[i].r,b=els[j].r;
      if(Math.min(a.right,b.right)-Math.max(a.left,b.left)>2&&Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>2)bad.push(name(A)+' / '+name(B));
    }
    const off=els.filter(({r})=>r.bottom>innerHeight+1||r.right>innerWidth+1||r.top<-1||r.left<-1).map(x=>name(x.e));
    return{bad,off};
  });
}
async function touch(cdp,type,pts){await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:pts.map(p=>({x:p[0],y:p[1],id:p[2]||1}))});}

(async()=>{
  const browser=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});

  /* ===== Handy 844x390 ===== */
  {
    const{ctx,page,errors}=await open(browser,{width:844,height:390},true);
    const cdp=await ctx.newCDPSession(page);
    await shot(page,'00-hangar-flugzeug');
    await page.tap('#landMode');await settle(page,900);
    ok((await st(page)).tab,'Reiter Land offen');
    for(const t of TYPES){
      await page.locator(`[data-tank="${t}"]`).scrollIntoViewIfNeeded();await page.tap(`[data-tank="${t}"]`);await settle(page,500);
      await shot(page,'01-hangar-'+t);
    }
    let m=await menuOverlap(page);
    ok(!m.bad.length&&!m.off.length,'Hangar 844x390 ohne Überlappung',m);
    await page.tap('#armorBtn').catch(e=>ok(false,'Knopf Panzerung fehlt',e.message.slice(0,80)));
    await settle(page,700);await shot(page,'02-hangar-panzerung');
    await page.evaluate(()=>{document.getElementById('armorInfo').innerHTML='<b>Obere Frontplatte</b>620 mm · aus diesem Winkel (38°): 787 mm';});
    {const am=await menuOverlap(page);ok(!am.bad.length&&!am.off.length,'Panzerung-Ansicht ohne Überlappung',am);}
    await page.tap('#armorBtn').catch(()=>{});
    /* Reiter verlassen und zurück */
    await page.tap('#classicMode');await settle(page);
    ok(!(await st(page)).tab&&!(await box(page,'#tankRow'))&&!!(await box(page,'#selSpit')),'Flugzeug-Reiter wieder normal');
    await shot(page,'03-zurueck-klassik');
    await page.tap('#landMode');await settle(page);

    /* jeden Panzer einmal starten */
    for(const t of TYPES){
      await page.evaluate(t=>__land.start(t),t);await settle(page,700);
      const s=await st(page);
      ok(s.mode==='land'&&s.type===t&&s.enemies===4,'Start '+t,{y:+s.y.toFixed(1),enemies:s.enemies,pr:s.pr});
      await shot(page,'10-gefecht-'+t);
      await page.evaluate(()=>__land.hangar());await settle(page,300);
    }
    await page.locator('[data-tank="leo2a6"]').scrollIntoViewIfNeeded();await page.tap('[data-tank="leo2a6"]');await settle(page,200);
    await page.tap('#goBtn');await settle(page,1200);
    await page.evaluate(()=>{__land.invulnerable(true);__land.freeze(true);});
    ok((await st(page)).mode==='land','Start über den Knopf Losfahren');
    ok(!(await overlaps(page,HUD)).length,'HUD 844x390 ohne Überlappung',await overlaps(page,HUD));
    await shot(page,'11-hud');

    /* Fahren mit dem Steuerknüppel (echte Berührung) */
    const a=await st(page);
    await touch(cdp,'touchStart',[[120,300,1]]);await touch(cdp,'touchMove',[[120,230,1]]);
    await page.evaluate(()=>__land.step(5));await settle(page,200);
    await shot(page,'12-fahrt');
    const b=await st(page);
    ok(b.speed>10&&Math.hypot(b.x-a.x,b.z-a.z)>15,'Fahren per Berührung',{kmh:+b.speed.toFixed(1),m:+Math.hypot(b.x-a.x,b.z-a.z).toFixed(1)});
    /* gleichzeitig zielen (zweiter Finger) */
    await touch(cdp,'touchStart',[[120,230,1],[600,180,2]]);
    for(let i=1;i<=8;i++)await touch(cdp,'touchMove',[[120,230,1],[600-i*20,180,2]]);
    const c=await st(page);
    ok(Math.abs(c.aimYaw-b.aimYaw)>.1,'Zielen per Ziehen während der Fahrt',+(c.aimYaw-b.aimYaw).toFixed(2));
    await touch(cdp,'touchEnd',[]);
    await page.evaluate(()=>__land.step(6));
    ok(Math.abs((await st(page)).speed)<3,'Hält nach Loslassen');
    const gap=await page.evaluate(()=>{const s=__land.state();return s.y-__land.height(s.x,s.z);});
    ok(Math.abs(gap)<.5,'Panzer steht auf dem Boden',+gap.toFixed(2));

    /* Visier, Zoom, Laser, Schuss */
    await page.evaluate(()=>{__land.place(0,500);__land.aimAt(0,1.9);__land.step(4);__land.aimAt(0,1.9);__land.step(.5);});
    await settle(page,300);await shot(page,'13-gegner-kamera');
    await page.tap('#lSight');await page.evaluate(()=>__land.step(1.5));await settle(page,400);
    let s=await st(page);ok(s.sight,'Visier an');
    await shot(page,'14-visier');
    ok(!(await overlaps(page,HUD)).length,'HUD im Visier ohne Überlappung',await overlaps(page,HUD));
    const z=await box(page,'#lZoom');
    if(z){
      const f0=s.fov;
      await touch(cdp,'touchStart',[[z.x+z.w/2,z.y+10,3]]);await touch(cdp,'touchMove',[[z.x+z.w/2,z.y+z.h-4,3]]);await touch(cdp,'touchEnd',[]);
      await page.evaluate(()=>__land.step(1));await settle(page,300);
      s=await st(page);ok(s.fov>f0*1.3,'Zoom-Regler',{vorher:+f0.toFixed(1),nachher:+s.fov.toFixed(1)});
    }else ok(false,'Zoom-Regler sichtbar');
    await page.evaluate(()=>__land.setZoom(99));
    await page.tap('#lRange');await page.evaluate(()=>__land.step(.5));
    s=await st(page);ok(Math.abs(s.range-500)<40,'Entfernung messen',+s.range.toFixed(0));
    await page.evaluate(()=>{__land.aimAt(0,1.9);__land.step(2.5);__land.aimAt(0,1.9);__land.step(.4);});
    await settle(page,300);await shot(page,'15-visier-zoom');
    s=await st(page);ok(!!s.penColor,'Farbe in der Visiermitte',s.penColor);
    const n=s.shots;
    await page.tap('#lFire');await page.evaluate(()=>__land.step(.15));await settle(page,100);await shot(page,'16-schuss');
    ok((await st(page)).shots===n+1,'Schuss per FEUER');
    await page.evaluate(()=>__land.step(.6));await settle(page,300);
    s=await st(page);ok(!!s.xray,'Trefferkamera',s.xray);
    await shot(page,'17-trefferkamera');

    /* mehrfach auf dieselbe Platte im laufenden Spiel */
    const res=await page.evaluate(()=>{
      __land.seed(3);const front=__land.plates(1).find(p=>p.frame==='turret'&&p.kind!=='era'&&/front|wange|cheek/i.test(p.id))||__land.plates(1).find(p=>p.frame==='turret'&&p.kind!=='era');
      __land.place(1,60);const out=[];
      for(let i=0;i<4;i++){const r=__land.forceHit(front.id,1);const x=r&&r.steps.find(q=>q.plate===front.id);out.push(r&&{r:r.result,z:x&&+x.zustand.toFixed(2)});}
      return{plate:front.id,out};
    });
    const zs=res.out.filter(x=>x&&x.z!==undefined).map(x=>x.z);
    ok(zs.length>=2&&zs[zs.length-1]<zs[0],'Zustand sinkt bei Treffern auf dieselbe Stelle',res);
    await page.evaluate(()=>__land.step(.2));await settle(page,300);await shot(page,'18-treffer-wiederholt');
    await page.tap('#lSight');await page.evaluate(()=>__land.step(1.5));
    await page.evaluate(()=>{__land.place(1,22,.7);__land.aimAt(1,1.6);__land.step(.3);});
    await settle(page,400);await shot(page,'19-nah-einschuesse');

    /* Abschuss */
    await page.evaluate(()=>{__land.kill(0);__land.place(0,45,1.2);__land.step(1.2);__land.aimAt(0,1.5);__land.step(.5);});
    await settle(page,400);await shot(page,'20-abschuss');
    s=await st(page);ok(s.enemies<=3,'Abschuss gezählt',s.enemies);
    /* Welle gewinnen */
    await page.evaluate(()=>{for(let i=1;i<4;i++)__land.kill(i);__land.step(1);});
    await settle(page,400);await shot(page,'21-sieg');
    s=await st(page);ok(s.win&&s.enemies===0,'Gefecht gewonnen',{msg:s.msg});
    await page.evaluate(()=>__land.step(12));
    s=await st(page);ok(s.wave>=2&&s.enemies===4,'Nächste Welle',{wave:s.wave,ammo:s.ammo});

    /* Pause */
    await page.tap('#lMenu');await settle(page,300);
    ok((await st(page)).paused&&!!(await box(page,'#lPause')),'Pause');
    await shot(page,'22-pause');
    const po=await overlaps(page,['#lResume','#lHangar','#lSound','#lSens','#lInvert','#lDiff','#lShowPen','#lQual']);
    ok(!po.length,'Pause-Felder ohne Überlappung',po);
    await page.tap('#lResume');await settle(page,200);
    ok(!(await st(page)).paused,'Weiter');

    /* Tod und Neustart */
    await page.evaluate(()=>{__land.invulnerable(false);__land.freeze(true);__land.kill(-1);__land.step(1.5);});
    await settle(page,400);await shot(page,'23-tod');
    ok((await st(page)).dead,'Eigener Abschuss');
    await page.evaluate(()=>__land.step(6));
    s=await st(page);ok(!s.dead&&s.mode==='land','Neustart nach 5 Sekunden');

    /* KI schießt: ein langes Gefecht ohne Unverwundbarkeit */
    const ai=await page.evaluate(()=>{__land.start('t90m');__land.seed(5);__land.invulnerable(true);const t0=performance.now();__land.step(90);return{ms:performance.now()-t0,tanks:__land.tanks().map(t=>({type:t.type,team:t.team,camo:t.camo,dead:t.dead,ammo:t.ammo,x:+t.x.toFixed(0),z:+t.z.toFixed(0)}))};});
    ok(ai.tanks.some(t=>t.team==='foe'&&t.ammo<40),'Gegner schießen',ai.tanks.map(t=>t.team+':'+t.type+':'+t.ammo+(t.dead?':tot':'')));
    console.log('     Rechenzeit für 90 s Spiel: '+ai.ms.toFixed(0)+' ms');
    await settle(page,400);await shot(page,'24-nach-90s');
    await page.evaluate(()=>__land.render());
    console.log('     Zeichnen:',JSON.stringify(await page.evaluate(()=>__land.info())));

    /* Munition und Nachtsicht */
    await page.evaluate(()=>{__land.setNightCfg(true);__land.start('leo2a6');__land.invulnerable(true);__land.freeze(true);__land.setAmmo(0);__land.step(.2);});
    let q=await st(page);ok(q.night,'Nacht an');
    ok(await page.evaluate(()=>__land.fire())===false,'Leere Kanone schießt nicht');
    await page.evaluate(()=>{__land.teleport(420,900,0);__land.step(9);});
    ok((await st(page)).ammo===42,'Nachladen am Flugplatz',(await st(page)).ammo);
    await page.evaluate(()=>{__land.start('leo2a6');__land.invulnerable(true);__land.freeze(true);__land.place(0,300);__land.aimAt(0,1.7);__land.step(3);});
    await settle(page,400);await shot(page,'50-nacht-aussen');
    await page.evaluate(()=>{__land.setSight(true);__land.setZoom(99);__land.step(1);__land.aimAt(0,1.6);__land.step(1.5);});
    await settle(page,400);await shot(page,'51-nacht-visier');
    await page.tap('#lNight');await settle(page,500);await shot(page,'52-restlicht');
    await page.tap('#lNight');await settle(page,500);await shot(page,'53-waermebild');
    ok((await st(page)).nv===2,'Wärmebild');
    let o2=await overlaps(page,HUD.concat('#lNight'));ok(!o2.length,'HUD mit NACHT-Knopf ohne Überlappung',o2);
    await page.evaluate(()=>{__land.setNightCfg(false);__land.start('leo2a6');__land.freeze(true);__land.place(0,300);__land.aimAt(0,1.6);__land.step(2);__land.setSight(true);__land.setZoom(99);__land.step(1);__land.cycleNv();__land.cycleNv();__land.aimAt(0,1.6);__land.step(1);});
    await settle(page,500);await shot(page,'54-waermebild-tag');
    await page.evaluate(()=>{__land.setSight(false);__land.step(1);});await settle(page,400);await shot(page,'55-tag-aussen');

    /* Tiger: Panzergranate, Entfernung von Hand, Rohr schwankt beim Fahren */
    if(TYPES.includes('tiger1')){
      await page.evaluate(()=>__land.start('tiger1'));await settle(page,900);
      let w=await st(page);
      const tk=await page.evaluate(()=>__land.tanks().map(t=>t.type));
      ok(tk.length===7&&tk.every(t=>/tiger/.test(t)),'Tiger: nur Tiger im Gefecht',tk);
      ok(w.range===600&&!!(await box(page,'#lRplus'))&&!(await box(page,'#lRange')),'Entfernung von Hand, Start 600 m');
      const bp=await box(page,'#lRplus'),bm=await box(page,'#lRminus');
      ok(bp&&bm&&bp.w>=48&&bp.h>=48&&bm.w>=48,'Knöpfe mindestens 48 px',{bp,bm});
      await page.tap('#lRplus');await page.tap('#lRplus');await page.tap('#lRminus');
      ok((await st(page)).range===700,'− / + in 100-m-Schritten',(await st(page)).range);
      const o=await overlaps(page,HUD);ok(!o.length,'Tiger-HUD ohne Überlappung',o);
      await page.evaluate(()=>{__land.invulnerable(true);__land.freeze(true);});
      await touch(cdp,'touchStart',[[120,300,1]]);await touch(cdp,'touchMove',[[120,230,1]]);
      let mw=0;for(let i=0;i<8;i++){await page.evaluate(()=>__land.step(.37));mw=Math.max(mw,Math.abs((await st(page)).wob));}
      await touch(cdp,'touchEnd',[]);
      await page.evaluate(()=>__land.step(8));
      const still=Math.abs((await st(page)).wob);
      ok(mw>.003&&still<.0006,'Ohne Stabilisierung schwankt das Rohr nur beim Fahren',{fahrt:+mw.toFixed(4),stand:+still.toFixed(5)});
      await page.evaluate(()=>{__land.place(0,500);__land.aimAt(0,1.7);__land.setRange(500);__land.step(3);__land.setSight(true);__land.setZoom(99);__land.step(1);__land.aimAt(0,1.7);__land.step(1.5);});
      await settle(page,400);await shot(page,'40-tiger-visier');
      await page.tap('#lFire');await page.evaluate(()=>__land.step(.3));await settle(page,200);await shot(page,'41-tiger-leuchtspur');
      await page.evaluate(()=>__land.step(.7));await settle(page,300);
      w=await st(page);ok(w.xray&&/Panzergranate/.test(w.xray.text),'Treffertext nennt die Panzergranate',w.xray&&w.xray.text);
      await shot(page,'42-tiger-treffer');
      await page.evaluate(()=>{__land.start('tiger2');__land.seed(5);__land.invulnerable(true);__land.step(90);});
      const ai=await page.evaluate(()=>__land.tanks().map(t=>({s:t.team,a:t.ammo})));
      ok(ai.some(x=>x.s==='foe'&&x.a<Math.max(...ai.map(y=>y.a))),'Tiger-Gegner schießen',ai);
    }

    /* zurück in den Hangar, dann Klassik und Jet */
    await page.tap('#lMenu');await page.tap('#lHangar');await settle(page,600);
    ok((await st(page)).mode!=='land'&&!(await box(page,'#lhud')),'Zurück zum Hangar');
    await shot(page,'25-hangar-nach-gefecht');
    for(const [tab,label] of [['#classicMode','Klassik'],['#jetMode','Jet']]){
      await page.tap(tab);await settle(page,500);
      await page.tap('#stAir');
      await page.tap('#goBtn');await settle(page,3500);
      const g=await page.evaluate(()=>__game.state?__game.state():null);
      ok(g&&(await st(page)).mode==='play'&&Math.abs(g.speed)>50,label+' läuft weiter',g&&{speed:g.speed,plane:g.plane});
      await shot(page,'26-'+label);
      await page.reload();await page.waitForFunction(()=>window.__land&&document.getElementById('loading').style.display==='none');await settle(page,800);
      if((await st(page)).tab)await page.tap('#classicMode');
    }
    ok(!errors.length,'Keine Konsolenfehler (844x390)',errors.slice(0,5));
    await ctx.close();
  }

  /* ===== andere Größen ===== */
  for(const [w,h,isTouch] of [[667,375,true],[932,430,true],[1280,720,false]]){
    const{ctx,page,errors}=await open(browser,{width:w,height:h},isTouch);
    const tag=w+'x'+h;
    await page.click('#landMode');await settle(page,1000);
    await shot(page,'30-hangar-'+tag);
    const m=await menuOverlap(page);
    ok(!m.bad.length&&!m.off.length,'Hangar '+tag+' ohne Überlappung',m);
    await page.click('#goBtn');await settle(page,1200);
    await page.evaluate(()=>{__land.invulnerable(true);__land.freeze(true);__land.place(0,350);__land.aimAt(0,1.9);__land.step(3);});
    await settle(page,400);await shot(page,'31-gefecht-'+tag);
    if(isTouch){const o=await overlaps(page,HUD);ok(!o.length,'HUD '+tag+' ohne Überlappung',o);}
    else{
      const a=await st(page);
      await page.keyboard.down('KeyW');await page.evaluate(()=>__land.step(4));await page.keyboard.up('KeyW');
      ok((await st(page)).speed>8,'Tastatur W',{kmh:+(await st(page)).speed.toFixed(1),vorher:a.speed});
      await page.evaluate(()=>{__land.step(6);__land.place(0,350);__land.aimAt(0,1.9);__land.step(1);});
      await page.keyboard.down('ShiftLeft');await page.keyboard.up('ShiftLeft');
      await page.evaluate(()=>__land.step(1.5));
      if(!(await st(page)).sight){await page.mouse.click(600,300,{button:'right'});await page.evaluate(()=>__land.step(1.5));}
      ok((await st(page)).sight,'Visier am PC');
    }
    await page.evaluate(()=>{__land.setSight(true);__land.setZoom(1);__land.laser();__land.step(3);__land.aimAt(0,1.9);__land.step(.3);});
    await settle(page,400);await shot(page,'32-visier-'+tag);
    ok(!errors.length,'Keine Konsolenfehler ('+tag+')',errors.slice(0,5));
    await ctx.close();
  }
  await browser.close();
  console.log(fails?fails+' Prüfungen fehlgeschlagen':'Alles in Ordnung');
  process.exit(fails?1:0);
})().catch(e=>{console.error(e);process.exit(2);});
