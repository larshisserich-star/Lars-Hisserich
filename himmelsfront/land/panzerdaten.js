/* Himmelsfront Land – Panzerdaten (reine Daten, kein THREE, läuft auch in Node)
   Koordinaten: vorne = -Z, rechts = +X, oben = +Y. Werte sind Spielschätzungen nach öffentlichen Quellen.
   Zusatzfelder über den Vertrag hinaus (nur für das Modell): TANKS[t].geo, plate.d (Modultiefe), plate.keil, plate.teil */
const TANKS=(function(){
  const t=(o)=>{o.round=Object.assign({typ:'apfsds'},o.round);   // typ: 'apfsds'|'apcbc'
    return Object.assign({gunRate:24,elevMin:-9,elevMax:20,auto:false,side:'west',reticle:'nato',epoche:'modern',stab:true,laser:true},o);};
  const ww2={epoche:'ww2',stab:false,laser:false,reticle:'tzf',auto:false,elevMin:-8,elevMax:15};
  return {
    leo2a6:t({maker:'Krauss-Maffei Wegmann',name:'Leopard 2A6',summary:'L/55-Kanone · Pfeilkeile · 4 Mann',
      mass:62.3,power:1500,vmax:68,vrev:31,turretRate:40,gunRate:28,reload:6,rounds:42,
      round:{name:'DM53',v0:1750,pen0:700,loss:38},zoom:[4,12],
      turretPos:[0,1.7,.25],gunPos:[0,.48,-.95],muzzle:[0,0,-6.4],sightPos:[.6,1.02,-.5],
      dims:{len:7.7,width:3.76,height:2.6,gauge:2.79,trackLen:4.95},
      geo:{zf:-3.85,zr:3.85,fy:.48,ys:1.12,ry:1.7,zg:-1.5,zl:-3.25,W:1.84,wl:1.08,sk:.56,
        out:[[1.45,-1.05],[1.66,-.45],[1.66,1.0],[1.4,2.15]],ins:[.1,.08,.07,.1,.08],h:.9,ring:1.1,
        wheels:7,wr:.35,sprR:.34,front:false,tw:.63}}),
    leo2a8:t({maker:'KNDS Deutschland',name:'Leopard 2A8',summary:'DM73 · Trophy-Abwehr · Zusatzmodule',
      mass:69,power:1500,vmax:65,vrev:31,turretRate:40,gunRate:28,reload:6,rounds:42,
      round:{name:'DM73',v0:1780,pen0:750,loss:36},zoom:[4,16],
      turretPos:[0,1.7,.25],gunPos:[0,.48,-.95],muzzle:[0,0,-6.4],sightPos:[.6,1.05,-.5],
      dims:{len:7.7,width:3.9,height:2.65,gauge:2.79,trackLen:4.95},
      geo:{zf:-3.85,zr:3.85,fy:.48,ys:1.12,ry:1.7,zg:-1.5,zl:-3.25,W:1.84,wl:1.08,sk:.54,
        out:[[1.45,-1.05],[1.68,-.45],[1.68,1.0],[1.42,2.15]],ins:[.1,.08,.07,.1,.08],h:.92,ring:1.1,
        wheels:7,wr:.35,sprR:.34,front:false,tw:.63}}),
    merkava4:t({maker:'MANTAK',name:'Merkava Mk 4',summary:'Frontmotor · Turm weit hinten · 4 Mann',
      mass:65,power:1500,vmax:64,vrev:30,turretRate:36,gunRate:24,elevMin:-7,reload:7,rounds:46,
      round:{name:'M338',v0:1680,pen0:650,loss:40},zoom:[4,12],
      turretPos:[0,1.68,.85],gunPos:[0,.42,-1.3],muzzle:[0,0,-5.3],sightPos:[.7,1.05,-.4],
      dims:{len:7.6,width:3.72,height:2.66,gauge:2.8,trackLen:4.6},
      geo:{zf:-3.8,zr:3.8,fy:.5,ys:1.18,ry:1.68,zg:-.9,zl:-2.9,W:1.82,wl:1.08,sk:.6,
        out:[[.3,-2.35],[1.18,-1.2],[1.78,.1],[1.65,1.45],[1.3,2.05]],ins:[.95,.55,.42,.26,.2,.12],h:.9,ring:1.1,
        wheels:6,wr:.39,sprR:.34,front:true,tw:.64}}),
    t14:t({maker:'Uralwagonsawod',name:'T-14 Armata',summary:'Unbemannter Turm · Besatzungskapsel · 3 Mann',side:'ost',reticle:'ru',
      mass:55,power:1500,vmax:80,vrev:35,turretRate:40,gunRate:25,elevMin:-6,auto:true,reload:6,rounds:45,
      round:{name:'Vakuum-1',v0:1750,pen0:760,loss:37},zoom:[4,12],
      turretPos:[0,1.75,.5],gunPos:[0,.45,-1.15],muzzle:[0,0,-6.0],sightPos:[.35,1.25,-.1],
      dims:{len:8.7,width:3.9,height:2.75,gauge:2.8,trackLen:5.6},
      geo:{zf:-4.35,zr:4.35,fy:.45,ys:1.1,ry:1.75,zg:-2.7,zl:-3.65,W:1.9,wl:1.08,sk:.5,
        out:[[.42,-1.45],[1.0,-.85],[1.27,.1],[1.27,1.5],[.85,2.05]],ins:[.45,.28,.22,.16,.3,.2],h:1.0,ring:1.05,
        wheels:7,wr:.35,sprR:.34,front:false,tw:.62}}),
    t90m:t({maker:'Uralwagonsawod',name:'T-90M',summary:'Relikt-Reaktivpanzerung · Ladeautomat · 3 Mann',side:'ost',reticle:'ru',
      mass:48,power:1130,vmax:60,vrev:12,turretRate:36,gunRate:22,elevMin:-6,elevMax:15,auto:true,reload:6.5,rounds:43,
      round:{name:'3BM60 Swinez-2',v0:1660,pen0:620,loss:42},zoom:[4,12],
      turretPos:[0,1.48,.15],gunPos:[0,.39,-1.0],muzzle:[0,0,-5.3],sightPos:[.5,.95,-.45],
      dims:{len:6.9,width:3.78,height:2.27,gauge:2.79,trackLen:4.3},
      geo:{zf:-3.45,zr:3.45,fy:.45,ys:1.04,ry:1.48,zg:-2.25,zl:-2.9,W:1.84,wl:1.05,sk:.54,
        out:[[.45,-1.2],[1.1,-.95],[1.55,-.35],[1.55,.35],[1.15,1.05],[1.15,1.9]],ins:[.35,.3,.3,.28,.25,.08,.08],h:.79,ring:1.02,
        wheels:6,wr:.36,sprR:.3,front:false,tw:.58}}),
    abrams:t({maker:'General Dynamics Land Systems',name:'M1A2 Abrams (SEPv3)',summary:'Gasturbine · schweres Turmfront · 4 Mann',
      mass:66.8,power:1500,vmax:67,vrev:32,turretRate:42,gunRate:28,reload:6,rounds:42,
      round:{name:'M829A4',v0:1650,pen0:770,loss:35},zoom:[3,13],
      turretPos:[0,1.63,.1],gunPos:[0,.4,-1.2],muzzle:[0,0,-5.1],sightPos:[.65,1.0,-.6],
      dims:{len:7.92,width:3.66,height:2.45,gauge:2.79,trackLen:4.8},
      geo:{zf:-3.96,zr:3.96,fy:.46,ys:1.15,ry:1.63,zg:-.9,zl:-3.3,W:1.8,wl:1.06,sk:.55,
        out:[[.42,-1.4],[.48,-1.9],[1.74,-1.15],[1.78,.7],[1.6,2.25]],ins:[.22,.06,.42,.1,.08,.1],h:.82,ring:1.08,
        wheels:7,wr:.33,sprR:.33,front:false,tw:.63}}),
    tiger1:t(Object.assign({},ww2,{maker:'Henschel',name:'Tiger I',summary:'8,8 cm KwK 36 L/56 · Schachtellaufwerk · 5 Mann',
      mass:57,power:700,vmax:45,vrev:11,turretRate:6,gunRate:5,reload:8,rounds:92,
      round:{typ:'apcbc',name:'PzGr 39',v0:773,pen0:165,loss:27},zoom:[2.5,5],
      turretPos:[0,1.82,0],gunPos:[0,.42,-.95],muzzle:[0,0,-4.35],sightPos:[-.4,.45,-1.0],
      dims:{len:6.3,width:3.56,height:3.0,gauge:2.82,trackLen:3.6},
      geo:{zf:-3.15,zr:3.15,fy:.47,ys:1.12,ry:1.82,zg:-2.15,zl:-2.95,W:1.75,wl:.98,sk:.6,
        out:[[1.05,-1.05],[1.2,-.45],[1.23,.3],[1.07,.9],[.62,1.32]],ins:[.05,.012,.012,.012,.012,.012],h:.82,ring:1.0,
        wheels:8,wr:.4,sprR:.36,front:true,tw:.72}})),
    tiger2:t(Object.assign({},ww2,{maker:'Henschel',name:'Tiger II',summary:'8,8 cm KwK 43 L/71 · schräge Panzerung · 5 Mann',
      mass:69.8,power:700,vmax:41.5,vrev:11,turretRate:14,gunRate:8,reload:9.5,rounds:84,
      round:{typ:'apcbc',name:'PzGr 39/43',v0:1000,pen0:238,loss:43},zoom:[3,6],
      turretPos:[0,1.85,.1],gunPos:[0,.43,-1.15],muzzle:[0,0,-5.55],sightPos:[-.3,.48,-1.2],
      dims:{len:7.4,width:3.75,height:3.09,gauge:2.79,trackLen:4.1},
      geo:{zf:-3.7,zr:3.7,fy:.48,ys:1.15,ry:1.85,zg:-2.866,zl:-2.90,W:1.82,wl:.98,sk:.6,
        out:[[.66,-1.3],[1.3,.3],[1.1,2.15]],ins:[.15,.33,.3,.3],h:.88,ring:1.02,
        wheels:9,wr:.4,sprR:.37,front:true,tw:.8}})),
    m84as1:t({maker:'Yugoimport · TRZ Čačak',name:'M-84AS1',summary:'Serbischer Kampfpanzer · Reaktivpanzerung · Ladeautomat · 3 Mann',side:'ost',reticle:'ru',
      mass:45,power:1000,vmax:65,vrev:12,turretRate:36,gunRate:22,elevMin:-6,elevMax:14,auto:true,reload:7,rounds:42,
      round:{name:'M88',v0:1700,pen0:520,loss:40},zoom:[4,12],
      turretPos:[0,1.46,.1],gunPos:[0,.38,-1.0],muzzle:[0,0,-5.25],sightPos:[-.5,.92,-.45],
      dims:{len:6.95,width:3.6,height:2.22,gauge:2.79,trackLen:4.3},
      geo:{zf:-3.47,zr:3.47,fy:.45,ys:1.03,ry:1.46,zg:-2.32,zl:-2.92,W:1.8,wl:1.05,sk:.55,
        out:[[.42,-1.27],[.86,-1.14],[1.25,-.76],[1.45,-.18],[1.42,.45],[1.12,1.02],[.68,1.34]],ins:[.36,.34,.32,.3,.26,.22,.2,.18],h:.74,ring:1.0,
        wheels:6,wr:.37,sprR:.3,front:false,tw:.58}}),
    /* ---------- Flakpanzer: klasse 'flak', zwei Waffen außen am Turm, muzzles im Rohrrahmen ---------- */
    gepard:t({maker:'Krauss-Maffei',name:'Gepard 1A2',summary:'2 × 35 mm Oerlikon · 4 × Stinger · Radar · 3 Mann',klasse:'flak',
      mass:47.5,power:830,vmax:65,vrev:24,turretRate:90,gunRate:60,elevMin:-8,elevMax:85,auto:true,reload:4,rounds:640,
      round:{name:'APDS (FAPDS)',v0:1385,pen0:90,loss:18},zoom:[1.5,6],
      flak:{kal:35,rate:1100,v0:1175,reach:4000,ammo:640,burst:24,sam:{name:'FIM-92 Stinger',n:4,reach:4800,speed:750,typ:'ir'}},
      turretPos:[0,1.55,.15],gunPos:[0,.62,-.1],muzzle:[0,0,-3.75],muzzles:[[-1.45,0,-3.75],[1.45,0,-3.75]],sightPos:[.62,1.22,-.55],
      dims:{len:7.0,width:3.3,height:3.01,gauge:2.7,trackLen:4.4},
      geo:{zf:-3.5,zr:3.5,fy:.45,ys:1.05,ry:1.55,zg:-2.35,zl:-2.95,W:1.65,wl:.98,sk:.66,
        out:[[.72,-1.3],[1.17,-.7],[1.17,1.05],[.95,1.6]],ins:[.3,.08,.07,.1,.14],h:1.05,ring:1.0,
        wheels:7,wr:.35,sprR:.33,front:false,tw:.55}}),
    tunguska:t({maker:'Uljanowsk / KBP Tula',name:'2S6M1 Tunguska',summary:'2 × 30 mm Doppelrohr · 8 × 9M311 · 4 Mann',side:'ost',reticle:'ru',klasse:'flak',
      mass:34,power:780,vmax:65,vrev:30,turretRate:90,gunRate:60,elevMin:-8,elevMax:85,auto:true,reload:4,rounds:1904,
      round:{name:'30 mm BT',v0:960,pen0:45,loss:25},zoom:[1.5,6],
      flak:{kal:30,rate:4500,v0:960,reach:4000,ammo:1904,burst:80,sam:{name:'9M311',n:8,reach:8000,speed:900,typ:'funk'}},
      turretPos:[0,1.55,.1],gunPos:[0,.55,-.15],muzzle:[0,0,-2.95],
      muzzles:[[-1.55,0,-2.95],[-1.39,0,-2.95],[1.39,0,-2.95],[1.55,0,-2.95]],sightPos:[-.5,1.25,-.7],
      dims:{len:7.9,width:3.24,height:3.36,gauge:2.66,trackLen:4.4},
      geo:{zf:-3.85,zr:3.85,fy:.46,ys:1.02,ry:1.55,zg:-2.55,zl:-3.3,W:1.62,wl:1.1,sk:.7,
        out:[[.86,-1.35],[1.14,-.85],[1.14,1.25],[.96,1.6]],ins:[.22,.05,.04,.08,.1],h:1.08,ring:1.05,
        wheels:6,wr:.33,sprR:.28,front:false,tw:.42}})
  };
})();

/* Tarnungen: der erste Eintrag ist die Vorgabe. pat = Mustergenerator in modelle.js, colors[0] = Grundfarbe,
   solid = Farbe für Radnaben und Ausrüstung (sonst colors[0]) */
const CAMOS=(function(){
  const c=(id,name,pat,colors,o)=>Object.assign({id,name,pat,colors},o||{});
  return{
    leo2a6:[
      c('nato','NATO 3-Farben','fleck',['#525c3c','#5b4330','#1e221d']),
      c('winter','Winter abgewaschen','winter',['#dfe2dd','#525c3c','#4a3a2c'],{solid:'#c9ccc4'}),
      c('wueste','Wüste gesprenkelt','mottle',['#bda67a','#9d8156','#d2c197']),
      c('splitter','Splitter (nordisch)','splinter',['#6f7d4a','#2f4230','#171a18']),
      c('digital','Digital Wald','digital',['#5d6844','#39452d','#8a7a52','#1f231c'])],
    leo2a8:[
      c('nato','NATO 3-Farben matt','fleck',['#465039','#4a382a','#191c1a'],{big:1.25}),
      c('splitter','Splitter Wald','splinter',['#59663f','#374227','#6e5c3e','#1a1d19'],{big:1.2}),
      c('digital','Digital Stadt','digital',['#7d827f','#545a5a','#a9aca6','#2b2f31']),
      c('winterstreifen','Winterstreifen','stripes',['#d9dcd6','#465039','#a9ada4'],{solid:'#b9bdb3'}),
      c('wueste','Wüste kantig','splinter',['#c0a97c','#99794f','#d8c8a2'],{big:1.35})],
    merkava4:[
      c('sinai','Sinai-Grau','plain',['#85826f','#767362','#93907d']),
      c('sand','Sand gesprenkelt','mottle',['#bfa87a','#a48a5e','#d0bd92']),
      c('oliv','Oliv','plain',['#636444','#57583b','#6f7050']),
      c('stadt','Stadt-Streifen','stripes',['#8b8d8a','#4d5254','#bcbcb4']),
      c('digital','Digital Wüste','digital',['#b29c72','#8c7856','#cdbb93','#6b6a58'])],
    t14:[
      c('oliv','Oliv glatt','plain',['#48573a','#3f4d33','#526243']),
      c('parade','Parade','parade',['#2f4a2c','#e8e6da','#1b2b1a']),
      c('dreifarb','Dreifarb kantig','splinter',['#566238','#a28d60','#232722'],{big:1.3}),
      c('winter','Winter','winter',['#e3e6e3','#48573a','#2e352b'],{solid:'#cdd1cb'}),
      c('digital','Digital','digital',['#66714a','#3b4a34','#97906a','#22261f'])],
    t90m:[
      c('gruen','Russisch-Grün','mottle',['#4a5934','#3c4a2b','#59683f']),
      c('dreifarb','Grün/Sand/Schwarz','fleck',['#515e37','#a9945f','#1f211c'],{big:1.15}),
      c('digital','Digital','digital',['#7a7f55','#47532f','#a99a6c','#24271e']),
      c('wueste','Wüste Tarnnetz','net',['#b89d6c','#80673f','#d3be8d','#6b6442']),
      c('winter','Winter','winter',['#dde1de','#4a5934','#2b3025'],{solid:'#c5cac2'})],
    abrams:[
      c('sand','Wüstensand','plain',['#b99f70','#ac9265','#c6ae81']),
      c('nato','NATO 3-Farben','fleck',['#4f5a3a','#584030','#1d201c'],{big:1.1}),
      c('winter','Winter','winter',['#e0e3df','#b99f70','#6b5c42'],{solid:'#d0d1c8'}),
      c('oliv','Oliv','plain',['#555a38','#494e30','#616642']),
      c('masster','MASSTER','masster',['#8a7b50','#3f4b30','#c4ab77','#1f201c']),
      c('digital','Digital Wüste','digital',['#bda67c','#9b8460','#d5c39b','#776a52'])],
    tiger1:[
      c('dunkelgelb','Dunkelgelb','plain',['#a8915c','#9a8351','#b39d69']),
      c('panzergrau','Panzergrau','plain',['#4b5258','#434a50','#555c62']),
      c('dreifarb','Dreifarb Streifen','stripes',['#a8915c','#60412f','#4d5a35']),
      c('hinterhalt','Hinterhalt','ambush',['#a8915c','#633f2e','#47562f']),
      c('winter','Winter','winter',['#dee0da','#a8915c','#5d4a35'],{solid:'#c9cac2'})],
    tiger2:[
      c('hinterhalt','Hinterhalt','ambush',['#a48c58','#3f5030','#6a3f2c'],{big:1.2}),
      c('dunkelgelb','Dunkelgelb','mottle',['#a58e5a','#8c7546','#b8a26e']),
      c('dreifarb','Dreifarb Streifen','stripes',['#a48c58','#435030','#65402c']),
      c('panzergrau','Panzergrau','plain',['#484f56','#3f464c','#535a61']),
      c('winter','Winter','winter',['#dcded9','#8d7c52','#46523a'],{solid:'#c6c8c0'})],
    m84as1:[
      c('digital','Serbisch-Digital','digital',['#6d7449','#43522f','#8f8259','#2a2a1f']),
      c('oliv','Oliv','plain',['#535c34','#48512d','#5e673d']),
      c('dreifarb','Dreifarb','fleck',['#5d6a3c','#6d5236','#23241d'],{big:.85}),
      c('winter','Winter','winter',['#dfe2de','#535c34','#3a382a'],{solid:'#c7cac2'}),
      c('wueste','Wüste','mottle',['#b7a074','#8f774f','#cbb88c'])],
    gepard:[
      c('gelboliv','Gelboliv','plain',['#4e5236','#454930','#575b3d']),
      c('nato','NATO 3-Farben','fleck',['#46543a','#57402f','#1e211d']),
      c('winter','Winter','winter',['#dfe2de','#4e5236','#3a382a'],{solid:'#c7cac2'}),
      c('wueste','Wüstensand','plain',['#b49c6e','#a89062','#c0a97c']),
      c('manoever','Manöver Oliv-Sand','stripes',['#515638','#9b8a60','#2c2d22'])],
    tunguska:[
      c('gruen','Russischgrün','plain',['#46543a','#3d4a33','#4f5d41']),
      c('sommer','Sommer 3-Farben','fleck',['#4b5c38','#8a7a52','#232620'],{big:1.1}),
      c('digital','Digital','digital',['#5d6842','#3d4b2f','#8c8560','#25271e']),
      c('winter','Winter','winter',['#e1e3df','#46543a','#33392b'],{solid:'#c9ccc4'}),
      c('wueste','Wüste','mottle',['#b7a074','#8f774f','#cbb88c'])]
  };
})();

const ARMOR=(function(){
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
    mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
    cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
    nrm=a=>mul(a,1/Math.hypot(a[0],a[1],a[2])),mix=(a,b,t)=>add(a,mul(sub(b,a),t));
  const normal=q=>nrm(cross(sub(q[2],q[0]),sub(q[3],q[1])));
  /* Außenumriss des Turms: rechte Hälfte von vorn nach hinten, gespiegelt */
  function rings(g){
    const P=g.out,n=P.length,full=[...P,...P.slice().reverse().map(p=>[-p[0],p[1]])];
    const m=full.length;
    const insets=[];for(let i=0;i<n-1;i++)insets[i]=g.ins[i+1];
    insets[n-1]=g.ins[n];for(let i=0;i<n-1;i++)insets[m-2-i]=g.ins[i+1];
    insets[m-1]=g.ins[0];
    /* Umlauf vorne rechts -> hinten -> links: Innennormale = Kante um +90° */
    const lines=full.map((a,i)=>{const b=full[(i+1)%m],dx=b[0]-a[0],dz=b[1]-a[1],l=Math.hypot(dx,dz),nx=-dz/l,nz=dx/l;
      return{nx,nz,c:nx*a[0]+nz*a[1]+insets[i]};});
    const top=full.map((p,i)=>{const a=lines[(i+m-1)%m],b=lines[i],d=a.nx*b.nz-a.nz*b.nx;
      if(Math.abs(d)<1e-6)return[p[0]+b.nx*insets[i],p[1]+b.nz*insets[i]];
      return[(a.c*b.nz-a.nz*b.c)/d,(a.nx*b.c-a.c*b.nx)/d];});
    return{bot:full,top};
  }
  function build(type,cfg){
    const T=TANKS[type],g=T.geo,plates=[],modules=[],count={};
    function plate(id,name,frame,q,hint,ke,o){
      if(dot(normal(q),hint)<0)q=[q[1],q[0],q[3],q[2]];
      const p=Object.assign({id,name,frame,q:q.map(v=>v.map(x=>Math.round(x*10000)/10000)),kind:'basis',ke},o||{});
      plates.push(p);return p;
    }
    /* Ausschnitt einer Platte (u,v in 0..1), um off entlang der Normalen abgehoben */
    function over(base,id,name,u0,u1,v0,v1,off,o){
      const q=base.q,n=normal(q),at=(u,v)=>add(mix(mix(q[0],q[1],u),mix(q[3],q[2],u),v),mul(n,off));
      return plate(id,name,base.frame,[at(u0,v0),at(u1,v0),at(u1,v1),at(u0,v1)],n,o.ke||0,Object.assign({d:off,teil:base.id},o));
    }
    /* ---------- Wanne ---------- */
    const {zf,zr,fy,ys,ry,zg,zl,W,wl,sk}=g,k=cfg.ke,zm=(zg+zr)*.5,Ws=W+.025;
    const rz=zr-.12; // Heck leicht geneigt
    if(cfg.wanne)cfg.wanne({plate,g,k,zm,rz});else{
    const ug=plate('h_glacis','Obere Frontplatte','hull',[[-W,ys,zf],[W,ys,zf],[W,ry,zg],[-W,ry,zg]],[0,1,-.3],k.ug);
    const lg=plate('h_unter','Unterwanne vorn','hull',[[-wl,fy,zl],[wl,fy,zl],[wl,ys,zf],[-wl,ys,zf]],[0,-.5,-1],k.lg);
    plate('h_dach','Wannendach','hull',[[-W,ry,zg],[W,ry,zg],[W,ry,zm],[-W,ry,zm]],[0,1,0],k.hroof);
    plate('h_deck',g.front?'Heckdeck':'Motordeck','hull',[[-W,ry,zm],[W,ry,zm],[W,ry,zr],[-W,ry,zr]],[0,1,0],k.deck);
    plate('h_heck','Wannenheck oben','hull',[[-W,ys,rz],[W,ys,rz],[W,ry,zr],[-W,ry,zr]],[0,0,1],k.rear);
    plate('h_heck_u','Wannenheck unten','hull',[[-wl,fy,rz-.15],[wl,fy,rz-.15],[wl,ys,rz],[-wl,ys,rz]],[0,0,1],k.rear);
    plate('h_boden','Wannenboden','hull',[[-wl,fy,zl],[wl,fy,zl],[wl,fy,rz-.15],[-wl,fy,rz-.15]],[0,-1,0],20);
    for(const s of [-1,1]){
      const L=s<0?'l':'r',LL=s<0?'links':'rechts';
      plate('h_seite_v_'+L,'Wannenseite vorn '+LL,'hull',[[s*W,ys,zf],[s*W,ys,zm],[s*W,ry,zm],[s*W,ry,zg]],[s,0,0],k.side);
      plate('h_seite_h_'+L,'Wannenseite hinten '+LL,'hull',[[s*W,ys,zm],[s*W,ys,rz],[s*W,ry,zr],[s*W,ry,zm]],[s,0,0],k.sideR);
      plate('h_tief_'+L,'Wannenwanne seitlich '+LL,'hull',[[s*wl,fy,zl],[s*wl,fy,rz-.15],[s*wl,ys,rz],[s*wl,ys,zf]],[s,0,0],k.tub);
      plate('h_kettenblech_'+L,'Kettenabdeckung '+LL,'hull',[[s*wl,ys,zf],[s*W,ys,zf],[s*W,ys,rz],[s*wl,ys,rz]],[0,-1,0],15);
      if(cfg.ohneSchuerze)continue;
      const z0=zf+.28,z3=zr-.45,z1=z0+(z3-z0)*.42,z2=z0+(z3-z0)*.7;
      const sv=plate('h_schuerze_v_'+L,'Schwere Schürze vorn '+LL,'hull',[[s*Ws,sk,z0],[s*Ws,sk,z1],[s*Ws,ys,z1],[s*Ws,ys,z0]],[s,0,0],k.skirtF,{teil:'skirt'});
      plate('h_schuerze_m_'+L,'Schürze Mitte '+LL,'hull',[[s*Ws,sk,z1],[s*Ws,sk,z2],[s*Ws,ys,z2],[s*Ws,ys,z1]],[s,0,0],k.skirt,{teil:'skirt'});
      const sh=plate('h_schuerze_h_'+L,'Schürze hinten '+LL,'hull',[[s*Ws,sk,z2],[s*Ws,sk,z3],[s*Ws,ys,z3],[s*Ws,ys,z2]],[s,0,0],k.skirt,{teil:'skirt'});
      cfg.hull&&cfg.hull({over,L,LL,s,sv,sh,side:plates.find(p=>p.id==='h_seite_v_'+L)});
    }
    cfg.glacis&&cfg.glacis({over,ug,lg});
    }
    /* ---------- Turm ---------- */
    const R=rings(g),m=R.bot.length,n=g.out.length,y0=.1,H=g.h;
    const B=i=>[R.bot[(i+m)%m][0],y0,R.bot[(i+m)%m][1]],U=i=>[R.top[(i+m)%m][0],H,R.top[(i+m)%m][1]];
    const faces={};
    /* Frontfläche (zwischen links vorn und rechts vorn) in drei Teile */
    const fm=cfg.frontMid,x0=g.out[0][0],fa=.5-fm/(2*x0),fb=.5+fm/(2*x0);
    const BL=B(-1),BR=B(0),UL=U(-1),UR=U(0);
    const front=(a,b)=>[mix(BL,BR,a),mix(BL,BR,b),mix(UL,UR,b),mix(UL,UR,a)];
    if(fa>.01){
      faces.cl=plate('t_wange_l','Turmfront Wange links','turret',front(0,fa),[0,0,-1],k.cheek);
      plate('t_mitte','Turmfront Mitte (hinter Blende)','turret',front(fa,fb),[0,0,-1],k.mid);
      faces.cr=plate('t_wange_r','Turmfront Wange rechts','turret',front(fb,1),[0,0,-1],k.cheek);
    }else plate('t_mitte','Turmfront Mitte (hinter Blende)','turret',front(0,1),[0,0,-1],k.mid);
    for(const s of [-1,1]){
      const L=s<0?'l':'r',LL=s<0?'links':'rechts';
      for(let i=0;i<n-1;i++){
        const j=s>0?i:m-2-i,q=[B(j),B(j+1),U(j+1),U(j)];
        const d=sub(q[1],q[0]);let out=nrm([d[2],0,-d[0]]); // Außen = rechts der Umlaufrichtung
        const c=cfg.sides[i];
        faces['s'+i+L]=plate('t_'+c[0]+'_'+L,c[1]+' '+LL,'turret',q,out,k[c[2]]);
      }
      /* Drehkranz */
      const r=g.ring,a=[0,.45,1.05,1.95,2.69,PIV].map(v=>[s*r*Math.sin(v),-r*Math.cos(v)]);
      for(let i=0;i<5;i++){
        const p=a[i],q=a[i+1];
        plate('t_kranz'+i+'_'+L,(i<2?'Turmdrehkranz vorn ':i<3?'Turmdrehkranz seitlich ':'Turmdrehkranz hinten ')+LL,'turret',
          [[p[0],0,p[1]],[q[0],0,q[1]],[q[0],y0,q[1]],[p[0],y0,p[1]]],[p[0]+q[0],0,p[1]+q[1]],i<2?k.ring:i<3?k.ring*.6:k.ring*.35);
      }
    }
    /* Heckfläche */
    plate('t_heck','Turmheck','turret',[B(n-1),B(n),U(n),U(n-1)],[0,0,1],k.trear);
    /* Dach und Boden in Streifen */
    for(let i=0;i<n-1;i++){
      const a=i,b=i+1;
      plate('t_dach'+i,'Turmdach '+(i+1),'turret',[U(m-1-a),U(a),U(b),U(m-1-b)],[0,1,0],k.troof);
      plate('t_unter'+i,'Turmboden '+(i+1),'turret',[B(m-1-a),B(a),B(b),B(m-1-b)],[0,-1,0],k.tfloor);
    }
    /* ---------- Blende (dreht mit dem Rohr) ---------- */
    const gp=T.gunPos,frac=(gp[1]-y0)/(H-y0),zFront=g.out[0][1]+g.ins[0]*frac;
    const [mw,mh,md]=cfg.mantlet||[0,0,0],mz=cfg.mantlet?zFront-gp[2]-md:-.35;
    if(cfg.mantlet)plate('g_blende','Blende','gun',[[-mw,-mh,mz],[mw,-mh,mz],[mw,mh,mz],[-mw,mh,mz]],[0,0,-1],k.mantlet,{d:md});
    cfg.turret&&cfg.turret({over,plate,faces,plates,g,U,B,front});
    /* ---------- Module ---------- */
    function mod(typ,name,frame,x0,x1,y0,y1,z0,z1,hp,o){
      count[typ]=(count[typ]||0)+1;
      modules.push(Object.assign({id:typ+count[typ],name,frame,min:[x0,y0,z0],max:[x1,y1,z1],typ,hp},o||{}));
    }
    cfg.mods(mod);
    for(const s of [-1,1]){
      const x=T.dims.gauge/2;
      mod('kette',s<0?'Kette links':'Kette rechts','hull',s<0?-x-.29:x-.29,s<0?-x+.29:x+.29,fy,ys-.06,zf+.2,zr-.35,180);
    }
    const len=-T.muzzle[2];
    if(cfg.rohre)for(const [x,n] of cfg.rohre)mod('rohr',n,'gun',x-.13,x+.13,-.1,.1,-len,mz-.05,90);
    else mod('rohr','Kanonenrohr','gun',-.1,.1,-.1,.1,-len,mz-.05,150);
    return{plates,modules};
  }
  const PIV=Math.PI;
  /* ---------- Modul-Kurzformen ---------- */
  const crew=(mod,n,f,x,y0,y1,z0,z1)=>mod('crew',n,f,x-.27,x+.27,y0,y1,z0,z1,100);
  /* gemeinsame Turmausrüstung */
  const turmzeug=(mod,T,gp)=>{
    mod('verschluss','Verschluss','turret',-.2,.2,gp[1]-.17,gp[1]+.17,gp[2]+.2,gp[2]+.85,160);
    mod('turmantrieb','Turmantrieb','turret',-.28,.28,.12,.3,-.3,.3,120);
  };
  const out={};
  /* ---------- Leopard 2 ---------- */
  function leo(type,v){
    const a8=v==='a8';
    out[type]=build(type,{
      ke:{ug:a8?150:130,lg:a8?350:320,hroof:40,deck:30,rear:40,side:a8?70:60,sideR:50,tub:50,skirtF:a8?110:90,skirt:20,
        cheek:a8?560:520,mid:a8?140:120,side1:a8?130:120,side2:a8?120:110,side3:70,ring:a8?250:220,trear:45,troof:40,tfloor:30,mantlet:a8?280:250},
      frontMid:.45,sides:[['seite0','Turmseite vorn','side1'],['seite1','Turmseite','side2'],['seite2','Turmheckseite (Magazin)','side3']],
      mantlet:[.33,.3,.3],
      turret({plate,over,faces}){
        /* Pfeilkeile: oberes und unteres Keilmodul je Seite */
        for(const s of [-1,1]){
          const L=s<0?'l':'r',LL=s<0?'links':'rechts';
          const ym=.42,A=[s*(a8?.44:.46),ym,a8?-2.06:-1.98],C=[s*(a8?1.8:1.74),ym,a8?-.9:-.85];
          const u=[0,a8?.52:.5,a8?.83:.8],l=[0,-.3,.72];
          const plus=(p,o)=>[p[0]+o[0],p[1]+o[1],p[2]+o[2]];
          const o={kind:'nera',tile:[.4,.35],keil:L};
          plate('t_keil_o_'+L,'Pfeilkeil oben '+LL,'turret',[A,C,plus(C,u),plus(A,u)],[s*.5,.8,-.5],a8?170:130,Object.assign({},o));
          plate('t_keil_u_'+L,'Pfeilkeil unten '+LL,'turret',[plus(A,l),plus(C,l),C,A],[s*.4,-.8,-.4],a8?170:130,Object.assign({},o));
          if(a8){
            over(faces['s1'+L],'t_modul_'+L,'Zusatzmodul Turmseite '+LL,.03,.97,.04,.96,.16,{kind:'nera',ke:90,tile:[.45,.4]});
          }
        }
      },
      mods(mod){
        const T=TANKS[type];
        crew(mod,'Kommandant','turret',.62,.14,.82,-.05,.6);
        crew(mod,'Richtschütze','turret',.6,.12,.7,-.75,-.12);
        crew(mod,'Ladeschütze','turret',-.65,.14,.82,-.35,.4);
        crew(mod,'Fahrer','hull',.62,.6,1.36,-2.45,-1.75);
        mod('munition','Turmheck-Magazin','turret',-1.05,-.05,.2,.66,1.15,1.95,90,{blowout:true});
        mod('munition','Wannenmagazin (links vom Fahrer)','hull',-.95,-.3,.6,1.32,-2.45,-1.65,90,{blowout:false});
        mod('motor','Motor','hull',-.95,.95,.58,1.55,1.5,2.95,300);
        mod('getriebe','Getriebe','hull',-.9,.9,.58,1.35,3.0,3.6,200);
        mod('kraftstoff','Kraftstofftank links','hull',-1.75,-1.15,1.16,1.6,1.7,3.3,120);
        mod('kraftstoff','Kraftstofftank rechts','hull',1.15,1.75,1.16,1.6,1.7,3.3,120);
        mod('optik','Rundblickperiskop und Visier','turret',.45,.78,.6,.88,-.6,-.2,60);
        turmzeug(mod,T,T.gunPos);
      }
    });
  }
  leo('leo2a6','a6');leo('leo2a8','a8');
  if(out.leo2a8){ /* Dachmodule des 2A8 */
    const ps=out.leo2a8.plates,dach=ps.filter(p=>p.id==='t_dach1')[0],q=dach.q;
    const h=.07;ps.push({id:'t_dachmodul',name:'Dachschutzmodul',frame:'turret',kind:'nera',ke:35,tile:[.4,.4],d:h,teil:'t_dach1',
      q:q.map(v=>[Math.round(v[0]*9000)/10000,Math.round((v[1]+h)*10000)/10000,v[2]])});
  }
  /* ---------- Merkava Mk 4 ---------- */
  out.merkava4=build('merkava4',{
    ke:{ug:120,lg:260,hroof:40,deck:35,rear:35,side:65,sideR:50,tub:50,skirtF:80,skirt:30,
      cheek:0,mid:130,side1:270,side2:140,side3:100,side4:60,ring:230,trear:45,troof:45,tfloor:30,mantlet:270},
    frontMid:.36,sides:[['wange','Turmkeil Wange','side1'],['seite1','Turmseite vorn','side2'],['seite2','Turmseite','side3'],['seite3','Turmheckseite','side4']],
    mantlet:[.25,.24,.22],
    turret({over,faces}){
      for(const L of ['l','r']){
        const LL=L==='l'?'links':'rechts';
        over(faces['s0'+L],'t_keil_'+L,'Keilmodul Turmfront '+LL,.02,.98,.03,.97,.14,{kind:'nera',ke:165,tile:[.45,.4]});
        over(faces['s1'+L],'t_modul_'+L,'Keilmodul Turmseite '+LL,.02,.98,.04,.96,.13,{kind:'nera',ke:90,tile:[.45,.4]});
      }
    },
    mods(mod){
      const T=TANKS.merkava4;
      crew(mod,'Kommandant','turret',.62,.14,.85,-.05,.6);
      crew(mod,'Richtschütze','turret',.55,.12,.66,-.72,-.1);
      crew(mod,'Ladeschütze','turret',-.65,.14,.82,-.3,.45);
      crew(mod,'Fahrer','hull',-.65,.6,1.36,-1.85,-1.15);
      mod('motor','Motor (vorn)','hull',-.05,1.0,.56,1.36,-2.55,-1.0,300);
      mod('getriebe','Getriebe (vorn)','hull',-.85,.85,.56,1.02,-3.0,-2.6,200);
      mod('munition','Magazin Wannenheck','hull',-.85,.85,.6,1.3,2.1,3.2,90,{blowout:false});
      mod('munition','Turmmagazin','turret',-1.0,0,.16,.6,1.0,1.7,90,{blowout:true});
      mod('kraftstoff','Kraftstofftank links','hull',-1.72,-1.12,1.22,1.5,-1.7,-.3,120);
      mod('kraftstoff','Kraftstofftank rechts','hull',1.12,1.72,1.22,1.5,-1.7,-.3,120);
      mod('optik','Sichtsystem','turret',.5,.85,.62,.92,-.45,-.05,60);
      turmzeug(mod,T,T.gunPos);
    }
  });
  /* ---------- T-14 Armata ---------- */
  out.t14=build('t14',{
    ke:{ug:310,lg:300,hroof:45,deck:35,rear:45,side:80,sideR:60,tub:60,skirtF:60,skirt:30,
      cheek:0,mid:165,side1:470,side2:150,side3:80,side4:50,ring:260,trear:40,troof:35,tfloor:35,mantlet:220},
    frontMid:.42,sides:[['wange','Turmfront Wange','side1'],['seite1','Turmseite vorn','side2'],['seite2','Turmseite','side3'],['seite3','Turmheckseite','side4']],
    mantlet:[.27,.25,.25],
    glacis({over,ug,lg}){
      over(ug,'h_era_glacis','Malachit Oberwanne',.04,.96,.05,.96,.09,{kind:'era',ke:0,cut:.42,tile:[.62,.46]});
      over(lg,'h_era_unter','Malachit Bugplatte',.04,.96,.45,.97,.08,{kind:'era',ke:0,cut:.3,tile:[.7,.3]});
    },
    hull({over,L,LL,sv}){over(sv,'h_era_seite_'+L,'Malachit Seite '+LL,.01,.99,.02,.98,.09,{kind:'era',ke:0,cut:.35,tile:[.72,.3]});},
    turret({over,faces}){
      for(const L of ['l','r']){
        const LL=L==='l'?'links':'rechts';
        over(faces['s0'+L],'t_era_wange_'+L,'Malachit Turmfront '+LL,.05,.95,.05,.95,.1,{kind:'era',ke:0,cut:.35,tile:[.45,.42]});
        over(faces['s1'+L],'t_era_seite_'+L,'Malachit Turmseite '+LL,.05,.95,.05,.8,.07,{kind:'era',ke:0,cut:.25,tile:[.55,.4]});
      }
    },
    mods(mod){
      const T=TANKS.t14;
      crew(mod,'Fahrer','hull',-.64,.58,1.36,-2.6,-1.9);
      crew(mod,'Richtschütze','hull',0,.58,1.36,-2.6,-1.9);
      crew(mod,'Kommandant','hull',.64,.58,1.36,-2.6,-1.9);
      mod('munition','Ladeautomat-Karussell','hull',-.9,.9,.52,1.05,-.45,1.35,90,{blowout:false});
      mod('motor','Motor','hull',-.95,.95,.55,1.58,2.0,3.45,300);
      mod('getriebe','Getriebe','hull',-.9,.9,.55,1.35,3.5,4.05,200);
      mod('kraftstoff','Kraftstofftank links','hull',-1.8,-1.15,1.14,1.6,-1.5,.2,120);
      mod('kraftstoff','Kraftstofftank rechts','hull',1.15,1.8,1.14,1.6,-1.5,.2,120);
      mod('optik','Sichtsysteme','turret',.2,.55,.68,.96,-.45,0,60);
      turmzeug(mod,T,T.gunPos);
    }
  });
  /* ---------- T-90M ---------- */
  out.t90m=build('t90m',{
    ke:{ug:240,lg:220,hroof:35,deck:30,rear:40,side:70,sideR:55,tub:70,skirtF:40,skirt:20,
      cheek:0,mid:150,side1:450,side2:430,side3:150,side4:100,side5:40,ring:250,trear:40,troof:40,tfloor:30,mantlet:220},
    frontMid:.45,sides:[['wange','Turmfront Wange innen','side1'],['wange2','Turmfront Wange außen','side2'],['seite2','Turmseite','side3'],['seite3','Turmheckseite','side4'],['kasten','Heckkasten','side5']],
    mantlet:[.27,.23,.24],
    glacis({over,ug}){
      over(ug,'h_era_glacis_l','Relikt Oberwanne links',.03,.49,.06,.95,.08,{kind:'era',ke:0,cut:.42,tile:[.42,.3]});
      over(ug,'h_era_glacis_r','Relikt Oberwanne rechts',.51,.97,.06,.95,.08,{kind:'era',ke:0,cut:.42,tile:[.42,.3]});
    },
    hull({over,L,LL,sv}){over(sv,'h_era_seite_'+L,'Relikt Seite '+LL,0,1,.05,.98,.1,{kind:'era',ke:0,cut:.35,tile:[.45,.3]});},
    turret({over,faces}){
      for(const L of ['l','r']){
        const LL=L==='l'?'links':'rechts';
        for(const i of [0,1]){
          const f=faces['s'+i+L],nr=i?'außen':'innen';
          over(f,'t_verbund'+i+'_'+L,'Verbundeinlage '+nr+' '+LL,.02,.98,.03,.97,.05,{kind:'nera',ke:140,tile:[.35,.3]});
          over(f,'t_era_wange'+i+'_'+L,'Relikt Keil '+nr+' '+LL,.04,.96,.05,.98,.19,{kind:'era',ke:0,cut:.4,tile:[.28,.3]});
        }
        over(faces['s2'+L],'t_era_seite_'+L,'Relikt Turmseite '+LL,.05,.95,.1,.9,.09,{kind:'era',ke:0,cut:.28,tile:[.3,.3]});
      }
    },
    mods(mod){
      const T=TANKS.t90m;
      crew(mod,'Kommandant','turret',.62,.12,.66,-.35,.3);
      crew(mod,'Richtschütze','turret',-.62,.12,.66,-.45,.2);
      crew(mod,'Fahrer','hull',0,.55,1.3,-2.2,-1.5);
      mod('munition','Karussell im Wannenboden','hull',-.9,.9,.5,.86,-.75,.95,90,{blowout:false});
      mod('munition','Reserve im Heckkasten','turret',-.85,.85,.18,.55,1.25,1.75,70,{blowout:true});
      mod('motor','Motor','hull',-.92,.92,.55,1.38,1.35,2.6,300);
      mod('getriebe','Getriebe','hull',-.88,.88,.55,1.2,2.65,3.15,200);
      mod('kraftstoff','Kraftstofftank vorn','hull',.4,1.0,.55,1.2,-2.2,-1.3,120);
      mod('kraftstoff','Kraftstofftank seitlich','hull',-1.75,-1.1,1.08,1.4,.6,2.2,120);
      mod('optik','Sosna-U Visier','turret',.35,.65,.5,.72,-.7,-.35,60);
      turmzeug(mod,T,T.gunPos);
    }
  });
  /* ---------- M1A2 Abrams ---------- */
  out.abrams=build('abrams',{
    ke:{ug:50,lg:340,hroof:35,deck:30,rear:35,side:60,sideR:45,tub:50,skirtF:80,skirt:20,
      cheek:0,mid:130,side1:200,side2:640,side3:140,side4:70,ring:240,trear:40,troof:40,tfloor:30,mantlet:260},
    frontMid:.42,sides:[['schacht','Blendenschacht','side1'],['wange','Turmfront Wange','side2'],['seite2','Turmseite','side3'],['seite3','Turmheckseite (Magazin)','side4']],
    mantlet:[.34,.27,.36],
    hull({over,L,LL,sv}){over(sv,'h_era_seite_'+L,'ARAT Seitenschürze '+LL,0,1,.02,.98,.11,{kind:'era',ke:0,cut:.32,tile:[.36,.56]});},
    mods(mod){
      const T=TANKS.abrams;
      crew(mod,'Kommandant','turret',.68,.14,.74,-.05,.6);
      crew(mod,'Richtschütze','turret',.66,.12,.62,-.8,-.15);
      crew(mod,'Ladeschütze','turret',-.7,.14,.72,-.5,.25);
      crew(mod,'Fahrer','hull',0,.55,1.28,-2.6,-1.7);
      mod('munition','Turmheck-Magazin','turret',-1.25,1.25,.18,.62,1.25,2.05,90,{blowout:true});
      mod('motor','Gasturbine','hull',-.92,.92,.55,1.5,1.7,3.1,300);
      mod('getriebe','Getriebe','hull',-.9,.9,.55,1.3,3.15,3.7,200);
      mod('kraftstoff','Kraftstofftank vorn links','hull',-1.0,-.45,.55,1.2,-2.6,-1.6,120);
      mod('kraftstoff','Kraftstofftank vorn rechts','hull',.45,1.0,.55,1.2,-2.6,-1.6,120);
      mod('optik','Hauptvisier','turret',.45,.85,.54,.78,-1.0,-.65,60);
      turmzeug(mod,T,T.gunPos);
    }
  });
  /* ---------- Tiger I und II, M-84AS1 ---------- */
  /* Besatzung, Antrieb und Munition der Tiger */
  function tigerMods(type,bug){return mod=>{
    const T=TANKS[type];
    crew(mod,'Fahrer','hull',-.62,.62,1.55,-2.05,-1.4);
    crew(mod,'Funker','hull',.62,.62,1.55,-2.05,-1.4);
    crew(mod,'Richtschütze','turret',type==='tiger1'?-.6:-.4,.12,.68,-.6,-.06);
    crew(mod,'Kommandant','turret',type==='tiger1'?-.6:-.52,.15,.76,.15,.75);
    crew(mod,'Ladeschütze','turret',type==='tiger1'?.6:.44,.14,.76,-.28,.45);
    mod('getriebe','Getriebe (vorn)','hull',-.3,.3,.56,1.04,-bug,-bug+.55,200);
    mod('motor','Benzinmotor','hull',-.6,.6,.56,1.5,1.65,2.9,300);
    for(const s of [-1,1]){
      const LL=s<0?'links':'rechts',a=s<0?-1.55:1.1,b=s<0?-1.1:1.55;
      mod('munition','Munitionsfach '+LL,'hull',a,b,1.24,1.62,-.9,1.0,90,{blowout:false});
      mod('kraftstoff','Kraftstofftank '+LL,'hull',a,b,1.22,1.6,1.7,2.9,120);
    }
    if(type==='tiger2')mod('munition','Turmheck-Munition','turret',-.7,.7,.16,.56,1.15,1.85,90,{blowout:false});
    mod('optik','Zielfernrohr TZF 9','turret',-.48,-.32,.38,.54,-.95,-.55,50);
    turmzeug(mod,T,T.gunPos);
  };}
  out.tiger1=build('tiger1',{
    ke:{cheek:100,mid:100,side1:80,side2:80,side3:80,side4:80,ring:90,trear:80,troof:25,tfloor:25,mantlet:40},
    frontMid:.7,sides:[['seite0','Turmseite vorn','side1'],['seite1','Turmseite','side2'],['seite2','Turmrundung','side3'],['seite3','Turmrundung hinten','side4']],
    mantlet:[.86,.31,.2],
    /* gestufte Front: Bugplatte unten, flache Bugschräge, Fahrerfront */
    wanne({plate,g,zm}){
      const {zf,zr,fy,ys,ry,zg,zl,W,wl}=g,zn=-2.225,yn=1.3,zk=zg-.1,rz=zr-.1;
      plate('h_unter','Bugplatte unten','hull',[[-wl,fy,zl],[wl,fy,zl],[wl,ys,zf],[-wl,ys,zf]],[0,-.4,-1],100);
      plate('h_bug','Bugschräge','hull',[[-W,ys,zf],[W,ys,zf],[W,yn,zn],[-W,yn,zn]],[0,1,-.2],60);
      plate('h_front','Fahrerfront','hull',[[-W,yn,zn],[W,yn,zn],[W,ry,zg],[-W,ry,zg]],[0,0,-1],100);
      plate('h_dach','Wannendach','hull',[[-W,ry,zg],[W,ry,zg],[W,ry,zm],[-W,ry,zm]],[0,1,0],25);
      plate('h_deck','Motordeck','hull',[[-W,ry,zm],[W,ry,zm],[W,ry,zr],[-W,ry,zr]],[0,1,0],25);
      plate('h_heck','Wannenheck oben','hull',[[-W,ys,rz],[W,ys,rz],[W,ry,zr],[-W,ry,zr]],[0,0,1],80);
      plate('h_heck_u','Wannenheck unten','hull',[[-wl,fy,rz-.12],[wl,fy,rz-.12],[wl,ys,rz],[-wl,ys,rz]],[0,0,1],80);
      plate('h_boden','Wannenboden','hull',[[-wl,fy,zl],[wl,fy,zl],[wl,fy,rz-.12],[-wl,fy,rz-.12]],[0,-1,0],26);
      for(const s of [-1,1]){
        const L=s<0?'l':'r',LL=s<0?'links':'rechts',x=s*W;
        plate('h_seite_bug_'+L,'Bugseite '+LL,'hull',[[x,ys,zf],[x,ys,zk],[x,yn,zn],[x,ys+.004,zf]],[s,0,0],80);
        plate('h_seite_v_'+L,'Wannenseite oben vorn '+LL,'hull',[[x,ys,zk],[x,ys,zm],[x,ry,zm],[x,ry,zg]],[s,0,0],80);
        plate('h_seite_h_'+L,'Wannenseite oben hinten '+LL,'hull',[[x,ys,zm],[x,ys,rz],[x,ry,zr],[x,ry,zm]],[s,0,0],80);
        plate('h_tief_'+L,'Seite hinter den Laufrollen '+LL,'hull',[[s*wl,fy,zl],[s*wl,fy,rz-.12],[s*wl,ys,rz],[s*wl,ys,zf]],[s,0,0],60);
        plate('h_kettenblech_'+L,'Kettenabdeckung '+LL,'hull',[[s*wl,ys,zf],[x,ys,zf],[x,ys,rz],[s*wl,ys,rz]],[0,-1,0],25);
      }
    },
    mods:tigerMods('tiger1',2.8)
  });
  out.tiger2=build('tiger2',{
    ke:{cheek:180,mid:180,side1:80,side2:80,ring:100,trear:80,troof:40,tfloor:25,mantlet:80},
    frontMid:.6,sides:[['seite0','Turmseite vorn','side1'],['seite1','Turmheckseite','side2']],
    mantlet:[.4,.34,.3],
    /* 50° schräge Bugplatten, obere Seiten 25° geneigt */
    wanne({plate,g,zm}){
      const {zf,zr,fy,ys,ry,zg,zl,W,wl}=g,Wt=W-(ry-ys)*Math.tan(25*Math.PI/180),rz=zr-.02,rt=zr-.36,at=y=>rz+(rt-rz)*(y-ys)/(ry-ys);
      plate('h_glacis','Obere Frontplatte','hull',[[-W,ys,zf],[W,ys,zf],[Wt,ry,zg],[-Wt,ry,zg]],[0,.7,-.7],150);
      plate('h_unter','Untere Frontplatte','hull',[[-wl,fy,zl],[wl,fy,zl],[wl,ys,zf],[-wl,ys,zf]],[0,-.7,-.7],100);
      plate('h_dach','Wannendach','hull',[[-Wt,ry,zg],[Wt,ry,zg],[Wt,ry,zm],[-Wt,ry,zm]],[0,1,0],40);
      plate('h_deck','Motordeck','hull',[[-Wt,ry,zm],[Wt,ry,zm],[Wt,ry,rt],[-Wt,ry,rt]],[0,1,0],40);
      plate('h_heck','Wannenheck oben','hull',[[-W,ys,rz],[W,ys,rz],[Wt,ry,rt],[-Wt,ry,rt]],[0,.4,1],80);
      plate('h_heck_u','Wannenheck unten','hull',[[-wl,fy,rz-.2],[wl,fy,rz-.2],[wl,ys,rz],[-wl,ys,rz]],[0,-.3,1],80);
      plate('h_boden','Wannenboden','hull',[[-wl,fy,zl],[wl,fy,zl],[wl,fy,rz-.2],[-wl,fy,rz-.2]],[0,-1,0],30);
      for(const s of [-1,1]){
        const L=s<0?'l':'r',LL=s<0?'links':'rechts',x=s*W,xt=s*Wt;
        plate('h_seite_v_'+L,'Obere Seite vorn '+LL,'hull',[[x,ys,zf],[x,ys,zm],[xt,ry,zm],[xt,ry,zg]],[s,.4,0],80);
        plate('h_seite_h_'+L,'Obere Seite hinten '+LL,'hull',[[x,ys,zm],[x,ys,rz],[xt,ry,rt],[xt,ry,zm]],[s,.4,0],80);
        plate('h_tief_'+L,'Seite hinter den Laufrollen '+LL,'hull',[[s*wl,fy,zl],[s*wl,fy,rz-.2],[s*wl,ys,rz],[s*wl,ys,zf]],[s,0,0],80);
        plate('h_kettenblech_'+L,'Kettenabdeckung '+LL,'hull',[[s*wl,ys,zf],[x,ys,zf],[x,ys,rz],[s*wl,ys,rz]],[0,-1,0],25);
      }
    },
    mods:tigerMods('tiger2',3.0)
  });
  out.m84as1=build('m84as1',{
    ke:{ug:160,lg:200,hroof:30,deck:25,rear:40,side:70,sideR:50,tub:60,skirtF:30,skirt:12,
      cheek:0,mid:150,side1:350,side2:350,side3:320,side4:180,side5:100,side6:60,ring:220,trear:40,troof:35,tfloor:25,mantlet:200},
    frontMid:.45,sides:[['wange','Gussturm Wange innen','side1'],['wange2','Gussturm Wange','side2'],['wange3','Gussturm Schulter','side3'],['seite3','Turmseite','side4'],['seite4','Turmseite hinten','side5'],['seite5','Turmheckrundung','side6']],
    mantlet:[.26,.22,.24],
    glacis({over,ug}){over(ug,'h_era_glacis','Reaktivpanzerung Oberwanne',.04,.96,.08,.92,.09,{kind:'era',ke:0,cut:.38,tile:[.3,.44]});},
    hull({over,L,LL,sv}){over(sv,'h_era_seite_'+L,'Reaktivpanzerung Seite '+LL,0,1,.3,.98,.09,{kind:'era',ke:0,cut:.3,tile:[.45,.42]});},
    turret({over,faces}){
      for(const L of ['l','r']){
        const LL=L==='l'?'links':'rechts';
        over(faces['s0'+L],'t_era_wange0_'+L,'Reaktivziegel innen '+LL,.04,.96,.08,.9,.16,{kind:'era',ke:0,cut:.36,tile:[.22,.3]});
        over(faces['s1'+L],'t_era_wange1_'+L,'Reaktivziegel Wange '+LL,.04,.96,.08,.9,.16,{kind:'era',ke:0,cut:.36,tile:[.24,.3]});
        over(faces['s2'+L],'t_era_wange2_'+L,'Reaktivziegel Schulter '+LL,.06,.94,.1,.88,.13,{kind:'era',ke:0,cut:.3,tile:[.26,.3]});
      }
    },
    mods(mod){
      const T=TANKS.m84as1;
      crew(mod,'Kommandant','turret',.6,.12,.62,-.32,.32);
      crew(mod,'Richtschütze','turret',-.6,.12,.62,-.42,.22);
      crew(mod,'Fahrer','hull',0,.55,1.28,-2.25,-1.55);
      mod('munition','Karussell im Wannenboden','hull',-.9,.9,.5,.85,-.75,.95,90,{blowout:false});
      mod('motor','Motor','hull',-.92,.92,.55,1.36,1.35,2.6,300);
      mod('getriebe','Getriebe','hull',-.88,.88,.55,1.18,2.65,3.18,200);
      mod('kraftstoff','Kraftstofftank vorn','hull',.4,1.0,.55,1.18,-2.25,-1.35,120);
      mod('kraftstoff','Kraftstofftank seitlich','hull',-1.72,-1.1,1.07,1.4,.6,2.2,120);
      mod('optik','Richtschützenvisier','turret',-.65,-.35,.48,.7,-.65,-.3,60);
      turmzeug(mod,T,T.gunPos);
    }
  });
  /* ---------- Flakpanzer: dünne Panzerung, keine Blende (Waffen liegen außen) ---------- */
  out.gepard=build('gepard',{
    ke:{ug:70,lg:70,hroof:20,deck:15,rear:25,side:35,sideR:35,tub:25,skirtF:10,skirt:10,
      cheek:40,mid:40,side1:30,side2:30,side3:25,ring:45,trear:20,troof:15,tfloor:15},
    frontMid:.6,sides:[['schraeg','Turmfront seitlich','side1'],['seite1','Turmseite','side2'],['seite2','Turmheck seitlich','side3']],
    rohre:[[-1.45,'35-mm-Kanone links'],[1.45,'35-mm-Kanone rechts']],
    mods(mod){
      const T=TANKS.gepard;
      crew(mod,'Fahrer','hull',.6,.55,1.38,-2.25,-1.55);
      crew(mod,'Kommandant','turret',.5,.14,.86,-.2,.5);
      crew(mod,'Richtschütze','turret',-.5,.14,.86,-.2,.5);
      mod('motor','Dieselmotor','hull',-.85,.85,.55,1.42,1.3,2.6,300);
      mod('getriebe','Getriebe','hull',-.8,.8,.55,1.2,2.65,3.2,200);
      mod('kraftstoff','Kraftstofftank links','hull',-.9,-.3,.55,1.3,-2.25,-1.5,120);
      mod('munition','35-mm-Munition Turm','turret',-.7,.7,.14,.6,.6,1.35,100,{blowout:false});
      mod('optik','Zielfolgeradar','turret',-.35,.35,.4,1.0,-1.45,-1.1,70);
      mod('optik','Suchradar','turret',-.6,.6,1.1,1.5,1.3,1.6,70);
      turmzeug(mod,T,T.gunPos);
    }
  });
  out.tunguska=build('tunguska',{
    ke:{ug:15,lg:15,hroof:10,deck:10,rear:10,side:12,sideR:12,tub:12,
      cheek:15,mid:15,side1:12,side2:10,side3:10,ring:15,trear:10,troof:10,tfloor:10},
    ohneSchuerze:true,
    frontMid:.7,sides:[['schraeg','Turmfront seitlich','side1'],['seite1','Turmseite','side2'],['seite2','Turmheck seitlich','side3']],
    rohre:[[-1.47,'30-mm-Kanonen links'],[1.47,'30-mm-Kanonen rechts']],
    mods(mod){
      const T=TANKS.tunguska;
      crew(mod,'Fahrer','hull',-.55,.55,1.38,-2.5,-1.85);
      crew(mod,'Kommandant','turret',.55,.14,.84,-.25,.4);
      crew(mod,'Richtschütze','turret',-.55,.14,.84,-.25,.4);
      crew(mod,'Radarbediener','turret',0,.14,.84,.5,1.05);
      mod('motor','Dieselmotor','hull',-.85,.85,.55,1.4,1.5,2.8,300);
      mod('getriebe','Getriebe','hull',-.75,.75,.55,1.2,2.85,3.5,200);
      mod('kraftstoff','Kraftstofftank','hull',.15,.95,.55,1.3,-2.5,-1.6,120);
      mod('munition','30-mm-Munition Turm','turret',-.8,.8,.14,.55,1.1,1.42,100,{blowout:false});
      mod('optik','Zielfolgeradar','turret',-.35,.35,.45,1.0,-1.6,-1.15,70);
      mod('optik','Suchradar','turret',-.7,.7,1.15,1.75,1.3,1.6,70);
      turmzeug(mod,T,T.gunPos);
    }
  });
  return out;
})();
if(typeof module!=='undefined')module.exports={TANKS,ARMOR,CAMOS};
