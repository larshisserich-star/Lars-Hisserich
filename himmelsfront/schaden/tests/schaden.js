/* Browsertest "Flugzeuge ohne Rumpfwert":
   node schaden.js <original.html> <three.min.js> <ausgabeordner>   (TARN=1: zusammen mit den Tarnungen) */
const path=require('path'),fs=require('fs');
const {chromium}=require('playwright');
const bauen=require('./bauen.js');
const [,, src,three,out]=process.argv;
fs.mkdirSync(out,{recursive:true});
const tarnung=!!process.env.TARN;
const datei=bauen(src,three,path.join(out,'test'+(tarnung?'-tarn':'')+'.html'),{tarnung});
let fail=0;const check=(ok,t)=>{console.log((ok?'ok     ':'FEHLER ')+t);if(!ok)fail++;};

/* Hilfen, die in GAME() laufen */
const HILFE=`window.__h={
  lauf(sek,halten=true){game.paused=true;const pl=game.player;
    for(let i=0;i<sek*30;i++){ if(halten&&!pl.dying&&!pl.down){pl.pos.set(3000,2500,3000);pl.q.identity();pl.vel.set(0,0,-110);pl.onGround=false;} simulate(1/30); game.paused=true; } },
  neu(typ){__game.start(typ);game.paused=true;game.bots.forEach(b=>{b.ai.frozen=true;b.ac.departure=null;b.ac.place(V3(Math.random()*400,1300,Math.random()*400),0,120,0);b.ai.leader=null;});game.bomberT=999;convoy.wait=1e9;},
  bot(){return game.bots.find(b=>!b.ac.dying&&!b.ac.pilotDead&&!b.ac.sdDoom).ac;},
  rakete(t,von=true){const node=new THREE.Object3D();node.position.copy(t.pos);const d=V3(0,0,-1);
    const r={target:t,node,age:2,life:9,stats:{delay:0,ramp:1,pace:400,trail:0},stage:'active',kind:'radar',vel:V3(0,0,-200),dir:d,flare:new THREE.Object3D(),trail:0,lost:false,miss:false,decoy:null,hostile:!von};
    return stepRound(r,.02);},
  ziel(typ,spieler){const t=new Aircraft(typ,spieler);t.pos.set(0,1500,0);return t;},
  frisch(t){clearDebris();resetDamage(t);t.hp=t.maxHp;t.dying=false;t.down=false;t.dyingT=0;t.group.visible=true;t.q.identity();}
};`;
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  const errors=[];
  async function open(vp,touch,file=datei){
    const ctx=await browser.newContext({viewport:vp,hasTouch:touch,isMobile:touch});
    const p=await ctx.newPage();
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))errors.push(m.text().slice(0,300));});
    await p.route(/^https?:/,r=>r.abort());
    await p.goto('file://'+file);
    await p.waitForFunction(()=>window.__game&&(window.__e||window.__land),null,{timeout:60000});
    await p.waitForTimeout(800);
    return p;
  }
  const p=await open({width:1280,height:720},false);
  const E=c=>p.evaluate(c=>__e(c),c);
  await E(HILFE);

  /* 1) alle 9 Flugzeuge */
  for(const t of ['spitfire','bf109','zero','ju88','blenheim','f14','mig31','f16','mig29']){
    await p.evaluate(t=>__game.start(t),t);await p.waitForTimeout(400);
    const r=await E(`__h.lauf(3,false);game.paused=false;({hp:game.player.hp,dmg:document.getElementById('vDmg').textContent,bots:game.bots.length,type:game.player.type})`);
    check(r.type===t&&r.hp===(r.type==='ju88'||r.type==='blenheim'?r.hp:100)&&r.hp>0,t+' startet '+JSON.stringify(r));
  }

  /* 2) Abschüsse: jede Ursache zählt genau einmal, Nachschub kommt */
  const faelle={
    'Flügel':`applyZoneDamage(a,'wingL',1e4,true)`,
    'Leitwerk':`applyZoneDamage(a,'tail',1e4,true)`,
    'Pilot':`applyZoneDamage(a,'pilot',1e4,true)`,
    'Brand':`applyZoneDamage(a,'tank',1e4,true)`,
    'Motor':`a.lastBy=true;applyZoneDamage(a,'engine',1e4,true)`,
    'Aufschlag nach Treffern':`applyZoneDamage(a,'wingL',10,true);a.pos.y=groundY(a.pos.x,a.pos.z)+1`,
    'Zerstörung 9999':`damage(a,9999,true)`
  };
  for(const typ of ['spitfire','f16'])for(const [name,code] of Object.entries(faelle)){
    const r=await E(`__h.neu('${typ}');(()=>{const a=__h.bot();const n0=game.bots.length,k0=game.kills;${code};
      let t=0;while(game.bots.some(b=>b.ac===a)&&t<90){__h.lauf(1);t++;game.bots.forEach(b=>{b.ai.frozen=true;if(b.ac!==a&&b.ac.pos.y<900)b.ac.pos.y=1400;});}
      __h.lauf(9);return {weg:!game.bots.some(b=>b.ac===a),sek:t,kills:game.kills-k0,n0,n:game.bots.length};})()`);
    check(r.weg&&r.kills===1&&r.n>=r.n0,typ+' Abschuss durch '+name+' '+JSON.stringify(r));
  }
  /* Rakete über stepRound (mehrfach): Statistik der tödlichen Treffer */
  for(const typ of ['f16','bf109','mig31','spitfire']){
    const r=await E(`__h.neu('spitfire');(()=>{const t=__h.ziel('${typ}',false);let tot=0,n=600,schwer=0,doppelt=0;
      for(let i=0;i<n;i++){__h.frisch(t);const k0=game.kills;__h.rakete(t);const l=!!(t.dying||t.pilotDead||t.down||t.sdDoom);if(l)tot++;else if(SCHADEN.schwach(t).f<.4)schwer++;if(game.kills-k0>1)doppelt++;}
      world.scene.remove(t.group);clearDebris();return {toedlich:tot/n,sonstSchwer:schwer/Math.max(1,n-tot),doppelt};})()`);
    check(r.toedlich>=.82&&r.toedlich<=.93&&r.sonstSchwer>.95&&!r.doppelt,typ+' eigene Rakete '+JSON.stringify(r));
  }
  for(const [s,name] of [[43,'Rekrut'],[64,'Veteran']]){
    const r=await E(`(()=>{let ein=0,zwei=0,n=600;const T=['f16','spitfire','f14','mig29'].map(t=>__h.ziel(t,true));
      for(let i=0;i<n;i++){const t=T[i%4];const hit=()=>{const pt=t.pos.clone().add(V3((Math.random()-.5)*6,(Math.random()-.5)*2,(Math.random()-.5)*6));SCHADEN.blast(t,pt,${s},false,'SAM');};
        const tot=()=>!!(t.dying||t.down||t.pilotDead);__h.frisch(t);hit();if(!tot())ein++;if(!tot())hit();if(tot())zwei++;}
      T.forEach(t=>world.scene.remove(t.group));clearDebris();game.deadT=0;return {einTrefferUeberlebt:ein/n,totNachZwei:zwei/n};})()`);
    check(name==='Rekrut'?r.einTrefferUeberlebt>.8&&r.totNachZwei>.85:r.einTrefferUeberlebt>.55&&r.totNachZwei>.9,'feindliche Rakete '+name+' '+JSON.stringify(r));
  }
  /* 3) Landungen, Fahrwerk, Reparatur */
  const LAND=(sink,gear,v)=>`__game.startRunway('spitfire');game.paused=true;(()=>{const pl=game.player;game.bots.forEach(b=>world.scene.remove(b.ac.group));game.bots=[];game.bomberT=999;convoy.wait=1e9;
    const g=pl.P.gear;pl.place(V3(AFX,groundY(AFX,AFZ+400)+restHeight(pl.P)+${gear?0.4:0.9},AFZ+400),0,${v},${gear}?g.p3/D2R:2);pl.vel.y=-${sink};pl.gear=${gear};pl.gearPos=${gear?1:0};pl.onGround=false;pl.throttle=0;
    for(let i=0;i<60;i++){simulate(1/60);game.paused=true;}
    const z=zoneFracs(pl);return {v:(game.lastLanding||{}).verdict,z,hp:pl.hp,tot:!!pl.dying,msg:$('msg').textContent,fw:!!pl.sdFahrwerk};})()`;
  let r=await E(LAND(2,true,45));check(r.v==='soft'&&r.hp===100&&!r.tot,'sanfte Landung ohne Schaden '+r.v+' hp='+r.hp);
  r=await E(LAND(6,true,45));check(r.v==='hard'&&r.hp<95&&!r.tot&&r.z.wingL<1&&r.z.tail<1&&r.fw,'harte Landung '+JSON.stringify(r));
  r=await E(LAND(3,false,50));check(r.v==='belly'&&r.z.engine<.8&&!r.tot,'Bauchlandung '+JSON.stringify(r));
  r=await E(`(()=>{const pl=game.player;for(let i=0;i<1500;i++){simulate(1/60);game.paused=true;}return {z:zoneFracs(pl),hp:pl.hp,v:Math.round(pl.speed),tot:!!pl.dying,eh:pl.engD};})()`);
  check(!r.tot,'Schleifen auf dem Bauch bleibt überlebbar '+JSON.stringify(r));
  r=await E(`(()=>{const pl=game.player;repairPlane(pl);updateHud();return {z:zoneFracs(pl),hp:pl.hp,fw:!!pl.sdFahrwerk,br:pl.gearBroken,dmg:$('vDmg').textContent};})()`);
  check(r.hp===100&&Object.values(r.z).every(v=>v===1||v===false)&&r.dmg==='keiner'&&!r.br&&!r.fw,'Reparatur stellt alles her '+JSON.stringify(r));

  /* 4) Spieler: Brand löschen, ausbrennen, Motorausfall, Anzeige */
  r=await E(`__h.neu('spitfire');(()=>{const pl=game.player;applyZoneDamage(pl,'tank',pl.zmax.tank*.3,false);igniteTank(pl);
    for(let i=0;i<150;i++){pl.pos.set(0,3000,0);pl.vel.set(0,0,-190);pl.speed=190;pl.q.identity();simulate(1/30);game.paused=true;}
    return {fire:pl.fire,tot:!!pl.dying,tank:+(pl.zhp.tank/pl.zmax.tank).toFixed(2),hp:pl.hp};})()`);
  check(r.fire===0&&!r.tot&&r.tank<=.7,'Brand im Sturzflug gelöscht '+JSON.stringify(r));
  r=await E(`__h.neu('spitfire');(()=>{const pl=game.player;igniteTank(pl);let t=0;while(!pl.down&&!pl.dying&&t<40){__h.lauf(1);t++;}return {t,fm:pl.fireMax,tot:!!pl.dying,msg:$('msg').textContent};})()`);
  check(r.tot&&Math.abs(r.t-r.fm)<2,'Tank brennt aus -> verloren '+JSON.stringify(r));
  r=await E(`__h.neu('bf109');(()=>{const pl=game.player;applyZoneDamage(pl,'engine',1e4,false);__h.lauf(5);updateHud();return {tot:!!pl.dying,eng:pl.engD,hp:pl.hp,dmg:$('vDmg').textContent,info:$('infoBtn').textContent};})()`);
  check(!r.tot&&r.eng===0&&r.dmg==='Motor aus'&&r.hp>0,'Spieler ohne Motor gleitet '+JSON.stringify(r));

  /* 5) Zusammenstoß, Bombe nah */
  r=await E(`__h.neu('spitfire');(()=>{const pl=game.player,a=__h.bot();const k0=game.kills;a.pos.copy(pl.pos);simulate(1/60);const eins={p:zoneFracs(pl),b:zoneFracs(a)};
    for(let i=0;i<8;i++){a.pos.copy(pl.pos);simulate(1/60);game.paused=true;}__h.lauf(8,false);return {eins,p:!!pl.dying||!!pl.down,k:game.kills-k0};})()`);
  check(r.eins.p.wingL<1||r.eins.p.wingR<1,'Zusammenstoß beschädigt Bauteile '+JSON.stringify(r));
  r=await E(`__h.neu('spitfire');(()=>{const pl=game.player;pl.pos.set(AFX,AFH+8,AFZ);bombBlast(pl.pos.clone().add(V3(5,-3,0)),false);return {z:zoneFracs(pl),tot:!!pl.dying,hp:pl.hp};})()`);
  check(r.hp<100,'Bombe daneben beschädigt Bauteile '+JSON.stringify(r));

  /* 6) Bomber */
  for(const [name,code] of [['beide Motoren',`applyZoneDamage(b,'engineL',1e4,true);applyZoneDamage(b,'engineR',1e4,true)`],['Flügel',`applyZoneDamage(b,'wingR',1e4,true)`],['Brand',`applyZoneDamage(b,'tank',1e4,true)`],['Pilot',`applyZoneDamage(b,'pilot',1e4,true)`]])
    for(const phase of ['am Start','im Anflug']){
      const x=await E(`__h.neu('spitfire');spawnBomberPair();(()=>{const b=game.bombers[0];
        if('${phase}'==='im Anflug'){b.departure=null;b.pos.set(0,AFH+350,3000);b.alt=b.pos.y;b.turnIn=false;}else __h.lauf(3);
        const k0=game.kills,bk=game.bomberKills;${code};let t=0;while(!b.down&&t<90){__h.lauf(1);t++;}__h.lauf(3);return {t,down:b.down,k:game.kills-k0,bk:game.bomberKills-bk,rest:game.bombers.length};})()`);
      check(x.down&&x.k===1&&x.bk===1&&x.rest===1,'Bomber '+name+' '+phase+' '+JSON.stringify(x));
    }
  r=await E(`__h.neu('spitfire');spawnBomberPair();(()=>{const b=game.bombers[0];b.departure=null;b.pos.set(0,AFH+350,3000);b.alt=b.pos.y;applyZoneDamage(b,'engineL',1e4,true);__h.lauf(20);return {tot:!!b.dying,doom:b.sdDoom,hp:b.hp,max:b.maxHp};})()`);
  check(!r.tot&&!r.doom&&r.hp===1,'Bomber mit einem Motor fliegt weiter '+JSON.stringify(r));

  /* 7) Dauerkampf: alle Gegner immer wieder treffen, Zähler stimmt */
  r=await E(`__h.neu('spitfire');(()=>{const weg=new Set();let k0=game.kills;
    for(let i=0;i<300;i++){for(const b of game.bots){const a=b.ac;if(!weg.has(a)&&Math.random()<.04){const z=['wingL','wingR','tail','pilot','tank','engine'][i%6];applyZoneDamage(a,z,1e4,true);weg.add(a);}b.ai.frozen=true;}__h.lauf(1);}
    for(let i=0;i<60;i++)__h.lauf(1);return {getroffen:weg.size,kills:game.kills-k0,noch:game.bots.filter(b=>weg.has(b.ac)).length,bots:game.bots.length};})()`);
  check(r.getroffen>10&&r.kills===r.getroffen&&r.noch===0&&r.bots>=2,'Dauerkampf '+JSON.stringify(r));
  /* Ausstieg */
  r=await E(`__h.neu('f16');(()=>{const pl=game.player;applyZoneDamage(pl,'engine',1e4,false);ejectNow(pl);__h.lauf(12,false);return {tot:!!game.player.dying,hp:game.player.hp};})()`);
  check(!r.tot&&r.hp===100,'Ausstieg und Neustart '+JSON.stringify(r));

  /* 8) Bilder: Anzeige und Schadensmodell */
  for(const [w,h,touch] of [[1280,720,false],[844,390,true]]){
    const q=await open({width:w,height:h},touch);await q.evaluate(c=>__e(c),HILFE);
    await q.evaluate(()=>__game.start('spitfire'));await q.waitForTimeout(1500);
    await q.screenshot({path:path.join(out,'hud-heil-'+w+'.png')});
    await q.evaluate(()=>{__game.freezeBots(true);__game.damageZone('player','wingL',47);__game.damageZone('player','tail',10);});
    if(touch)await q.click('#infoBtn');
    await q.waitForTimeout(700);
    await q.screenshot({path:path.join(out,'hud-schaden-'+w+'.png')});
    await q.evaluate(()=>__game.damageZone('player','wingR',60));
    if(touch)await q.click('#infoBtn');
    await q.waitForTimeout(500);
    if(touch)await q.screenshot({path:path.join(out,'hud-knopf-'+w+'.png')});
    await q.evaluate(()=>__e("monitor.open()"));await q.waitForTimeout(800);
    await q.screenshot({path:path.join(out,'modell-'+w+'.png')});
    const m=await q.evaluate(()=>({liste:[...document.querySelectorAll('#parts button')].map(b=>b.textContent),note:document.getElementById('sysNote').textContent}));
    check(m.liste.length>=6&&!m.liste.some(t=>t.startsWith('Rumpf'))&&!m.note.startsWith('Rumpf'),w+' Schadensmodell ohne Rumpfzeile '+JSON.stringify(m));
    await q.context().close();
  }
  check(!errors.length,'keine Konsolenfehler '+[...new Set(errors)].slice(0,4).join(' | '));
  await browser.close();console.log(fail?fail+' Fehler':'alles in Ordnung');process.exit(fail?1:0);
})();
