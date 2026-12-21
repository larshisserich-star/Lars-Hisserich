// Browser-Test für Bodenziele, Luft-Boden und Flakpanzer. Aufruf: node tests/flak.js [teile: jet,sam,air,ui]
'use strict';
const path=require('path'),fs=require('fs'),cp=require('child_process');
const {chromium}=require('playwright');
const SCRATCH=process.env.HF_SCRATCH||'/tmp/claude-0/s/866897421832/scratchpad';
const ORIG=process.env.HF_ORIGINAL||SCRATCH+'/hf-neu.html';
const THREE_JS=process.env.HF_THREE||SCRATCH+'/three/node_modules/three/build/three.min.js';
const SHOTS=SCRATCH+'/shots-d',OUT=SHOTS+'/hf-d.html';
const teile=(process.argv[2]||'jet,sam,air,ui').split(',');
fs.mkdirSync(SHOTS,{recursive:true});
/* Seite bauen: einbau.js; falls es flak.js noch nicht einfügt, hier selbst einsetzen */
cp.execFileSync('node',[path.join(__dirname,'../../land/einbau.js'),ORIG,OUT],{stdio:'inherit'});
{let h=fs.readFileSync(OUT,'utf8');
 if(!h.includes('const FLAK=')){
   const js=fs.readFileSync(path.join(__dirname,'../flak.js'),'utf8'),css=fs.readFileSync(path.join(__dirname,'../flak.css'),'utf8');
   h=h.replace('</head>',()=>'<style>'+css+'</style>\n</head>');
   const i=h.indexOf('function boot(data){');h=h.slice(0,i)+js+'\n'+h.slice(i);
   h=h.replace('LAND.init();',()=>'LAND.init();FLAK.init();');
   fs.writeFileSync(OUT,h);console.log('flak.js vom Test eingesetzt');
 }}
let fails=0;
const ok=(c,m,x)=>{console.log((c?'ok   ':'FEHL ')+m+(x!==undefined?'  '+JSON.stringify(x):''));if(!c)fails++;};
async function open(browser,vp,touch){
  const ctx=await browser.newContext({viewport:vp,hasTouch:touch,isMobile:touch,deviceScaleFactor:1});
  const page=await ctx.newPage(),errors=[];
  page.on('pageerror',e=>errors.push(e.message+' '+(e.stack||'').split('\n')[1]));
  page.on('console',m=>{if(m.type()==='error'&&!/Failed to load resource|fullscreen|pointer ?lock/i.test(m.text()))errors.push(m.text());});
  await page.route(/three(\.min)?\.js/,r=>r.fulfill({path:THREE_JS,contentType:'application/javascript'}));
  await page.route(/^https?:/,r=>/three/.test(r.request().url())?r.fallback():r.abort());
  await page.goto('file://'+OUT);
  await page.waitForFunction(()=>window.__flak&&window.__game&&document.getElementById('loading').style.display==='none',null,{timeout:60000});
  await page.waitForTimeout(800);
  return{ctx,page,errors};
}
const shot=(page,n)=>page.screenshot({path:SHOTS+'/'+n+'.png'});
const wait=(page,ms)=>page.waitForTimeout(ms);
const ev=(page,f,a)=>page.evaluate(f,a);
async function until(page,f,a,ms){const t=Date.now();while(Date.now()-t<(ms||30000)){if(await page.evaluate(f,a))return true;await wait(page,150);}return false;}

/* Spielzeit vorspulen statt Wanduhr warten */
const step=(page,s)=>page.evaluate(x=>__flak.step(x),s);
async function simUntil(page,f,a,s){for(let t=0;t<s;t+=.25){if(await page.evaluate(f,a))return true;await step(page,.25);}return page.evaluate(f,a);}
async function jets(browser){
  const {ctx,page,errors}=await open(browser,{width:844,height:390},true);
  for(const type of ['f16','f14','mig29','mig31']){
    await ev(page,t=>{__game.start(t);},type);await wait(page,700);
    const g=await ev(page,()=>__flak.ground()),p=await ev(page,()=>__game.state());
    const tanks=g.filter(u=>!u.aa),aa=g.filter(u=>u.aa);
    ok(tanks.length>=3&&tanks.length<=4&&aa.length>=1&&aa.length<=2,type+': Gruppe '+g.map(u=>u.type).join(' '));
    ok(aa.every(u=>u.type===(type[0]==='f'?'tunguska':'gepard')),type+': Flak der Gegenseite');
    ok(g.every(u=>Math.abs(u.h-u.mesh)<.01),type+': stehen auf dem sichtbaren Netz');
    await ev(page,()=>__flak.grace(1e9));
    const sel=await ev(page,()=>{const i=__flak.ground().findIndex(u=>!u.aa);return i;});
    const ti=type==='mig31'?await ev(page,()=>__flak.ground().findIndex(u=>u.aa)):sel;
    ok(await ev(page,i=>__flak.face(i,4200,900),ti),type+': Anflug gesetzt');
    await ev(page,()=>__flak.weapon('agm'));
    const locked=await simUntil(page,()=>__flak.info().locked>=0&&__flak.info().lock>=1,null,15);
    ok(locked,type+': Bodenziel erfasst');
    await wait(page,300);await shot(page,type+'-lock');
    const before=await ev(page,()=>__flak.info().locked);
    ok(await ev(page,()=>__flak.fire())===1,type+': Rakete gestartet');
    await step(page,3);await wait(page,200);await shot(page,type+'-flug');
    const killed=await simUntil(page,i=>__flak.ground()[i].dead,before,30);
    ok(killed,type+': Ziel zerstört',await ev(page,()=>__flak.info()));
    await wait(page,400);await shot(page,type+'-treffer');
  }
  /* Kanone auf die Flak */
  await ev(page,()=>{__game.start('f16');});await wait(page,600);await ev(page,()=>__flak.grace(1e9));
  const i=await ev(page,()=>__flak.ground().findIndex(u=>u.aa));
  let hp=100;
  for(let k=0;k<4&&hp>0;k++){
    await ev(page,i=>{__flak.face(i,900,260,130);},i);
    await page.keyboard.down('Space');await step(page,3);await page.keyboard.up('Space');
    hp=await ev(page,i=>__flak.ground()[i].hp,i);
  }
  ok(hp<100,'Kanone trifft Bodenziele',{hp});
  /* Flak schießt, verletzt, lässt leben */
  for(const type of ['mig29','f16']){
    await ev(page,t=>{__game.start(t);},type);await wait(page,500);
    const a=await ev(page,()=>__flak.ground().findIndex(u=>u.aa));
    await ev(page,()=>__flak.grace(0));
    let minHp=100,warn=false,sam=false,chaffOk=false;
    ok(await ev(page,i=>__flak.face(i,3800,500,170),a),type+': vor der Flak');
    for(let k=0;k<70;k++){
      await step(page,.25);
      const s=await ev(page,()=>({g:__game.state(),f:__flak.info(),u:__flak.ground()}));
      minHp=Math.min(minHp,s.g.hp);warn=warn||s.f.warn;
      if(s.g.hostileRounds>0){
        sam=true;
        if(/active|heat/.test(s.g.threat)&&!chaffOk){await page.keyboard.press(type==='f16'?'KeyT':'KeyU');await step(page,.2);chaffOk=true;
          await shot(page,type+'-abwehr');}
      }
      if(k===15)await shot(page,type+'-flak');
      if(s.f.warn&&s.f.tracers>5&&k%9===0)await shot(page,type+'-leuchtspur');
      const d=Math.hypot(s.u[a].x-0,0);
      if(k%20===19)await ev(page,i=>__flak.face(i,3200,500,170),a);
      if(sam&&chaffOk&&s.g.hostileRounds===0&&k>30)break;
    }
    ok(warn,type+': FLAK-Warnung');
    ok(minHp<100,type+': Flak trifft',{minHp});
    ok(minHp>0,type+': überlebbar',{minHp});
    ok(sam,type+': Lenkwaffe der Flak gestartet');
    if(sam)ok(chaffOk,type+': Gegenmittel in der Warnphase ausgelöst');
  }
  /* Luftkampfraketen gehen noch */
  await ev(page,()=>{__game.start('f16');__game.freezeBots(true);});await step(page,6);
  await ev(page,()=>{__flak.grace(1e9);const b=__game.bots()[0];__game.teleport(b.x,b.y,b.z+1600,0,200,0);__flak.weapon('radar');});
  const rl=await simUntil(page,()=>__game.state().lock>=1,null,15);
  ok(rl,'Luftradar erfasst wie bisher');
  if(rl){await page.keyboard.press('KeyX');await wait(page,200);ok(await ev(page,()=>__game.state().flyingMissiles>0),'Luftkampfrakete fliegt');}
  /* Waffenwechsel-Reihenfolge und Beladung */
  const seq=await ev(page,async()=>{const out=[];__game.start('f16');for(let i=0;i<5;i++){out.push(document.getElementById('weaponBtn').textContent);document.getElementById('weaponBtn').dispatchEvent(new PointerEvent('pointerdown',{bubbles:true}));await new Promise(r=>setTimeout(r,250));}return out;});
  ok(seq.some(t=>/BODEN/.test(t)),'Waffenknopf schaltet auf Luft-Boden',seq);
  /* Hangar, andere Modi: alles weg, keine Lecks */
  const mem=[];
  for(let k=0;k<5;k++){
    await ev(page,()=>{__game.start('mig29');});await wait(page,900);
    await ev(page,()=>{__game.hangar('mig29');});await wait(page,400);
    mem.push(await ev(page,()=>__flak.info()));
  }
  ok(mem[4].total===0&&!mem[4].on,'Hangar: Bodenziele weg');
  ok(mem[4].children<=mem[1].children+2,'keine Lecks in der Szene (Geometrien wachsen schon im Original je Flugzeug)',mem.map(m=>[m.geo,m.tex,m.children]));
  await ev(page,()=>{__game.start('spitfire');});await wait(page,800);
  const k=await ev(page,()=>({i:__flak.info(),w:document.getElementById('weaponBtn').hidden,v:document.getElementById('vGround').classList.contains('hide')}));
  ok(!k.i.on&&k.i.total===0&&k.w&&k.v,'Klassik unverändert');
  await shot(page,'klassik');
  ok(!errors.length,'keine Konsolenfehler (Jet)',errors.slice(0,5));
  await ctx.close();
}

async function sam(browser){
  const {ctx,page,errors}=await open(browser,{width:844,height:390},true);
  await ev(page,()=>__game.start('f16'));await wait(page,500);
  for(const [key,ds] of [['stinger',[1500,2500,3500,4500]],['m311',[1500,2500,3500,5000,6500,7500]]]){
    const res=[];
    for(const d of ds)res.push(await ev(page,a=>__flak.simShots(a[0],a[1],600),[key,d]));
    for(const r of res)console.log('     '+key+' '+r.dist+' m: '+Math.round(r.rate*100)+' % (n='+r.n+', mittlere Ablage '+r.miss.toFixed(1)+' m)');
  }
  ok(!errors.length,'keine Konsolenfehler (Rechentest)',errors.slice(0,5));
  await ctx.close();
}

async function air(browser){
  const {ctx,page,errors}=await open(browser,{width:844,height:390},true);
  for(const type of ['gepard','tunguska']){
    await ev(page,t=>{__land.start(t);},type);await wait(page,1500);
    await shot(page,type+'-start');
    ok(await ev(page,()=>__flak.air().on&&__land.state().mode==='land'),type+': Einsatz läuft');
    ok(await ev(page,()=>__land.enemies().length===0),type+': keine Panzergegner');
    ok(await until(page,()=>__flak.air().planes.length>=2,null,40000),type+': erste Welle',await ev(page,()=>__flak.air().planes.map(p=>p.type)));
    await wait(page,2500);await shot(page,type+'-anflug');
    /* Kanone: auf den Vorhalt halten */
    await ev(page,()=>{__land.invulnerable&&__land.invulnerable(true);__flak.bring(0,1500,400);});
    let t0=Date.now(),kills=0,shots=false,lockShot=false;
    while(Date.now()-t0<60000){
      await ev(page,()=>{__flak.aimPlane(0);__flak.hold(.5);const a=__flak.air();if(a.heat>.9)__flak.hold(0);});
      await wait(page,120);
      const a=await ev(page,()=>__flak.air());
      if(a.lock>=1&&!lockShot&&a.shells>5){await shot(page,type+'-kanone');lockShot=true;}
      shots=shots||a.shells>0;kills=a.kills;
      if(kills>0)break;
      if(!a.planes.length)break;
      if(a.planes[0].d>3000)await ev(page,()=>__flak.bring(0,1500,400));
    }
    ok(shots,type+': Kanone schießt');ok(kills>0,type+': Abschuss mit der Kanone',{s:(Date.now()-t0)/1000});
    await wait(page,900);await shot(page,type+'-abschuss');
    /* Lenkwaffe */
    await ev(page,()=>__flak.refill());
    await ev(page,()=>{__flak.nextWave();});
    let sk=false;const k0=await ev(page,()=>__flak.air().kills);
    for(let k=0;k<14&&!sk;k++){
      if(!await until(page,()=>__flak.air().planes.some(p=>!p.dying&&!p.down),null,30000))break;
      const i=await ev(page,()=>__flak.air().planes.findIndex(p=>!p.dying&&!p.down));
      await ev(page,i=>__flak.bring(i,1900,500),i);
      let fired=false;
      for(let j=0;j<60&&!fired;j++){fired=await ev(page,i=>{__flak.aimPlane(i,false);return __flak.air().lock>=1&&__flak.sam();},i);if(!fired)await wait(page,120);}
      if(!fired)continue;
      for(let j=0;j<60;j++){
        await ev(page,i=>__flak.aimPlane(i,false),i);await wait(page,100);
        if(j===8)await shot(page,type+'-rakete');
        const a=await ev(page,()=>__flak.air());if(!a.missiles)break;
      }
      await wait(page,600);
      sk=await ev(page,k=>__flak.air().kills>k,k0);
      await ev(page,()=>__flak.refill());
    }
    ok(sk,type+': Abschuss mit Lenkwaffe');
    /* Visier */
    await ev(page,()=>{__flak.nextWave();});await wait(page,800);
    await ev(page,()=>{__flak.bring(0,1200,350);__land.setSight(true);});
    for(let j=0;j<14;j++){await ev(page,()=>__flak.aimPlane(0));await wait(page,120);}
    await shot(page,type+'-visier');
    await ev(page,()=>__land.setSight(false));
    /* Angreifer: Bomben, Rakete, Kanone */
    await ev(page,()=>{__land.invulnerable(false);__flak.refill();});
    const f0=await ev(page,()=>__flak.air().field);
    await ev(page,()=>{if(__flak.air().planes.length<1)__flak.nextWave();});await wait(page,500);
    await ev(page,()=>__flak.attack(0,'bomb',1700));
    let bombs=false;
    for(let j=0;j<60;j++){await wait(page,200);const a=await ev(page,()=>__flak.air());bombs=bombs||a.bombs>0;if(a.field<f0)break;}
    ok(bombs,type+': Angreifer wirft Bomben');ok(await ev(page,()=>__flak.air().field)<f0,type+': Flugplatz nimmt Schaden',await ev(page,()=>__flak.air().field));
    await shot(page,type+'-platz');
    /* Niederlage */
    await ev(page,()=>__flak.setField(0));await wait(page,1200);await shot(page,type+'-verloren');
    ok(await until(page,()=>__flak.air().field===100,null,40000),type+': nach Niederlage neuer Versuch');
    await ev(page,()=>__land.kill(-1));
    ok(await until(page,()=>__flak.air().dead,null,5000),type+': Panzer kann verloren gehen');
    ok(await until(page,()=>__land.state().mode==='land'&&!__flak.air().dead&&__flak.air().on,null,60000),type+': Neustart nach Verlust');
    await ev(page,()=>__land.hangar());await wait(page,500);
    ok(await ev(page,()=>!__flak.air().on&&!document.getElementById('lSam')&&!document.getElementById('lHeat')),type+': im Hangar aufgeräumt');
  }
  const mem=[];
  for(let k=0;k<6;k++){
    await ev(page,()=>__land.start('gepard'));await wait(page,700);await ev(page,()=>__flak.nextWave());await wait(page,900);
    await ev(page,()=>__land.hangar());await wait(page,400);
    mem.push(await ev(page,()=>__flak.info()));
  }
  ok(mem[5].geo<=mem[2].geo+6&&mem[5].children<=mem[2].children+3,'Luftabwehr: keine Lecks',mem.map(m=>[m.geo,m.tex,m.children]));
  await ev(page,()=>__land.start('leo2a6'));await wait(page,900);
  ok(await ev(page,()=>__land.enemies().length===4&&!__flak.air().on&&!document.getElementById('lhud').classList.contains('flak')),'Panzergefecht unverändert');
  ok(!errors.length,'keine Konsolenfehler (Luftabwehr)',errors.slice(0,8));
  await ctx.close();
}

async function ui(browser){
  for(const vp of [{width:667,height:375},{width:844,height:390},{width:932,height:430},{width:1280,height:720}]){
    const touch=vp.width<1000,{ctx,page,errors}=await open(browser,vp,touch),n=vp.width+'x'+vp.height;
    await ev(page,()=>__land.start('tunguska'));await wait(page,1200);await ev(page,()=>__flak.nextWave());await wait(page,900);
    await ev(page,()=>__flak.bring(0,1400,300));
    for(let j=0;j<12;j++){await ev(page,()=>{__flak.aimPlane(0);__flak.hold(.3);});await wait(page,120);}
    await shot(page,'ui-'+n);
    const bad=await ev(page,()=>{
      const sels=['#lFire','#lSam','#lSight','#lRange','#lMenu','#lZoom','#lRadarBox','#lState','#lAmmo','#lCount','#lNight'];
      const b=[];for(const s of sels){const e=document.querySelector(s);if(!e)continue;const c=getComputedStyle(e),r=e.getBoundingClientRect();if(c.display!=='none'&&r.width>1)b.push([s,r]);}
      const out=[];
      for(let i=0;i<b.length;i++){const [s,a]=b[i];if(a.x<-1||a.y<-1||a.right>innerWidth+1||a.bottom>innerHeight+1)out.push(s+' außerhalb');
        if((s==='#lFire'||s==='#lSam'||s==='#lSight'||s==='#lMenu')&&(a.width<48||a.height<48))out.push(s+' zu klein');
        for(let j=i+1;j<b.length;j++){const c=b[j][1];if(Math.min(a.right,c.right)-Math.max(a.left,c.left)>2&&Math.min(a.bottom,c.bottom)-Math.max(a.top,c.top)>2)out.push(s+'/'+b[j][0]);}}
      return out;});
    ok(!bad.length,n+': nichts überlappt (Luftabwehr)',bad);
    await ev(page,()=>__land.setSight(true));
    for(let j=0;j<6;j++){await ev(page,()=>__flak.aimPlane(0));await wait(page,120);}
    await shot(page,'ui-visier-'+n);
    await ev(page,()=>__land.hangar());await ev(page,()=>__game.start('f16'));await wait(page,900);await ev(page,()=>{__flak.grace(1e9);const i=__flak.ground().findIndex(u=>!u.aa);__flak.face(i,3500,700);__flak.weapon('agm');});
    await wait(page,1600);await shot(page,'ui-jet-'+n);
    ok(!errors.length,n+': keine Fehler',errors.slice(0,5));
    await ctx.close();
  }
}
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']});
  const F={jet:jets,sam,air,ui};
  for(const t of teile){console.log('--- '+t);try{await F[t](browser);}catch(e){ok(false,t+' abgebrochen',e.message.slice(0,400));}}
  await browser.close();
  console.log(fails?fails+' Fehler':'alles ok');process.exit(fails?1:0);
})();
