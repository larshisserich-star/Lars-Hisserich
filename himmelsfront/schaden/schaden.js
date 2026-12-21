/* ============================================================
   FLUGZEUGE OHNE RUMPFWERT
   Kommt innerhalb von GAME() vor boot(). SCHADEN.init() einmal nach TARN.init(), vor LAND und FLAK.
   Ein Flugzeug geht nur noch durch Bauteile verloren: Flügel oder Leitwerk ab, Pilot ausgefallen,
   Tank ausgebrannt, Absturz nach Motorausfall oder Schäden.
   ac.hp ist nur noch ein Anzeigewert (schwächstes wichtiges Bauteil) und löst nichts aus.
   Das Modul ersetzt Funktionen aus GAME() durch eigene Fassungen. Das Original bleibt unverändert.
   ============================================================ */
const SCHADEN=(()=>{
  'use strict';
  /* Wirkung eines Geschosses auf die getroffene Zone, je Ziel und Waffe.
     Abgestimmt mit tests/schaden.js (Teil "balance"): Zeit bis zum Abschuss wie vorher. */
  const K={
    player: {mg303:3.2,mg17:3.2,mgff:1.4, flak:1.4},
    fighter:{mg303:1.4,mg17:1.4,mgff:1.0, flak:1.0},
    jet:    {mg303:1.8,mg17:1.8,mgff:1.08,flak:1.08},
    bomber: {mg303:3.0,mg17:3.0,mgff:1.6, flak:1.6}
  };
  const GLEIT_BOT=30,GLEIT_BOMBER=30;          // Sekunden ohne Motor, dann ist der Absturz sicher
  const TEILE=['wingL','wingR','tail','engine','engineL','engineR','tank','pilot'];
  const KURZ={wingL:'Fl. li.',wingR:'Fl. re.',tail:'Leitw.'};
  let ursache=null;                            // wer ruft gerade damage() auf?
  let imTreffer=false;                         // läuft gerade zoneHit (Geschoss)?
  let bereit=false;

  const kat=ac=>ac.isPlayer?'player':(ac.isBomber?'bomber':(isJet(ac.type)?'jet':'fighter'));
  const anteil=(ac,z)=>ac.zhp[z]===undefined?1:ac.zhp[z]/ac.zmax[z];
  const weg=ac=>ac.dying||ac.down||ac.pilotDead;

  /* schwächstes Bauteil (beim Spieler zählt auch der Motorschaden durch Überhitzung) */
  function schwach(ac){
    let k=null,f=1;
    for(const z of TEILE){
      if(ac.zhp[z]===undefined)continue;
      let v=anteil(ac,z);
      if(ac.lost[z])v=0;
      if(z==='engine'&&ac.isPlayer)v=Math.min(v,ac.eh);
      if(v<f){f=v;k=z;}
    }
    return {k,f:Math.max(0,f)};
  }
  /* Anzeigewert ac.hp nachführen; nie 0, solange das Flugzeug noch fliegt */
  function ableiten(ac){
    if(!ac.zhp||weg(ac))return;
    ac.hp=Math.max(1,Math.round(schwach(ac).f*ac.maxHp));
  }
  /* Zone auf einen Restanteil bringen (nie heilen) */
  function setzeAuf(ac,z,rest,by){
    if(ac.zhp[z]===undefined)return;
    const x=ac.zhp[z]-Math.max(0,rest)*ac.zmax[z];
    if(x>0)applyZoneDamage(ac,z,x,by);
  }
  /* Zone um einen Anteil beschädigen, aber nicht unter "boden" */
  function nimm(ac,z,teil,by,boden){
    if(ac.zhp[z]===undefined)return;
    let x=teil*ac.zmax[z];
    if(boden!==undefined)x=Math.min(x,ac.zhp[z]-boden*ac.zmax[z]);
    if(x>0)applyZoneDamage(ac,z,x,by);
  }
  const motoren=ac=>ac.zhp.engine!==undefined?['engine']:['engineL','engineR'];
  const wahl=a=>a[Math.floor(Math.random()*a.length)];

  /* ---------- Sofort zerstört (9999: Explosion, Aufschlag) ---------- */
  function zerstoert(ac,by){
    ac.hp=0;ac.dying=true;ac.spinDir=Math.random()<.5?-1:1;ac.dyingT=0;
    if(ac.isPlayer){showMsg('Abgeschossen',false,3);game.deadT=3.2;}
    else if(by){game.kills++;showMsg('Abschuss!',true,1.8);}
    if(ac.isBomber)bomberDown(ac,by);
  }

  /* ---------- Explosion in der Nähe: Splitter treffen die Bauteile auf dieser Seite ----------
     staerke wie früher die Lebenspunkte: 120 = eigene Luft-Luft-Rakete, 43/64 = feindliche Rakete, 5..45 = Bombe */
  const _bp=V3(0,0,0),_bq=new THREE.Quaternion();
  function blast(ac,punkt,staerke,vomSpieler,grund){
    if(!ac||!ac.zhp||weg(ac)||!(staerke>0))return;
    if(vomSpieler)ac.lastBy=true;
    const by=!!vomSpieler;
    let s=staerke,d=0;
    if(punkt)_bp.copy(punkt).sub(ac.pos).applyQuaternion(_bq.copy(ac.q).invert());else _bp.set(0,0,0);
    d=_bp.length();
    if(d<.5)_bp.set(rnd(-1,1),0,rnd(-1,1));
    const radius=ac.P.radius||6;
    if(d>radius*2.5)s*=Math.max(.3,radius*2.5/d);   // Fernzünder: weniger Splitter
    const seite=_bp.x<0?'wingL':'wingR',andere=_bp.x<0?'wingR':'wingL';
    const nah=Math.abs(_bp.x)>Math.abs(_bp.z)?seite:(_bp.z>0?'tail':(Math.random()<.5?seite:'engine'));
    if(s>=100)volltreffer(ac,seite,andere,by);
    else splitter(ac,nah,seite,andere,s,by);
    ableiten(ac);
  }
  /* schwere Rakete direkt am Ziel: meist sofort verloren, sonst schwer beschädigt */
  function volltreffer(ac,seite,andere,by){
    const toedlich=ac.isBomber?.65:.87;
    if(Math.random()<toedlich){
      const r=Math.random();
      if(r<.42)applyZoneDamage(ac,Math.random()<.7?seite:andere,1e4,by);
      else if(r<.67)applyZoneDamage(ac,'tail',1e4,by);
      else if(r<.79)applyZoneDamage(ac,'pilot',1e4,by);
      else if(r<.93){if(by)ac.lastBy=true;explodeAircraft(ac);}
      else{for(const m of motoren(ac))applyZoneDamage(ac,m,1e4,by);nimm(ac,seite,.6,by,.2);}
    }else{
      setzeAuf(ac,seite,rnd(.15,.35),by);
      setzeAuf(ac,'tail',rnd(.25,.5),by);
      for(const m of motoren(ac))setzeAuf(ac,m,rnd(.3,.6),by);
    }
  }
  /* leichtere Explosion: ein Bauteil stark, ein zweites leicht; vorgeschädigte Teile brechen */
  function splitter(ac,nah,seite,andere,s,by){
    const k=s/43;
    if(s>=35){
      /* Zelle schon schwer beschädigt: der nächste nahe Treffer reißt sie ab */
      let z=null,f=.6;
      for(const t of ['wingL','wingR','tail'])if(anteil(ac,t)<f){f=anteil(ac,t);z=t;}
      if(z&&Math.random()<.93){applyZoneDamage(ac,z,1e4,by);return;}
      if(Math.random()<(s-32)/120){
        const r=Math.random();
        if(r<.35)applyZoneDamage(ac,'pilot',1e4,by);
        else if(r<.75)applyZoneDamage(ac,Math.random()<.5?seite:'tail',1e4,by);
        else igniteTank(ac);
        if(weg(ac))return;
      }
    }
    const haupt=nah==='engine'?seite:nah;
    /* ein intaktes Teil bleibt nach einem Treffer noch dran */
    nimm(ac,haupt,k*rnd(.48,.62),by,anteil(ac,haupt)>.6?.14:undefined);
    if(weg(ac))return;
    const zweit=wahl([nah==='engine'?motoren(ac)[0]:andere,motoren(ac)[0],'tank',haupt==='tail'?seite:'tail']);
    nimm(ac,zweit,k*rnd(.18,.34),by,.1);
    if(weg(ac))return;
    if(Math.random()<s/220)nimm(ac,'pilot',k*.28,by,.2);
  }

  /* ---------- Splitter ohne bekannten Einschlag (Flak-Treffer ohne Zonentreffer) ---------- */
  function streu(ac,x,by){
    const r=Math.random();
    const z=r<.22?'wingL':r<.44?'wingR':r<.62?'tail':r<.8?wahl(motoren(ac)):r<.94?'tank':'pilot';
    if(ac.zhp[z]!==undefined)applyZoneDamage(ac,z,x*K[kat(ac)].flak,by);
  }
  /* ---------- Harte Landung, Bauchlandung, Schleifen, Fahrwerk, Zusammenstoß ---------- */
  function landung(ac,x){
    const verdict=(game.lastLanding||{}).verdict;
    if(x<=2){                                         // Rumpf schleift
      nimm(ac,motoren(ac)[0],.012,false,.15);nimm(ac,'wingL',.008,false,.3);nimm(ac,'wingR',.008,false,.3);
    }else if(verdict==='belly'){                      // Luftschraube/Einlauf, Flächen, Heck
      for(const m of motoren(ac))nimm(ac,m,rnd(.3,.45),false,.05);
      nimm(ac,'wingL',rnd(.06,.16),false);nimm(ac,'wingR',rnd(.06,.16),false);nimm(ac,'tail',rnd(.03,.1),false);
    }else{                                            // harte Landung: Fahrwerk, Flächen, Heck
      const h=x/100;
      nimm(ac,'wingL',h*rnd(.35,.6),false);if(!weg(ac))nimm(ac,'wingR',h*rnd(.35,.6),false);
      if(!weg(ac))nimm(ac,'tail',h*rnd(.2,.45),false);
      if(!weg(ac))for(const m of motoren(ac))nimm(ac,m,h*.2,false,.1);
      if((game.lastLanding||{}).sink>5.5&&ac.isPlayer){ac.sdFahrwerk=true;showZ('Fahrwerk beschädigt',true);}
    }
  }
  function stoss(ac,x,by){
    const t=x/ac.maxHp;
    if(!ac.sdStoss)ac.sdStoss=Math.random()<.5?'wingL':'wingR';
    nimm(ac,ac.sdStoss,t*1.15,by);
    if(!weg(ac))nimm(ac,wahl(motoren(ac)),t*.55,by);
    if(!weg(ac))nimm(ac,'tail',t*.45,by);
  }

  /* ---------- Motorausfall: Gegner und Bomber gleiten hinunter ---------- */
  function motorAus(ac){
    if(ac.isPlayer||ac.sdDoom||weg(ac))return;
    if(!motoren(ac).every(m=>ac.zhp[m]<=0))return;
    ac.sdDoom=.001;ac.departure=null;
    if(ac.isBomber){ac.state='glide';ac.bombsLeft=0;}
    if(ac.lastBy)showZ(ac.isBomber?'Beide Motoren aus – er stürzt ab':'Motor aus – er stürzt ab',false);
  }
  function aufgeben(ac,by){zoneKill(ac,ac.isBomber?'':'Abschuss!','',by,ac.isBomber);}

  const _sd=V3(0,0,0),_sc={pitch:0,roll:0,yaw:0};
  function gleiten(b,dt){
    const ac=b.ac;
    ac.axes();ac.sdDoom+=dt;ac.departure=null;b.ai.burst=0;
    _sd.set(ac.fwd.x,0,ac.fwd.z);if(_sd.lengthSq()<.01)_sd.set(0,0,1);
    _sd.normalize();_sd.y=-.35-Math.min(.4,ac.sdDoom*.03);_sd.normalize();
    aimControl(ac,_sd,_sc);
    ac.inp.pitch=_sc.pitch*.8;ac.inp.roll=_sc.roll*.7;ac.inp.yaw=_sc.yaw*.6;ac.throttle=0;
    if(ac.flashOff>0){ac.flashOff-=dt;if(ac.flashOff<=0)ac.P.flashes.forEach(f=>f.visible=false);}
    if(ac.sdDoom>GLEIT_BOT){ac.spinDir=Math.random()<.5?-1:1;aufgeben(ac,ac.lastBy);}
  }

  /* ---------- Anzeige ---------- */
  function problem(pl){
    const list=[];let crit=false;
    if(pl.fire>0){list.push('Feuer');crit=true;}
    if(pl.eh<=0||pl.engD<=0){list.push('Motorausfall');crit=true;}
    else if(pl.eh<1||pl.engD<.99)list.push('Motorschaden');
    else if(pl.temp>.85)list.push('Motor zu heiß');
    let k=null,f=.6;
    for(const z of ['wingL','wingR','tail','tank','pilot'])if(anteil(pl,z)<f){f=anteil(pl,z);k=z;}
    if(k){list.push(k==='pilot'?'Pilot verwundet':ZN[k]+' beschädigt');if(f<.25)crit=true;}
    if(pl.gearBroken)list.push('Fahrwerk defekt');else if(pl.sdFahrwerk)list.push('Fahrwerk beschädigt');
    if(pl.ammo){const A=pl.ammo,C=pl.ammoCfg;const left=isJet(pl.type)?(C.cn?A.cn/C.cn:1):Math.max(C.mg?A.mg/C.mg:0,C.cn?A.cn/C.cn:0);if(left<.15)list.push('Munition knapp');}
    return {text:list.length?'⚠ '+list[0]+(list.length>1?' +'+(list.length-1):''):'',crit};
  }
  function anzeige(){
    const pl=game.player,e=$('vDmg');if(!pl||!pl.zhp||!e)return;
    const {k,f}=schwach(pl),heil=!k||f>.995;
    /* kleiner Bildschirm: Kurzname, damit die Zeile nicht umbricht und nichts verdeckt */
    const name=heil?'':(document.body.classList.contains('sm')&&KURZ[k])||ZN[k];
    const t=heil?'keiner':name+(f<=0?(pl.lost[k]?' ab':' aus'):' '+Math.max(1,Math.floor(f*100))+' %');
    if(e.textContent!==t)e.textContent=t;
    const farbe=f>.5?'':(f>.25?'#e8b934':'#e2513b');
    e.style.color=farbe;
    const bar=$('hpBar');bar.style.width=(f*100)+'%';bar.style.background=farbe;
  }
  /* Feld "Rumpf" im Cockpit-Streifen wird zu "Schaden", der Rumpf im Schadensmodell bleibt neutral */
  function seite(){
    const wrap=$('hpWrap');
    if(wrap){
      const box=wrap.parentNode,l=box.querySelector('small'),b=box.querySelector('b');
      l.textContent='Schaden';b.id='vDmg';b.style.height='';b.textContent='keiner';
    }
    const list=$('parts');
    if(list&&window.MutationObserver)new MutationObserver(()=>{
      for(const b of list.querySelectorAll('button'))if(b.textContent.startsWith('Rumpf'))b.remove();
    }).observe(list,{childList:true});
  }

  function init(){
    if(bereit)return;bereit=true;

    /* Aussortierte Flugzeuge geben ihren Grafikspeicher frei (sonst wächst er mit jedem Neustart) */
    const _ensure=ensureWorld;
    ensureWorld=function(){
      const r=_ensure.apply(this,arguments),S=world&&world.scene;
      if(S&&!S.sdFrei){
        S.sdFrei=true;const weg=S.remove;
        S.remove=function(...objs){
          weg.apply(this,objs);
          const alt=objs.filter(o=>o&&o.isGroup&&o.children.length>4);
          if(alt.length)setTimeout(()=>{for(const o of alt)if(!o.parent)o.traverse(c=>{if(c.geometry)c.geometry.dispose();});},400);
          return this;
        };
      }
      return r;
    };

    const _parked=rebuildParked;
    rebuildParked=function(type){
      const alt=airfield.parked;_parked(type);
      if(alt&&alt!==airfield.parked)alt.traverse(c=>{if(c.geometry)c.geometry.dispose();});
    };

    const _initZones=initZones;
    initZones=function(ac){
      _initZones(ac);
      if(!Object.getOwnPropertyDescriptor(ac,'hp').get){
        let wert=ac.hp;
        Object.defineProperty(ac,'hp',{configurable:true,enumerable:true,
          get(){if(ac.sdRumpf){ac.sdRumpf=false;return ac.maxHp;}return wert;},
          set(v){wert=v;}});
      }
      /* Das Schadensmodell fragt lost.body direkt vor hp ab: so bleibt "Rumpf" dort immer heil */
      Object.defineProperty(ac.lost,'body',{get(){ac.sdRumpf=true;return false;}});
      ac.hp=ac.maxHp;ac.sdDoom=0;ac.sdZ=false;ac.sdStoss=null;ac.sdFahrwerk=false;
    };

    const _recalc=zoneRecalc;
    zoneRecalc=function(ac){_recalc(ac);ableiten(ac);};

    const _zoneHit=zoneHit;
    zoneHit=function(ac,pt,bl,byPlayer){
      ac.sdZ=true;
      if(ac.pilotDead||ac.dying)return;
      imTreffer=true;
      try{_zoneHit(ac,pt,bl,byPlayer);}finally{imTreffer=false;}
    };

    const _apply=applyZoneDamage;
    applyZoneDamage=function(ac,zone,dmg,byP,wp){
      if(!ac.zhp||ac.down||ac.pilotDead)return;
      if(imTreffer){imTreffer=false;const k=K[kat(ac)][wp];if(k)dmg*=zone==='pilot'?Math.min(k,1.4):k;}     // Abstimmung nur für echte Treffer; Pilot nicht zu früh
      _apply(ac,zone,dmg,byP,wp);
      motorAus(ac);
    };

    damage=function(ac,dmg,byPlayer){
      const getroffen=ac.sdZ;ac.sdZ=false;
      if(weg(ac)||(ursache&&ursache.k==='brand'&&dmg<9999))return;
      if(byPlayer)ac.lastBy=true;
      if(ac.isPlayer){game.camShake=Math.min(1,game.camShake+.4);audio.thud();}
      if(dmg>=9999){zerstoert(ac,byPlayer);return;}
      if(getroffen)return;                              // Geschoss: die Zone ist schon beschädigt
      const u=ursache?ursache.k:'';
      if(u==='rakete'||u==='bombe')blast(ac,ursache.pt,dmg,byPlayer,u);
      else if(u==='boden')landung(ac,dmg);
      else if(u==='fahrwerk'){nimm(ac,Math.random()<.5?'wingL':'wingR',.015,false,.4);}
      else if(u==='stoss')stoss(ac,dmg,byPlayer);
      else if(dmg>=35)blast(ac,null,dmg,byPlayer,'');
      else streu(ac,dmg,byPlayer);
      ableiten(ac);
    };

    /* Ursache merken, solange die jeweilige Funktion läuft */
    const mit=(u,fn)=>{const alt=ursache;ursache=u;try{return fn();}finally{ursache=alt;}};
    const _round=stepRound;
    stepRound=function(r,dt){return mit({k:'rakete',pt:r.node.position},()=>_round(r,dt));};
    const _bomb=bombBlast;
    bombBlast=function(p,own,rack){return mit({k:'bombe',pt:p},()=>_bomb(p,own,rack));};
    const _ground=groundStep;
    groundStep=function(pl,h){
      mit({k:'boden'},()=>_ground(pl,h));
      /* beschädigtes Fahrwerk bricht erst nach dem nächsten Abheben weg (am Boden würde es durchsacken) */
      if(pl.sdFahrwerk&&!pl.onGround&&!pl.down&&pl.agl>4){pl.sdFahrwerk=false;pl.gearBroken=true;pl.gear=false;pl.gearPos=0;showMsg('Fahrwerk defekt',false,2.2);}
    };
    const _gear=updateGear;
    updateGear=function(pl,dt){return mit({k:'fahrwerk'},()=>_gear(pl,dt));};
    const _sim=simulate;
    simulate=function(dt){return mit({k:'stoss'},()=>_sim(dt));};

    /* Brand: der Tank leert sich; verloren ist das Flugzeug durch die Explosion, nicht durch ac.hp */
    const _upd=updateDamage;
    updateDamage=function(ac,dt){
      const brennt=ac.fire>0&&!ac.down;
      if(brennt&&!weg(ac))ac.hp=ac.maxHp;
      mit({k:'brand'},()=>_upd(ac,dt));
      if(!ac.zhp||ac.down)return;
      if(brennt){
        if(ac.fire>0)ac.zhp.tank=Math.min(ac.zhp.tank,ac.zmax.tank*Math.max(0,1-ac.fire/ac.fireMax));
        ableiten(ac);
      }
      /* Flugzeuge anderer Module (Angreifer im Flak-Modus): ohne Motor nach einer Weile verloren */
      if(ac.sdDoom&&!ac.isBomber&&!weg(ac)&&!game.bots.some(b=>b.ac===ac)){
        ac.sdDoom+=dt;if(ac.sdDoom>GLEIT_BOT)aufgeben(ac,false);
      }
    };

    /* Aufschlag: hatte der Spieler getroffen, zählt der Abschuss (genau einmal) */
    const _crash=crashAircraft;
    crashAircraft=function(ac){
      if(!ac.isPlayer&&!weg(ac)&&ac.lastBy&&game.bots.some(b=>b.ac===ac)){game.kills++;showMsg('Abschuss!',true,1.8);audio.killTone();}
      _crash(ac);
    };

    const _bot=updateBot;
    updateBot=function(b,dt){
      if(b.ac.sdDoom&&!weg(b.ac)){gleiten(b,dt);return;}
      _bot(b,dt);
    };
    const _alive=botAlive;
    botAlive=function(b){return _alive(b)&&!b.ac.sdDoom;};

    const _bombers=updateBombers;
    updateBombers=function(dt){
      for(const b of game.bombers){
        if(!b.sdDoom||b.dying||b.down)continue;
        b.sdDoom+=dt;b.alt-=dt*6;b.departure=null;
        if(b.sdDoom>GLEIT_BOMBER){b.spinDir=Math.random()<.5?-1:1;aufgeben(b,b.lastBy);}
      }
      _bombers(dt);
    };

    hudProblem=problem;
    const _hud=updateHud;
    updateHud=function(){_hud();anzeige();};
    seite();
  }
  return {init,blast,schwach,K};
})();
