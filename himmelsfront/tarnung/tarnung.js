/* ============================================================
   TARNUNGEN (Flugzeuge) und Farbfeld-Auswahl im Hangar (auch für Panzer)
   Kommt innerhalb von GAME() vor boot(). TARN.init() einmal vor dem ersten hangarSetPlane.
   Die Muster werden im Shader in Flugzeug-Koordinaten berechnet: dadurch laufen sie
   ohne Naht und ohne Verzerrung über Rumpf und Flächen, und es braucht keine Texturen.
   ============================================================ */
const TARN=(()=>{
  'use strict';
  const KEY='himmelsfront_tarnung';

  /* Muster: flat (einfarbig/zweifarbig) · blob (weiche Flecken) · splitter (Kanten)
     flecken (Sprenkel, helle Seiten) · digital (Pixel) · wellen (Schlangenlinien)
     c = Oberseitenfarben, u = Unterseite, s = Größe (1/m), d = Trennlinie (Normale y), w = Weichheit,
     m = Seitenfarbe bei 'flecken', g = Rauheit */
  const S=(id,name,kind,c,u,o)=>Object.assign({id,name,kind,c,u,colors:c.concat(u)},o||{});
  const STD=colors=>({id:'standard',name:'Standard',kind:null,colors});
  const PLANES={
    spitfire:[STD(['#4a5a2e','#6b5a3a','#c8d4b8']),
      S('ozean','Ozeangrau / Grün','blob',['#66747c','#394a30'],'#b9c1c6',{s:.87}),
      S('wueste','Wüstentarnung','blob',['#b59258','#663c20'],'#7db1d8',{s:.84}),
      S('aufklaerer','Aufklärer-Blau (PRU)','flat',['#3f6f9c'],'#5b88b0',{g:.34}),
      S('nacht','Nachtjäger','flat',['#2b3038'],'#23262b',{g:.36})],
    bf109:[STD(['#5a6450','#6e7a5e','#a8bcc8']),
      S('splitter','Splitter 70/71','splitter',['#3d503a','#69754f'],'#9bb6ca',{s:.87}),
      S('grau','Jagdgrau gefleckt','flecken',['#4f575e','#7b8385'],'#bccbd4',{s:.98,m:'#b8c1c3',d:-.45}),
      S('wueste','Wüstensand gefleckt','flecken',['#b99759','#4b5430'],'#86b6d8',{s:.98,m:'#b99759',top:1}),
      S('winter','Wintertarnung','blob',['#e1e5e4','#59635b'],'#a6bccb',{s:1.19,t:.36,w:.05})],
    zero:[STD(['#16352f','#2d5147','#99a9a0']),
      S('hellgrau','Hellgrau 1940','flat',['#b7bba8'],'#c3c6b6',{g:.34}),
      S('dunkelgruen','Dunkelgrün / Grau','flat',['#3f6232'],'#a6aaa1',{w:.04,d:-.1}),
      S('flecken','Grün gefleckt auf Metall','flecken',['#b3bbbd','#34522f'],'#b9c0c2',{s:1.12,m:'#b3bbbd',top:1,g:.3,t:.5}),
      S('spaet','Braun / Grün','blob',['#5f7034','#80512f'],'#9ea39a',{s:.84})],
    ju88:[STD(['#36483f','#596656','#9db8cc']),
      S('mittelmeer','Mittelmeer-Sand','blob',['#b39260','#4b542e'],'#85b4d6',{s:.45,t:.42}),
      S('nacht','Nacht mit Wellen','wellen',['#252a30','#8d99a1'],'#212429',{s:.55}),
      S('winter','Winterweiß','blob',['#e2e6e5','#4b5751'],'#a3b8c6',{s:.6,t:.34,w:.06}),
      S('see','Seeflieger-Wellen','wellen',['#3b4c42','#b3c0c2'],'#9db8cc',{s:.5}),
      S('splitter','Grauer Splitter','splitter',['#475058','#828b8d','#2e363c'],'#b7c8d3',{s:.42})],
    blenheim:[STD(['#896844','#45513b','#b9c9b6']),
      S('wueste','Wüstentarnung','blob',['#b6955c','#6c3f22'],'#93bbd8',{s:.48}),
      S('kueste','Küstenkommando','blob',['#6d7880','#44533f'],'#e0e3df',{s:.45,d:.42,w:.05}),
      S('nacht','Nachtbomber','blob',['#1d2023','#2d3034'],'#121315',{s:.5,g:.4}),
      S('winter','Winterweiß','splitter',['#e4e7e4','#e4e7e4','#66705c'],'#aebfc9',{s:.5})],
    f14:[STD(['#a2adb5','#d4d8d5']),
      S('glanz','Hochglanz Grau / Weiß','flat',['#65727f'],'#f1f2ed',{d:.5,w:.03,g:.22}),
      S('lowvis','Low-Vis Grau','splitter',['#626c76','#7d8791','#525b65'],'#97a0a8',{s:.45}),
      S('wueste','Aggressor Wüste','blob',['#b4945c','#734628','#535a30'],'#b4bbb8',{s:.51}),
      S('blau','Aggressor Splitter Blau','splitter',['#1d365b','#47709a','#9ab0c2'],'#aabdcc',{s:.54})],
    mig31:[STD(['#8597a7','#b7c9d2']),
      S('grau','Zweiton-Grau','blob',['#535d68','#8c949b'],'#bfc5c8',{s:.39,w:.06}),
      S('arktis','Arktis-Splitter','splitter',['#eef0f1','#6f8aa3','#35424f'],'#d8dde0',{s:.45}),
      S('digital','Digital Grau','digital',['#8b959d','#4a5560','#bac1c6'],'#b9c0c4',{s:.51}),
      S('dunkel','Dunkelblau','flat',['#24344a'],'#8ea3b5',{g:.3})],
    mig29:[STD(['#91abae','#53797f','#c2d6d8']),
      S('digital','Digital Grau-Blau','digital',['#6f8ba8','#344a69','#b7c5d0'],'#b9c8d4',{s:.63}),
      S('wald','Grün / Braun','blob',['#47592f','#73542c','#232e1b'],'#9cbfd9',{s:.6}),
      S('wueste','Wüstentarnung','blob',['#b89a62','#76502a'],'#a2bfd4',{s:.51,t:.44}),
      S('grau','Dunkelgrau','flat',['#4d555e'],'#9da6ad',{w:.12,d:-.1})],
    f16:[STD(['#778697','#c0c7ca']),
      S('lowvis','Low-Vis Grau','flat',['#59626c'],'#a7afb5',{w:.14,d:.12}),
      S('blau','Aggressor Blau','blob',['#47749f','#17355f','#98b0c6'],'#b5c4cf',{s:.63}),
      S('arktis','Arktis-Splitter','splitter',['#e8ebec','#8e9aa4','#3d4750'],'#ced4d8',{s:.68}),
      S('wueste','Wüsten-Aggressor','blob',['#b69358','#75461f'],'#aebfca',{s:.66})]
  };

  /* Je Muster: Außenhaut-Teile ohne eigene Textur (Farbwert), Teile unter Rumpf und Flächen (Kühler, Bodenwanne), Haubenrahmen, unveränderte Rumpffarben (Blendschutz, gelbe Nase …) */
  const PARTS={
    spitfire:{skin:[],under:[0xc8d4b8],frame:[0x2c3822],keep:[]},
    bf109:{skin:[0x5a6450],under:[0x7a8a90],frame:[0x3a4234],keep:[0xe0c020]},
    zero:{skin:[],frame:[0x142522],keep:[0x10141b]},
    ju88:{skin:[],under:[0x91aab3],frame:[0x2f3a26],keep:[0x55574f]},
    blenheim:{skin:[0x34432a],frame:[0x2a3320],keep:[0x4a4c46]},
    f14:{skin:[0xa2adb5,0x92a2ae],frame:[],keep:[0x374555]},
    mig31:{skin:[0x8597a7,0x71899d],frame:[],keep:[0x374555]},
    mig29:{skin:[0x91abae,0x658495],frame:[],keep:[0x475769]},
    f16:{skin:[0x778697,0x596f87],frame:[],keep:[0x444955]}
  };

  /* ---------- Speicher ---------- */
  let saved={};
  try{const s=JSON.parse(localStorage.getItem(KEY)||'{}');if(s&&typeof s==='object')saved=s;}catch(e){}
  function find(type,id){return (PLANES[type]||[]).find(s=>s.id===id);}
  function get(type){
    const list=PLANES[type];
    if(!list)return saved[type]||null;       // Panzer: Liste kennt nur LAND
    return find(type,saved[type])?saved[type]:list[0].id;
  }
  function set(type,id){saved[type]=id;try{localStorage.setItem(KEY,JSON.stringify(saved));}catch(e){}}

  /* ---------- Shader ---------- */
  const VERT_HEAD='uniform mat4 uTarnM;\nvarying vec3 vTarnP;\nvarying vec3 vTarnN;\n';
  const VERT_BODY='vTarnP=(uTarnM*vec4(transformed,1.)).xyz;\nvTarnN=normalize(mat3(uTarnM)*objectNormal);';
  const FRAG_HEAD=`
uniform vec3 uC1,uC2,uC3,uU,uSide,uKeep;
uniform vec4 uPar;   /* Größe, Trennlinie, Weichheit, Schwelle */
uniform float uRef;
#ifdef TARN_MARK
uniform sampler2D uMark;
#endif
varying vec3 vTarnP;
varying vec3 vTarnN;
float tHash(vec3 p){p=fract(p*.1031);p+=dot(p,p.zyx+31.32);return fract((p.x+p.y)*p.z);}
float tNoise(vec3 p){
  vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);
  return mix(mix(mix(tHash(i),tHash(i+vec3(1,0,0)),f.x),mix(tHash(i+vec3(0,1,0)),tHash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(tHash(i+vec3(0,0,1)),tHash(i+vec3(1,0,1)),f.x),mix(tHash(i+vec3(0,1,1)),tHash(i+vec3(1,1,1)),f.x),f.y),f.z);
}
/* Zellen mit geraden Kanten: Zufallswert der nächsten Zelle */
float tCell(vec3 p){
  vec3 b=floor(p-.5);float best=9.,id=0.;
  for(int i=0;i<2;i++)for(int j=0;j<2;j++)for(int k=0;k<2;k++){
    vec3 c=b+vec3(float(i),float(j),float(k));
    vec3 q=c+.12+.76*vec3(tHash(c),tHash(c+17.1),tHash(c+41.7))-p;
    float d=dot(q,q);if(d<best){best=d;id=tHash(c+5.3);}
  }
  return id;
}
vec3 tTop(vec3 p,float e){
  vec3 q=p*uPar.x;
  vec3 col=uC1;
#if TARN_KIND==1
  vec3 w=q+.55*vec3(tNoise(q*1.7+3.),tNoise(q*1.7+9.),tNoise(q*1.7+15.));
  col=mix(col,uC2,smoothstep(uPar.w-e,uPar.w+e,1.-tNoise(w*vec3(1.,1.3,.8)+4.2)));
  #ifdef TARN_THIRD
  col=mix(col,uC3,smoothstep(.66-e,.66+e,tNoise(w*1.15+31.7)));
  #endif
#elif TARN_KIND==2
  float h=tCell(q*vec3(1.25,.9,.85)+2.7);
  #ifdef TARN_THIRD
  col=h<.4?uC1:(h<.72?uC2:uC3);
  #else
  col=h<.55?uC1:uC2;
  #endif
#elif TARN_KIND==3
  /* Sprenkel: dichtes Fleckenfeld, stellenweise ausdünnend */
  float n=tNoise(q*3.1+1.3)*.72+tNoise(q*7.5+8.)*.28;
  col=mix(uC1,uC2,smoothstep(uPar.w-e*1.5,uPar.w+e*1.5,n+.22*(tNoise(q*.8)-.5)));
#elif TARN_KIND==4
  vec3 c=(floor(p*uPar.x*11.)+.5)/11.;
  float n=tNoise(c*1.45+2.)+.3*(tHash(floor(p*uPar.x*11.))-.5);
  float m=tNoise(c*2.1+19.)+.3*(tHash(floor(p*uPar.x*11.)+7.)-.5);
  if(n<.43)col=uC2;
  if(m>.6)col=uC3;
#elif TARN_KIND==5
  vec3 w=q*vec3(1.,.8,1.)+.6*vec3(tNoise(q*2.2),tNoise(q*2.2+7.),tNoise(q*2.2+13.));
  float n=tNoise(w*1.5+3.)*3.;
  float l=abs(fract(n)-.5);
  col=mix(uC1,uC2,1.-smoothstep(.05,.05+e*3.,l));
#endif
  return col;
}
`;
  const FRAG_BODY=`
{
  vec3 p=vTarnP,n=normalize(vTarnN);
  float e=.008+length(vViewPosition)*.0006;
  float lum=dot(diffuseColor.rgb,vec3(.333))/uRef;
  float det=clamp(lum,.55,1.18)*(.95+.1*tNoise(p*2.3));
  vec3 col=tTop(p,e);
#ifdef TARN_SIDE
  /* helle Rumpfseiten mit Sprenkeln, nach unten hin auslaufend */
  float side=1.-smoothstep(.5,.72,n.y);
  float spot=smoothstep(.6-e,.6+e,tNoise(p*uPar.x*3.6+22.)*.7+tNoise(p*uPar.x*8.)*.3+.14*smoothstep(-.1,.6,n.y));
  col=mix(col,mix(uSide,uC1,spot),side);
#endif
  float under=1.-smoothstep(uPar.y-uPar.z-e,uPar.y+uPar.z+e,n.y+.07*(tNoise(p*1.4)-.5));
  col=mix(col,uU,under)*det;
#ifdef TARN_MARK
  vec4 mk=texture2D(uMark,vUv);
  col=mix(col,pow(mk.rgb,vec3(2.2))*det,mk.a*step(0.,n.y));
#endif
#ifdef USE_COLOR
  float keep=1.-smoothstep(.015,.07,distance(vColor,uKeep));
  col=mix(col,vColor*diffuseColor.rgb,keep);
#endif
  diffuseColor.rgb=col;
}
`;
  const KINDS={flat:0,blob:1,splitter:2,flecken:3,digital:4,wellen:5};
  const lin=h=>new THREE.Color(h).convertSRGBToLinear();

  /* Neutrale Blechstruktur (Stöße, Nieten, Schmutz) aus dem vorhandenen Lackierer */
  const detailTex=()=>camoTex('#ffffff',['#ffffff'],'blob',90001);
  /* Hoheitszeichen, die beim Original in der Flügeltextur stecken */
  const marks={};
  function markFor(seed){
    if(!marks[seed])marks[seed]=canvasTex(1024,512,(g,w,h)=>{
      const size=seed===95?236:212,height=seed===11?278:seed===23?360:380;
      g.drawImage(markTex(seed===11?'rafWing':seed===23?'kreuz':'sun').image,689-size/2,251-height/2,size,height);
    });
    return marks[seed];
  }

  /* ---------- Bemalen ---------- */
  const cache=new Map();          // gleiche Flugzeuge teilen sich die Materialien
  function skinMaterial(type,scheme,mesh,src){
    const loft=!!(src.vertexColors&&mesh.geometry.attributes.color);
    const markSeed=[11,23,95].find(s=>src.map&&finishes.get(s)===src.map);
    const e=mesh.matrixWorld.elements.map(v=>v.toFixed(3)).join();
    const key=[type,scheme.id,e,loft,!!src.map,markSeed||0,src.side,src.flatShading].join('|');
    let m=cache.get(key);if(m)return m;
    const map=src.map?(mesh.userData.airfoil?detailTex():src.map):null;
    m=new THREE.MeshStandardMaterial({color:0xffffff,map,vertexColors:loft,side:src.side,flatShading:src.flatShading,
      roughness:scheme.g||(scheme.kind==='flat'?.5:.58),metalness:.16});
    const c=scheme.c,kind=KINDS[scheme.kind];
    const jetLike=scheme.d===undefined?-.3:scheme.d;
    const uni={
      uTarnM:{value:mesh.matrixWorld.clone()},
      uC1:{value:lin(c[0])},uC2:{value:lin(c[1]||c[0])},uC3:{value:lin(c[2]||c[0])},uU:{value:lin(scheme.u)},
      uSide:{value:lin(scheme.m||c[0])},
      uKeep:{value:new THREE.Color(PARTS[type].keep[0]===undefined?0xff00ff:PARTS[type].keep[0])},
      uPar:{value:new THREE.Vector4(scheme.s||.5,jetLike,scheme.w||.015,scheme.t||(scheme.kind==='flecken'?.55:.5))},
      uRef:{value:!map?1:(mesh.userData.airfoil?.86:.8)}
    };
    if(markSeed&&mesh.userData.airfoil)uni.uMark={value:markFor(markSeed)};
    let def='#define TARN_KIND '+kind+'\n';
    if(c.length>2)def+='#define TARN_THIRD\n';
    if(scheme.kind==='flecken'&&!scheme.top)def+='#define TARN_SIDE\n';
    if(uni.uMark)def+='#define TARN_MARK\n';
    m.onBeforeCompile=shader=>{
      Object.assign(shader.uniforms,uni);
      shader.vertexShader=VERT_HEAD+shader.vertexShader.replace('#include <project_vertex>',VERT_BODY+'\n#include <project_vertex>');
      /* objectNormal entsteht in beginnormal_vertex, also auch bei flacher Schattierung vorhanden */
      shader.fragmentShader=def+FRAG_HEAD+shader.fragmentShader.replace('#include <color_fragment>',FRAG_BODY);
    };
    m.customProgramCacheKey=()=>'tarn:'+def;
    m.userData.tarn=true;
    cache.set(key,m);return m;
  }
  /* einfarbige Teile: Haubenrahmen dunkel, Kühler und Bodenwanne in der Unterseitenfarbe */
  function plainMaterial(type,scheme,src,how){
    const key=[type,scheme.id,how,src.side,src.flatShading].join('|');
    let m=cache.get(key);
    if(!m){
      m=src.clone();
      if(how==='under')m.color.copy(lin(scheme.u));
      else{
        /* Rahmen in der dunkelsten Farbe: helle Streben sähen wie ein Drahtgitter aus */
        const sum=c=>c.r+c.g+c.b,dark=scheme.c.map(lin).sort((a,b)=>sum(a)-sum(b))[0];
        m.color.copy(dark).multiplyScalar(sum(dark)>.5?.4:.85);
      }
      cache.set(key,m);
    }
    return m;
  }

  /* Alle Teile der Außenhaut finden (nur beim ersten Mal, solange das Flugzeug unbeschädigt ist) */
  function collect(P,type){
    if(P.tarnMeshes)return P.tarnMeshes;
    const skip=new Set([P.interior,P.pilot,P.tailWheel,P.prop,...(P.gearLegs||[]),...(P.stores||[]),...(P.bombMeshes||[]),
      ...(P.props||[]).map(p=>p.g),...(P.glass||[]),...(P.burners||[])].filter(Boolean));
    const parts=PARTS[type],out=[],g=P.group;
    const pos=g.position.clone(),rot=g.quaternion.clone(),par=g.parent;
    g.parent=null;g.position.set(0,0,0);g.quaternion.identity();g.updateMatrixWorld(true);
    (function walk(o){
      if(skip.has(o))return;
      if(o.isMesh){
        const mat=o.material,geo=o.geometry;
        if(Array.isArray(mat))out.push({mesh:o,orig:mat,how:'skin'});
        else if(mat.isMeshStandardMaterial&&!mat.transparent){
          const hex=mat.color.getHex();
          if(mat.vertexColors&&geo.attributes.color)out.push({mesh:o,orig:mat,how:'skin'});
          else if(!mat.map&&(parts.skin.includes(hex)||geo.type.startsWith('Extrude')))out.push({mesh:o,orig:mat,how:'skin'});
          else if(!mat.map&&parts.under&&parts.under.includes(hex))out.push({mesh:o,orig:mat,how:'under'});
          else if(!mat.map&&parts.frame.includes(hex))out.push({mesh:o,orig:mat,how:'frame'});
        }
      }
      o.children.forEach(walk);
    })(g);
    /* Matrizen merken, dann die alte Lage wiederherstellen */
    for(const it of out)it.m=it.mesh.matrixWorld.clone();
    g.position.copy(pos);g.quaternion.copy(rot);g.parent=par;g.updateMatrixWorld(true);
    return P.tarnMeshes=out;
  }
  function paintPlane(P,type,id){
    if(!P||!PLANES[type])return P;
    const scheme=find(type,id)||PLANES[type][0];
    if((P.tarnId||'standard')===scheme.id){collect(P,type);P.tarnId=scheme.id;return P;}
    for(const it of collect(P,type)){
      if(!scheme.kind){it.mesh.material=it.orig;continue;}
      const held=it.mesh.matrixWorld;it.mesh.matrixWorld=it.m;
      const make=src=>it.how==='skin'?skinMaterial(type,scheme,it.mesh,src):plainMaterial(type,scheme,src,it.how);
      it.mesh.material=Array.isArray(it.orig)?it.orig.map(make):make(it.orig);
      it.mesh.matrixWorld=held;
    }
    P.tarnId=scheme.id;return P;
  }

  /* ---------- Auswahlzeile im Hangar ---------- */
  let box=null;
  function swatch(s){
    const cv=document.createElement('canvas');cv.width=72;cv.height=56;
    const g=cv.getContext('2d'),r=mulberry(s.id.length*97+s.colors.join('').length+(s.colors[0].charCodeAt(2)||1)*13);
    const c=s.c||s.colors.slice(0,-1),u=s.u||s.colors[s.colors.length-1],H=40,kind=s.kind||'blob';
    g.fillStyle=c[0];g.fillRect(0,0,72,H);
    if(kind==='blob'){
      for(let i=0;i<7;i++){g.fillStyle=c[1+i%Math.max(1,c.length-1)]||c[0];g.beginPath();g.ellipse(r()*72,r()*H,7+r()*12,4+r()*8,r()*3,0,7);g.fill();}
    }else if(kind==='splitter'){
      for(let i=0;i<9;i++){g.fillStyle=c[1+i%Math.max(1,c.length-1)]||c[0];const x=r()*72,y=r()*H;g.beginPath();g.moveTo(x-16,y+r()*8);g.lineTo(x+r()*6,y-14);g.lineTo(x+15,y+r()*14-4);g.fill();}
    }else if(kind==='flecken'){
      g.fillStyle=c[1];for(let i=0;i<70;i++){g.beginPath();g.arc(r()*72,r()*H,1+r()*2.6,0,7);g.fill();}
    }else if(kind==='digital'){
      for(let x=0;x<72;x+=6)for(let y=0;y<H;y+=6){const n=vnoise(x/17+3,y/13+1)+.35*(r()-.5);g.fillStyle=n<.43?c[1]:n>.62?c[2]:c[0];g.fillRect(x,y,6,6);}
    }else if(kind==='wellen'){
      g.strokeStyle=c[1];g.lineWidth=2.5;for(let j=0;j<4;j++){g.beginPath();for(let x=0;x<=72;x+=3){const y=5+j*11+5*Math.sin(x/7+j*2)+2*Math.sin(x/3);x?g.lineTo(x,y):g.moveTo(x,y);}g.stroke();}
    }else{
      const gr=g.createLinearGradient(0,0,72,H);gr.addColorStop(.3,'rgba(255,255,255,0)');gr.addColorStop(.5,'rgba(255,255,255,.2)');gr.addColorStop(.7,'rgba(255,255,255,0)');g.fillStyle=gr;g.fillRect(0,0,72,H);
    }
    g.fillStyle=u;g.fillRect(0,H,72,56-H);
    return cv;
  }
  function showPicker(list,currentId,onPick){
    const menu=document.getElementById('menuL');if(!menu||!list||!list.length)return hidePicker();
    if(!box){
      box=document.createElement('div');box.id='tarnPick';box.setAttribute('role','group');box.setAttribute('aria-label','Tarnung');
      box.innerHTML='<div class="tarnHead"><b>Tarnung</b><span aria-live="polite"></span></div><div class="tarnList"></div>';
      menu.appendChild(box);
      /* Die Seite unterbindet Wischen global; die Farbfelder dürfen quer scrollen */
      box.addEventListener('touchmove',e=>e.stopPropagation(),{passive:true});
    }
    box.hidden=false;
    const row=box.querySelector('.tarnList'),label=box.querySelector('.tarnHead span');
    const cur=list.find(s=>s.id===currentId)||list[0];
    label.textContent=cur.name;
    row.textContent='';
    for(const s of list){
      const b=document.createElement('button');b.type='button';b.dataset.camo=s.id;
      const on=s===cur;b.className=on?'on':'';b.title=s.name;
      b.setAttribute('aria-label','Tarnung '+s.name);b.setAttribute('aria-pressed',String(on));
      b.appendChild(swatch(s));
      b.onclick=()=>{
        const left=row.scrollLeft;
        showPicker(list,s.id,onPick);row.scrollLeft=left;
        if(onPick)onPick(s.id);
      };
      row.appendChild(b);
      if(on)requestAnimationFrame(()=>{
        const l=b.offsetLeft-row.offsetLeft;
        if(l<row.scrollLeft||l+b.offsetWidth>row.scrollLeft+row.clientWidth)row.scrollLeft=l-8;
      });
    }
  }
  function hidePicker(){if(box)box.hidden=true;}
  function planePicker(type){
    showPicker(PLANES[type],get(type),id=>{set(type,id);if(hangar.type===type)paintPlane(hangar.plane,type,id);});
  }

  /* ---------- Einhängen ---------- */
  let roll=null,ready=false;       // roll: gemeinsame Wahl für eine Rotte bzw. ein Bomberpaar
  function botScheme(type){
    const list=PLANES[type];if(!list)return null;
    const pick=()=>list[Math.floor(Math.random()*list.length)].id;
    return roll?(roll[type]||(roll[type]=pick())):pick();
  }
  function together(fn){
    return function(...a){const old=roll;roll=old||{};try{return fn.apply(this,a);}finally{roll=old;}};
  }
  function init(){
    if(ready)return;ready=true;
    const build=buildPlane,show=hangarSetPlane,bomber=makeBomber;
    buildPlane=function(type,opts){
      const P=build(type,opts);
      const bot=opts&&opts.combat&&!opts.cockpit;
      return paintPlane(P,P.type,bot?botScheme(P.type):get(P.type));
    };
    hangarSetPlane=function(type){
      show(type);
      paintPlane(hangar.plane,hangar.type,get(hangar.type));
      planePicker(hangar.type);
    };
    makeBomber=function(kind,y,idx){
      const b=bomber(kind,y,idx);paintPlane(b.P,kind,botScheme(kind));return b;
    };
    spawnPair=together(spawnPair);
    spawnBomberPair=together(spawnBomberPair);
    window.__tarn={PLANES,get,set,paintPlane,
      hangarPlane:()=>hangar.plane,
      cam:v=>Object.assign(hangar,{ang:v.a,tilt:v.b,zoom:v.z}),
      /* Tarnung im Hangar setzen wie per Klick */
      pick(type,id){set(type,id);hangarSetPlane(type);},
      bots:()=>game.bots.map(b=>[b.ac.type,b.ac.P.tarnId]),
      player:()=>game.player&&game.player.P.tarnId,
      bombers:()=>game.bombers.map(b=>[b.kind,b.P.tarnId]),
      parked:()=>airfield.parked&&airfield.parked.children.length,
      info:()=>({calls:renderer.info.render.calls,programs:renderer.info.programs.length,materials:cache.size})};
  }

  return {PLANES,paintPlane,showPicker,hidePicker,get,set,init};
})();
