/* ============================================================
   PANZERUNG: Durchschlag, Winkel, Abnutzung, Module
   Reine Rechnung ohne THREE. Im Spiel nach panzerdaten.js eingebunden, in Node testbar.
   ============================================================ */
const ZELLE=.12,          // Raster der Abnutzung (m)
  R_VOLL=.09,R_RAND=.25,   // voller Schaden bis R_VOLL, weich auslaufend bis R_RAND
  ABPRALL=80;              // Grad, ab denen der Pfeil abprallt
/* Panzergranate (apcbc): Schräge wirkt stärker, früher Abpraller, größerer Krater */
const AP={exp:1.35,ab1:68,ab2:72,voll:.12,rand:.30,era:.05};
const EXTERN={kette:1,rohr:1,optik:1};
const penAt=(round,dist)=>Math.max(0,round.pen0-round.loss*dist/1000);

const vsub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]];
const vdot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2];
const vcross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]];
const vlen=a=>Math.hypot(a[0],a[1],a[2]);
const vnorm=a=>{const l=vlen(a)||1;return[a[0]/l,a[1]/l,a[2]/l];};
const vmad=(o,d,t)=>[o[0]+d[0]*t,o[1]+d[1]*t,o[2]+d[2]*t];

/* Platte vorbereiten: Normale, Kanten, Abnutzungs- und Elementraster */
function prepPlate(p){
  const q=p.q,n=vnorm(vcross(vsub(q[2],q[0]),vsub(q[3],q[1])));
  const lu=(vlen(vsub(q[1],q[0]))+vlen(vsub(q[2],q[3])))/2,lv=(vlen(vsub(q[3],q[0]))+vlen(vsub(q[2],q[1])))/2;
  const P={p,n,lu,lv,c:vdot(n,q[0]),cu:Math.max(1,Math.ceil(lu/ZELLE)),cv:Math.max(1,Math.ceil(lv/ZELLE)),
    edge:[0,1,2,3].map(i=>vcross(n,vsub(q[(i+1)&3],q[i]))),nu:0,nv:0,cond:null,tiles:null};
  if(p.kind==='basis'){P.cond=new Float32Array(P.cu*P.cv).fill(1);}
  else{
    const t=p.tile||[.3,.3];
    P.nu=Math.max(1,Math.round(vlen(vsub(q[1],q[0]))/t[0]));P.nv=Math.max(1,Math.round(vlen(vsub(q[3],q[0]))/t[1]));
    P.tiles=new Float32Array(P.nu*P.nv).fill(1);
  }
  return P;
}
/* (u,v) eines Punktes auf der Platte (umgekehrte bilineare Abbildung, Newton) */
function uvOf(P,x){
  const q=P.p.q;let u=.5,v=.5;
  for(let i=0;i<6;i++){
    const f=[0,0,0],a=[0,0,0],b=[0,0,0];
    for(let k=0;k<3;k++){
      f[k]=(q[0][k]*(1-u)+q[1][k]*u)*(1-v)+(q[3][k]*(1-u)+q[2][k]*u)*v-x[k];
      a[k]=(q[1][k]-q[0][k])*(1-v)+(q[2][k]-q[3][k])*v;
      b[k]=(q[3][k]-q[0][k])*(1-u)+(q[2][k]-q[1][k])*u;
    }
    const aa=vdot(a,a),bb=vdot(b,b),ab=vdot(a,b),fa=vdot(f,a),fb=vdot(f,b),det=aa*bb-ab*ab;
    if(!det)break;
    u-=(fa*bb-fb*ab)/det;v-=(fb*aa-fa*ab)/det;
    if(i>1&&Math.abs(fa)+Math.abs(fb)<1e-6)break;
  }
  return[u<0?0:u>.9999?.9999:u,v<0?0:v>.9999?.9999:v];
}
/* Schnitt Strahl/Viereck; liefert t oder -1 */
function hitQuad(P,o,d){
  const den=vdot(P.n,d);if(den>-1e-6)return -1;      // nur von außen
  const t=(P.c-vdot(P.n,o))/den;if(t<0)return -1;
  const x=o[0]+d[0]*t,y=o[1]+d[1]*t,z=o[2]+d[2]*t,q=P.p.q;
  for(let i=0;i<4;i++){const e=P.edge[i];if(e[0]*(x-q[i][0])+e[1]*(y-q[i][1])+e[2]*(z-q[i][2])<-1e-5)return -1;}
  return t;
}
/* Schnitt Strahl/Kasten; Eintritt t oder -1 */
function hitBox(m,o,d){
  let a=0,b=1e9;
  for(let k=0;k<3;k++){
    if(Math.abs(d[k])<1e-9){if(o[k]<m.min[k]||o[k]>m.max[k])return -1;continue;}
    let t0=(m.min[k]-o[k])/d[k],t1=(m.max[k]-o[k])/d[k];
    if(t0>t1){const s=t0;t0=t1;t1=s;}
    if(t0>a)a=t0;if(t1<b)b=t1;if(a>b)return -1;
  }
  return a;
}
function armorData(type){
  const A=typeof ARMOR!=='undefined'?ARMOR:require('./panzerdaten.js').ARMOR;
  return A[type];
}
function makeArmorState(type,data){
  const d=data||armorData(type);
  return{type,data:d,plates:d.plates.map(prepPlate),byId:Object.fromEntries(d.plates.map((p,i)=>[p.id,i]))};
}
/* Zustand (0,1..1) einer Basisplatte an einem Punkt */
function cellAt(P,uv){return Math.floor(uv[0]*P.cu)+P.cu*Math.floor(uv[1]*P.cv);}
function tileAt(P,uv){return Math.floor(uv[0]*P.nu)+P.nu*Math.floor(uv[1]*P.nv);}
/* Treffer in die Zellen um den Punkt eintragen */
function wear(P,uv,k,voll,rand){
  const RV=voll||R_VOLL,RR=rand||R_RAND;
  const du=P.lu/P.cu,dv=P.lv/P.cv,iu=uv[0]*P.cu,iv=uv[1]*P.cv,ru=Math.ceil(RR/du),rv=Math.ceil(RR/dv);
  for(let j=Math.max(0,Math.floor(iv)-rv);j<=Math.min(P.cv-1,Math.floor(iv)+rv);j++)
    for(let i=Math.max(0,Math.floor(iu)-ru);i<=Math.min(P.cu-1,Math.floor(iu)+ru);i++){
      const r=Math.hypot((i+.5-iu)*du,(j+.5-iv)*dv);
      const f=r<=RV?1:r>=RR?0:1-(r-RV)/(RR-RV);
      if(f>0){const c=i+P.cu*j;P.cond[c]=Math.max(.1,P.cond[c]*(1-k*f));}
    }
}
/* ---------- Schuss auswerten ----------
   rays={hull:{o,d},turret:{o,d},gun:{o,d}}: derselbe Strahl in jedem Rahmen (d normiert).
   dry:true ändert nichts (Anzeige). typ:'apcbc' = Panzergranate, sonst Pfeil. */
function resolveShot(state,rays,pen,opts){
  const dry=!!(opts&&opts.dry),rng=(opts&&opts.rng)||Math.random,ap=!!(opts&&opts.typ==='apcbc');
  const exp=ap?AP.exp:1,ab=ap?AP.ab1:ABPRALL;
  const wv=ap?AP.voll:R_VOLL,wr=ap?AP.rand:R_RAND,wearK=()=>ap?.25+rng()*.1:.35+rng()*.15;
  const ev=[];state._rays=rays;                           // für die Splitter
  for(let i=0;i<state.plates.length;i++){
    const P=state.plates[i],r=rays[P.p.frame];if(!r)continue;
    const t=hitQuad(P,r.o,r.d);if(t>=0)ev.push({t,P,r,o:P.p.kind==='era'?0:P.p.kind==='nera'?1:2});
  }
  const mods=state.data.modules;
  for(let i=0;i<mods.length;i++){
    const m=mods[i],r=rays[m.frame];if(!r)continue;
    const t=hitBox(m,r.o,r.d);if(t>=0)ev.push({t,m,r,o:3});
  }
  ev.sort((a,b)=>a.t-b.t||a.o-b.o);
  const res={result:'daneben',steps:[],rest:pen,hit:null,modules:[],frags:[]};
  let stopped=false,ricochet=false,passed=null,passedInner=null,inner=false,touched=false;
  for(const e of ev){
    if(e.m){
      const m=e.m,ext=EXTERN[m.typ];
      if(!ext&&!passed)continue;                       // innen: erst nach der Panzerung
      const dmg=m.hp*(.7+rng()*.6)*Math.min(1,.45+res.rest/300);
      res.modules.push({id:m.id,dmg:dry?0:dmg});
      if(!ext){if(!inner){inner=true;passedInner=passed;}res.rest=Math.max(0,res.rest-35);}
      else{touched=true;if(!res.hit)res.hit={frame:m.frame,p:vmad(e.r.o,e.r.d,e.t)};res.rest=Math.max(0,res.rest-15);}
      if(res.rest<=0){res.rest=0;break;}
      continue;
    }
    const P=e.P,p=P.p,r=e.r,cos=Math.min(1,-vdot(P.n,r.d)),theta=Math.acos(cos)*180/Math.PI;
    const x=vmad(r.o,r.d,e.t),uv=uvOf(P,x);
    if(theta>ab&&p.kind!=='basis')continue;
    if(!res.hit)res.hit={frame:p.frame,p:x};
    const step={plate:p.id,name:p.name,kind:p.kind,theta,ke:p.ke,zustand:1,los:0,penVor:res.rest,penNach:res.rest};
    if(p.kind==='era'){
      const k=tileAt(P,uv);if(P.tiles[k]<=0)continue;    // verbraucht: kein Schutz mehr
      res.rest*=1-(ap?Math.min(AP.era,p.cut):p.cut);
      if(!dry){
        P.tiles[k]=0;
        const iu=k%P.nu,iv=(k/P.nu)|0;                  // Nachbarn können mitgehen
        for(const [a,b] of [[1,0],[-1,0],[0,1],[0,-1]])
          if(iu+a>=0&&iu+a<P.nu&&iv+b>=0&&iv+b<P.nv&&rng()<.14)P.tiles[iu+a+P.nu*(iv+b)]=0;
      }
      step.penNach=res.rest;step.los=step.penVor-res.rest;res.steps.push(step);continue;
    }
    if(p.kind==='nera'){
      const k=tileAt(P,uv),z=P.tiles[k],eff=p.ke*z/Math.pow(cos,exp);
      step.zustand=z;step.los=eff;
      if(!dry)P.tiles[k]=Math.max(.05,z*.55);
      if(res.rest>eff){res.rest-=eff;step.penNach=res.rest;res.steps.push(step);continue;}
      res.rest=0;step.penNach=0;res.steps.push(step);stopped=true;break;
    }
    const z=P.cond[cellAt(P,uv)],eff=p.ke*z/Math.pow(Math.max(cos,.02),exp);
    step.zustand=z;step.los=eff;
    /* Panzergranate: zwischen 68° und 72° Glückssache */
    const prall=ap?theta>=AP.ab2||(theta>AP.ab1&&(dry?theta>70:rng()<(theta-AP.ab1)/(AP.ab2-AP.ab1))):theta>ABPRALL;
    if(prall){
      if(!dry)wear(P,uv,.08,wv,wr);
      res.rest=0;step.penNach=0;res.steps.push(step);ricochet=true;break;
    }
    if(!dry)wear(P,uv,wearK(),wv,wr);
    if(res.rest>eff){
      res.rest-=eff;step.penNach=res.rest;res.steps.push(step);
      passed={P,r,t:e.t,frame:p.frame,x};continue;
    }
    res.rest=0;step.penNach=0;res.steps.push(step);stopped=true;break;
  }
  if(inner)res.result='durchschlag';
  else if(ricochet)res.result='abpraller';
  else if(stopped)res.result='gestoppt';
  else if(passed)res.result='durchschlag';
  else if(touched)res.result='gestoppt';
  if(res.result==='durchschlag'&&!dry)fragments(state,res,passedInner||passed,rng,ap);
  return res;
}
/* Splitterkegel hinter der durchschlagenen Platte. Rahmenunabhängig: seitlich/hoch aus Flugrichtung und Senkrechte. */
/* ap: Sprengladung platzt 1 bis 2 m hinter der Platte: breiter Kegel, mehr Schaden */
function fragments(state,res,at,rng,ap){
  if(!at)return;
  const n=ap?22:Math.round(7+Math.min(9,res.rest/60)),mods=state.data.modules,hits={};
  const weit=ap?1.7:.8,tief=ap?1+rng():0;
  for(let i=0;i<n;i++){
    const a=(rng()-.5)*weit,b=(rng()-.5)*weit,len=.8+rng()*1.8;
    let best=null,bt=len,from=null,dir=null;
    for(const m of mods){
      if(EXTERN[m.typ])continue;
      const r=state._rays[m.frame];if(!r)continue;
      const d=r.d,side=vnorm(vcross(d,[0,1,0])),up=vcross(side,d);
      const fd=vnorm([d[0]+side[0]*a+up[0]*b,d[1]+side[1]*a+up[1]*b,d[2]+side[2]*a+up[2]*b]);
      const o=vmad(r.o,r.d,at.t+.02+tief),t=hitBox(m,o,fd);
      if(t>=0&&t<bt){bt=t;best=m;}
    }
    const r=state._rays[at.frame],d=r.d,side=vnorm(vcross(d,[0,1,0])),up=vcross(side,d);
    dir=vnorm([d[0]+side[0]*a+up[0]*b,d[1]+side[1]*a+up[1]*b,d[2]+side[2]*a+up[2]*b]);
    from=vmad(r.o,r.d,at.t+tief);
    res.frags.push({frame:at.frame,from,to:vmad(from,dir,best?bt+.15:len),id:best?best.id:null});
    if(best)hits[best.id]=(hits[best.id]||0)+best.hp*(.18+rng()*.3)*(ap?1.4:1);
  }
  if(ap){                                              // Druckwelle um den Sprengpunkt
    for(const m of mods){
      if(EXTERN[m.typ])continue;
      const r=state._rays[m.frame];if(!r)continue;
      const c=vmad(r.o,r.d,at.t+tief),q=[0,1,2].map(k=>Math.max(m.min[k],Math.min(m.max[k],c[k]))),dist=vlen(vsub(q,c));
      if(dist<.8)hits[m.id]=(hits[m.id]||0)+m.hp*(1-dist/.8)*.7;
    }
  }
  for(const id in hits){
    const e=res.modules.find(m=>m.id===id);
    if(e)e.dmg+=hits[id];else res.modules.push({id,dmg:hits[id]});
  }
}
/* ---------- Schäden an Modulen und Besatzung ---------- */
const ROLLEN=[['fahrer',/fahrer/i],['richt',/richt/i],['lade',/lade/i],['komm',/komm/i]];
function makeDamage(type,data){
  const d=data||armorData(type),mods={};
  for(const m of d.modules){
    const rolle=m.typ==='crew'?(ROLLEN.find(r=>r[1].test(m.name+' '+m.id))||[''])[0]:'';
    mods[m.id]={m,hp:m.hp,max:m.hp,rolle,ersatz:0,weg:false};
  }
  return{mods,tot:false,ursache:'',turmFliegt:false,brand:0};
}
const crewAlive=D=>Object.values(D.mods).filter(x=>x.m.typ==='crew'&&x.hp>0).length;
function die(D,why,toss){if(D.tot)return;D.tot=true;D.ursache=why;D.turmFliegt=!!toss;}
/* Treffer anwenden; liefert Ereignisse [{typ,id,name}] */
function applyHits(D,list,rng){
  const R=rng||Math.random,ev=[];
  for(const h of list){
    const s=D.mods[h.id];if(!s||s.weg||h.dmg<=0)continue;
    const t=s.m.typ,before=s.hp;s.hp=Math.max(0,s.hp-h.dmg);
    const share=h.dmg/s.max;
    if(t==='munition'){
      if(share>=.5||(share>=.15&&R()<.35)){
        s.weg=true;s.hp=0;
        if(s.m.blowout)ev.push({typ:'ausblasen',id:h.id,name:s.m.name});
        else{ev.push({typ:'explosion',id:h.id,name:s.m.name});die(D,'Munition explodiert',true);}
      }else ev.push({typ:'getroffen',id:h.id,name:s.m.name});
      continue;
    }
    if(t==='kraftstoff'&&share>.3&&R()<.22&&!D.brand){D.brand=9;ev.push({typ:'brand',id:h.id,name:s.m.name});}
    if(before>0&&s.hp<=0)ev.push({typ:t==='crew'?'gefallen':'ausfall',id:h.id,name:s.m.name});
    else ev.push({typ:'getroffen',id:h.id,name:s.m.name});
    if(t==='crew'&&before>0&&s.hp<=0&&s.rolle)s.ersatz=7;
  }
  if(!D.tot&&crewAlive(D)<2)die(D,'Besatzung ausgefallen',false);
  return ev;
}
/* Leistung aus dem Zustand: 0..1 */
function abilities(D){
  let motor=1,turm=1,schuss=true,fahren=true,optik=true,lade=1,kettenL=true,kettenR=true;
  for(const id in D.mods){
    const s=D.mods[id],t=s.m.typ,f=s.hp/s.max;
    if(t==='motor'||t==='getriebe'){if(f<=0)fahren=false;else if(f<.6)motor=Math.min(motor,.5);}
    else if(t==='kette'){if(f<=0){if((s.m.min[0]+s.m.max[0])<0)kettenL=false;else kettenR=false;}}
    else if(t==='turmantrieb'){if(f<=0)turm=.12;else if(f<.6)turm=Math.min(turm,.45);}
    else if(t==='verschluss'||t==='rohr'){if(f<=0)schuss=false;}
    else if(t==='optik'){if(f<=0)optik=false;}
    else if(t==='crew'&&f<=0){
      lade*=1.18;
      if(s.ersatz>0){
        if(s.rolle==='fahrer')fahren=false;
        else if(s.rolle==='richt'){turm=0;schuss=false;}
        else if(s.rolle==='lade')schuss=false;
      }
    }
  }
  if(!kettenL||!kettenR)fahren=false;
  return{motor,turm,schuss,fahren,optik,lade,kettenL,kettenR};
}
/* Zeit läuft: Ersatzbesatzung, Brand, Reparatur im Stillstand */
function tickDamage(D,dt,still){
  const ev=[];
  if(D.tot)return ev;
  for(const id in D.mods){
    const s=D.mods[id];
    if(s.ersatz>0){s.ersatz-=dt;if(s.ersatz<=0){s.ersatz=0;ev.push({typ:'ersatz',id,name:s.m.name});}}
    if(still&&!s.weg&&s.m.typ!=='crew'&&s.m.typ!=='munition'&&s.hp<s.max*.6){
      const old=s.hp;s.hp=Math.min(s.max*.7,s.hp+s.max*dt/14);
      if(old<=0&&s.hp>0)ev.push({typ:'repariert',id,name:s.m.name});
    }
  }
  if(D.brand>0){
    D.brand-=dt;
    for(const id in D.mods){const s=D.mods[id];if(s.m.typ==='motor')s.hp=Math.max(0,s.hp-s.max*dt*.04);}
    if(D.brand<=0){D.brand=0;ev.push({typ:'geloescht'});}
  }
  return ev;
}
const PANZERUNG={penAt,makeArmorState,resolveShot,uvOf,makeDamage,applyHits,abilities,tickDamage,crewAlive,ABPRALL,AP};
if(typeof module!=='undefined')module.exports=PANZERUNG;
