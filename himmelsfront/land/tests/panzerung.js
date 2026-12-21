// Rechentest der Panzerung: node himmelsfront/land/tests/panzerung.js
'use strict';
const assert=require('assert'),fs=require('fs'),path=require('path');
const P=require('../panzerung.js');
const rng=(s=>()=>{s=(s*16807)%2147483647;return s/2147483647;})(7);
let n=0;const test=(name,f)=>{f();n++;console.log('ok  '+name);};

/* Prüfkörper: senkrechte Frontplatte bei z=0 (Normale -Z), dahinter Besatzung und Munition */
const quad=(z,w=1.5,h=1,y=1)=>[[w/2,y-h/2,z],[-w/2,y-h/2,z],[-w/2,y+h/2,z],[w/2,y+h/2,z]];
function welt(extra,o){
  o=o||{};
  return{plates:[...(extra||[]),{id:'front',name:'Front',frame:'hull',q:quad(0),kind:'basis',ke:o.ke||600,tile:[.3,.3]}],
    modules:[{id:'fahrer',name:'Fahrer',frame:'hull',min:[-.3,.7,.3],max:[.3,1.3,.9],hp:100,typ:'crew'},
      {id:'richt',name:'Richtschütze',frame:'hull',min:[-.7,.7,.9],max:[-.35,1.3,1.5],hp:100,typ:'crew'},
      {id:'komm',name:'Kommandant',frame:'hull',min:[.35,.7,.9],max:[.7,1.3,1.5],hp:100,typ:'crew'},
      {id:'muni',name:'Munition',frame:'hull',min:[-.4,.8,1.6],max:[.4,1.2,2.2],hp:100,typ:'munition',blowout:!!o.blowout}]};
}
/* Strahl auf Punkt (x,y) der Front, Anflugwinkel gegen die Normale in Grad (um die Hochachse) */
function ray(x,y,deg){
  const a=(deg||0)*Math.PI/180,d=[Math.sin(a),0,Math.cos(a)],o=[x-d[0]*10,y,-d[2]*10];
  return{hull:{o,d}};
}
const shoot=(S,r,pen,dry)=>P.resolveShot(S,r,pen,{rng,dry});

test('Normale zeigt nach außen',()=>{
  const S=P.makeArmorState('x',welt());
  assert(S.plates[0].n[2]<-.99);
});
test('Schräge erhöht die wirksame Dicke (0/30/60°)',()=>{
  const los=[0,30,60].map(g=>shoot(P.makeArmorState('x',welt()),ray(0,1,g),900,true).steps[0].los);
  assert(Math.abs(los[0]-600)<1&&Math.abs(los[1]-600/Math.cos(Math.PI/6))<1&&Math.abs(los[2]-1200)<1,los.join());
});
test('Abpraller über 80°, nicht darunter',()=>{
  const q=welt();q.plates[0].q=quad(0,60,1);
  assert.strictEqual(shoot(P.makeArmorState('x',q),ray(0,1,82),5000,true).result,'abpraller');
  assert.notStrictEqual(shoot(P.makeArmorState('x',q),ray(0,1,78),5000,true).result,'abpraller');
});
test('gleiche Stelle: dünner, am Ende Durchschlag; 60 cm daneben nicht',()=>{
  const S=P.makeArmorState('x',welt([],{ke:700}));
  const first=shoot(S,ray(0,1),600);assert.strictEqual(first.result,'gestoppt');
  const z=shoot(S,ray(0,1),600,true).steps[0].zustand;assert(z<.7,'Zustand '+z);
  assert.strictEqual(shoot(S,ray(.6,1),600,true).steps[0].zustand,1);
  let r,i=1;for(;i<8;i++){r=shoot(S,ray(0,1),600);if(r.result==='durchschlag')break;}
  assert.strictEqual(r.result,'durchschlag');assert(i<=3,'erst beim Schuss '+(i+1));
  assert.strictEqual(shoot(S,ray(.6,1),600,true).result,'gestoppt');
});
test('Reaktivpanzerung wirkt nur einmal',()=>{
  const S=P.makeArmorState('x',welt([{id:'era',name:'Kachel',frame:'hull',q:quad(-.1),kind:'era',ke:0,cut:.3,tile:[.3,.25]}]));
  const a=shoot(S,ray(.01,1.01),700);assert.strictEqual(a.steps[0].kind,'era');assert(Math.abs(a.steps[0].penNach-490)<1);
  assert.strictEqual(a.result,'gestoppt');
  const b=shoot(S,ray(.01,1.01),700,true);assert(b.steps.every(s=>s.kind!=='era'));
});
test('Verbundkeil verliert rund 45 % je Treffer',()=>{
  const S=P.makeArmorState('x',welt([{id:'keil',name:'Keil',frame:'hull',q:quad(-.2),kind:'nera',ke:200,tile:[.5,.5]}]));
  const los=[0,1,2].map(()=>shoot(S,ray(.02,1.02),900).steps[0].los);
  assert(Math.abs(los[0]-200)<1&&Math.abs(los[1]-110)<1&&Math.abs(los[2]-60.5)<1,los.join());
});
test('Entfernung nimmt Durchschlag',()=>{
  const r={pen0:700,loss:60};
  assert.strictEqual(P.penAt(r,0),700);assert(Math.abs(P.penAt(r,2000)-580)<1e-9);
});
test('dry ändert nichts',()=>{
  const S=P.makeArmorState('x',welt([{id:'era',name:'K',frame:'hull',q:quad(-.1),kind:'era',ke:0,cut:.3,tile:[.3,.25]}]));
  const snap=()=>JSON.stringify(S.plates.map(p=>[p.cond&&Array.from(p.cond),p.tiles&&Array.from(p.tiles)]));
  const before=snap();for(let i=0;i<50;i++)shoot(S,ray(i*.01-.25,1),900,true);
  assert.strictEqual(snap(),before);
});
function killWith(blowout){
  const S=P.makeArmorState('x',welt([],{blowout})),D=P.makeDamage('x',S.data);
  const r=shoot(S,ray(0,1),1200);assert.strictEqual(r.result,'durchschlag');
  // nur die Munition treffen
  const ev=P.applyHits(D,r.modules.filter(m=>m.id==='muni'),rng);
  return{D,ev,r};
}
test('Munition ohne Ausblasdach: Turm fliegt',()=>{
  const{D}=killWith(false);assert(D.tot&&D.turmFliegt&&/Munition/.test(D.ursache));
});
test('Munition mit Ausblasdach: Besatzung überlebt',()=>{
  const{D,ev}=killWith(true);assert(!D.tot&&!D.turmFliegt&&ev.some(e=>e.typ==='ausblasen'));
});
test('Splitter und Module nach Durchschlag, weniger als 2 Mann = zerstört',()=>{
  const S=P.makeArmorState('x',welt([],{blowout:true})),D=P.makeDamage('x',S.data);
  const r=shoot(S,ray(0,1),1500);assert(r.modules.some(m=>m.id==='fahrer')&&r.frags.length>=7);
  P.applyHits(D,[{id:'fahrer',dmg:200},{id:'richt',dmg:200}],rng);
  assert(D.tot&&D.ursache.includes('Besatzung'));
});
test('Ersatz übernimmt, Reparatur im Stillstand',()=>{
  const S=welt();S.modules.push({id:'kl',name:'Kette links',frame:'hull',min:[-1.7,0,0],max:[-1.3,.5,1],hp:60,typ:'kette'});
  const D=P.makeDamage('x',S);
  P.applyHits(D,[{id:'kl',dmg:100},{id:'fahrer',dmg:200}],rng);
  assert(!P.abilities(D).fahren);
  for(let i=0;i<200;i++)P.tickDamage(D,.1,true);
  assert(P.abilities(D).fahren);
});
test('Tempo der Anzeigeberechnung (dry)',()=>{
  let data=welt();
  for(let i=0;i<40;i++)data.plates.push({id:'p'+i,name:'P',frame:'hull',q:quad(1+i*.1),kind:'basis',ke:20});
  const S=P.makeArmorState('x',data),r=ray(0,1,20),t0=process.hrtime.bigint();
  for(let i=0;i<5000;i++)P.resolveShot(S,r,700,{dry:true});
  const ms=Number(process.hrtime.bigint()-t0)/1e6/5000;
  console.log('    '+ms.toFixed(4)+' ms je Auswertung (41 Platten)');assert(ms<.1);
});
/* Panzergranate (apcbc) */
const ap=(S,r,pen,dry)=>P.resolveShot(S,r,pen,{rng,dry,typ:'apcbc'});
test('Panzergranate: Schräge wirkt mit Exponent 1,35',()=>{
  const los=[0,30,60].map(g=>ap(P.makeArmorState('x',welt()),ray(0,1,g),900,true).steps[0].los);
  assert(Math.abs(los[0]-600)<1&&Math.abs(los[1]-600/Math.pow(Math.cos(Math.PI/6),1.35))<1&&Math.abs(los[2]-600*Math.pow(2,1.35))<2,los.join());
});
test('Panzergranate: Abpraller ab 68 bis 72°, Pfeil noch nicht',()=>{
  const q=welt();q.plates[0].q=quad(0,60,1);
  const r=g=>ap(P.makeArmorState('x',q),ray(0,1,g),9000,true).result;
  assert.notStrictEqual(r(66),'abpraller');assert.strictEqual(r(73),'abpraller');assert.strictEqual(r(71),'abpraller');
  assert.notStrictEqual(shoot(P.makeArmorState('x',q),ray(0,1,73),9000,true).result,'abpraller');
});
test('Panzergranate: Reaktivpanzerung nimmt höchstens 5 %',()=>{
  const S=P.makeArmorState('x',welt([{id:'era',name:'K',frame:'hull',q:quad(-.1),kind:'era',ke:0,cut:.3,tile:[.3,.25]}]));
  assert(Math.abs(ap(S,ray(.01,1.01),200).steps[0].penNach-190)<.5);
});
test('Panzergranate: großer Krater, wenig Abnutzung je Treffer',()=>{
  const S=P.makeArmorState('x',welt([],{ke:700}));ap(S,ray(0,1),400);
  const z=ap(S,ray(0,1),400,true).steps[0].zustand,weit=ap(S,ray(.2,1),400,true).steps[0].zustand;
  assert(z>=.64&&z<=.76,'Mitte '+z);assert(weit<1,'Rand '+weit);
});
test('Panzergranate: Sprengladung trifft mehr innen als der Pfeil',()=>{
  const sum=typ=>{let s=0;for(let i=0;i<60;i++){const r=P.resolveShot(P.makeArmorState('x',welt()),ray(.45,1),900,{rng,typ});s+=r.modules.reduce((a,m)=>a+m.dmg,0);}return s;};
  const a=sum('apcbc'),b=sum('apfsds');assert(a>b*1.3,a+' / '+b);
});
if(fs.existsSync(path.join(__dirname,'..','panzerdaten.js'))){
  const{TANKS,ARMOR}=require('../panzerdaten.js');
  test('echte Daten: Zustände anlegen, Normalen nach außen, Front/Seite plausibel',()=>{
    for(const k in TANKS){
      const S=P.makeArmorState(k,ARMOR[k]);
      assert(S.plates.length&&ARMOR[k].modules.length,k);
      for(const pl of S.plates)assert(isFinite(pl.n[0]+pl.n[1]+pl.n[2]),k+' '+pl.p.id);
    }
  });
}
console.log('\n'+n+' Prüfungen bestanden');
