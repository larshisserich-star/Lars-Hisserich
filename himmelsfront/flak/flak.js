/* ============================================================
   FLAK: Bodenziele und Luft-Boden für die Jets, Flakpanzer als Gegner und zum Selberfahren
   Läuft innerhalb von GAME(), nach LAND. Benutzt Welt, Flugzeuge, Partikel und Ton von dort.

   Schnittstelle für die Aufhängung (HANGAR): Die Luft-Boden-Waffen sind normale Einträge in P.stores.
   fitStores(P,mix) ist hier eingepackt und setzt die Stationen zwischen Radar und Infrarot auf
   userData.kind='agm' (userData.label = Name, visible = geladen, scale = Größe). Position und Träger
   dürfen andere Module setzen. Beim Start kopiert launchAgm den Eintrag (Weltposition, darf also in einem Träger hängen).
   ============================================================ */
const FLAK=(()=>{
'use strict';
const wrapA=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a;};
const ap=(v,t,s)=>Math.abs(t-v)<=s?t:v+(t>v?s:-s);
const L=()=>typeof LAND!=='undefined'?LAND:null;
const vet=()=>settings.diff==='veteran';

/* ---------- Gelände: genau das sichtbare 51-m-Netz (gleiche Diagonale wie PlaneGeometry) ---------- */
let TG=null;
function hT(x,z){
  if(!TG){const g=world.terrain.geometry,seg=g.parameters.widthSegments;TG={s:seg,step:TS/seg,a:g.attributes.position.array};}
  const s=TG.s,n=s+1;
  let fx=(x+HALF)/TG.step,fz=(z+HALF)/TG.step;
  fx=fx<0?0:fx>s-1e-4?s-1e-4:fx;fz=fz<0?0:fz>s-1e-4?s-1e-4:fz;
  const ix=fx|0,iz=fz|0;fx-=ix;fz-=iz;
  const a=TG.a,i=(ix+n*iz)*3+1,b=a[i+n*3],d=a[i+3];
  let h;
  if(fx+fz<=1){const h0=a[i];h=h0+(d-h0)*fx+(b-h0)*fz;}
  else{const c=a[i+n*3+3];h=c+(b-c)*(1-fx)+(d-c)*(1-fz);}
  return h+slabH(x,z);
}
const slopeAt=(x,z)=>Math.hypot(hT(x+6,z)-hT(x-6,z),hT(x,z+6)-hT(x,z-6))/12;
/* Sichtlinie nur über das Gelände (Flugzeuge sind weit über Häusern und Bäumen) */
function los(a,b){
  const dx=b.x-a.x,dy=b.y-a.y,dz=b.z-a.z,len=Math.hypot(dx,dy,dz),n=Math.min(90,Math.ceil(len/60));
  for(let i=1;i<n;i++){const k=i/n;if(a.y+dy*k<hT(a.x+dx*k,a.z+dz*k)-.5)return false;}
  return true;
}
/* Freies, flaches Gelände abseits von Orten, Wald, Meer und Flugplätzen */
function goodGround(x,z){
  if(Math.abs(x)>5000||Math.abs(z)>5000||z<coastZ(x)+280)return false;
  if(hT(x,z)<3||slopeAt(x,z)>.15||woodAt(x,z)>.32)return false;
  for(const v of VILLAGES)if(Math.hypot(x-v[0],z-v[1])<v[2]+40)return false;
  if(Math.hypot(x-AFX,z-AFZ)<1100||Math.hypot(x-EFX,z-EFZ)<800)return false;
  return true;
}

/* ---------- Modelle: aus LAND, sonst schlichter Ersatz ---------- */
const std2=(c)=>new THREE.MeshLambertMaterial({color:c,flatShading:true});
function stubModel(type){
  const flak=type==='gepard'||type==='tunguska',west=type==='gepard'||/leo|abrams|merkava|tiger/.test(type);
  const group=new THREE.Group(),hull=new THREE.Group(),turret=new THREE.Group(),gun=new THREE.Group(),barrel=new THREE.Group();
  const body=std2(west?0x55603f:0x4f5a3a),dk=std2(0x22241f);
  const box=(w,h,d,m,x,y,z,p)=>{const o=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),m);o.position.set(x,y,z);p.add(o);return o;};
  group.add(hull);hull.add(turret);turret.add(gun);gun.add(barrel);
  box(3.5,.9,7,body,0,1.15,0,hull);box(.7,.8,7.1,dk,-1.55,.45,0,hull);box(.7,.8,7.1,dk,1.55,.45,0,hull);
  turret.position.set(0,1.6,.3);box(2.6,.9,flak?3:3.4,body,0,.45,0,turret);
  gun.position.set(0,.55,flak?-.4:-1.5);
  const muzzles=flak?[[-1.55,0,-3.6],[1.55,0,-3.6]]:[[0,0,-4.6]];
  for(const m of muzzles){box(.16,.16,4.4,dk,m[0],0,-1.6,barrel);if(flak)box(.5,.5,1.3,body,m[0],0,.3,barrel);}
  let radar=null;
  if(flak){radar=new THREE.Group();radar.position.set(0,1.35,1.2);turret.add(radar);box(1.9,.5,.12,dk,0,0,0,radar);box(.1,.55,.1,dk,0,-.35,0,radar);}
  return{group,hull,turret,gun,barrel,radar,muzzles,sams:[],tracks:null,wheels:null,mats:[body,dk],radius:4};
}
const FALLBACK_POS={};
function makeModel(type){
  const l=L();
  if(l&&l.ctx&&l.ctx.buildModel){
    try{
      const cl=l.CAMOS&&l.CAMOS[type],camo=cl?cl[Math.floor(Math.random()*cl.length)].id:undefined;
      return l.ctx.buildModel(type,camo);
    }catch(e){console.warn('FLAK: Modell '+type+' fehlt',e);}
  }
  return stubModel(type);
}
function disposeModel(m){
  if(m.group.parent)m.group.parent.remove(m.group);
  m.group.traverse(o=>{if(o.geometry)o.geometry.dispose();const x=o.material;if(x)(Array.isArray(x)?x:[x]).forEach(y=>{if(y.map)y.map.dispose();y.dispose();});});
}
function sideTanks(side){
  const l=L(),def={west:['leo2a6','leo2a8','abrams','merkava4'],ost:['t90m','t14']};
  if(!l||!l.TANKS)return def[side];
  const a=Object.keys(l.TANKS).filter(k=>{const t=l.TANKS[k];return(t.side||'west')===side&&(t.epoche||'modern')==='modern'&&t.klasse!=='flak';});
  return a.length?a:def[side];
}

/* ---------- Leuchtspur: eine Instanz-Mesh, feste Puffer ---------- */
function Tracers(cap,color,w,len,grav){
  const geo=new THREE.BoxGeometry(w,w,len);
  const mesh=new THREE.InstancedMesh(geo,new THREE.MeshBasicMaterial({color,fog:false,transparent:true,opacity:.95,blending:THREE.AdditiveBlending,depthWrite:false}),cap);
  mesh.frustumCulled=false;mesh.count=0;mesh.renderOrder=4;world.scene.add(mesh);
  const P=new Float32Array(cap*3),V=new Float32Array(cap*3),T=new Float32Array(cap),D=new Float32Array(cap);
  const dm=new THREE.Object3D(),d=V3(0,0,0),z=V3(0,0,1),a=V3(0,0,0),b=V3(0,0,0);
  let n=0;
  const kill=i=>{n--;if(i!==n){for(let k=0;k<3;k++){P[i*3+k]=P[n*3+k];V[i*3+k]=V[n*3+k];}T[i]=T[n];D[i]=D[n];}};
  return{
    mesh,get count(){return n;},
    spawn(p,v,life,data){
      if(n>=cap)kill(0);
      P[n*3]=p.x;P[n*3+1]=p.y;P[n*3+2]=p.z;V[n*3]=v.x;V[n*3+1]=v.y;V[n*3+2]=v.z;T[n]=life;D[n]=data||0;n++;
    },
    /* hit(a,b,data,v,left) gibt true zurück, wenn das Geschoss verbraucht ist */
    update(dt,hit){
      for(let i=n-1;i>=0;i--){
        T[i]-=dt;
        a.set(P[i*3],P[i*3+1],P[i*3+2]);V[i*3+1]-=grav*dt;
        d.set(V[i*3],V[i*3+1],V[i*3+2]);b.copy(a).addScaledVector(d,dt);
        if(hit&&hit(a,b,D[i],d,T[i])){kill(i);continue;}
        if(b.y<hT(b.x,b.z)){
          if(Math.random()<.5)particles.emit(b.x,b.y+.5,b.z,0,rnd(3,8),0,rnd(.4,.8),1.5,5,C_DUST0,C_DUST1,4,1);
          kill(i);continue;
        }
        if(T[i]<=0){kill(i);continue;}
        P[i*3]=b.x;P[i*3+1]=b.y;P[i*3+2]=b.z;
      }
      for(let i=0;i<n;i++){
        dm.position.set(P[i*3],P[i*3+1],P[i*3+2]);d.set(V[i*3],V[i*3+1],V[i*3+2]).normalize();
        dm.quaternion.setFromUnitVectors(z,d);dm.updateMatrix();mesh.setMatrixAt(i,dm.matrix);
      }
      mesh.count=n;mesh.instanceMatrix.needsUpdate=true;
    },
    clear(){n=0;mesh.count=0;}
  };
}
/* Abstand Punkt–Strecke */
const _s=V3(0,0,0),_t=V3(0,0,0),_near=V3(0,0,0);
function segDist(a,b,c){
  _s.copy(b).sub(a);const l=_s.lengthSq();
  const k=l>0?clamp(_t.copy(c).sub(a).dot(_s)/l,0,1):0;
  return _near.copy(a).addScaledVector(_s,k).distanceTo(c);
}
const _a=V3(0,0,0),_b=V3(0,0,0),_c=V3(0,0,0),_d=V3(0,0,0);

/* ============================================================
   TEIL 1: Bodenziele im Jet-Test
   ============================================================ */
const G={units:[],total:0,killed:0,next:0,time:0,grace:0,on:false,tr:null,warn:false,wave:0,msgQ:'',msgT:0};
const AGM={f16:'AGM-65 Maverick',f14:'AGM-65 Maverick',mig29:'Ch-29T',mig31:'Ch-58'};
const AGM_SHORT={f16:'AGM-65',f14:'AGM-65',mig29:'Ch-29T',mig31:'Ch-58'};
/* Zusätzliche Bestückungen: [Radar, IR, Radarname], Anzahl Luft-Boden steht daneben */
const AGM_MIX={
  f14:{boden:[[4,2,'AIM-54 Phoenix'],2],cas:[[2,2,'AIM-54 Phoenix'],4]},
  mig31:{boden:[[4,2,'R-33'],2],cas:[[2,2,'R-33'],4]},
  mig29:{boden:[[2,2,'R-27R'],2],cas:[[0,2,'R-27R'],4]},
  f16:{boden:[[2,2,'AIM-120'],2],cas:[[0,2,'AIM-120'],4]}
};
const agmCount=(t,mix)=>AGM_MIX[t]&&AGM_MIX[t][mix]?AGM_MIX[t][mix][1]:0;
const AGM_REACH=9000;
const lock={target:null,progress:0,tone:0};
const flying=[];   // eigene Luft-Boden-Raketen in der Luft

function makeUnit(type,aa,x,z,yaw,speed){
  const m=makeModel(type);
  m.group.traverse(o=>{if(o.isMesh)o.castShadow=false;});
  world.scene.add(m.group);
  const u={type,aa,m,x,z,yaw,speed,hp:100,dead:false,burn:0,smk:0,r:aa?4.2:4.6,pos:V3(x,0,z),vel:V3(0,0,0),
    radarA:Math.random()*6,track:0,burstT:0,shotT:0,pause:rnd(1,2.5),samT:aa?rnd(10,18):0,sams:aa?SAM[samType(type)].n:0,bias:V3(0,0,0),lead:V3(0,0,0),pv:V3(0,0,0),sees:false,losT:0,hits:0,tHitMsg:0};
  place(u);return u;
}
function place(u){
  const s=Math.sin(u.yaw),c=Math.cos(u.yaw);
  const y=hT(u.x,u.z);
  const hF=hT(u.x-s*3,u.z-c*3),hB=hT(u.x+s*3,u.z+c*3),hR=hT(u.x+c*1.7,u.z-s*1.7),hL=hT(u.x-c*1.7,u.z+s*1.7);
  u.pos.set(u.x,y+1.5,u.z);
  u.m.group.position.set(u.x,y,u.z);
  u.m.group.rotation.set(Math.atan2(hF-hB,6),u.yaw,Math.atan2(hR-hL,3.4),'YXZ');
}
function clearGround(){
  for(const u of G.units)disposeModel(u.m);
  G.units.length=0;G.total=G.killed=0;G.next=0;
  for(const r of flying)world.scene.remove(r.node);
  flying.length=0;lock.target=null;lock.progress=0;G.warn=false;
  if(G.tr)G.tr.clear();
}
function findSite(pl){
  const head=Math.atan2(pl.fwd.x,pl.fwd.z);
  for(let i=0;i<600;i++){
    const a=i<300?head+rnd(-1.3,1.3):rnd(0,2*PI),d=rnd(3200,5800),x=pl.pos.x+Math.sin(a)*d,z=pl.pos.z+Math.cos(a)*d;
    if(!goodGround(x,z)||Math.hypot(x,z)>5200)continue;
    let ok=0;for(let k=0;k<6;k++)if(goodGround(x+Math.sin(k)*90,z+Math.cos(k)*90))ok++;
    if(ok>=(i<450?5:3))return[x,z];
  }
  return[-900,1900];
}
function spawnGroup(){
  const pl=game.player;if(!pl||!isJet(pl.type))return;
  clearGround();G.wave++;
  const foe=allied(pl.type)?'ost':'west',pool=sideTanks(foe),aaType=foe==='ost'?'tunguska':'gepard';
  const [cx,cz]=findSite(pl),yaw=rnd(0,2*PI),speed=Math.random()<.65?rnd(3.5,6):0;
  const nT=3+(Math.random()<.5?1:0),nA=1+(G.wave>1||Math.random()<.5?1:0);
  const fx=-Math.sin(yaw),fz=-Math.cos(yaw),rx=-fz,rz=fx;
  const put=(type,aa,back,side)=>{
    let x=cx-fx*back+rx*side,z=cz-fz*back+rz*side;
    for(let k=0;k<20&&!goodGround(x,z);k++){x=cx+rnd(-110,110);z=cz+rnd(-110,110);}
    G.units.push(makeUnit(type,aa,x,z,yaw+rnd(-.12,.12),speed));
  };
  const first=Math.floor(Math.random()*pool.length);
  for(let i=0;i<nT;i++)put(pool[(first+i)%pool.length],false,(i-1.5)*42,rnd(-14,14));
  for(let i=0;i<nA;i++)put(aaType,true,i?70:-50,i?-55:60);
  G.total=G.units.length;G.killed=0;
  if(!bulletsP._flak){
    const u=bulletsP.update.bind(bulletsP);
    bulletsP.update=function(dt,t,h){strafe(this.list,dt);u(dt,t,h);};
    bulletsP._flak=true;
  }
}
function startGround(type){
  clearGround();G.on=false;G.wave=0;
  if(!isJet(type))return;
  if(!G.tr)G.tr=Tracers(220,0xff7a35,.32,11,9.81);
  G.tr.clear();G.on=true;G.time=0;G.grace=20;
  spawnGroup();
  /* Bedienhinweis nur einmal je Sitzung, kurz */
  if(!G.hinweis){G.hinweis=true;G.msgQ='Bodenziele: Quadrate auf dem Radar';G.msgT=8;}
}
function killUnit(u,by){
  if(u.dead)return;
  u.dead=true;u.hp=0;u.burn=80;u.speed=0;u.vel.set(0,0,0);u.track=0;
  _a.copy(u.pos);explode(_a,.55);
  for(const x of u.m.mats||[]){if(x.color)x.color.multiplyScalar(.2);if(x.emissive)x.emissive.setScalar(0);}
  u.m.turret.rotation.z=rnd(-.18,.18);u.m.gun.rotation.x=-.07;u.m.turret.position.y+=rnd(.1,.3);
  G.killed++;hitFx.t=.6;hitFx.kill=true;audio.killTone();
  showMsg((u.aa?'Flakpanzer':'Panzer')+' zerstört'+(by?' · '+by:''),true,2.2);
  if(lock.target===u){lock.target=null;lock.progress=0;}
  if(G.killed>=G.total){G.next=25;G.msgQ='Alle Bodenziele zerstört!';G.msgT=2.4;}
}
function hurtUnit(u,dmg,by){
  if(u.dead)return;
  u.hp-=dmg;
  if(u.hp<=0)killUnit(u,by);
}
/* Splitter: Schaden in der Nähe eines Einschlags */
function splash(p,r,dmg,by){
  for(const u of G.units){if(u.dead)continue;const d=u.pos.distanceTo(p);if(d<r)hurtUnit(u,dmg*(1-d/r*.6),by);}
}
/* Kanonenbeschuss: Flakpanzer sind dünn, Kampfpanzer nur von oben oder hinten leicht verwundbar */
function strafe(list,dt){
  if(!G.on||!G.units.length)return;
  for(let i=list.length-1;i>=0;i--){
    const b=list[i];
    for(const u of G.units){
      if(Math.abs(b.p.x-u.x)>60||Math.abs(b.p.z-u.z)>60||Math.abs(b.p.y-u.pos.y)>60)continue;
      _b.copy(b.p).addScaledVector(b.v,dt);
      if(segDist(b.p,_b,u.pos)>u.r)continue;
      _c.copy(b.v).normalize();
      const top=_c.y<-.3,rear=_c.x*-Math.sin(u.yaw)+_c.z*-Math.cos(u.yaw)>.75;
      const dmg=u.dead?0:u.aa?9:top?3.4:rear?2.2:0;
      sparks(_near,dmg?8:4,dmg?16:10);
      if(dmg){
        hitFx.t=.25;hitFx.kill=false;audio.tick();hurtUnit(u,dmg,'Kanone');
        if(!u.dead&&G.time-u.tHitMsg>3){u.tHitMsg=G.time;showMsg(u.aa?'Flakpanzer getroffen':'Panzer von '+(top?'oben':'hinten')+' getroffen',true,1.2);}
      }else if(!u.dead&&G.time-u.tHitMsg>3){u.tHitMsg=G.time;showMsg('Abgeprallt',false,1.8);}
      list.splice(i,1);break;
    }
  }
}

/* ---------- Luft-Boden-Raketen ---------- */
function lockList(pl){
  const out=[];
  for(const u of G.units){
    if(u.dead)continue;
    _a.copy(u.pos).sub(pl.pos);const d=_a.length();
    if(d<250||d>AGM_REACH)continue;
    const k=_a.dot(pl.fwd)/d;
    if(k<(lock.target===u?.76:.86))continue;
    if(!los(pl.pos,u.pos))continue;
    out.push({u,score:k-d/90000+(pl.type==='mig31'&&u.aa?1:0)});
  }
  return out.sort((a,b)=>b.score-a.score).map(o=>o.u);
}
function updateGroundLock(pl,dt){
  lock.scanT=(lock.scanT||0)-dt;
  if(pl.dying||pl.down||pl.onGround||!stock(pl,'agm')){lock.target=null;lock.progress=0;return;}
  if(lock.scanT<=0){
    lock.scanT=.12;lock.list=lockList(pl);
    if(!lock.list.includes(lock.target)){lock.target=lock.list[0]||null;lock.progress=0;}
  }
  if(lock.target&&lock.progress<1){
    lock.progress=Math.min(1,lock.progress+dt/1.1);
    if(lock.progress===1)audio.tone(760,1180,.2,'sine',.16);
  }
}
function cycleGround(){
  const pl=game.player,list=lockList(pl);
  lock.list=list;lock.scanT=1.5;
  const t=list.length?list[(list.indexOf(lock.target)+1)%list.length]:null;
  if(t!==lock.target){lock.target=t;lock.progress=0;}
  if(!t)showMsg('Kein Bodenziel voraus',false,1.3);
}
function launchAgm(pl,u){
  const mount=pl.P.stores.find(m=>m.visible&&m.userData.kind==='agm');
  if(!mount)return false;
  const node=mount.clone();mount.visible=false;pl.missiles--;pl.launchDelay=1.2;
  mount.getWorldPosition(node.position);node.quaternion.copy(pl.q);node.visible=true;
  const flare=shell(jetFire,jetExhaust,0,0,1.39,false);flare.visible=false;node.add(flare);
  world.scene.add(node);
  flying.push({node,flare,u,aim:u.pos.clone(),dir:pl.fwd.clone(),vel:pl.vel.clone().addScaledVector(pl.up,-4),age:0,speed:pl.speed,trail:0,
    top:pl.type==='mig31'?520:420,by:AGM_SHORT[pl.type]});
  audio.burst('highpass',900,.6,.2,.55,1);
  return true;
}
const C_TRAIL0=[.93,.94,.96,.42],C_TRAIL1=[.84,.86,.9,0];
function stepAgm(r,dt){
  const p=r.node.position;
  const n=Math.max(1,Math.ceil(dt*90)),h=dt/n;
  if(!r.u.dead&&G.units.includes(r.u))r.aim.copy(r.u.pos);
  for(let i=0;i<n;i++){
    r.age+=h;
    if(r.age<.3){r.vel.y-=9.81*h;p.addScaledVector(r.vel,h);continue;}
    r.speed=Math.min(r.top,r.speed+190*h);
    _a.copy(r.aim).sub(p);const d=_a.length(),flat=Math.hypot(_a.x,_a.z);
    /* Weg nach oben gebogen, damit die Rakete von schräg oben trifft */
    if(flat>260)_a.y+=Math.min(360,(flat-260)*.16);
    _a.normalize();
    r.dir.lerp(_a,Math.min(1,h*(flat<600?5:2.2))).normalize();
    const step=r.speed*h;
    if(d<step+5){explode(r.aim,.75);splash(r.aim,14,160,r.by);return true;}
    p.addScaledVector(r.dir,step);
    r.node.quaternion.setFromUnitVectors(missileForward,r.dir);
    r.flare.visible=r.age<9;r.flare.scale.z=1+.14*Math.sin(r.age*77);
    r.trail+=step;
    while(r.trail>3.2){
      r.trail-=3.2;_b.copy(p).addScaledVector(r.dir,-1.8-r.trail);
      particles.emit(_b.x,_b.y,_b.z,0,.8,0,1.4,2.6,7.5,C_TRAIL0,C_TRAIL1,0,.36);
    }
    if(p.y<=hT(p.x,p.z)){p.y=hT(p.x,p.z)+.5;explode(p,.6);splash(p,14,150,r.by);return true;}
  }
  return r.age>30;
}

/* Splitterwirkung einer Explosion auf ein Flugzeug. Mit SCHADEN (Bauteile statt Rumpfwert) übernimmt das Modul die Wirkung. */
function airBlast(ac,pt,staerke,byPlayer,grund,ersatz){
  if(typeof SCHADEN!=='undefined')SCHADEN.blast(ac,pt,staerke,byPlayer,grund);
  else damage(ac,ersatz,byPlayer);
}

/* ---------- Gegnerische Flakpanzer ---------- */
const jetAgl=pl=>pl.pos.y-hT(pl.pos.x,pl.pos.z);
const _fp=V3(0,0,0),_fv=V3(0,0,0);
function shootAA(u,pl,dist){
  const t=dist/1050;
  _fp.set(u.x,u.pos.y+1.6,u.z);
  _fv.copy(pl.pos).addScaledVector(u.pv,t);_fv.y+=4.9*t*t;
  _fv.sub(_fp).normalize();
  const j=vet()?.0032:.005;
  _fv.add(u.bias);_fv.x+=rnd(-j,j);_fv.y+=rnd(-j,j);_fv.z+=rnd(-j,j);_fv.normalize();
  _fp.addScaledVector(_fv,4);
  particles.emit(_fp.x,_fp.y,_fp.z,0,0,0,.06,1.8,3.2,C_FLASH0,C_FLASH1,0,0);
  _fv.multiplyScalar(1050);
  G.tr.spawn(_fp,_fv,3.8);
}
function flakHit(a,b,data,v){
  const pl=game.player;
  if(!pl||pl.down||pl.dying)return false;
  if(Math.abs(a.x-pl.pos.x)>120||Math.abs(a.z-pl.pos.z)>120||Math.abs(a.y-pl.pos.y)>120)return false;
  if(segDist(a,b,pl.pos)>6.2)return false;
  if(G.time-(G.burstAt||0)>1.6){G.burstAt=G.time;G.burstDmg=0;}
  const dmg=vet()?3.6:2.2;
  sparks(_near,8,18);
  if(G.burstDmg<(vet()?18:11)){
    G.burstDmg+=dmg;
    const bl={dmg,v,wp:'mg303'};
    zoneHit(pl,_near,bl,false);damage(pl,bl.dmg,false);onPlayerHurt(bl);
  }
  return true;
}
function updateAA(u,pl,dt){
  if(u.m.radar){u.radarA+=dt*3.6;u.m.radar.rotation.y=u.radarA;}
  if(u.dead)return;
  u.losT-=dt;
  _a.copy(pl.pos).sub(u.pos);const dist=_a.length();
  const low=pl.onGround||jetAgl(pl)<38;
  if(u.losT<=0){u.losT=.25;u.sees=!low&&!pl.dying&&!pl.down&&dist<7200&&los(_b.copy(u.pos).setY(u.pos.y+2.5),pl.pos);}
  u.pv.lerp(pl.vel,Math.min(1,dt*1.7));   // Messung hinkt: wer kurvt, weicht aus
  const active=u.sees&&G.grace<=0;
  u.track=active&&dist<(u.sams>0?Math.min(SAM[samType(u.type)].reach,7000):4200)?u.track+dt:Math.max(0,u.track-dt*2);
  if(active&&dist<5000){
    /* Turm und Rohre nachführen */
    const yaw=Math.atan2(-_a.x,-_a.z),el=Math.atan2(_a.y,Math.hypot(_a.x,_a.z));
    u.m.turret.rotation.y=ap(u.m.turret.rotation.y,u.m.turret.rotation.y+wrapA(yaw-u.yaw-u.m.turret.rotation.y),dt*1.6);
    u.m.gun.rotation.x=ap(u.m.gun.rotation.x,clamp(el,-.05,1.45),dt*1.1);
  }
  const need=vet()?1.5:2.4;
  if(u.burstT>0){
    u.burstT-=dt;u.shotT-=dt;
    while(u.shotT<=0&&u.burstT>0){u.shotT+=.085;shootAA(u,pl,dist);}
    if(u.burstT<=0){u.pause=vet()?rnd(1.4,2.2):rnd(2.4,3.4);}
  }else{
    u.pause-=dt;
    if(u.pause<=0&&u.track>need&&dist<4000){
      u.burstT=vet()?1.4:1.1;u.shotT=0;
      const e=vet()?.0045:.0075;u.bias.set(rnd(-e,e),rnd(-e,e),rnd(-e,e));
      audio.gunFar(dist,true);
    }
  }
  if(u.burstT>0&&Math.random()<dt*9)audio.gunFar(dist,true);
  u.samT-=dt;
  const D=SAM[samType(u.type)];
  if(u.samT<=0&&u.sams>0&&u.track>3&&dist>1400&&dist<Math.min(D.reach,7000)&&jetAgl(pl)>150&&!incoming()&&defense.cool<=0){
    jetSam(u,pl,dist);defense.cool=Math.max(defense.cool,4);
  }
}
function updateGround(dt){
  const pl=game.player;
  if(!G.on||!pl||!isJet(pl.type))return;
  G.time+=dt;if(G.grace>0)G.grace-=dt;
  if(G.msgT>0){G.msgT-=dt;if(G.msgT<=(G.msgQ.startsWith('Alle')?0:4)&&game.msgT<=0&&G.msgQ){showMsg(G.msgQ,true,3);G.msgQ='';}}
  let warn=false;
  for(const u of G.units){
    if(u.dead){
      if(u.burn>0){
        u.burn-=dt;u.smk-=dt;
        if(u.smk<=0){
          u.smk=.16;
          particles.emit(u.x+rnd(-.8,.8),u.pos.y+1,u.z+rnd(-.8,.8),rnd(1,3),rnd(6,11),rnd(-.6,.6),rnd(5,8),3,rnd(14,20),C_BLK0,C_BLK1,-.6,.25);
          if(u.burn>40)particles.emit(u.x+rnd(-1,1),u.pos.y+.4,u.z+rnd(-1,1),0,rnd(1,4),0,rnd(.4,.8),3,1,C_FIRE0,C_FIRE1,0,.5);
        }
      }
      continue;
    }
    /* Fahren: nur auf gutem Gelände, sonst abdrehen; Flak hält beim Schießen */
    if(u.speed>0){
      const stop=u.aa&&u.track>0;
      const fx=-Math.sin(u.yaw),fz=-Math.cos(u.yaw);
      if(!goodGround(u.x+fx*40,u.z+fz*40)){u.yaw=wrapA(u.yaw+dt*.7);u.vel.set(0,0,0);if(goodGround(u.x+fx*6,u.z+fz*6)){u.x+=fx*u.speed*.4*dt;u.z+=fz*u.speed*.4*dt;}}
      else if(!stop){u.x+=fx*u.speed*dt;u.z+=fz*u.speed*dt;u.vel.set(fx*u.speed,0,fz*u.speed);}
      place(u);
      if(Math.random()<dt*3&&!stop)particles.emit(u.x-fx*4,u.pos.y-.8,u.z-fz*4,rnd(-1,1),rnd(.5,2),rnd(-1,1),rnd(1.2,2.4),2,7,C_DUST0,C_DUST1,-.3,.8);
    }
    if(u.aa){updateAA(u,pl,dt);if(u.sees&&u.track>.5&&u.pos.distanceTo(pl.pos)<4500&&G.grace<=0)warn=true;}
  }
  if(warn&&!G.warn)audio.tone(330,520,.35,'square',.08);
  G.warn=warn;
  G.tr.update(dt,flakHit);
  for(let i=flying.length-1;i>=0;i--){const r=flying[i];if(stepAgm(r,dt)){world.scene.remove(r.node);flying.splice(i,1);}}
  if(G.next>0){G.next-=dt;if(G.next<=0){spawnGroup();showMsg('Neue Bodenziele',true,3);}}
}

/* ---------- Anzeige im Jet ---------- */
function markers(c,pl){
  if(game.rear||pl.dying||pl.down)return;
  c.save();c.textAlign='center';c.font='bold 10px monospace';c.lineWidth=1.5;c.shadowColor='#000';c.shadowBlur=3;
  for(const u of G.units){
    if(u.dead||u===lock.target&&pl.weapon==='agm'&&!pl.guns)continue;
    const d=pl.pos.distanceTo(u.pos);if(d>AGM_REACH)continue;
    const s=toScreen(u.pos);if(!s.front||s.x<0||s.x>W||s.y<0||s.y>H)continue;
    c.strokeStyle=c.fillStyle=u.aa?'#ffb253':'#ff6a55';
    c.strokeRect(s.x-4,s.y-4,8,8);
    if(u.aa&&d<6000)c.fillText('FLAK',s.x,s.y-8);
  }
  c.restore();
}
function drawAgm(c,pl){
  if(game.rear)return;
  const t=lock.target,ok=t&&lock.progress===1,ink=ok?'#72ffd1':t?'#ffcd79':'#cae6f4';
  c.save();c.textAlign='center';c.font='bold 12px monospace';c.lineWidth=2;c.shadowColor='#081622';c.shadowBlur=3;
  /* Suchkreis an der Flugzeugnase */
  const nose=toScreen(_c.copy(pl.pos).addScaledVector(pl.fwd,900)),R=Math.min(W,H)*.2;
  if(nose.front&&!pl.onGround&&stock(pl,'agm')){
    c.strokeStyle=ink;c.globalAlpha=.65;c.setLineDash([9,7]);c.beginPath();c.arc(nose.x,nose.y,R,0,2*PI);c.stroke();c.setLineDash([]);c.globalAlpha=1;
    c.fillStyle=ink;c.fillText(t?(ok?'BODENZIEL ERFASST':'SUCHKOPF '+Math.round(lock.progress*100)+' %'):'BODENZIEL SUCHEN',nose.x,nose.y-R-8);
  }
  if(t){
    const s=toScreen(t.pos),d=pl.pos.distanceTo(t.pos);
    if(s.front){
      const r=clamp(14000/d,14,34);
      brackets(c,s.x,s.y,r+5,ink);
      c.strokeStyle=ink;c.beginPath();c.arc(s.x,s.y,r,-PI/2,-PI/2+lock.progress*2*PI);c.stroke();
      c.fillStyle=ink;c.fillText((t.aa?'FLAK ':'PANZER ')+(d/1000).toFixed(1).replace('.',',')+' km',s.x,s.y+r+18);
    }
  }
  const status=pl.onGround?'BODEN':!stock(pl,'agm')?'LEER':pl.launchDelay>0?'NACHLADEN':ok?'LOCK'+(isTouch?' · FEUER':' · FEUER/X'):t?'ERFASSE '+Math.round(lock.progress*100)+' %':'LUFT-BODEN · '+(AGM_REACH/1000)+' km';
  const label=(isTouch?'':'4  ')+AGM[pl.type]+' × '+stock(pl,'agm')+'   /   '+status;
  const y=H-(isTouch?8:89),w=Math.min(W-8,c.measureText(label).width+26);
  c.shadowBlur=0;c.fillStyle='rgba(5,22,32,.84)';c.fillRect((W-w)/2,y-16,w,25);
  c.fillStyle=ink;c.fillText(label,W/2,y+1,w-12);c.restore();
}
function radarMarks(pl){
  if(!G.on||!isJet(pl.type))return;
  const c=rctx,S=312,Rr=100,range=scan.range;
  const fl=Math.hypot(pl.fwd.x,pl.fwd.z)||1,fx=pl.fwd.x/fl,fz=pl.fwd.z/fl;
  c.save();c.translate(S/2,S/2);c.scale(S/224,S/224);
  for(const u of G.units){
    if(u.dead)continue;
    const dx=u.x-pl.pos.x,dz=u.z-pl.pos.z,f=dx*fx+dz*fz,r=-dx*fz+dz*fx,l=Math.hypot(f,r),k=Rr/Math.max(range,l);
    c.fillStyle=u.aa?'#ffb42e':'#ff4a3c';c.fillRect(r*k-4,-f*k-4,8,8);
    c.strokeStyle='#fff';c.lineWidth=1;c.strokeRect(r*k-4,-f*k-4,8,8);
    if(u===lock.target){c.strokeStyle=lock.progress===1?'#72ffd1':'#ffcd79';c.lineWidth=2;c.strokeRect(r*k-8,-f*k-8,16,16);}
  }
  c.restore();
}
function hudGround(pl){
  const el=$('vGround'),show=G.on&&isJet(pl.type)&&G.total>0;
  el.classList.toggle('hide',!show);
  if(show){el.textContent='Bodenziele: '+G.killed+'/'+G.total;$('mis').classList.remove('hide');}
  const w=$('warn');
  if(G.on&&G.warn&&!pl.dying){
    if(w.classList.contains('hide')||w.dataset.flak){w.dataset.flak='1';w.textContent='FLAK';w.classList.remove('hide');}
  }else if(w.dataset.flak){delete w.dataset.flak;w.textContent='STRÖMUNGSABRISS';w.classList.toggle('hide',!(pl.stall>.35&&!pl.dying));}
  if(!isJet(pl.type))return;
  const n=stock(pl,'agm');
  if(pl.P.stores&&(n||agmCount(pl.type,pl.loadout&&pl.loadout.mix)))$('vBombN').textContent=stock(pl,'radar')+' R / '+stock(pl,'ir')+' IR / '+n+' AB';
  if(isTouch&&pl.weapon==='agm'&&!pl.guns){$('weaponBtn').textContent='BODEN ⇄';$('sightBtn').textContent='ZIEL';}
}

/* ---------- In die Jet-Funktionen einhängen ---------- */
function hookJets(){
  for(const t in AGM_MIX)for(const k in AGM_MIX[t])presets[t][k]=AGM_MIX[t][k][0];
  const _loadFor=loadFor,_fit=fitStores,_desc=describeJet,_equip=equipWeapons,_stats=statsFor,_label=roundLabel,_select=selectWeapon,
    _payload=payloadAction,_cycle=cycleRadar,_auto=autoMissile,_upd=updateRadar,_lockD=drawLock,_reset=resetRadar,
    _start=startGame,_hang=toHangar,_sim=simulate,_over=drawOverlay,_step=stepRound,_radar=drawRadar,_hud=updateHud;
  stepRound=function(r,dt){return r.flak?stepFlakRound(r,dt):_step(r,dt);};
  loadFor=function(type){
    const r=_loadFor(type);
    if(isJet(type)){const m=settings.loadouts&&settings.loadouts[type]&&settings.loadouts[type].mix;if(m==='boden'||m==='cas')r.mix=m;}
    return r;
  };
  describeJet=function(t,mix,short){
    const n=agmCount(t,mix);
    return _desc(t,mix,short)+(n?' + '+n+' × '+(short?AGM_SHORT[t]:AGM[t]):'');
  };
  /* Stationen: erst Radar, dann Luft-Boden, hinten Infrarot */
  fitStores=function(P,mix){
    _fit(P,mix);
    const n=agmCount(P.type,mix);if(!n)return;
    const [nr,ni]=rackSpec(P.type,mix);let left=n;
    for(let i=nr;i<P.stores.length-ni&&left>0;i++,left--){
      const m=P.stores[i];m.visible=true;m.userData.kind='agm';m.userData.label=AGM[P.type];
      m.scale.set(1.55,1.55,.86);
      m.children[1].material.color.setHex(P.type==='mig31'?0xcfd6d0:0x6b7650);
      m.children[2].material.color.setHex(P.type==='mig31'?0xc64333:0xf0d23c);
    }
  };
  equipWeapons=function(ac,mix){
    _equip(ac,mix);
    const n=agmCount(ac.type,mix);
    if(n){ac.missiles+=n;if(!stock(ac,ac.weapon)&&!stock(ac,'ir')&&!stock(ac,'radar'))ac.weapon='agm';}
  };
  statsFor=function(pl,k){k=k||pl.weapon;return k==='agm'?{band:'Boden',reach:AGM_REACH,pct:100}:_stats(pl,k);};
  roundLabel=function(pl,k){return k==='agm'?AGM[pl.type]:_label(pl,k);};
  selectWeapon=function(kind){
    const pl=game.player;
    if(kind!=='agm')return _select(kind);
    if(game.mode!=='play'||game.paused||!pl||!isJet(pl.type)||pl.dying||pl.down)return;
    if(!stock(pl,'agm'))return showMsg('Luft-Boden · leer',false,1.15);
    pl.guns=false;
    if(pl.weapon!=='agm'){pl.weapon='agm';radarSelect(null);resetHeat();lock.target=null;lock.progress=0;lock.scanT=0;}
  };
  nextWeapon=function(){
    const pl=game.player;if(!pl)return;
    const now=pl.guns?'gun':pl.weapon,order=['gun','radar','ir','agm'];
    for(let k=1;k<=order.length;k++){
      const kind=order[(order.indexOf(now)+k)%order.length];
      if(kind==='gun'||stock(pl,kind))return selectWeapon(kind);
    }
  };
  payloadAction=function(pl){
    if(!isJet(pl.type)||pl.weapon!=='agm'){
      _payload(pl);
      if(isJet(pl.type)&&pl.missiles&&!stock(pl,pl.weapon)&&stock(pl,'agm')&&!stock(pl,'radar')&&!stock(pl,'ir')){const g=pl.guns;pl.weapon='agm';pl.guns=g;}
      return;
    }
    if(pl.dying||pl.down||pl.launchDelay>0)return;
    if(pl.onGround)return showMsg('Erst abheben',false,1.2);
    if(!stock(pl,'agm'))return showMsg('Luft-Boden · leer',false,1.6);
    const t=lock.target;
    if(!t||t.dead||lock.progress<1||!G.units.includes(t))return showMsg('Kein Lock',false,1);
    if(launchAgm(pl,t)&&!stock(pl,'agm')){pl.weapon=stock(pl,'radar')?'radar':'ir';pl.guns=true;lock.target=null;}
  };
  cycleRadar=function(){
    const pl=game.player;
    if(pl&&!pl.dying&&!pl.down&&isJet(pl.type)&&pl.weapon==='agm')return cycleGround();
    _cycle();
  };
  autoMissile=function(pl){
    if(pl.weapon!=='agm')return _auto(pl);
    if(!wantFire()){fireMissileDone=fireHintDone=false;return;}
    if(fireMissileDone||!isJet(pl.type)||pl.guns||pl.dying||pl.down||pl.onGround||pl.launchDelay>0||!pl.missiles)return;
    if(!lock.target||lock.progress<1){if(!fireHintDone){fireHintDone=true;showMsg('Kein Lock',false,1);}return;}
    fireMissileDone=true;payloadAction(pl);
  };
  /* Mit Luft-Boden gewählt: Luftradar aus, aber eigene Raketen und Bedrohung laufen weiter */
  updateRadar=function(pl,dt){
    if(!isJet(pl.type)||pl.weapon!=='agm')return _upd(pl,dt);
    scan.ownActive=Math.max(0,(scan.ownActive||0)-dt);
    pl.launchDelay=Math.max(0,pl.launchDelay-dt);
    radarSelect(null);resetHeat();updateGroundLock(pl,dt);
    enemyScan(pl,dt);
    for(let i=scan.rounds.length-1;i>=0;i--){const r=scan.rounds[i];if(stepRound(r,dt)){world.scene.remove(r.node);scan.rounds.splice(i,1);}}
    warnPilot(pl,dt);
  };
  drawLock=function(c,pl){
    if(!isJet(pl.type)||pl.dying||pl.down||pl.weapon!=='agm'||pl.guns)return _lockD(c,pl);
    drawDefense(c,pl);drawAgm(c,pl);
  };
  resetRadar=function(){
    _reset();
    for(const r of flying)world.scene.remove(r.node);
    flying.length=0;lock.target=null;lock.progress=0;
    if(G.tr)G.tr.clear();G.warn=false;G.grace=Math.max(G.grace,12);
    for(const u of G.units){u.track=0;u.burstT=0;u.pause=2;}
  };
  startGame=function(type,mode){const r=_start(type,mode);startGround(type);return r;};
  toHangar=function(type){clearGround();G.on=false;const w=$('warn');if(w.dataset.flak){delete w.dataset.flak;w.textContent='STRÖMUNGSABRISS';w.classList.add('hide');}$('vGround').classList.add('hide');return _hang(type);};
  simulate=function(dt){_sim(dt);updateGround(dt);};
  drawOverlay=function(){
    _over();
    const pl=game.player;
    if(G.on&&pl&&game.mode==='play'&&isJet(pl.type)&&!rescue.active&&!sightActive(pl))markers(octx,pl);
  };
  drawRadar=function(){_radar();const pl=game.player;if(pl)radarMarks(pl);};
  updateHud=function(){_hud();const pl=game.player;if(pl)hudGround(pl);};
  const d=document.createElement('div');d.id='vGround';d.className='hide';$('mis').appendChild(d);
  addEventListener('keydown',e=>{
    if(e.code==='Digit4'&&!e.ctrlKey&&!e.metaKey&&!e.altKey&&!e.repeat&&game.mode==='play'&&isJet(game.player&&game.player.type))selectWeapon('agm');
  });
}

/* ---------- Testzugänge ---------- */
const api={
  ground:()=>G.units.map(u=>({type:u.type,aa:u.aa,dead:u.dead,hp:u.hp,x:u.x,y:u.pos.y,z:u.z,track:u.track,sams:u.sams,sees:u.sees,h:hT(u.x,u.z),mesh:u.m.group.position.y})),
  info:()=>({time:G.time,on:G.on,total:G.total,killed:G.killed,warn:G.warn,tracers:G.tr?G.tr.count:0,flying:flying.length,lock:lock.progress,locked:lock.target?G.units.indexOf(lock.target):-1,
    geo:renderer.info.memory.geometries,tex:renderer.info.memory.textures,calls:renderer.info.render.calls,tris:renderer.info.render.triangles,children:world.built?world.scene.children.length:0,grace:G.grace}),
  spawn(){spawnGroup();return G.units.length;},
  grace(v){G.grace=v;},
  los:(i)=>los(game.player.pos,G.units[i].pos),
  /* Flugzeug so stellen, dass Ziel i in dist Metern voraus liegt */
  face(i,dist,alt,speed){
    const u=G.units[i],p=game.player;if(!u||!p)return false;
    for(let k=0;k<24;k++){
      const a=k*PI/12,x=u.x+Math.sin(a)*dist,z=u.z+Math.cos(a)*dist,y=hT(u.x,u.z)+alt;
      if(y<hT(x,z)+60||Math.hypot(x,z)>6000)continue;
      _a.set(x,y,z);if(!los(_a,u.pos))continue;
      p.place(_a,a,speed||150,Math.atan2(u.pos.y-y,dist)/D2R);game.aim.copy(p.fwd);camState.init=false;return true;
    }
    return false;
  },
  kill(i){if(G.units[i])killUnit(G.units[i]);},
  weapon(k){selectWeapon(k);},
  /* Spielzeit ohne Zeichnen vorspulen (Headless-Tests laufen sonst viel zu langsam) */
  step(sek){for(let i=0;i<Math.round(sek*60)&&game.mode==='play'&&!game.paused;i++)simulate(1/60);return G.time;},
  fire(){payloadAction(game.player);return flying.length;}
};
window.__flak=api;
/* ============================================================
   LENKWAFFEN (Stinger und 9M311), für Spieler und KI gleich
   Kein Würfeln beim Einschlag: jede Rakete bekommt beim Start einen Lenkfehler (Ablage quer zur Sicht),
   sie fliegt wirklich daran vorbei. Getroffen wird nur, wenn der Zünder (fuse) nah genug kommt.
   ============================================================ */
const SAM={
  stinger:{name:'FIM-92 Stinger',kind:'ir',top:750,accel:430,rate:3.6,fuse:9,sig:()=>5.9,wob:0,life:10,reach:4800,n:4},
  m311:{name:'9M311',kind:'radar',top:900,accel:520,rate:3.2,fuse:5,sig:d=>clamp(4.7+(d-1500)/4500*2.1,4.7,7),wob:1.6,life:13,reach:8000,n:8}
};
const samType=t=>t==='gepard'?'stinger':'m311';
let samGeo=null,samMat=null;
function samNode(){
  if(!samGeo){samGeo=new THREE.CylinderGeometry(.13,.13,2.4,8);samGeo.rotateX(PI/2);samMat=new THREE.MeshLambertMaterial({color:0xd8d4c8});}
  const g=new THREE.Group();g.add(new THREE.Mesh(samGeo,samMat));
  const f=shell(jetFire,jetExhaust,0,0,1.3,false);g.add(f);
  return{g,f};
}
/* target = {pos,vel}; start = Abschussort; node darf fehlen (Rechentest) */
function makeSam(key,start,target,node,flare){
  const D=SAM[key],p=node.position.copy(start),dist=p.distanceTo(target.pos);
  const to=V3(0,0,0).copy(target.pos).addScaledVector(target.vel,dist/D.top).sub(p).normalize();
  const side=V3(0,0,0).crossVectors(to,V3(0,1,0)).normalize(),up=V3(0,0,0).crossVectors(side,to);
  const r=D.sig(dist)*Math.sqrt(-2*Math.log(1-Math.random()*.999));
  const dir=to.clone();dir.y=Math.max(dir.y,.25);dir.normalize();
  node.quaternion.setFromUnitVectors(missileForward,dir);
  return{sam:key,D,kind:D.kind,node,flare,target,dir,speed:90,age:0,life:D.life,lost:false,decoy:null,off:r,ang:Math.random()*2*PI,side,up,trail:0,prev:1e9,best:1e9};
}
const C_SAM0=[.96,.97,1,.45],C_SAM1=[.86,.88,.92,0];
const _m0=V3(0,0,0),_m1=V3(0,0,0),_m2=V3(0,0,0),_m3=V3(0,0,0),_m4=V3(0,0,0);
function stepSam(m,dt,fx){
  const p=m.node.position,t=m.target,D=m.D;
  const n=Math.max(1,Math.ceil(dt*100)),h=dt/n;
  for(let i=0;i<n;i++){
    m.age+=h;if(m.age>m.life)return 'done';
    m.speed=Math.min(D.top,m.speed+D.accel*h);
    /* Ziel zum Zeitpunkt dieses Teilschritts */
    _m0.copy(t.pos).addScaledVector(t.vel,-(dt-i*h));
    if(!m.lost){
      const tp=m.decoy||_m0;
      let tgo=tp.distanceTo(p)/m.speed;
      for(let k=0;k<2;k++){_m1.copy(tp);if(!m.decoy)_m1.addScaledVector(t.vel,tgo);tgo=_m1.distanceTo(p)/m.speed;}
      if(!m.decoy){const a=m.ang+m.age*D.wob;_m1.addScaledVector(m.side,Math.cos(a)*m.off).addScaledVector(m.up,Math.sin(a)*m.off);}
      _m1.sub(p).normalize();
      const w=Math.acos(clamp(m.dir.dot(_m1),-1,1)),lim=D.rate*h;
      if(w<=lim)m.dir.copy(_m1);
      else{_m2.crossVectors(m.dir,_m1);if(_m2.lengthSq()>1e-12)m.dir.applyAxisAngle(_m2.normalize(),lim);}
    }
    _m3.copy(p).sub(_m0);                                   // Lage zum Ziel vorher
    p.addScaledVector(m.dir,m.speed*h);
    _m4.copy(p).sub(_m0).addScaledVector(t.vel,-h);          // und nachher
    if(m.decoy){if(p.distanceTo(m.decoy)<m.speed*h+8)return 'decoy';}
    else{
      _m1.set(0,0,0);const d=segDist(_m3,_m4,_m1);
      if(d<m.best)m.best=d;
      if(!m.lost&&d<D.fuse)return 'hit';
      const now=_m4.length();
      if(!m.lost&&m.age>.5&&now>m.prev&&m.prev<120){m.lost=true;m.life=Math.min(m.life,m.age+.8);}
      m.prev=now;
    }
    if(p.y<=hT(p.x,p.z))return 'done';
    if(fx){
      m.trail+=m.speed*h;
      while(m.trail>4){m.trail-=4;_m1.copy(p).addScaledVector(m.dir,-1.5-m.trail);particles.emit(_m1.x,_m1.y,_m1.z,0,.7,0,1.3,1.8,6,C_SAM0,C_SAM1,0,.36);}
    }
  }
  m.node.quaternion.setFromUnitVectors(missileForward,m.dir);
  if(m.flare)m.flare.scale.z=1+.16*Math.sin(m.age*77);
  return null;
}
/* KI-Abschuss auf den Jet: läuft über scan.rounds, damit Warnung, Chaff und Flares wie gewohnt wirken */
function jetSam(u,pl,dist){
  const key=samType(u.type),D=SAM[key];
  u.sams--;u.samT=key==='stinger'?(vet()?rnd(16,20):rnd(24,30)):(vet()?rnd(11,15):rnd(17,23));
  const k=u.m.sams&&u.m.sams[u.sams];if(k)k.visible=false;
  const {g,f}=samNode();
  const r=makeSam(key,_a.set(u.x,Math.max(hT(u.x,u.z),groundY(u.x,u.z))+5,u.z),pl,g,f);
  Object.assign(r,{flak:true,hostile:true,stage:'release'});
  world.scene.add(g);scan.rounds.push(r);
  audio.tone(240,120,.4,'sawtooth',.05);
}
function stepFlakRound(r,dt){
  const t=r.target,p=r.node.position;
  if(t.dying||t.down||t.pilotDead)return true;
  if(r.stage==='release'&&r.age>.15)r.stage='boost';
  const res=stepSam(r,dt,true);
  if(r.stage!=='active'&&!r.lost&&p.distanceTo(t.pos)<=nearZone[r.kind])r.stage='active';
  if(res==='hit'){explode(p,.58);airBlast(t,p,vet()?64:43,false,r.D.name,vet()?64:43);if(!t.dying)showMsg('Raketentreffer',false,1.35);return true;}
  if(res){explode(p,.2);return true;}
  return false;
}
/* Rechentest: n Abschüsse auf ein ausweichendes Ziel ohne Täuschkörper, Entfernung dist */
function simShots(key,dist,n){
  const D=SAM[key],node=new THREE.Object3D(),pos=V3(0,0,0),vel=V3(0,0,0),t={pos,vel},start=V3(0,0,0);
  let hits=0,sum=0;
  for(let s=0;s<n;s++){
    const ox=rnd(-500,500),oz=rnd(-500,500),base=300,a=rnd(0,2*PI),alt=rnd(250,700);
    start.set(ox,hT(ox,oz)+3,oz);
    const flat=Math.sqrt(Math.max(100,dist*dist-alt*alt));
    pos.set(ox+Math.sin(a)*flat,start.y+alt,oz+Math.cos(a)*flat);
    let head=rnd(0,2*PI),acc=rnd(25,55)*(Math.random()<.5?-1:1),sw=rnd(1,2.5),speed=rnd(180,220),climb=0;
    vel.set(Math.sin(head)*speed,0,Math.cos(head)*speed);
    const m=makeSam(key,start,t,node,null);m.life=Math.max(D.life,dist/D.top+6);
    for(let i=0;i<60*20;i++){
      const dt=1/60;
      sw-=dt;if(sw<=0){sw=rnd(1.2,3);acc=rnd(25,55)*(Math.random()<.5?-1:1);climb=rnd(-30,30);}
      head+=acc/speed*dt;vel.set(Math.sin(head)*speed,climb,Math.cos(head)*speed);
      if(pos.y<start.y+150)vel.y=40;
      pos.addScaledVector(vel,dt);
      const r=stepSam(m,dt,false);
      if(r){if(r==='hit')hits++;break;}
    }
    sum+=Math.min(m.best,60);
  }
  return{type:key,dist,n,rate:hits/n,miss:sum/n};
}

/* ============================================================
   TEIL 2: Einsatz "Luftabwehr" (Flakpanzer selbst fahren)
   ============================================================ */
const GUN={
  gepard:{shots:12,dmg:6.5,spread:.0032,fuse:8},
  tunguska:{shots:22,dmg:3.8,spread:.0042,fuse:8}
};
const A={on:false,ctx:null,planes:[],pool:{},wave:0,kills:0,field:100,pause:0,el:0,sight:false,yaw:0,heat:0,jam:false,shotT:0,burst:0,shell:0,
  samN:0,samCool:0,lockT:null,lockP:0,tone:0,lead:V3(0,0,0),leadD:1200,leadOk:false,missiles:[],bombs:[],tr:null,etr:null,hitT:0,hitKill:false,rearmT:0,btn:null,heatBar:null,time:0,rk:false,warnT:0};
const viewDir=(out,V)=>out.set(-Math.sin(V.aimYaw)*Math.cos(A.el),Math.sin(A.el),-Math.cos(V.aimYaw)*Math.cos(A.el));
const alive=b=>!b.ac.dying&&!b.ac.down&&!b.ac.pilotDead&&!b.gone;
function eye(out,V,p){
  if(V.sight)return out.fromArray(p.def.sightPos).applyMatrix4(p.model.turret.matrixWorld);
  const s=Math.sin(V.aimYaw),c=Math.cos(V.aimYaw),k=Math.sin(Math.max(0,A.el)),d=13.5-4*k;
  out.set(p.x+s*d,p.y+5.4-k*3.2-Math.min(0,A.el)*9,p.z+c*d);
  const g=Math.max(0,hT(out.x,out.z))+1.1;if(out.y<g)out.y=g;
  return out;
}
/* Wischen/Maus kommt als V.look an; hier abholen und auf den großen Höhenbereich übertragen */
function takeLook(V){
  if(V.sight!==A.sight){A.sight=V.sight;V.aimYaw=A.yaw;V.look=0;}
  else if(V.look){A.el=clamp(A.el+V.look,-.12,1.48);V.look=0;}
  A.yaw=V.aimYaw;
}
function getPlane(type){
  const list=A.pool[type]||(A.pool[type]=[]);
  let ac=list.find(x=>!x.flakUsed);
  if(!ac){ac=new Aircraft(type,false);list.push(ac);}
  else resetDamage(ac);
  ac.flakUsed=true;ac.hp=ac.maxHp=100;ac.dying=false;ac.down=false;ac.dyingT=0;ac.lastBy=false;ac.group.visible=true;ac.w.set(0,0,0);ac.ctl=.75;ac.eh=1;ac.smokeT=0;
  world.scene.add(ac.group);
  return ac;
}
function dropPlane(b){world.scene.remove(b.ac.group);b.ac.flakUsed=false;b.gone=true;}
function spawnWave(){
  const p=A.ctx.player(),types=(p.def.side||'west')==='west'?['mig29','mig31']:['f16','f14'];
  A.wave++;
  const n=Math.min(4,1+A.wave),sea=Math.random()<.65;
  const base=sea?PI+rnd(-.7,.7):rnd(0,2*PI);
  for(let i=0;i<n;i++){
    const ac=getPlane(types[(i+A.wave)%2]);
    const a=base+(i-(n-1)/2)*.14,d=5600+i*750;
    const x=AFX+Math.sin(a)*d,z=AFZ+Math.cos(a)*d,y=Math.max(hT(x,z),0)+rnd(380,620);
    ac.place(_a.set(x,y,z),Math.atan2(x-AFX,z-AFZ),190,0);ac.sync(0);
    const b={ac,state:'in',t:0,passes:0,role:i%2?'tank':'field',weapon:'',fired:false,gunN:0,shotT:0,err:V3(0,0,0),side:Math.random()<.5?-1:1,cm:2,des:V3(0,0,0),counted:false,gone:false,smk:0};
    pickAttack(b);A.planes.push(b);
  }
  A.ctx.hud.msg('Welle '+A.wave+': '+n+' Angreifer '+(sea?'von See':'über Land'),false,3.5);
  audio.tone(500,760,.5,'sawtooth',.09);
}
function pickAttack(b){
  b.weapon=b.role==='field'?'bomb':(Math.random()<.5?'agm':'gun');
  b.fired=false;b.gunN=vet()?22:14;
  const e=b.weapon==='bomb'?(vet()?20:55):(vet()?5:12);
  b.err.set(rnd(-e,e),0,rnd(-e,e));
}
const _tp=V3(0,0,0);
function attackPoint(b,p){return b.role==='field'?_tp.set(AFX+b.err.x*3,AFH+1,AFZ+b.err.z*5):_tp.set(p.x+b.err.x,p.y+1.4,p.z+b.err.z);}
const _ctlF={pitch:0,roll:0,yaw:0};
function updatePlane(b,p,dt){
  const ac=b.ac;
  if(ac.down){if(!b.gone)dropPlane(b);return;}
  if(!ac.dying&&!ac.pilotDead){
    ac.axes();b.t+=dt;
    const tg=attackPoint(b,p),dx=tg.x-ac.pos.x,dz=tg.z-ac.pos.z,flat=Math.hypot(dx,dz),ground=Math.max(0,hT(ac.pos.x,ac.pos.z)),agl=ac.pos.y-ground;
    const des=b.des;let thr=.62;
    if(b.state==='in'){
      des.set(dx/(flat||1),clamp((ground+430-ac.pos.y)/600,-.25,.3),dz/(flat||1));
      if(flat<2700){b.state='dive';b.t=0;}
    }else if(b.state==='dive'){
      des.set(dx,tg.y+(b.weapon==='bomb'?170:b.weapon==='agm'?120:8)-ac.pos.y,dz).normalize();
      thr=.55;
      const front=des.dot(ac.fwd),dist=Math.hypot(flat,tg.y-ac.pos.y);
      if(!b.fired&&front>.97){
        if(b.weapon==='agm'&&dist<2200){enemyAgm(b,tg);b.fired=true;}
        if(b.weapon==='gun'&&dist<1300){
          b.shotT-=dt;
          if(b.shotT<=0&&b.gunN>0){b.shotT=.08;b.gunN--;enemyShot(ac,tg);if(b.gunN%5===0)audio.gunFar(dist,true);if(!b.gunN)b.fired=true;}
        }
      }
      if(b.weapon==='bomb'&&!b.fired&&flat<1400){
        /* Abwurf, sobald der vorausberechnete Einschlag das Ziel erreicht */
        const h=ac.pos.y-AFH,vy=ac.vel.y,tf=(vy+Math.sqrt(vy*vy+2*9.81*Math.max(1,h)))/9.81;
        if(Math.hypot(ac.vel.x,ac.vel.z)*tf>=flat-25){dropBomb(ac,-1);dropBomb(ac,1);b.fired=true;}
      }
      if(flat<(b.weapon==='bomb'?260:480)||agl<110||b.fired&&b.weapon==='agm'||b.t>22){b.state='out';b.t=0;b.passes++;}
    }else{
      /* Abdrehen: geradeaus weg und steigen */
      const fl=Math.hypot(ac.fwd.x,ac.fwd.z)||1;
      des.set(ac.fwd.x/fl+b.side*.25*Math.sin(b.t*1.3)*ac.fwd.z/fl,clamp((ground+550-ac.pos.y)/500,-.1,.45),ac.fwd.z/fl-b.side*.25*Math.sin(b.t*1.3)*ac.fwd.x/fl);
      thr=.8;
      const far=Math.hypot(ac.pos.x-AFX,ac.pos.z-AFZ);
      if(b.state==='out'){if(b.passes<2&&b.t>9){b.state='in';b.t=0;b.role=b.role==='field'?'tank':'field';pickAttack(b);}else if(b.passes>=2)b.state='exit';}
      else if(far>7500){dropPlane(b);return;}
    }
    if(agl<150){des.y=Math.max(des.y,0)+.6;thr=.9;}
    des.normalize();
    aimControl(ac,des,_ctlF);
    ac.inp.pitch=_ctlF.pitch;ac.inp.roll=_ctlF.roll;ac.inp.yaw=_ctlF.yaw;
    ac.throttle=thr;if(ac.speed>215)ac.throttle=.3;
    /* dünne Rauchfahne, damit man den Anflug sieht */
    b.smk-=dt;if(b.smk<=0){b.smk=.07;particles.emit(ac.pos.x-ac.fwd.x*9,ac.pos.y-ac.fwd.y*9,ac.pos.z-ac.fwd.z*9,0,0,0,3.2,2.2,7,C_SMOKE0,C_SMOKE1,0,.1);}
  }else{ac.inp.pitch=ac.inp.roll=ac.inp.yaw=0;}
  ac.update(dt);
  if(ac.pos.y<hT(ac.pos.x,ac.pos.z)+2.5||ac.pos.y<1)crashAircraft(ac);
  else{updateDamage(ac,dt);emitDamageFx(ac,dt);ac.sync(dt);}
  if(!b.counted&&(ac.dying||ac.pilotDead||ac.down)){
    b.counted=true;
    if(ac.lastBy){A.kills++;A.hitT=.9;A.hitKill=true;audio.killTone();A.ctx.hud.msg('Abschuss!',false,1.8);}
    if(A.lockT===b){A.lockT=null;A.lockP=0;}
  }
  if(ac.down&&!b.gone)dropPlane(b);
}

/* ---------- Waffen der Angreifer ---------- */
function enemyShot(ac,tg){
  _a.copy(ac.pos).addScaledVector(ac.fwd,9);
  const d=_a.distanceTo(tg),e=vet()?.006:.011;
  _b.copy(tg);_b.y+=4.9*(d/1000)*(d/1000);_b.sub(_a).normalize();
  _b.x+=rnd(-e,e);_b.y+=rnd(-e,e);_b.z+=rnd(-e,e);_b.normalize().multiplyScalar(1000);
  A.etr.spawn(_a,_b,3);
}
function hurtTank(p,frac,count){
  const mods=p.armor.data.modules,list=[];
  for(let i=0;i<count;i++){const m=mods[Math.floor(Math.random()*mods.length)];list.push({id:m.id,dmg:m.hp*frac*rnd(.6,1.3)});}
  A.ctx.damage(p,list);
}
function enemyHit(a,b){
  const p=A.ctx.player();if(!p||p.dead)return false;
  if(Math.abs(a.x-p.x)>60||Math.abs(a.z-p.z)>60)return false;
  _c.set(p.x,p.y+1.5,p.z);
  if(segDist(a,b,_c)>3.4)return false;
  sparks(_near,10,14);A.ctx.flash(.35);A.ctx.shake(.3);audio.hurt(true);
  if(Math.random()<(vet()?.6:.35))hurtTank(p,.14,1);
  return true;
}
const bombGeo=()=>A.bombGeo||(A.bombGeo=new THREE.CylinderGeometry(.22,.22,1.7,8),A.bombMat=new THREE.MeshLambertMaterial({color:0x33363a}),A.bombGeo);
function dropBomb(ac,side){
  const m=new THREE.Mesh(bombGeo(),A.bombMat);
  m.position.copy(ac.pos).addScaledVector(ac.right,side*2.5).addScaledVector(ac.up,-1.4);
  world.scene.add(m);
  A.bombs.push({m,v:ac.vel.clone()});
}
function impactAt(pt,r,fieldDmg){
  const p=A.ctx.player();
  explode(pt,.6);A.ctx.dirtBurst(pt,false);
  if(onAirfield(pt.x,pt.z)||Math.hypot(pt.x-AFX,pt.z-AFZ)<320){
    A.field=Math.max(0,A.field-fieldDmg);airfieldHit(pt,false);
    if(A.time-A.warnT>4){A.warnT=A.time;A.ctx.hud.msg('Flugplatz getroffen!',true,2);}
  }
  if(p&&!p.dead){
    const d=Math.hypot(pt.x-p.x,pt.z-p.z);
    if(d<r){
      A.ctx.flash(.8);A.ctx.shake(1);
      if(d<4.5&&vet()){p.dmg.tot=true;p.dmg.ursache='Volltreffer';}
      else hurtTank(p,.75*(1-d/r),3);
    }
  }
}
function enemyAgm(b,tg){
  const {g,f}=samNode(),ac=b.ac;
  g.position.copy(ac.pos).addScaledVector(ac.up,-1.5);
  const e=vet()?3:8;
  world.scene.add(g);
  A.bombs.push({m:g,agm:true,aim:tg.clone().add(_a.set(rnd(-e,e),-1,rnd(-e,e))),v:ac.fwd.clone().multiplyScalar(ac.speed),trail:0});
  audio.burst('highpass',900,.6,.2,.3,1);
}
function updateBombs(dt){
  for(let i=A.bombs.length-1;i>=0;i--){
    const o=A.bombs[i],p=o.m.position;
    if(o.agm){
      _a.copy(o.aim).sub(p).normalize().multiplyScalar(330);o.v.lerp(_a,Math.min(1,dt*3));
      p.addScaledVector(o.v,dt);_b.copy(o.v).normalize();o.m.quaternion.setFromUnitVectors(missileForward,_b);
      o.trail-=dt;if(o.trail<=0){o.trail=.02;particles.emit(p.x,p.y,p.z,0,.6,0,1.6,2,6,C_SMK2_0,C_SMK2_1,0,.3);}
    }else{o.v.y-=9.81*dt;p.addScaledVector(o.v,dt);_b.copy(o.v).normalize();o.m.quaternion.setFromUnitVectors(_c.set(0,1,0),_b);}
    if(p.y<=Math.max(0,hT(p.x,p.z))+.4||o.agm&&p.distanceTo(o.aim)<9){
      world.scene.remove(o.m);A.bombs.splice(i,1);
      impactAt(p,o.agm?9:18,o.agm?6:9);
    }
  }
}

/* ---------- Eigene Waffen ---------- */
function shellHit(a,b,d,v){
  const G_=GUN[A.type];
  for(const o of A.planes){
    const ac=o.ac;
    if(ac.down||o.gone)continue;
    if(Math.abs(a.x-ac.pos.x)>60||Math.abs(a.y-ac.pos.y)>60||Math.abs(a.z-ac.pos.z)>60)continue;
    const ab=segDist(a,b,ac.pos);
    if(ab>G_.fuse)continue;
    sparks(_near,7,22);particles.emit(_near.x,_near.y,_near.z,0,0,0,.12,3,6,C_FLASH0,C_FLASH1,0,0);
    if(!ac.dying){
      const bl={dmg:G_.dmg*1.3,v,wp:'mg303'};
      /* Volltreffer beschädigt das getroffene Bauteil, Näherungszünder nur Splitter (SCHADEN filtert damage nach zoneHit) */
      if(ab<3.5)zoneHit(ac,_near,bl,true);
      damage(ac,G_.dmg,true);
      if(!A.hitKill||A.hitT<=0){A.hitT=.25;A.hitKill=false;audio.tick();}
    }
    return true;
  }
  return false;
}
const _mp=V3(0,0,0),_gd=V3(0,0,0),_gp=V3(0,0,0),_sv=V3(0,0,0);
function fireShell(p){
  const g=p.model.gun.matrixWorld,ms=p.def.muzzles||[p.def.muzzle],G_=GUN[A.type];
  _gp.setFromMatrixPosition(g);_gd.set(0,0,-1).transformDirection(g);
  const m=ms[A.shell++%ms.length];_mp.fromArray(m).applyMatrix4(g);
  _sv.copy(_gp).addScaledVector(_gd,clamp(A.leadD,400,4000)).sub(_mp).normalize();
  const s=G_.spread;_sv.x+=rnd(-s,s);_sv.y+=rnd(-s,s);_sv.z+=rnd(-s,s);_sv.normalize().multiplyScalar(p.def.flak.v0);
  A.tr.spawn(_mp,_sv,p.def.flak.reach*1.15/p.def.flak.v0);
  particles.emit(_mp.x,_mp.y,_mp.z,0,0,0,.05,1,2,C_FLASH0,C_FLASH1,0,0);
  if(A.shell%3===0)particles.emit(_mp.x,_mp.y,_mp.z,_gd.x*8+rnd(-1,1),_gd.y*8+rnd(0,1),_gd.z*8+rnd(-1,1),.5,.6,2,C_SMOKE0,C_SMOKE1,0,2);
}
function updateGun(p,dt){
  const G_=GUN[A.type],F=p.def.flak;
  const want=!p.dead&&(A.ctx.input.fireHeld()||A.burst>0);
  A.burst-=dt;
  if(A.jam&&A.heat<.35){A.jam=false;A.ctx.hud.msg('Rohre wieder frei',false,1.2);}
  const can=!A.jam&&p.ammo>=1&&(!p.ab||p.ab.schuss);
  if(want&&can){
    A.shotT-=dt;
    let n=0;
    while(A.shotT<=0&&n<4&&p.ammo>=1){
      A.shotT+=1/G_.shots;n++;fireShell(p);p.ammo=Math.max(0,p.ammo-F.rate/60/G_.shots);
      if(A.shell%2===0)audio.shot(true);
    }
    A.heat+=dt/4.6;p.model.barrel.position.z=p.barrelZ+rnd(0,.07);
    A.ctx.shake(.12);
    if(A.heat>=1){A.heat=1;A.jam=true;audio.click();A.ctx.hud.msg('Rohre überhitzt',true,2);}
  }else{
    A.shotT=Math.max(0,A.shotT-dt);A.heat=Math.max(0,A.heat-dt/5.5);
    if(want&&p.ammo<1&&A.time-(A.emptyT||-9)>2.5){A.emptyT=A.time;audio.click();A.ctx.hud.msg('Munition leer',true,2);}
  }
}
/* Ziel nahe der Bildmitte halten: Kasten, Entfernung, Vorhaltekreis */
function coneAngle(){return Math.max(.045,Math.atan(.17*Math.min(W,H)/(H/2)*Math.tan(camera.fov*D2R/2)));}
function angleTo(b,p,V){eye(_a,V,p);_b.copy(b.ac.pos).sub(_a);const d=_b.length();return{d,a:Math.acos(clamp(_b.multiplyScalar(1/d).dot(viewDir(_c,V)),-1,1))};}
function updateLock(p,dt){
  const V=A.ctx.view,cone=coneAngle();
  if(A.lockT){
    const r=alive(A.lockT)?angleTo(A.lockT,p,V):null;
    if(!r||r.a>cone*1.7||r.d>9000||p.dead){A.lockT=null;A.lockP=0;}
  }
  if(!A.lockT&&!p.dead){
    let best=null,bs=cone;
    for(const b of A.planes){if(!alive(b))continue;const r=angleTo(b,p,V);if(r.d<9000&&r.a<bs){bs=r.a;best=b;}}
    if(best){A.lockT=best;A.lockP=0;A.tone=0;}
  }
  A.leadOk=false;A.leadD=1500;
  if(A.lockT){
    const was=A.lockP;A.lockP=Math.min(1,was+dt/.8);A.tone-=dt;
    if(A.lockP===1&&was<1)audio.tone(920,1240,.2,'sine',.11);
    else if(A.tone<=0&&A.lockP<1){audio.tone(430+A.lockP*380,430+A.lockP*380,.05,'sine',.05);A.tone=.2;}
    const ac=A.lockT.ac,v0=p.def.flak.v0;
    eye(_a,V,p);A.lead.copy(ac.pos);
    let t=0;for(let i=0;i<4;i++){t=A.lead.distanceTo(_a)/v0;A.lead.copy(ac.pos).addScaledVector(ac.vel,t);}
    A.leadD=A.lead.distanceTo(_a);A.leadOk=A.lockP===1&&A.leadD<p.def.flak.reach*1.15;
  }
}
function fireSam(){
  const ctx=A.ctx,p=ctx.player();if(!p||p.dead||game.paused)return false;
  const key=samType(A.type),D=SAM[key];
  if(!A.samN){ctx.hud.msg('Lenkwaffen leer',true,1.8);return false;}
  if(A.samCool>0)return false;
  if(!A.lockT||A.lockP<1){ctx.hud.msg('Kein Lock',false,1.4);return false;}
  const ac=A.lockT.ac;
  if(ac.pos.distanceTo(p.pos)>D.reach){ctx.hud.msg('Ziel zu weit ('+(D.reach/1000).toFixed(1).replace('.',',')+' km)',false,1.4);return false;}
  A.samN--;A.samCool=key==='stinger'?3:1.6;
  const k=p.model.sams&&p.model.sams[A.samN];
  const {g,f}=samNode();
  p.model.group.updateMatrixWorld(true);
  if(k){k.getWorldPosition(_a);k.visible=false;}else _a.set(p.x,p.y+3,p.z);
  const m=makeSam(key,_a,ac,g,f);m.plane=A.lockT;m.cm=false;m.outT=0;
  world.scene.add(g);A.missiles.push(m);
  audio.burst('highpass',900,.7,.2,.7,1);audio.burst('lowpass',500,.7,.8,.6,1);ctx.shake(.4);
  return true;
}
function updateMissiles(p,dt){
  const V=A.ctx.view,cone=coneAngle();
  for(let i=A.missiles.length-1;i>=0;i--){
    const m=A.missiles[i],ac=m.plane.ac;
    /* 9M311: per Funk gelenkt, das Ziel muss im Kreis bleiben */
    if(m.sam==='m311'&&!m.lost){
      const out=p.dead||angleTo(m.plane,p,V).a>cone*1.7;
      m.outT=out?m.outT+dt:0;
      if(m.outT>.5){m.lost=true;m.life=Math.min(m.life,m.age+1.6);A.ctx.hud.msg('Lenkung verloren',false,1.4);}
    }
    /* Angreifer werfen manchmal Täuschkörper */
    if(!m.cm&&!m.lost&&alive(m.plane)&&m.node.position.distanceTo(ac.pos)<900){
      m.cm=true;
      if(m.plane.cm>0&&Math.random()<.4){
        m.plane.cm--;const ir=m.kind==='ir';
        _a.copy(ac.pos).addScaledVector(ac.fwd,-12).addScaledVector(ac.up,-3);
        for(let k=0;k<22;k++)particles.emit(_a.x,_a.y,_a.z,ac.vel.x*.5+rnd(-25,25),ac.vel.y*.5+rnd(-25,8),ac.vel.z*.5+rnd(-25,25),rnd(1,2.2),ir?2.4:1,ir?1:2.6,ir?[1,.9,.45,1]:[.85,.94,1,.9],ir?[1,.3,.05,0]:[.8,.9,1,0],ir?6:3,1);
        if(Math.random()<(ir?.45:.35)){m.decoy=_a.clone();m.life=Math.min(m.life,m.age+2);A.ctx.hud.msg(ir?'Ziel wirft Flares!':'Ziel wirft Düppel!',false,1.5);}
      }
    }
    const res=stepSam(m,dt,true);
    if(!res)continue;
    const pt=m.node.position;
    if(res==='hit'&&!ac.down){
      explode(pt,.6);ac.lastBy=true;
      airBlast(ac,pt,120,true,SAM[m.sam].name,200);A.hitT=.6;A.hitKill=false;
    }else explode(pt,.22);
    world.scene.remove(m.node);A.missiles.splice(i,1);
  }
}

/* ---------- Ablauf ---------- */
function rearmFull(p){
  p.ammo=p.def.flak.ammo;A.samN=SAM[samType(A.type)].n;A.heat=0;A.jam=false;
  if(p.model.sams)for(const s of p.model.sams)s.visible=true;
}
function resetBattle(){
  for(const b of A.planes)dropPlane(b);A.planes.length=0;
  for(const m of A.missiles)world.scene.remove(m.node);A.missiles.length=0;
  for(const o of A.bombs)world.scene.remove(o.m);A.bombs.length=0;
  if(A.tr){A.tr.clear();A.etr.clear();}
  clearDebris();resetAirfield();
  A.wave=0;A.kills=0;A.field=100;A.pause=4;A.lockT=null;A.lockP=0;A.over=0;
}
function airUpdate(dt,ctx){
  const p=ctx.player();if(!p)return;
  A.time+=dt;A.samCool=Math.max(0,A.samCool-dt);if(A.hitT>0)A.hitT-=dt;
  takeLook(ctx.view);
  const k=ctx.input.keys;
  if(k.KeyR){if(!A.rk)fireSam();A.rk=true;}else A.rk=false;
  updateGun(p,dt);
  for(const b of A.planes)updatePlane(b,p,dt);
  for(let i=A.planes.length-1;i>=0;i--)if(A.planes[i].gone)A.planes.splice(i,1);
  updateLock(p,dt);
  updateMissiles(p,dt);
  updateBombs(dt);
  A.tr.update(dt,shellHit);A.etr.update(dt,enemyHit);
  updateDebris(dt);updateAirfield(dt);
  /* Nachladen: Stillstand auf den Platten */
  if(!p.dead&&onAirfield(p.x,p.z)&&Math.abs(p.v)<.6&&(p.ammo<p.def.flak.ammo-1||A.samN<SAM[samType(A.type)].n)){
    if(A.rearmT===0)ctx.hud.msg('Nachladen …',false,4);
    A.rearmT+=dt;if(A.rearmT>5){A.rearmT=0;rearmFull(p);ctx.hud.msg('Aufmunitioniert',false,2);audio.tone(520,780,.3,'triangle',.2);}
  }else A.rearmT=0;
  /* Wellen und Niederlage */
  if(p.dead)return;
  if(A.field<=0){
    if(!(A.over>0)){A.over=6;ctx.hud.msg('Flugplatz zerstört – verloren ('+A.kills+' Abschüsse)',true,6,true);}
    A.over-=dt;if(A.over<=0){resetBattle();rearmFull(p);ctx.hud.msg('Neuer Versuch',false,2);}
    return;
  }
  if(!A.planes.some(alive)&&!A.bombs.length){
    if(A.pause<=0){
      A.pause=9;
      if(A.wave){ctx.hud.msg('Welle '+A.wave+' abgewehrt – aufmunitioniert',false,5,true);audio.tone(520,780,.4,'triangle',.25);rearmFull(p);A.field=Math.min(100,A.field+10);}
    }
    A.pause-=dt;if(A.pause<=0){A.pause=0;spawnWave();}
  }else A.pause=0;
}
/* Kamera: ersetzt die Panzerkamera, damit man steil nach oben schauen kann */
function airRender(dt,ctx){
  const p=ctx.player(),V=ctx.view;if(!p||p.dead)return;
  takeLook(V);
  p.model.group.updateMatrixWorld(true);
  eye(camera.position,V,p);
  viewDir(_d,V);_d.add(camera.position);
  camera.up.set(0,1,0);camera.lookAt(_d);
  camera.updateMatrixWorld(true);
  A.tr.mesh.visible=true;
}
function airAim(dt,ctx){
  const p=ctx.player(),V=ctx.view;
  takeLook(V);
  p.model.group.updateMatrixWorld(true);
  eye(_a,V,p);
  const D=A.lockT?clamp(A.leadD,300,4500):1500,t=D/p.def.flak.v0;
  _d.copy(_a).addScaledVector(viewDir(_c,V),D);_d.y+=4.9*t*t;
  V.aimDist=D;
  ctx.aimTurret(p,dt,_d,0);
  return true;
}
const km=d=>(d/1000).toFixed(1).replace('.',',')+' km';
const stroke2=(c,w,col)=>{c.lineWidth=w+2.2;c.strokeStyle='rgba(0,0,0,.55)';c.stroke();c.lineWidth=w;c.strokeStyle=col;c.stroke();};
/* Flak-Visier: schwarze Maske, Vorhalteringe */
function drawAaSight(c,W_,H_,ctx){
  const p=ctx.player(),cx=W_/2,cy=H_/2,rad=H_*.492,V=ctx.view;
  const mil=(H_/2)/Math.tan(camera.fov*D2R/2)/1000;
  c.save();
  c.fillStyle='#000';c.beginPath();c.rect(0,0,W_,H_);c.arc(cx,cy,rad,0,2*PI,true);c.fill();
  const vg=c.createRadialGradient(cx,cy,rad*.72,cx,cy,rad);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(1,'rgba(0,0,0,.75)');
  c.fillStyle=vg;c.beginPath();c.arc(cx,cy,rad,0,2*PI);c.fill();
  c.beginPath();c.arc(cx,cy,rad,0,2*PI);c.clip();
  /* Ringe im Abstand von 50 mil (Vorhalt für 50 m/s Querfahrt je nach Geschoss) */
  let st=25;while(st*mil<rad*.17)st*=2;
  c.textAlign='left';c.font='600 11px "Segoe UI",Arial,sans-serif';
  for(let i=1;i<=4&&i*st*mil<rad*.93;i++){
    c.beginPath();c.arc(cx,cy,i*st*mil,0,2*PI);stroke2(c,1.1,'#c9f0dc');
    c.fillStyle='#c9f0dc';c.fillText(String(i*st),cx+i*st*mil*.71+3,cy-i*st*mil*.71-2);
  }
  c.beginPath();
  for(let i=0;i<4;i++){const co=[1,0,-1,0][i],si=[0,1,0,-1][i];c.moveTo(cx+co*10,cy+si*10);c.lineTo(cx+co*rad,cy+si*rad);}
  stroke2(c,1.1,'#c9f0dc');
  c.beginPath();c.arc(cx,cy,2.2,0,2*PI);c.fillStyle='#ffcf6a';c.fill();
  c.textAlign='center';c.font='700 14px "Segoe UI",Arial,sans-serif';c.fillStyle='#eafff4';c.shadowColor='#000';c.shadowBlur=3;
  c.fillText(V.zoom.toFixed(1).replace('.',',')+'×',cx+rad*.5,cy+rad*.5);
  c.fillText('HÖHE '+Math.round(A.el/D2R)+'°',cx-rad*.5,cy+rad*.5);
  c.restore();
}
function airDraw(c,W_,H_,ctx){
  const p=ctx.player(),V=ctx.view;
  camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  if(V.sight){
    c.clearRect(0,0,W_,H_);drawAaSight(c,W_,H_,ctx);
    const g=p.model.gun.matrixWorld;_gp.setFromMatrixPosition(g);_gd.set(0,0,-1).transformDirection(g);
    _gp.addScaledVector(_gd,V.aimDist);_gp.y-=4.9*(V.aimDist/p.def.flak.v0)**2;
    const s=ctx.hud.project(_gp);if(s.f&&Math.hypot(s.x-W_/2,s.y-H_/2)>7)ctx.hud.ring(c,s.x,s.y,9);
  }
  c.save();c.textAlign='center';c.font='bold 12px monospace';c.shadowColor='#000';c.shadowBlur=3;
  const R_=coneAngle(),rp=Math.tan(R_)/Math.tan(camera.fov*D2R/2)*H_/2;
  c.strokeStyle='rgba(255,186,83,.55)';c.lineWidth=1.5;c.setLineDash([7,8]);c.beginPath();c.arc(W_/2,H_/2,rp,0,2*PI);c.stroke();c.setLineDash([]);
  for(const b of A.planes){
    if(b.ac.down||b.gone)continue;
    const d=b.ac.pos.distanceTo(p.pos),s=toScreen(b.ac.pos),locked=b===A.lockT;
    const on=s.front&&s.x>14&&s.x<W_-14&&s.y>14&&s.y<H_-14;
    if(on){
      const r=clamp(9000/d,9,30);
      brackets(c,s.x,s.y,r,locked?(A.lockP===1?'#72ffd1':'#ffcd79'):b.ac.dying?'#ffae5c':'#ff5a48');
      c.fillStyle=locked?'#eafff4':'#ffb3a8';c.fillText(km(d),s.x,s.y+r+14);
      if(locked&&A.lockP<1){c.beginPath();c.arc(s.x,s.y,r+7,-PI/2,-PI/2+A.lockP*2*PI);stroke2(c,2,'#ffcd79');}
    }else if(alive(b)&&d<8000){
      /* Pfeil am Rand zeigt, wo der Angreifer ist */
      _a.copy(b.ac.pos).applyMatrix4(camera.matrixWorldInverse);
      const an=Math.atan2(-_a.y,_a.x),ex=W_/2+Math.cos(an)*Math.min(W_*.32,H_*.42),ey=H_/2+Math.sin(an)*H_*.34;
      c.save();c.translate(ex,ey);c.rotate(an);c.beginPath();c.moveTo(11,0);c.lineTo(-6,-8);c.lineTo(-6,8);c.closePath();c.fillStyle='#ff5a48';c.fill();c.restore();
    }
  }
  if(A.lockT&&A.lockP===1){
    const s=toScreen(A.lead),t=toScreen(A.lockT.ac.pos);
    if(s.front&&A.leadOk){
      c.shadowBlur=0;
      c.beginPath();c.moveTo(t.x,t.y);c.lineTo(s.x,s.y);c.setLineDash([4,5]);stroke2(c,1,'#ffba53');c.setLineDash([]);
      c.beginPath();c.arc(s.x,s.y,13,0,2*PI);stroke2(c,2.4,'#ffba53');
      c.beginPath();c.arc(s.x,s.y,2,0,2*PI);c.fillStyle='#ffba53';c.fill();
    }else if(t.front){c.fillStyle='#ffcd79';c.fillText('außer Kanonenreichweite',W_/2,H_/2-rp-8);}
  }
  for(const m of A.missiles){const s=toScreen(m.node.position);if(s.front){c.beginPath();c.arc(s.x,s.y,5,0,2*PI);stroke2(c,1.5,'#7ef6ce');}}
  if(A.hitT>0){
    const r0=A.hitKill?10:7,r1=A.hitKill?26:16;
    c.strokeStyle=A.hitKill?'#ff3a2a':'#fff';c.lineWidth=A.hitKill?4:2.6;c.beginPath();
    for(const [a,b] of [[1,1],[-1,1],[1,-1],[-1,-1]]){c.moveTo(W_/2+a*r0,H_/2+b*r0);c.lineTo(W_/2+a*r1,H_/2+b*r1);}c.stroke();
  }
  c.restore();
}
function airRadar(c,xy,rr,ctx){
  const p=ctx.player(),V=ctx.view,range=8000,k=rr/range;
  const fx=-Math.sin(V.aimYaw),fz=-Math.cos(V.aimYaw);
  const to=(x,z)=>{const dx=x-p.x,dz=z-p.z;let a=(-dx*fz+dz*fx)*k,b=-(dx*fx+dz*fz)*k;const l=Math.hypot(a,b);if(l>rr-4){a*=(rr-4)/l;b*=(rr-4)/l;}return[a,b];};
  c.save();
  c.beginPath();c.arc(0,0,rr+5,0,2*PI);c.fillStyle='rgba(5,35,52,.96)';c.fill();c.strokeStyle='rgba(241,234,216,.55)';c.lineWidth=1.4;c.stroke();
  c.strokeStyle='rgba(122,255,170,.25)';c.lineWidth=1;
  for(const f of [.25,.5,.75]){c.beginPath();c.arc(0,0,rr*f,0,2*PI);c.stroke();}
  const az=A.time*3-PI/2;
  for(let j=0;j<14;j++){c.beginPath();c.moveTo(0,0);c.arc(0,0,rr,az-(j+1)*.06,az-j*.06);c.closePath();c.fillStyle='rgba(81,255,190,'+(.2*(1-j/14))+')';c.fill();}
  c.font='700 15px Arial';c.textAlign='center';c.textBaseline='middle';
  let a=to(AFX,AFZ);c.fillStyle='#93e7ff';c.fillText('✚',a[0],a[1]);
  for(const b of A.planes){
    if(b.gone||b.ac.down)continue;
    a=to(b.ac.pos.x,b.ac.pos.z);
    const v=b.ac.vel,h=Math.atan2(-v.x*fz+v.z*fx,v.x*fx+v.z*fz);
    c.save();c.translate(a[0],a[1]);c.rotate(h);c.beginPath();c.moveTo(0,-9);c.lineTo(-6,6);c.lineTo(6,6);c.closePath();
    c.fillStyle=alive(b)?'#ff4a3c':'#ff9a3c';c.fill();c.restore();
    if(b===A.lockT){c.strokeStyle=A.lockP===1?'#72ffd1':'#ffcd79';c.lineWidth=2;c.strokeRect(a[0]-10,a[1]-10,20,20);}
  }
  c.fillStyle='#7ef6ce';for(const m of A.missiles){a=to(m.node.position.x,m.node.position.z);c.fillRect(a[0]-2,a[1]-2,4,4);}
  c.restore();
}
function airHud(ctx){
  const p=ctx.player();if(!p)return;
  const key=samType(A.type),F=p.def.flak;
  const box=ctx.hud.ammo;
  box.querySelector('#lAmmoTxt').innerHTML=F.kal+' mm<b>'+Math.round(p.ammo)+'</b> · '+(key==='stinger'?'Stinger':'9M311')+'<b>'+A.samN+'</b>';
  const f=p.ammo/F.ammo,bar=box.querySelector('#lAmmoBar');bar.style.width=f*100+'%';bar.style.background=f<.1?'#e2513b':f<.2?'#e8b934':'';
  A.heatBar.style.width=A.heat*100+'%';A.heatBar.style.background=A.jam?'#e2513b':A.heat>.7?'#e8b934':'#bae6eb';
  ctx.hud.count.innerHTML='Abschüsse: <b>'+A.kills+'</b><br>Welle '+Math.max(1,A.wave)+'<br><span'+(A.field<35?' style="color:#ff6656"':'')+'>Flugplatz '+Math.round(A.field)+' %</span>';
  const fire=ctx.hud.fire;
  fire.style.setProperty('--p',String(1-A.heat));
  fire.classList.toggle('wait',A.jam||p.ammo<1);
  fire.lastChild.textContent=A.jam?'HEISS':'FEUER';
  A.btn.textContent='RAKETE '+A.samN;
  A.btn.classList.toggle('ready',A.samN>0&&A.lockP===1&&A.samCool<=0);
}
const MODE={
  match:type=>type==='gepard'||type==='tunguska',
  start(ctx,type){
    A.ctx=ctx;A.type=type;A.on=true;A.time=0;
    if(!A.tr){A.tr=Tracers(300,0xffd36a,.16,9,9.81);A.etr=Tracers(120,0xff6a35,.22,9,9.81);}
    world.scene.add(A.tr.mesh,A.etr.mesh);
    resetBattle();
    const p=ctx.player();
    /* am Rand des Flugplatzes aufstellen, Blick zur See */
    const [x,z]=ctx.findFree(AFX-300,AFZ+80);
    p.x=x;p.z=z;p.yaw=0;p.v=0;p.y=ctx.height(x,z);ctx.drive(p,1);
    ctx.view.aimYaw=0;ctx.view.look=0;ctx.view.zoom=2.5;ctx.view.range=0;A.el=.12;A.yaw=0;A.sight=false;
    rearmFull(p);
    A.btn=ctx.hud.addButton('lSam','RAKETE',fireSam);
    const h=document.createElement('i');h.id='lHeat';h.innerHTML='<u></u>';ctx.hud.ammo.appendChild(h);A.heatBar=h.firstChild;
    ctx.hud.root.classList.add('flak');
    A.pause=4;
  },
  stop(ctx){
    resetBattle();A.on=false;
    world.scene.remove(A.tr.mesh,A.etr.mesh);
    if(A.btn){A.btn.remove();A.btn=null;}
    const h=ctx.hud.ammo.querySelector('#lHeat');if(h)h.remove();
    ctx.hud.root.classList.remove('flak');
  },
  update:airUpdate,
  fire(){A.burst=.28;return true;},
  aim:airAim,
  render:airRender,
  drawHud:airDraw,
  drawRadar:airRadar,
  updateHud:airHud
};
function hookAir(){
  const l=L();
  if(l&&l.registerMode)l.registerMode(MODE);
  else console.warn('FLAK: LAND.registerMode fehlt – Einsatz Luftabwehr nicht verfügbar');
}
Object.assign(api,{
  simShots,
  air:()=>({on:A.on,wave:A.wave,kills:A.kills,field:A.field,sam:A.samN,heat:A.heat,jam:A.jam,lock:A.lockP,el:A.el,missiles:A.missiles.length,bombs:A.bombs.length,shells:A.tr?A.tr.count:0,leadD:A.leadD,
    ammo:A.ctx&&A.ctx.player()?A.ctx.player().ammo:0,dead:!!(A.ctx&&A.ctx.player()&&A.ctx.player().dead),
    planes:A.planes.map(b=>({type:b.ac.type,state:b.state,weapon:b.weapon,dying:b.ac.dying,down:b.ac.down,x:b.ac.pos.x,y:b.ac.pos.y,z:b.ac.pos.z,hp:b.ac.hp,d:b.ac.pos.distanceTo(A.ctx.player().pos)}))}),
  nextWave(){A.pause=.01;},
  /* Blick auf den Vorhaltepunkt (bzw. auf das Flugzeug) i setzen */
  aimPlane(i,lead){
    const b=A.planes[i];if(!b)return false;const p=A.ctx.player(),V=A.ctx.view;
    for(let k=0;k<4;k++){
      eye(_a,V,p);const t=lead===false?0:_a.distanceTo(b.ac.pos)/p.def.flak.v0;
      _b.copy(b.ac.pos).addScaledVector(b.ac.vel,t).sub(_a).normalize();
      V.aimYaw=Math.atan2(-_b.x,-_b.z);A.el=Math.asin(clamp(_b.y,-1,1));A.yaw=V.aimYaw;
    }
    return true;
  },
  sam(){return fireSam();},
  hold(s){A.burst=s;},
  refill(){rearmFull(A.ctx.player());},
  setField(v){A.field=v;},
  /* Angreifer zum Testen nah heranholen */
  bring(i,dist,alt){const b=A.planes[i],p=A.ctx.player();if(!b)return false;b.ac.place(_a.set(p.x+120,p.y+(alt||350),p.z-dist),PI,190,0);b.state='exit';b.ac.sync(0);return true;},
  attack(i,weapon,dist){const b=A.planes[i],p=A.ctx.player();if(!b)return false;b.role=weapon==='bomb'?'field':'tank';pickAttack(b);b.weapon=weapon;
    const t=attackPoint(b,p);b.ac.place(_a.set(t.x,t.y+(weapon==='gun'?260:420),t.z-dist),PI,190,weapon==='gun'?-8:-5);b.state='dive';b.t=0;b.ac.sync(0);return true;}
});


let done=false;
function init(){
  if(done)return;done=true;
  hookJets();
  hookAir();
}

return{init,api,hT,los,makeModel,disposeModel,Tracers,segDist};
})();
