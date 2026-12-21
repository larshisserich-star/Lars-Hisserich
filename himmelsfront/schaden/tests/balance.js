/* Vorher/nachher: Treffer und Sekunden bis zum entschiedenen Abschuss.
   node balance.js <original.html> <three.min.js> <ausgabeordner> [n] */
const path=require('path'),fs=require('fs');
const {chromium}=require('playwright');
const bauen=require('./bauen.js');
const [,, src,three,out,N='400']=process.argv;
fs.mkdirSync(out,{recursive:true});
const K=process.env.K?JSON.parse(process.env.K):null;
/* läuft in GAME() */
const MESSEN=`(function(n){
  ensureWorld();game.paused=true;
  const mk={fighter:()=>['bf109','spitfire','zero'].map(t=>new Aircraft(t,false)),
    jet:()=>['mig29','f16'].map(t=>new Aircraft(t,false)),
    bomber:()=>[makeBomber('ju88',1000,0),makeBomber('blenheim',1000,1)],
    spieler:()=>['spitfire','bf109'].map(t=>new Aircraft(t,true)),
    spielerJet:()=>['f16','mig29'].map(t=>new Aircraft(t,true))};
  const gauss=()=>Math.sqrt(-2*Math.log(Math.random()||1e-9))*Math.cos(2*Math.PI*Math.random());
  const res={};
  const faelle=[];
  for(const z of ['fighter','jet','bomber'])for(const w of ['.303','20mm','Jetkanone'])faelle.push([z,w]);
  faelle.push(['spieler','.303'],['spieler','20mm'],['spielerJet','Jetkanone']);
  for(const [z,w] of faelle){
    const T=mk[z](),dm=z.startsWith('spieler')?diffP().dm:1,hits=[],secs=[];let offen=0;
    const wp=w==='.303'?'mg303':'mgff';
    for(let i=0;i<n;i++){
      const t=T[i%T.length];
      clearDebris();resetDamage(t);t.hp=t.maxHp;t.dying=false;t.down=false;t.dyingT=0;t.group.visible=true;
      t.pos.set(0,1500,0);t.q.identity();t.axes?t.axes():bomberAxes(t);t.vel.set(0,0,-100);t.speed=100;
      /* Angreifer: meist von hinten, jede fünfte Garbe schräg von der Seite */
      const quer=Math.random()<.2,az=(quer?(Math.random()<.5?-1:1)*(.7+Math.random()*.8):(Math.random()-.5)*.9),el=(Math.random()-.5)*.7;
      let h=0,fertig=false;
      while(h<600&&!fertig){
        h++;
        const a=az+(Math.random()-.5)*.12,e=el+(Math.random()-.5)*.12;
        const d=V3(-Math.sin(a)*Math.cos(e),Math.sin(e),-Math.cos(a)*Math.cos(e));
        const s=t.P.radius*.33,o=V3(gauss()*s,gauss()*s*.6,gauss()*s);o.addScaledVector(d,-o.dot(d));o.clampLength(0,t.P.radius*.95);
        const bl={dmg:WPN[wp].dmg*dm,v:d.clone().multiplyScalar(WPN[wp].v).add(t.vel),wp};
        zoneHit(t,t.pos.clone().add(o),bl,!t.isPlayer);damage(t,bl.dmg,!t.isPlayer);
        updateDamage(t,.25);
        fertig=!!(t.dying||t.down||t.pilotDead||t.sdDoom);
      }
      if(!fertig)offen++;hits.push(h);secs.push(h*.25);
    }
    const m=a=>a.reduce((x,y)=>x+y,0)/a.length;
    hits.sort((a,b)=>a-b);res[z+' '+w]={p10:hits[n/10|0],p90:hits[n*9/10|0],hits:+m(hits).toFixed(2),sek:+m(secs).toFixed(2),offen};
    for(const t of T)world.scene.remove(t.group);
  }
  clearDebris();return res;
})`;
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  const R={};
  for(const [name,schaden] of [['vorher',false],['nachher',true]]){
    const f=bauen(src,three,path.join(out,'bal-'+name+'.html'),{schaden,k:schaden?K:null});
    const p=await browser.newPage();const err=[];p.on('pageerror',e=>err.push(e.message));
    await p.route(/^https?:/,r=>r.abort());
    await p.goto('file://'+f);await p.waitForFunction(()=>window.__e,null,{timeout:60000});
    await p.waitForTimeout(800);
    await p.evaluate(()=>__game.start('spitfire'));
    R[name]=await p.evaluate(([m,n])=>__e(m)(n),[MESSEN,+N]);
    if(err.length){console.log(err);process.exit(1);}
    await p.close();
  }
  let fail=0;
  console.log('Fall | Treffer vorher | nachher [10-90 % vorher / nachher] | Abw. | Sek. vorher | nachher (offen)');
  for(const k in R.vorher){const a=R.vorher[k],b=R.nachher[k],d=(b.hits/a.hits-1)*100;if(Math.abs(d)>20)fail++;
    console.log([k.padEnd(22),a.hits,b.hits+' ['+a.p10+'-'+a.p90+' / '+b.p10+'-'+b.p90+']',(d>0?'+':'')+d.toFixed(0)+' %',a.sek,b.sek+' ('+a.offen+'/'+b.offen+')'].join(' | '));}
  console.log(fail?fail+' Fälle außerhalb ±20 %':'alle Fälle innerhalb ±20 %');
  await browser.close();process.exit(fail?1:0);
})();
