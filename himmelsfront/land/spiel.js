/* ============================================================
   LAND: Fahren, Zielen, Zielfernrohr, KI, Anzeige, Touch, Ton
   Läuft innerhalb von GAME(); benutzt Welt, Renderer, Partikel und Ton von dort.
   ============================================================ */
/* ============================================================
   SCHNITTSTELLE FÜR ZUSATZ-EINSÄTZE (z. B. flak.js)
   LAND.registerMode(mode)  oder  LAND.ctx.registerMode(mode); Aufruf nach LAND.init().
   mode = {
     match(type)          -> true: dieser Einsatz gehört zum Modus (z. B. TANKS[type].klasse==='flak')
     start(ctx,type)      nach dem Aufstellen des Spielers. Grundspiel stellt dann KEINE Gegner/Verbündeten auf.
     stop(ctx)            Gefecht endet (Hangar, Neustart, Tod). Alles Eigene aus der Szene nehmen. Kann ohne start kommen: nein.
     update(dt,ctx)       je Rechenschritt (1/60..1/30 s), nach Fahren und Turm
     fire(ctx)            optional: ein Druck auf FEUER/Klick (ersetzt den Kanonenschuss). Dauerfeuer: ctx.input.fireHeld()
     aim(dt,ctx)          optional: true = Turm/Rohr stellt der Modus selbst
     render(dt,ctx)       optional: direkt vor dem Zeichnen der Welt
     drawHud(c,W,H,ctx)   optional: 2D-Zeichnen über dem Bild (nach der Grundanzeige)
     drawRadar(c,xy,rr,ctx)  optional: Punkte ins Radar; xy(x,z) -> [px,py], rr = Radius
     updateHud(ctx)       optional: alle 0,1 s, darf Texte überschreiben (ctx.hud.ammo/count/fire)
     hangar(type)         optional: true = Knopf "Losfahren" bleibt (Standard)
   }
   ctx = {
     THREE,V3,world,camera,renderer,particles,audio,octx,game,settings,isTouch, W(),H(),
     player()  -> Panzer-Objekt {type,def,model,team,x,y,z,yaw,v,om,pos,vel,turretYaw,gunPitch,dmg,armor,ammo,reload,dead,spot}
     tanks()   -> alle Fahrzeuge (Grundspiel fährt, zeigt und prüft Treffer für alle darin)
     time()    Gefechtszeit in s
     view      {aimYaw,look,sight,zoom,range,shake,flash} (lesen und schreiben)
     buildVehicle(type,team,x,z,yaw,camo) -> Panzer-Objekt, schon in Szene und tanks()  (team 'own'|'foe')
     removeVehicle(t), buildModel(type,camo) -> nur das 3D-Modell (nicht in der Szene)
     height(x,z), blocked(x,z,r), findFree(x,z) -> [x,z], los(ax,ay,az,bx,by,bz), worldRay(o,dir,von,bis) -> m
     drive(t,dt)  Fahrphysik (für tanks() ruft das Grundspiel sie selbst auf; t.thr,t.steer,t.brake setzen)
     aimTurret(t,dt,zielpunkt,entfernung), muzzleWorld(t,pos,dir), aimDir(out), eyeOf(out,dir)
     testTank(t,o,d,len,pen,typ) -> {dist,res}|null  (nur Rechnung)
     impact(t,{owner,round},o,d,entfernung)  Treffer werten, Schaden und Effekte   round={pen0,loss,typ,name}
     destroy(t,by), damage(t,[{id,dmg}]), explode(punkt,gross), dirtBurst(punkt,haus)
     input     {fireHeld(), keys, joy() -> {x,y}}
     hud       {root,msg(text,schlecht,sek,gross),ammo,count,fire,project(v)->{x,y,f},ring(c,x,y,r),
                addButton(id,text,onTap) -> button (lebt im Land-HUD; beim stop() selbst entfernen)}
     shake(k), flash(k), hangar()  (zurück in den Hangar), registerMode(mode)
   }
   ============================================================ */
const LANDAPI=(()=>{
const CFG_KEY='himmelsfront_land';
const cfg={tab:false,type:'leo2a6',sens:1,invert:false,showPen:true,night:false};
try{Object.assign(cfg,JSON.parse(localStorage.getItem(CFG_KEY)||'{}'));}catch(e){}
if(!TANKS[cfg.type])cfg.type='leo2a6';
const save=()=>{try{localStorage.setItem(CFG_KEY,JSON.stringify(cfg));}catch(e){}};
const UP=V3(0,1,0),BASE_FOV=50,TAN0=Math.tan(25*D2R);
const fovOf=z=>2*Math.atan(TAN0/z)/D2R;
const wrap=a=>{while(a>PI)a-=2*PI;while(a<-PI)a+=2*PI;return a;};
const ap=(v,t,s)=>Math.abs(t-v)<=s?t:v+(t>v?s:-s);
let R=mulberry(2024);                      // Zufall des Gefechts (für Tests wiederholbar)
const rr=(a,b)=>a+R()*(b-a);
const de=(v,n)=>v.toFixed(n).replace('.',',');

/* ---------- Tarnungen ---------- */
const camoList=type=>(typeof CAMOS!=='undefined'&&CAMOS[type])||null;
function camoOf(type){
  const l=camoList(type);if(!l)return undefined;
  const id=typeof TARN!=='undefined'?TARN.get(type):null;
  return l.some(s=>s.id===id)?id:l[0].id;
}
const randomCamo=type=>{const l=camoList(type);return l?l[Math.floor(Math.random()*l.length)].id:undefined;};
function newModel(type,camo){
  const m=buildTank(type,{camo});
  m.turret.position.fromArray(TANKS[type].turretPos);m.gun.position.fromArray(TANKS[type].gunPos);
  return m;
}

/* ---------- Gelände: exakt das sichtbare Netz ---------- */
let TG=null;
function initTerrain(){
  const g=world.terrain.geometry,seg=g.parameters.widthSegments;
  TG={seg,step:TS/seg,a:g.attributes.position.array};
}
function hT(x,z){
  const s=TG.seg,n=s+1;
  let fx=(x+HALF)/TG.step,fz=(z+HALF)/TG.step;
  fx=fx<0?0:fx>s-1e-4?s-1e-4:fx;fz=fz<0?0:fz>s-1e-4?s-1e-4:fz;
  const ix=fx|0,iz=fz|0;fx-=ix;fz-=iz;
  const a=TG.a,i=(ix+n*iz)*3+1,b=a[i+n*3],d=a[i+3];
  let h;
  if(fx+fz<=1){const ha=a[i];h=ha+(d-ha)*fx+(b-ha)*fz;}
  else{const c=a[i+n*3+3];h=c+(b-c)*(1-fx)+(d-c)*(1-fz);}
  return h+slabH(x,z);
}
const slopeAt=(x,z)=>Math.hypot(hT(x+6,z)-hT(x-6,z),hT(x,z+6)-hT(x,z-6))/12;

/* ---------- Hindernisse: Häuser, Hallen, Leuchtturm ---------- */
let boxes=null;
function addBox(x,z,hx,hz,yaw,y0,y1){boxes.push({x,z,hx,hz,c:Math.cos(yaw),s:Math.sin(yaw),y0,y1,r:Math.hypot(hx,hz)});}
function initObstacles(){
  boxes=[];
  const m=new THREE.Matrix4(),p=V3(0,0,0),q=new THREE.Quaternion(),s=V3(0,0,0),e=new THREE.Euler();
  for(const o of world.scene.children){
    if(!o.isInstancedMesh||o.geometry.type!=='BoxGeometry'||o.count!==VILLAGES.length*22)continue;
    for(let i=0;i<o.count;i++){o.getMatrixAt(i,m);m.decompose(p,q,s);e.setFromQuaternion(q,'YXZ');addBox(p.x,p.z,s.x/2,s.z/2,e.y,p.y-s.y/2-2,p.y+s.y/2+2.5);}
  }
  for(const b of airfield.boxes)addBox((b.x0+b.x1)/2,(b.z0+b.z1)/2,(b.x1-b.x0)/2,(b.z1-b.z0)/2,0,-50,b.h);
  const lx=-2540,lz=coastZ(lx)+100;addBox(lx,lz,6,6,0,-10,hT(lx,lz)+40);
}
/* Strahl (o + d*t) gegen gedrehten Kasten; Eintritt oder -1 */
function segBox(b,ox,oy,oz,dx,dy,dz,len){
  const px=ox-b.x,pz=oz-b.z,lx=px*b.c-pz*b.s,lz=px*b.s+pz*b.c,vx=dx*b.c-dz*b.s,vz=dx*b.s+dz*b.c;
  let a=0,z=len,t0,t1;
  if(Math.abs(vx)<1e-9){if(Math.abs(lx)>b.hx)return -1;}else{t0=(-b.hx-lx)/vx;t1=(b.hx-lx)/vx;a=Math.max(a,Math.min(t0,t1));z=Math.min(z,Math.max(t0,t1));}
  if(Math.abs(vz)<1e-9){if(Math.abs(lz)>b.hz)return -1;}else{t0=(-b.hz-lz)/vz;t1=(b.hz-lz)/vz;a=Math.max(a,Math.min(t0,t1));z=Math.min(z,Math.max(t0,t1));}
  if(Math.abs(dy)<1e-9){if(oy<b.y0||oy>b.y1)return -1;}else{t0=(b.y0-oy)/dy;t1=(b.y1-oy)/dy;a=Math.max(a,Math.min(t0,t1));z=Math.min(z,Math.max(t0,t1));}
  return a<=z?a:-1;
}
function boxHit(ox,oy,oz,dx,dy,dz,len){
  let best=-1;
  for(let i=0;i<boxes.length;i++){
    const b=boxes[i],px=b.x-ox,pz=b.z-oz;
    const k=px*dx+pz*dz,kk=k<0?0:k>len?len:k;
    const ex=px-dx*kk,ez=pz-dz*kk;if(ex*ex+ez*ez>(b.r+3)*(b.r+3))continue;
    const t=segBox(b,ox,oy,oz,dx,dy,dz,len);if(t>=0&&(best<0||t<best))best=t;
  }
  return best;
}

/* ---------- Bäume: umfahren und umlegen ---------- */
let trees=null;const fallen=[],falling=[];
function initTrees(){
  trees=new Map();
  if(!world.trees)return;
  world.trees.forEach((mesh,mi)=>{
    const a=mesh.instanceMatrix.array;
    for(let i=0;i<world.treeN[mi];i++){
      const o=i*16,x=a[o+12],z=a[o+14],k=(Math.floor(x/24)+1000)*4096+Math.floor(z/24)+1000;
      let l=trees.get(k);if(!l)trees.set(k,l=[]);
      l.push({mesh,i,x,y:a[o+13],z,down:false});
    }
  });
}
const _tm=new THREE.Matrix4(),_tr=new THREE.Matrix4(),_tq=new THREE.Quaternion(),_ta=V3(0,0,0);
function touchTrees(x,z,rad,fx,fz){
  const cx=Math.floor(x/24),cz=Math.floor(z/24);
  for(let a=-1;a<=1;a++)for(let b=-1;b<=1;b++){
    const l=trees.get((cx+a+1000)*4096+cz+b+1000);if(!l)continue;
    for(const t of l){
      if(t.down||(t.x-x)*(t.x-x)+(t.z-z)*(t.z-z)>rad*rad||t.i>=t.mesh.count)continue;
      t.down=true;const m=new THREE.Matrix4();t.mesh.getMatrixAt(t.i,m);
      t.orig=m;t.k=0;t.ax=fz;t.az=-fx;falling.push(t);fallen.push(t);
      audio.burst('lowpass',700,.7,.3,.35,1/(1+Math.hypot(x-camera.position.x,z-camera.position.z)/60));
    }
  }
}
function updateTrees(dt){
  for(let i=falling.length-1;i>=0;i--){
    const t=falling[i];t.k=Math.min(1,t.k+dt*(.6+t.k*2.4));
    _ta.set(t.ax,0,t.az).normalize();_tq.setFromAxisAngle(_ta,-t.k*1.45);
    _tr.makeRotationFromQuaternion(_tq);
    _tm.makeTranslation(t.x,t.y,t.z).multiply(_tr);
    _tr.makeTranslation(-t.x,-t.y,-t.z);_tm.multiply(_tr).multiply(t.orig);
    t.mesh.setMatrixAt(t.i,_tm);t.mesh.instanceMatrix.needsUpdate=true;
    if(t.k>=1)falling.splice(i,1);
  }
}
function restoreTrees(){
  for(const t of fallen){t.mesh.setMatrixAt(t.i,t.orig);t.mesh.instanceMatrix.needsUpdate=true;t.down=false;}
  fallen.length=0;falling.length=0;
}

/* ---------- Sichtlinie (Gelände, Häuser, Wald) ---------- */
function los(ax,ay,az,bx,by,bz){
  const dx=bx-ax,dy=by-ay,dz=bz-az,len=Math.hypot(dx,dy,dz),n=Math.ceil(len/18);
  let wood=0;
  for(let i=1;i<n;i++){
    const k=i/n,x=ax+dx*k,y=ay+dy*k,z=az+dz*k,h=hT(x,z);
    if(y<h)return false;
    if(y<h+9&&k*len>35&&(1-k)*len>35&&woodAt(x,z)>.68&&++wood>2)return false;
  }
  const il=1/len;return boxHit(ax,ay,az,dx*il,dy*il,dz*il,len)<0;
}

/* ---------- Ballistik ---------- */
const DRAG=4e-5,ballTab={};
/* Panzergranate: stumpfer und schwerer gebremst als der Pfeil */
const isAp=r=>r.typ==='apcbc',dragOf=r=>isAp(r)?1.1e-4:DRAG,kindName=r=>isAp(r)?'Panzergranate':'Pfeil';
const epochOf=d=>d.epoche||'modern',manualRange=d=>d.laser===false,noStab=d=>d.stab===false;
const rangeHint=d=>manualRange(d)?(isTouch?'VISIER zum Zielen, − / + stellt die Entfernung':'Umschalt: Visier · Q/E: Entfernung'):(isTouch?'VISIER zum Zielen, ENTF misst':'Umschalt: Visier · E: Entfernung');
function ballistic(type){
  if(ballTab[type])return ballTab[type];
  const v0=TANKS[type].round.v0,drag=dragOf(TANKS[type].round),tab=[{th:0,t:0}];
  let x=0,y=0,vx=v0,vy=0,t=0,next=100;const h=.001;
  while(next<=5000){
    const v=Math.hypot(vx,vy);vx-=drag*v*vx*h;vy-=(drag*v*vy+9.81)*h;x+=vx*h;y+=vy*h;t+=h;
    if(x>=next){tab.push({th:Math.atan(-y/x),t});next+=100;}
  }
  return ballTab[type]=tab;
}
function tabAt(type,d,key){
  const tab=ballistic(type),f=clamp(d/100,0,49.999),i=f|0;return lerp(tab[i][key],tab[i+1][key],f-i);
}
const elevAt=(type,d)=>tabAt(type,d,'th');

/* ---------- Panzer ---------- */
let tanks=[],player=null,projectiles=[],simT=0;
const era0=new THREE.Matrix4().makeScale(0,0,0);
function disposeTank(t){
  if(t.lod)for(const [o,near] of t.lod)o.geometry=near;
  const kill=o=>{world.scene.remove(o);o.traverse(c=>{if(c.geometry)c.geometry.dispose();const m=c.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>x.dispose());});};
  kill(t.model.group);if(t.toss)kill(t.model.turret);
}
function makeTank(type,team,x,z,yaw,camo){
  const def=TANKS[type],model=newModel(type,camo);
  world.scene.add(model.group);
  const t={type,def,model,team,camo,x,z,y:hT(x,z),yaw,v:0,acc:0,om:0,pitch:0,roll:0,pv:0,rv:0,turretYaw:0,gunPitch:0,
    armor:makeArmorState(type),dmg:makeDamage(type),reload:1,ammo:def.rounds,recoil:0,barrelZ:model.barrel.position.z,onTarget:false,
    dead:false,burn:0,toss:null,decals:[],thr:0,steer:0,brake:false,ai:null,pos:V3(x,0,z),vel:V3(0,0,0),spot:-99,mark:null};
  place(t,1);
  return t;
}
/* Fahrwerk an den Boden legen: sechs Messpunkte, gefedert */
function place(t,dt){
  const d=t.def.dims,s=Math.sin(t.yaw),c=Math.cos(t.yaw),hl=d.trackLen/2,hg=d.gauge/2;
  let hF=0,hB=0,hL=0,hR=0,sum=0;
  for(let i=-1;i<=1;i++)for(let j=-1;j<=1;j+=2){
    const h=hT(t.x-s*hl*i+c*hg*j,t.z-c*hl*i-s*hg*j);
    sum+=h;if(i===1)hF+=h/2;else if(i===-1)hB+=h/2;if(j<0)hL+=h/3;else hR+=h/3;
  }
  const pT=Math.atan2(hF-hB,d.trackLen)+clamp(t.acc*.008,-.05,.04),rT=Math.atan2(hR-hL,d.gauge),y=sum/6;
  if(dt>=1){t.pitch=pT;t.roll=rT;t.y=y;t.pv=t.rv=0;}
  else{
    t.pv+=((pT-t.pitch)*60-t.pv*8)*dt;t.pitch+=t.pv*dt;
    t.rv+=((rT-t.roll)*60-t.rv*8)*dt;t.roll+=t.rv*dt;
    t.y+=(y-t.y)*(1-Math.exp(-dt*22));
  }
  t.pos.set(t.x,t.y,t.z);
  const g=t.model.group;g.position.copy(t.pos);g.rotation.set(t.pitch,t.yaw,t.roll,'YXZ');
}
function blocked(x,z,rad){
  if(hT(x,z)<1||Math.abs(x)>HALF-550||Math.abs(z)>HALF-550)return true;
  for(let i=0;i<boxes.length;i++){
    const b=boxes[i],px=x-b.x,pz=z-b.z;if(px*px+pz*pz>(b.r+rad)*(b.r+rad))continue;
    const lx=px*b.c-pz*b.s,lz=px*b.s+pz*b.c;
    const ex=Math.max(0,Math.abs(lx)-b.hx),ez=Math.max(0,Math.abs(lz)-b.hz);
    if(ex*ex+ez*ez<rad*rad)return true;
  }
  return false;
}
const C_DUST_A=[.62,.55,.42,.34],C_DUST_B=[.6,.55,.45,0],C_GSM=[.7,.68,.62,.55],C_GSM1=[.55,.53,.5,0],C_DIRT=[.33,.27,.18,.95],C_DIRT1=[.45,.38,.27,0];
const near=(t,d)=>(t.x-camera.position.x)**2+(t.z-camera.position.z)**2<d*d;
function drive(t,dt){
  const def=t.def,ab=abilities(t.dmg);t.ab=ab;
  const thr=t.dead||!ab.fahren?0:t.thr,steer=t.dead||!ab.fahren?0:t.steer;
  const v0=t.v,s=Math.sin(t.yaw),c=Math.cos(t.yaw),hl=def.dims.trackLen/2;
  const slope=(hT(t.x-s*hl,t.z-c*hl)-hT(t.x+s*hl,t.z+c*hl))/def.dims.trackLen,g=9.81*slope/Math.hypot(1,slope);
  const vmax=def.vmax/3.6*ab.motor,vrev=def.vrev/3.6*ab.motor,pw=def.power*735.5*.6/(def.mass*1000)*ab.motor;
  if(t.brake||t.dead)t.v=ap(t.v,0,7*dt);
  else if(Math.abs(thr)<.05){t.v-=g*dt;t.v=ap(t.v,0,(Math.abs(slope)<.5?9.81*Math.abs(slope)+1.8:1.8)*dt);}
  else if(thr*t.v<-.3)t.v=ap(t.v,0,6*dt);
  else{
    const goal=thr*(thr>0?vmax:vrev),acc=Math.min(3.6,pw/Math.max(2.6,Math.abs(t.v)));
    t.v=ap(t.v,goal,(Math.abs(goal)<Math.abs(t.v)?2.5:acc)*dt);
    t.v-=g*dt;
  }
  t.v=clamp(t.v,-vrev-2,vmax+2);
  const rate=(44*D2R)/(1+Math.abs(t.v)/11)*(.55+.45*ab.motor);
  t.om=ap(t.om,-steer*rate,2.6*dt);
  t.yaw=wrap(t.yaw+t.om*dt);
  t.v*=1-Math.abs(steer)*.22*dt;
  let nx=t.x-Math.sin(t.yaw)*t.v*dt,nz=t.z-Math.cos(t.yaw)*t.v*dt;
  /* Häuser, Meer, Kartenrand */
  if(Math.abs(t.v)>.01){
    const dir=t.v>0?1:-1,front=def.dims.len/2-def.dims.width/2,rad=def.dims.width/2+.15;
    const fx=nx-Math.sin(t.yaw)*front*dir,fz=nz-Math.cos(t.yaw)*front*dir;
    if(blocked(fx,fz,rad)&&!blocked(t.x-Math.sin(t.yaw)*front*dir*.2,t.z-Math.cos(t.yaw)*front*dir*.2,rad*.5)){nx=t.x;nz=t.z;t.v=0;}
    touchTrees(fx,fz,def.dims.width/2+.9,-Math.sin(t.yaw)*dir,-Math.cos(t.yaw)*dir);
  }
  /* andere Panzer */
  for(const o of tanks){
    if(o===t)continue;
    const dx=nx-o.x,dz=nz-o.z,d2=dx*dx+dz*dz;
    if(d2<30&&d2>1e-4){const d=Math.sqrt(d2),push=(5.48-d);nx+=dx/d*push*.5;nz+=dz/d*push*.5;t.v*=.9;}
  }
  t.vel.set((nx-t.x)/dt,0,(nz-t.z)/dt);
  t.x=nx;t.z=nz;
  t.acc=lerp(t.acc,(t.v-v0)/dt,1-Math.exp(-dt*8));
  place(t,dt);
  /* Laufwerk und Kette */
  const m=t.model,hg=def.dims.gauge/2,wr=(def.geo&&def.geo.wr)||.35;
  for(let k=0;k<2;k++){
    const side=k?'R':'L',sp=t.v+(k?1:-1)*t.om*hg;if(Math.abs(sp)<.01)continue;
    const map=m.tracks&&m.tracks[side]&&m.tracks[side].map;
    if(map)map.offset.y=(map.offset.y-sp*dt/.17)%1;   // ein Kettenglied = 0,17 m, v läuft am Band entlang
    const wl=m.wheels[side];for(let i=0;i<wl.length;i++)wl[i].rotation.x-=sp*dt/wr;
  }
  if(!t.dead){
    addMarks(t);
    const sp=Math.abs(t.v);
    if(sp>3&&Math.random()<dt*sp*1.6&&near(t,300)){
      const back=(t.v>0?1:-1)*def.dims.trackLen*.55,side=Math.random()<.5?-hg:hg;
      particles.emit(t.x+Math.sin(t.yaw)*back+Math.cos(t.yaw)*side,t.y+.25,t.z+Math.cos(t.yaw)*back-Math.sin(t.yaw)*side,
        rnd(-.6,.6),rnd(.5,1.4),rnd(-.6,.6),rnd(.9,1.8),.9,3.6+sp*.1,C_DUST_A,C_DUST_B,-.2,1);
    }
  }
}

/* ---------- Turm und Rohr ---------- */
const _q=new THREE.Quaternion(),_a=V3(0,0,0),_b=V3(0,0,0),_c=V3(0,0,0),_d=V3(0,0,0),_e=V3(0,0,0);
function aimTurret(t,dt,target,dist){
  const m=t.model;m.group.updateMatrixWorld(true);
  if(t.dead)return;
  const ab=t.ab||abilities(t.dmg),def=t.def;
  _a.setFromMatrixPosition(m.gun.matrixWorld);
  _b.copy(target).sub(_a).normalize();
  const th=elevAt(t.type,dist),el=Math.asin(clamp(_b.y,-1,1))+th,h=Math.hypot(_b.x,_b.z)||1;
  _b.set(_b.x/h*Math.cos(el),Math.sin(el),_b.z/h*Math.cos(el));
  _b.applyQuaternion(_q.copy(m.group.quaternion).invert());
  const yawT=Math.atan2(-_b.x,-_b.z),pT=Math.atan2(_b.y,Math.hypot(_b.x,_b.z));
  if(ab.turm>0)t.turretYaw=wrap(t.turretYaw-t.om*dt);
  const dy=wrap(yawT-t.turretYaw),st=def.turretRate*D2R*ab.turm*dt;
  t.turretYaw=wrap(t.turretYaw+clamp(dy,-st,st));
  const pc=clamp(pT,def.elevMin*D2R,def.elevMax*D2R);
  t.gunPitch=ap(t.gunPitch,pc,def.gunRate*D2R*(ab.turm>0?1:0)*dt);
  /* ohne Stabilisierung schwankt das Rohr beim Fahren */
  let wp=0,wy=0;
  if(noStab(def)){
    const k=Math.min(1,Math.abs(t.v)/4+Math.abs(t.om)*2);t.wob=lerp(t.wob||0,k,1-Math.exp(-dt*3));t.wobT=(t.wobT||0)+dt;
    wp=t.wob*(Math.sin(t.wobT*9.1)*.009+Math.sin(t.wobT*5.3)*.006);wy=t.wob*Math.sin(t.wobT*6.7)*.005;
  }
  t.wp=wp;t.wy=wy;
  m.turret.rotation.y=t.turretYaw+wy;m.gun.rotation.x=t.gunPitch+wp;
  t.onTarget=Math.abs(wrap(yawT-t.turretYaw))<.005&&Math.abs(pc-t.gunPitch)<.005;
  m.group.updateMatrixWorld(true);
}
function muzzleWorld(t,pos,dir){
  pos.fromArray(t.def.muzzle).applyMatrix4(t.model.gun.matrixWorld);
  dir.set(0,0,-1).transformDirection(t.model.gun.matrixWorld);
}

/* ---------- Schießen und Geschosse ---------- */
let tracerPool=null;
function makeTracer(){
  if(!tracerPool){
    const g=new THREE.BoxGeometry(1,1,1);g.translate(0,0,.5);
    tracerPool=[];
    for(let i=0;i<10;i++){const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:0xffd9a0,transparent:true,opacity:.85,fog:false,depthWrite:false,blending:THREE.AdditiveBlending}));m.frustumCulled=false;m.visible=false;world.scene.add(m);tracerPool.push(m);}
  }
  const m=tracerPool.find(o=>!o.userData.used)||tracerPool[0];m.userData.used=true;return m;
}
function freeTracer(m){m.userData.used=false;m.visible=false;}
function fire(t){
  const ab=t.ab||abilities(t.dmg);
  if(t.dead||t.reload>0||t.ammo<=0||!ab.schuss)return false;
  t.model.group.updateMatrixWorld(true);
  const p=V3(0,0,0),d=V3(0,0,0);muzzleWorld(t,p,d);
  const spread=t===player?.00018:.0004;d.x+=rr(-spread,spread);d.y+=rr(-spread,spread);d.z+=rr(-spread,spread);d.normalize();
  t.ammo--;t.reload=t.def.reload;t.recoil=.5;t.pv+=.3*Math.cos(t.turretYaw);t.rv+=.22*Math.sin(t.turretYaw);
  projectiles.push({p,v:d.clone().multiplyScalar(t.def.round.v0),owner:t,dist:0,life:5,round:t.def.round,tr:makeTracer()});
  /* Mündungsfeuer, Rauch und Staubring */
  particles.emit(p.x,p.y,p.z,0,0,0,.09,3,7,C_FLASH0,C_FLASH1,0,0);
  for(let i=0;i<5;i++)particles.emit(p.x+d.x*i*.7,p.y+d.y*i*.7,p.z+d.z*i*.7,d.x*14+rnd(-1,1),d.y*14+rnd(-.5,1),d.z*14+rnd(-1,1),.11,1.6,3.4-i*.4,C_FIRE0,C_FIRE1,0,2);
  if(!(t===player&&V.sight))for(let i=0;i<14;i++)particles.emit(p.x,p.y,p.z,d.x*rnd(2,16)+rnd(-2,2),rnd(-.5,2),d.z*rnd(2,16)+rnd(-2,2),rnd(.8,2),.8,rnd(3,5),C_GSM,C_GSM1,-.3,2.2);
  for(let i=0;i<10;i++){const a=rnd(0,2*PI);particles.emit(p.x-d.x*1.5,hT(p.x,p.z)+.2,p.z-d.z*1.5,Math.cos(a)*7,rnd(.3,1.5),Math.sin(a)*7,rnd(.7,1.4),1,3.5,C_DUST_A,C_DUST_B,0,2.5);}
  cannonSound(camera.position.distanceTo(p),t===player);
  if(t===player){
    V.shake=.5;V.shots++;
    setTimeout(()=>{if(game.mode==='land'&&!game.paused&&player===t&&!t.dead&&t.ammo>0)reloadClack();},t.reload*1000*(ab.lade||1));
  }
  return true;
}
function cannonSound(dist,own){
  if(own){audio.burst('lowpass',900,.7,.16,1.1,1);audio.burst('lowpass',260,.6,.9,1.2,1,.03);audio.tone(110,28,.45,'sine',.6);audio.burst('highpass',2500,.5,.06,.35,1);}
  else audio.burst('lowpass',420,.7,.9,.9,1/(1+dist/350),Math.min(3,dist/340));
}
function reloadClack(){audio.burst('bandpass',1800,3,.07,.3,1);audio.burst('bandpass',900,2,.12,.35,1,.16);}

/* Strahlen je Rahmen (wiederverwendet) */
const RAYS={hull:{o:[0,0,0],d:[0,0,0]},turret:{o:[0,0,0],d:[0,0,0]},gun:{o:[0,0,0],d:[0,0,0]}},FRAMES=['hull','turret','gun'],_inv=new THREE.Matrix4();
function setRays(t,o,d){
  for(let i=0;i<3;i++){
    const k=FRAMES[i];_inv.copy(t.model[k].matrixWorld).invert();
    _e.copy(o).applyMatrix4(_inv);_e.toArray(RAYS[k].o);
    _e.copy(d).transformDirection(_inv);_e.toArray(RAYS[k].d);
  }
}
const hitWorld=(t,hit,out)=>out.fromArray(hit.p).applyMatrix4(t.model[hit.frame].matrixWorld);
/* Trifft die Strecke o+d*len den Panzer? Liefert {dist,res} */
function testTank(t,o,d,len,pen,typ){
  _c.set(t.x,t.y+1.4,t.z).sub(o);
  const k=clamp(_c.dot(d),0,len),rad=(t.model.radius||5)+1;
  if(_c.addScaledVector(d,-k).lengthSq()>rad*rad)return null;
  setRays(t,o,d);
  const res=resolveShot(t.armor,RAYS,pen,{dry:true,typ});
  if(res.result==='daneben'||!res.hit)return null;
  hitWorld(t,res.hit,_d);
  const dist=_d.sub(o).dot(d);
  return dist<=len+.2&&dist>-.5?{dist,res}:null;
}
const _p0=V3(0,0,0),_dir=V3(0,0,0),_hp=V3(0,0,0);
function stepProjectiles(dt){
  for(let i=projectiles.length-1;i>=0;i--){
    const b=projectiles[i];b.life-=dt;
    const n=Math.max(1,Math.ceil(b.v.length()*dt/15)),h=dt/n;
    let done=b.life<=0;
    for(let s=0;s<n&&!done;s++){
      _p0.copy(b.p);
      const sp=b.v.length();b.v.multiplyScalar(1-dragOf(b.round)*sp*h);b.v.y-=9.81*h;
      b.p.addScaledVector(b.v,h);
      _dir.copy(b.p).sub(_p0);const len=_dir.length();_dir.multiplyScalar(1/len);
      let best=len+1,hitT=null;
      for(const t of tanks){
        if(t===b.owner||(t.team===b.owner.team&&!t.dead))continue;
        const r=testTank(t,_p0,_dir,len,penAt(b.round,b.dist+len),b.round.typ);
        if(r&&r.dist<best){best=r.dist;hitT=t;}
      }
      const bx=boxHit(_p0.x,_p0.y,_p0.z,_dir.x,_dir.y,_dir.z,len);
      let ground=-1;
      if(b.p.y<hT(b.p.x,b.p.z)){
        let lo=0,hi=len;
        for(let k=0;k<12;k++){const m=(lo+hi)/2;_a.copy(_p0).addScaledVector(_dir,m);if(_a.y<hT(_a.x,_a.z))hi=m;else lo=m;}
        ground=lo;
      }
      let at=-1;
      if(hitT&&(bx<0||best<=bx)&&(ground<0||best<=ground)){at=Math.max(0,best);impactTank(hitT,b,_p0,_dir,b.dist+at);done=true;}
      else if(bx>=0&&(ground<0||bx<ground)){at=bx;dirtBurst(_hp.copy(_p0).addScaledVector(_dir,at),true);done=true;}
      else if(ground>=0){at=ground;dirtBurst(_hp.copy(_p0).addScaledVector(_dir,at),false);done=true;}
      if(done&&at>=0)b.p.copy(_p0).addScaledVector(_dir,at);
      b.dist+=len;
    }
    /* Leuchtspur: dünner Strich hinter dem Pfeil */
    const m=b.tr,ap=isAp(b.round),d=camera.position.distanceTo(b.p),L=Math.min(ap?14:35,b.dist),w=clamp(d*.0006,.03,.5)*(ap?2.4:1);
    m.material.color.setHex(ap?0xff7a30:0xffd9a0);
    m.visible=!done&&b.dist>6;m.position.copy(b.p);
    _a.copy(b.p).sub(b.v);m.lookAt(_a);m.scale.set(w,w,L);
    if(done){freeTracer(m);projectiles.splice(i,1);}
  }
}
function dirtBurst(p,house){
  const c0=house?C_GSM:C_DIRT,c1=house?C_GSM1:C_DIRT1,d=camera.position.distanceTo(p);
  particles.emit(p.x,p.y+.3,p.z,0,0,0,.08,2,5,C_FLASH0,C_FLASH1,0,0);
  for(let k=0;k<16;k++)particles.emit(p.x+rnd(-.5,.5),p.y,p.z+rnd(-.5,.5),rnd(-3.5,3.5),rnd(3,14),rnd(-3.5,3.5),rnd(.8,1.7),.7,rnd(2,4.5),c0,c1,9,.9);
  audio.burst('lowpass',500,.6,.4,.6,1/(1+d/250),Math.min(2,d/340));
}

/* ---------- Einschlag auf Panzer ---------- */
let scarGeo=null,scarMat=null,scarHot=null;
function addScar(t,res){
  if(!scarGeo){
    scarGeo=new THREE.CircleGeometry(1,9);
    scarMat=new THREE.MeshBasicMaterial({color:0x0c0a08,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,side:THREE.DoubleSide});
    scarHot=new THREE.MeshBasicMaterial({color:0xb9b2a0,polygonOffset:true,polygonOffsetFactor:-7,polygonOffsetUnits:-7,side:THREE.DoubleSide});
  }
  const st=res.steps[res.steps.length-1];if(!st)return;
  const P=t.armor.plates[t.armor.byId[st.plate]],m=new THREE.Mesh(scarGeo,res.result==='durchschlag'?scarMat:scarHot);
  m.position.fromArray(res.hit.p);m.position.x+=P.n[0]*.015;m.position.y+=P.n[1]*.015;m.position.z+=P.n[2]*.015;
  m.quaternion.setFromUnitVectors(_a.set(0,0,1),_b.fromArray(P.n));
  if(res.result==='abpraller')m.scale.set(.03,.17,1);else m.scale.setScalar(res.result==='durchschlag'?.07:.09);
  m.userData.scar=true;t.model[res.hit.frame].add(m);t.decals.push(m);
  if(t.decals.length>18){const o=t.decals.shift();if(o.parent)o.parent.remove(o);}
}
/* Verbrauchte Reaktivelemente verschwinden mit kleiner Sprengung */
const eraSnapshot=t=>t.armor.plates.map(P=>P.p.kind==='era'?Uint8Array.from(P.tiles,v=>v>0?1:0):null);
function popEra(t,before){
  const era=t.model.era||{};let n=0;
  t.armor.plates.forEach((P,i)=>{
    if(!before[i])return;
    for(let k=0;k<P.tiles.length;k++){
      if(!before[i][k]||P.tiles[k]>0)continue;
      n++;
      const u=(k%P.nu+.5)/P.nu,v=(((k/P.nu)|0)+.5)/P.nv,q=P.p.q;
      _a.set(0,0,0);for(let j=0;j<3;j++)_a.setComponent(j,(q[0][j]*(1-u)+q[1][j]*u)*(1-v)+(q[3][j]*(1-u)+q[2][j]*u)*v);
      _a.applyMatrix4(t.model[P.p.frame].matrixWorld);
      particles.emit(_a.x,_a.y,_a.z,0,0,0,.12,1.2,3,C_FLASH0,C_FLASH1,0,0);
      particles.emit(_a.x,_a.y,_a.z,rnd(-2,2),rnd(0,3),rnd(-2,2),rnd(.8,1.6),.8,3,C_BLK0,C_BLK1,-.5,1.5);
      const e=era[P.p.id];if(e&&e.mesh&&k<e.mesh.count){e.mesh.setMatrixAt(k,era0);e.mesh.instanceMatrix.needsUpdate=true;}
    }
  });
  if(n)audio.burst('bandpass',500,.6,.3,.9,1/(1+camera.position.distanceTo(t.pos)/250));
  return n;
}
function sideName(t,d){
  const fx=-Math.sin(t.yaw),fz=-Math.cos(t.yaw),a=Math.acos(clamp(-(d.x*fx+d.z*fz)/(Math.hypot(d.x,d.z)||1),-1,1))/D2R;
  return a<50?'vorn':a>130?'hinten':'seitlich';
}
const RES_TXT={durchschlag:'Durchschlag',gestoppt:'Gestoppt',abpraller:'Abgeprallt'};
function decisive(res){
  if(res.result!=='durchschlag')return res.steps[res.steps.length-1];
  let best=null;for(const s of res.steps)if(s.kind==='basis'&&(!best||s.los>best.los))best=s;
  return best||res.steps[res.steps.length-1];
}
function evText(e){
  return e.typ==='gefallen'?e.name+' ausgefallen':e.typ==='ausfall'?e.name+' defekt':e.typ==='explosion'?'Munition explodiert':
    e.typ==='ausblasen'?'Munition brennt aus (Ausblasdach)':e.typ==='brand'?'Brand':e.typ==='ersatz'?'Ersatzmann: '+e.name:
    e.typ==='repariert'?e.name+' repariert':e.typ==='geloescht'?'Brand gelöscht':e.name;
}
function impactTank(t,b,origin,dir,dist){
  const pen=penAt(b.round,dist);
  setRays(t,origin,dir);
  const era=eraSnapshot(t);
  const res=resolveShot(t.armor,RAYS,pen,{rng:R,typ:b.round.typ});
  if(!res.hit)return;
  const after=resolveShot(t.armor,RAYS,pen,{dry:true,typ:b.round.typ});
  const p=V3(0,0,0);hitWorld(t,res.hit,p);
  const popped=popEra(t,era);addScar(t,res);
  const own=t===player,mine=b.owner===player,vol=1/(1+camera.position.distanceTo(p)/300);
  if(res.result==='durchschlag'){
    particles.emit(p.x,p.y,p.z,0,0,0,.16,2.5,6,C_FLASH0,C_FLASH1,0,0);sparks(p,14,14);
    for(let i=0;i<7;i++)particles.emit(p.x,p.y,p.z,rnd(-1,1),rnd(1,3),rnd(-1,1),rnd(1.5,3),1,4.5,C_BLK0,C_BLK1,-.6,.8);
    audio.burst('bandpass',800,1,.25,.9,vol);audio.burst('lowpass',250,.8,.5,.9,vol);
  }else if(res.result==='abpraller'){
    sparks(p,26,26);audio.tone(2600,900,.45,'triangle',.22*vol);audio.burst('highpass',3000,1,.2,.5,vol);
  }else{
    sparks(p,16,16);audio.tone(720,330,.3,'square',.1*vol);audio.burst('bandpass',1500,1.5,.18,.7,vol);
  }
  const wasDead=t.dead;
  let ev=[];
  if(!wasDead&&!(own&&V.god))ev=applyHits(t.dmg,res.modules,R);
  if(t.ai){t.ai.hitT=simT;t.ai.attacker=b.owner;}
  if(mine&&!wasDead)xrayShow(t,res,after,dir,sideName(t,dir)+' · '+kindName(b.round),ev,popped);
  if(own&&!wasDead){
    V.flash=res.result==='durchschlag'?1:.45;V.shake=res.result==='durchschlag'?1:.6;
    const bad=ev.filter(e=>e.typ!=='getroffen').map(evText);
    msg(res.result==='durchschlag'?'Durchschlag! '+bad.slice(0,2).join(' · '):res.result==='abpraller'?'Abpraller':'Treffer gestoppt',res.result==='durchschlag',2.6);
  }
  if(!wasDead&&t.dmg.tot)destroy(t,b.owner);
  return res;
}
function destroy(t,by){
  t.dead=true;t.burn=30;t.thr=t.steer=0;
  const p=V3(t.x,t.y+2,t.z),big=t.dmg.turmFliegt;
  for(let i=0;i<(big?30:12);i++)particles.emit(p.x+rnd(-1.5,1.5),p.y,p.z+rnd(-1.5,1.5),rnd(-5,5),rnd(2,big?18:8),rnd(-5,5),rnd(.5,1.2),2,rnd(5,9),C_FIRE0,C_FIRE1,0,1.2);
  for(let i=0;i<10;i++)particles.emit(p.x,p.y+1,p.z,rnd(-2,2),rnd(2,6),rnd(-2,2),rnd(3,6),3,11,C_BLK0,C_BLK1,-.8,.6);
  particles.emit(p.x,p.y,p.z,0,0,0,.2,big?9:4,big?20:9,C_FLASH0,C_FLASH1,0,0);
  audio.boom(p);
  if(big){
    t.model.group.updateMatrixWorld(true);world.scene.attach(t.model.turret);
    t.toss={v:V3(rnd(-3,3),rnd(9,13),rnd(-3,3)),w:V3(rnd(-3,3),rnd(-2,2),rnd(-3,3)),down:false};
  }
  for(const m of t.model.mats||[]){if(m.color)m.color.multiplyScalar(.2);if(m.emissive)m.emissive.setScalar(0);}
  if(by===player&&t!==player){V.kills++;msg('Gegner zerstört – '+t.dmg.ursache,false,3);audio.killTone();}
  if(t===player){
    V.deadT=5;V.sight=false;setSightUi();V.orbit=Math.atan2(camera.position.x-t.x,camera.position.z-t.z);
    msg(t.dmg.ursache+' – Panzer verloren',true,3);
  }
}
function wreck(t,dt){
  if(t.burn>0){
    t.burn-=dt;
    t.smk=(t.smk||0)-dt;
    if(t.smk<=0){
      t.smk=.12;
      particles.emit(t.x+rnd(-.6,.6),t.y+2.2,t.z+rnd(-.6,.6),rnd(-.4,.4)+1.2,rnd(3,5),rnd(-.4,.4),rnd(4,7),1.6,rnd(8,12),C_BLK0,C_BLK1,-.3,.25);
      if(t.burn>12)particles.emit(t.x+rnd(-.8,.8),t.y+1.9,t.z+rnd(-.8,.8),0,rnd(1,3),0,rnd(.3,.7),1.6,.4,C_FIRE0,C_FIRE1,0,.5);
    }
  }
  const s=t.toss;
  if(s&&!s.down){
    const o=t.model.turret;s.v.y-=9.81*dt;o.position.addScaledVector(s.v,dt);
    o.rotateX(s.w.x*dt);o.rotateY(s.w.y*dt);o.rotateZ(s.w.z*dt);
    if(o.position.y<hT(o.position.x,o.position.z)+.5&&s.v.y<0){s.down=true;o.position.y=hT(o.position.x,o.position.z)+.55;o.rotation.set(rnd(-.3,.3),rnd(0,6),PI+rnd(-.3,.3));dirtBurst(o.position,false);}
  }
}

/* ---------- Gelände aus der Nähe: Grasbüschel, Bodennarbe, Kettenspuren ---------- */
let env=null;
function buildEnv(){
  if(env)return;
  const tex=canvasTex(256,256,(g,w,h)=>{
    const K=mulberry(55);
    for(let i=0;i<2600;i++){
      const x=K()*w,y=K()*h,l=2+K()*7,a=K()*PI,light=K()<.42;
      g.strokeStyle=light?'rgba('+(170+K()*50)+','+(178+K()*40)+',110,'+(.22+K()*.3)+')':'rgba('+(30+K()*30)+','+(42+K()*30)+',20,'+(.25+K()*.35)+')';
      g.lineWidth=1+K()*1.4;
      for(const [ox,oy] of [[0,0],[w,0],[0,h],[-w,0],[0,-h]]){g.beginPath();g.moveTo(x+ox,y+oy);g.lineTo(x+ox+Math.cos(a)*l,y+oy+Math.sin(a)*l);g.stroke();}
    }
  });
  tex.wrapS=tex.wrapT=THREE.RepeatWrapping;
  const N=36,SIZE=108,geo=new THREE.PlaneGeometry(SIZE,SIZE,N,N);geo.rotateX(-PI/2);
  geo.setAttribute('color',new THREE.BufferAttribute(new Float32Array(geo.attributes.position.count*4).fill(1),4));
  const patch=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map:tex,vertexColors:true,transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2,polygonOffsetUnits:-4}));
  patch.frustumCulled=false;patch.receiveShadow=true;patch.renderOrder=1;
  /* Büschel: sechs schmale Halme */
  const pos=[],col=[];const K=mulberry(8);
  for(let i=0;i<6;i++){
    const a=i*1.1,ox=Math.cos(a*2.3)*.22,oz=Math.sin(a*1.7)*.22,w=.028,hh=.22+K()*.28,lx=Math.cos(a)*.14,lz=Math.sin(a)*.14;
    pos.push(ox-w*Math.sin(a),0,oz+w*Math.cos(a),ox+w*Math.sin(a),0,oz-w*Math.cos(a),ox+lx,hh,oz+lz);
    col.push(.6,.6,.6,.6,.6,.6,1.25,1.25,1.2);
  }
  const tg=new THREE.BufferGeometry();tg.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));tg.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
  const nrm=new Float32Array(pos.length);for(let i=1;i<nrm.length;i+=3)nrm[i]=1;tg.setAttribute('normal',new THREE.BufferAttribute(nrm,3));
  const max=isTouch?600:2000;
  const grass=new THREE.InstancedMesh(tg,new THREE.MeshLambertMaterial({color:0xffffff,vertexColors:true,side:THREE.DoubleSide}),max);
  const cc=new THREE.Color();for(let i=0;i<max;i++)grass.setColorAt(i,cc.setRGB(.2,.28,.1));
  grass.frustumCulled=false;
  /* Kettenspuren als Ring */
  const M=700,mg=new THREE.BufferGeometry(),mp=new Float32Array(M*12),idx=[];
  for(let i=0;i<M;i++){const a=i*4;idx.push(a,a+2,a+1,a+1,a+2,a+3);}
  mg.setAttribute('position',new THREE.BufferAttribute(mp,3).setUsage(THREE.DynamicDrawUsage));mg.setIndex(idx);
  const marks=new THREE.Mesh(mg,new THREE.MeshBasicMaterial({color:0x2a2214,transparent:true,opacity:.38,depthWrite:false,side:THREE.DoubleSide,polygonOffset:true,polygonOffsetFactor:-4,polygonOffsetUnits:-8}));
  marks.frustumCulled=false;marks.renderOrder=2;
  const group=new THREE.Group();group.add(patch,grass,marks);
  env={group,patch,grass,marks,mp,M,mi:0,px:1e9,pz:1e9,gx:1e9,gz:1e9,dm:new THREE.Object3D(),cc,SIZE};
}
const grassCount=()=>(isTouch?{low:250,mid:450,high:600}:{low:500,mid:1100,high:2000})[settings.quality];
function updateEnv(cx,cz){
  const E=env;
  if(Math.abs(cx-E.px)>9||Math.abs(cz-E.pz)>9){
    E.px=Math.round(cx/3)*3;E.pz=Math.round(cz/3)*3;
    const p=E.patch.geometry.attributes.position,u=E.patch.geometry.attributes.uv,c=E.patch.geometry.attributes.color;
    E.patch.position.set(E.px,0,E.pz);
    for(let i=0;i<p.count;i++){
      const x=E.px+p.getX(i),z=E.pz+p.getZ(i),h=hT(x,z);p.setY(i,h+.02);u.setXY(i,x/7,z/7);
      const d=Math.hypot(p.getX(i),p.getZ(i));
      c.setW(i,(1-smooth(E.SIZE*.3,E.SIZE*.5,d))*smooth(1.5,3,h)*(slabH(x,z)>.02?0:1));
    }
    p.needsUpdate=u.needsUpdate=c.needsUpdate=true;
    E.patch.geometry.computeVertexNormals();
  }
  if(Math.abs(cx-E.gx)>5||Math.abs(cz-E.gz)>5){
    E.gx=cx;E.gz=cz;
    const side=Math.floor(Math.sqrt(grassCount())),sp=isTouch?2:1.6,ox=Math.floor(cx/sp)-(side>>1),oz=Math.floor(cz/sp)-(side>>1),dm=E.dm;
    let k=0;
    for(let j=0;j<side;j++)for(let i=0;i<side;i++){
      const a=ox+i,b=oz+j,h1=hash2(a*7+1,b*13+5),h2=hash2(a*17+3,b*3+11),x=(a+h1)*sp,z=(b+h2)*sp;
      const y=hT(x,z),far=Math.hypot(x-cx,z-cz)/(side*sp*.5);
      const s=y<2||slabH(x,z)>.02||far>1||hash2(a,b)<.12?0:(.65+h1*.9)*(1-smooth(.7,1,far));
      dm.position.set(x,y-.02,z);dm.rotation.set(0,h2*6.3,0);dm.scale.setScalar(s);dm.updateMatrix();E.grass.setMatrixAt(k,dm.matrix);
      const v=vnoise(x*.03,z*.03),tone=hash2(a*5,b*9);
      E.grass.setColorAt(k,E.cc.setRGB(.13+.16*v+.05*tone,.2+.1*v+.05*tone,.055+.02*v));k++;
    }
    E.grass.count=k;E.grass.instanceMatrix.needsUpdate=true;E.grass.instanceColor.needsUpdate=true;
  }
}
function addMarks(t){
  if(!env||!near(t,250))return;
  const hg=t.def.dims.gauge/2,back=t.def.dims.trackLen*.42,s=Math.sin(t.yaw),c=Math.cos(t.yaw),hw=((t.def.geo&&t.def.geo.tw)||.62)/2;
  const bx=t.x+s*back*(t.v>0?1:-1),bz=t.z+c*back*(t.v>0?1:-1),p=t.mark;
  if(p&&(bx-p.x)**2+(bz-p.z)**2<1.4)return;
  const cur={x:bx,z:bz,e:[]};
  for(const sg of [-1,1])for(const w of [-hw,hw]){const x=bx+c*(sg*hg+w),z=bz-s*(sg*hg+w);cur.e.push(x,hT(x,z)+.035,z);}
  t.mark=cur;
  if(!p||(bx-p.x)**2+(bz-p.z)**2>12)return;
  for(let k=0;k<12;k+=6){
    const o=env.mi*12,a=env.mp;env.mi=(env.mi+1)%env.M;
    for(let j=0;j<6;j++){a[o+j]=p.e[k+j];a[o+6+j]=cur.e[k+j];}
  }
  env.marks.geometry.attributes.position.needsUpdate=true;
}

/* ---------- Zusatz-Einsätze ---------- */
const modes=[];let mode=null;
const registerMode=m=>{modes.push(m);};
function stopMode(){if(mode){const m=mode;mode=null;m.stop(ctx);}}

/* ---------- Gefecht: Aufstellung ---------- */
let site=null;
function goodGround(x,z){
  if(Math.abs(x)>5200||Math.abs(z)>5200||z<coastZ(x)+250)return false;
  if(blocked(x,z,7)||hT(x,z)<3||slopeAt(x,z)>.16||woodAt(x,z)>.3)return false;
  for(const v of VILLAGES)if(Math.hypot(x-v[0],z-v[1])<v[2]+25)return false;
  return true;
}
function findFree(x,z){
  for(let r=0;r<260;r+=14)for(let a=0;a<2*PI;a+=r?.5:7){
    const px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;if(goodGround(px,pz))return[px,pz];
  }
  return[x,z];
}
const sees=(x1,z1,x2,z2)=>los(x1,hT(x1,z1)+2.4,z1,x2,hT(x2,z2)+2.2,z2);
function findSite(h){
  let best=null,bs=-1e9;
  for(let cx=-3600;cx<=3600;cx+=600)for(let cz=-600;cz<=4200;cz+=600)for(let k=0;k<4;k++){
    const a=k*PI/4,dx=Math.sin(a),dz=Math.cos(a);
    for(let sg=-1;sg<=1;sg+=2){
      const px=cx-dx*sg*h,pz=cz-dz*sg*h,ex=cx+dx*sg*h,ez=cz+dz*sg*h;
      if(!goodGround(px,pz)||!goodGround(ex,ez))continue;
      let n=0;for(let o=-120;o<=120;o+=60)if(sees(px+dz*o*.3,pz-dx*o*.3,ex+dz*o,ez-dx*o))n++;
      if(n<3)continue;
      let sl=0;for(let o=-1;o<=1;o+=.25)sl+=slopeAt(cx+dx*h*o,cz+dz*h*o);
      const af=Math.hypot(cx-AFX,cz-AFZ),s=n*10-sl*6-af*.001-(af<900?12:0);
      if(s>bs){bs=s;best={px,pz,ex,ez};}
    }
  }
  return best||{px:-1500,pz:200,ex:-1500,ez:1300};
}
/* Panzer einer Seite aus derselben Epoche; im 2. Weltkrieg Tiger gegen Tiger (Übungsgefecht) */
function poolOf(side){
  const e=epochOf(player.def);
  return Object.keys(TANKS).filter(k=>TANKS[k].klasse!=='flak'&&epochOf(TANKS[k])===e&&(e==='ww2'||(TANKS[k].side||'west')===side));
}
function spawnEnemies(px,pz,ex,ez){
  const foe=(player.def.side||'west')==='west'?'ost':'west',pool=poolOf(foe);
  const dx=ex-px,dz=ez-pz,l=Math.hypot(dx,dz)||1,ux=dx/l,uz=dz/l;
  const off=[[-150,60],[-45,-30],[55,90],[165,0]],first=Math.floor(R()*pool.length);
  for(let i=0;i<4;i++){
    let best=null;
    for(let k=0;k<14&&!best;k++){
      const lat=off[i][0]+(k?rr(-90,90):0),dep=off[i][1]+(k?rr(-120,120):0);
      const [x,z]=findFree(ex-uz*lat+ux*dep,ez+ux*lat+uz*dep);
      if(sees(px,pz,x,z)||k===13)best=[x,z];
    }
    const type=pool[(first+i)%pool.length];
    const t=makeTank(type,'foe',best[0],best[1],Math.atan2(best[0]-px,best[1]-pz)+rr(-.4,.4),randomCamo(type));
    t.ai=newAI();tanks.push(t);
  }
}
function spawnAllies(){
  const pool=poolOf(player.def.side||'west'),c=Math.cos(player.yaw),s=Math.sin(player.yaw);
  [-55,60].forEach(o=>{
    const [x,z]=findFree(player.x+c*o+s*25,player.z-s*o+c*25),type=pool[Math.floor(R()*pool.length)];
    const t=makeTank(type,'own',x,z,player.yaw,randomCamo(type));t.ai=newAI();tanks.push(t);
  });
}
function clearTanks(){
  for(const t of tanks)disposeTank(t);
  tanks=[];
  for(const p of projectiles)freeTracer(p.tr);projectiles=[];
}
function setupBattle(type){
  stopMode();clearTanks();nv=0;
  V.deadT=0;V.winT=0;V.kills=0;V.shots=0;V.wave=1;V.sight=false;V.sightK=0;V.range=0;V.shake=0;V.flash=0;V.look=-.02;simT=0;xray.t=0;lastShotAtPlayer=-99;
  const h=epochOf(TANKS[type])==='ww2'?320:550;
  if(!site||site.h!==h){site=findSite(h);site.h=h;}
  const yaw=Math.atan2(site.px-site.ex,site.pz-site.ez);
  player=makeTank(type,'own',site.px,site.pz,yaw,camoOf(type));tanks.push(player);
  V.aimYaw=yaw;V.zoom=player.def.zoom[1]*.75;
  if(manualRange(player.def))V.range=600;
  const m=modes.find(o=>o.match(type))||null;
  if(!m){spawnAllies();spawnEnemies(site.px,site.pz,site.ex,site.ez);}
  particles.clear();env.mp.fill(0);env.marks.geometry.attributes.position.needsUpdate=true;env.px=env.gx=1e9;
  if(m){mode=m;m.start(ctx,type);}
}
function nextWave(){
  const p=player,x=p.x,z=p.z,yaw=p.yaw,aim=V.aimYaw;
  V.wave++;V.winT=0;
  clearTanks();
  player=makeTank(p.type,'own',x,z,yaw,p.camo);tanks.push(player);
  spawnAllies();
  let ex=0,ez=0,best=-1;
  for(let k=0;k<16;k++){
    const a=aim+PI+(k?rr(-1.4,1.4):0),d=epochOf(p.def)==='ww2'?rr(450,900):rr(800,1300),qx=x+Math.sin(a)*d,qz=z+Math.cos(a)*d;
    if(!goodGround(qx,qz))continue;
    let n=0;for(let o=-100;o<=100;o+=100)if(sees(x,z,qx+Math.cos(a)*o,qz-Math.sin(a)*o))n++;
    if(n>best){best=n;ex=qx;ez=qz;}
  }
  if(best<0){ex=site.ex;ez=site.ez;}
  spawnEnemies(x,z,ex,ez);
  msg('Welle '+V.wave+' – repariert und aufmunitioniert',false,3.5);
}

/* ---------- Gegner und Verbündete ---------- */
function newAI(){return{think:rr(0,.5),target:null,vis:false,seen:0,first:-1,wp:null,stuck:0,back:0,shots:0,move:0,err:[0,0],errT:0,hitT:-99,side:R()<.5?-1:1};}
const hullTop=t=>t.y+t.def.turretPos[1]+.3;
let lastShotAtPlayer=-99;
function think(t){
  const a=t.ai;
  let best=null,bs=1e9,vis=false;
  for(const o of tanks){
    if(o.dead||o.team===t.team)continue;
    const d=Math.hypot(o.x-t.x,o.z-t.z);
    const v=d<2400&&los(t.x,hullTop(t),t.z,o.x,o.y+1.9,o.z);
    let taken=0;for(const m of tanks)if(m!==t&&m.team===t.team&&m.ai&&m.ai.target===o)taken++;
    const s=d+(v?0:3000)+taken*350-(a.target===o?250:0)-(a.attacker===o&&simT-a.hitT<8?500:0);
    if(s<bs){bs=s;best=o;vis=v;}
  }
  if(best!==a.target){a.seen=0;a.first=-1;a.shots=0;}
  a.target=best;a.vis=vis;
  if(vis&&best){
    if(a.first<0)a.first=simT;
    if(t.team==='own')best.spot=simT;else if(best===player&&a.p0===undefined)a.p0=simT;
  }
}
function bearingFree(t,yaw){
  for(let d=10;d<=22;d+=12){
    const x=t.x-Math.sin(yaw)*d,z=t.z-Math.cos(yaw)*d;
    if(blocked(x,z,2.6)||slopeAt(x,z)>.55)return false;
    for(const o of tanks)if(o!==t&&(o.x-x)**2+(o.z-z)**2<20)return false;
  }
  return true;
}
const _aimW=V3(0,0,0),OFFS=[0,.6,-.6,1.3,-1.3,2.1,-2.1];
function runAI(t,dt){
  const a=t.ai,vet=settings.diff==='veteran';
  a.think-=dt;if(a.think<=0){a.think=.45+R()*.15;think(t);}
  const o=a.target;t.thr=0;t.steer=0;t.brake=false;
  if(!o||o.dead){_aimW.set(t.x-Math.sin(t.yaw)*400,t.y+2,t.z-Math.cos(t.yaw)*400);aimTurret(t,dt,_aimW,400);return;}
  const dx=o.x-t.x,dz=o.z-t.z,dist=Math.hypot(dx,dz),toT=Math.atan2(-dx,-dz);
  if(a.vis)a.seen+=dt;else a.seen=Math.max(0,a.seen-dt*.5);
  /* Fahren */
  let want=null,speed=0;
  a.move-=dt;
  if(a.back>0){a.back-=dt;t.thr=-.8;t.steer=a.side;}
  else if(a.move>0&&a.wp){
    want=Math.atan2(-(a.wp.x-t.x),-(a.wp.z-t.z));speed=.7;
    if(Math.hypot(a.wp.x-t.x,a.wp.z-t.z)<10)a.move=0;
  }else if(a.vis&&dist<1700){
    const e=wrap(toT+a.side*.4-t.yaw);
    if(Math.abs(e)>.14)t.steer=-clamp(e*2,-1,1);
    t.brake=true;
    if(a.shots>=2||(simT-a.hitT<1&&R()<dt*1.5)){
      a.shots=0;a.side=-a.side;a.move=rr(5,9);
      const l=rr(30,90);a.wp={x:t.x+Math.cos(t.yaw)*a.side*l+Math.sin(t.yaw)*rr(-10,30),z:t.z-Math.sin(t.yaw)*a.side*l+Math.cos(t.yaw)*rr(-10,30)};
    }
  }else if(dist>(t.team==='own'?950:750)*(epochOf(t.def)==='ww2'?.6:1)&&!(t.team==='own'&&Math.hypot(t.x-player.x,t.z-player.z)>450)){want=toT+a.side*.25;speed=t.team==='own'?.45:.6;}
  else if(!a.vis){want=toT+a.side*1.2;speed=.5;}
  if(want!==null){
    let free=null;
    for(let i=0;i<OFFS.length;i++){if(bearingFree(t,want+OFFS[i]*a.side)){free=want+OFFS[i]*a.side;break;}}
    if(free===null)a.back=2;
    else{const e=wrap(free-t.yaw);t.steer=-clamp(e*1.8,-1,1);t.thr=Math.abs(e)>1.2?0:speed;}
    if(t.thr>0&&Math.abs(t.v)<.5){a.stuck+=dt;if(a.stuck>2.5){a.stuck=0;a.back=2.5;a.side=-a.side;}}else a.stuck=0;
  }
  /* Zielen: Fehler wird kleiner, solange das Ziel sichtbar bleibt */
  a.errT-=dt;
  if(a.errT<=0){a.errT=rr(1.6,3);a.err=[rr(-1,1),rr(-.8,.8)];}
  const mil=(noStab(t.def)||manualRange(t.def)?1.3:1)*(vet?1.5:4)*(t.team==='own'?1.5:1)*Math.max(.22,Math.exp(-a.seen/(vet?4:7))),m=mil*dist/1000;
  const front=Math.cos(wrap(o.yaw-Math.atan2(dx,dz)));
  let hy=o.def.turretPos[1]+.35,hz=0;
  if(vet){if(Math.abs(front)>.6&&dist<1400){hy=a.side>0?.85:o.def.turretPos[1];hz=o.def.dims.len*.3;}else hy=1.15;}
  _aimW.set(o.x-Math.sin(o.yaw)*hz,o.y+hy,o.z-Math.cos(o.yaw)*hz);
  _aimW.addScaledVector(o.vel,tabAt(t.type,dist,'t')*(vet?1:.7));
  _aimW.x+=-dz/dist*a.err[0]*m;_aimW.z+=dx/dist*a.err[0]*m;_aimW.y+=a.err[1]*m*.7;
  /* ohne Laser: Entfernung geschätzt, wird bei Sicht genauer */
  let est=dist;
  if(manualRange(t.def))est=dist*(1+a.err[1]*(vet?.06:.14)*Math.max(.25,Math.exp(-a.seen/8)));
  aimTurret(t,dt,_aimW,est);
  /* Feuern: erst nach Reaktionszeit, auf den Spieler nie sofort und nie alle zugleich */
  if(!a.vis||a.first<0||simT-a.first<(vet?2.2:3.8)||!t.onTarget||t.reload>0||dist>2500)return;
  if(noStab(t.def)&&(Math.abs(t.v)>.8||Math.abs(t.om)>.08)){t.thr=t.steer=0;t.brake=true;return;}   // erst anhalten
  if(o===player&&(a.p0===undefined||simT-a.p0<(vet?3:6.5)||simT-lastShotAtPlayer<(vet?1.6:3.5)||V.deadT>0))return;
  if(t.team==='own'&&simT<(vet?5:9))return;
  muzzleWorld(t,_c,_d);
  if(!los(_c.x,_c.y,_c.z,o.x,o.y+1.9,o.z))return;
  if(fire(t)){a.shots++;t.reload*=vet?1.25:1.9;if(o===player)lastShotAtPlayer=simT;}
}

/* ---------- Sicht und Zielen ---------- */
const V={aimYaw:0,look:0,sight:false,sightK:0,zoom:9,range:0,shake:0,flash:0,deadT:0,winT:0,wave:1,kills:0,shots:0,orbit:0,aimDist:800,
  god:false,manual:false,penCol:null,penT:0,msgT:0,aimPt:V3(0,0,0),laserT:0,dryD:0,spotT:0};
const aimDir=out=>out.set(-Math.sin(V.aimYaw)*Math.cos(V.look),Math.sin(V.look),-Math.cos(V.aimYaw)*Math.cos(V.look));
/* Strahl in die Welt: erste Entfernung zu Boden, Haus oder Panzer (ohne den eigenen) */
function worldRay(o,d,from,max){
  let hit=max,x=from,prev=from;
  while(x<hit){
    const px=o.x+d.x*x,py=o.y+d.y*x,pz=o.z+d.z*x;
    if(py<Math.max(0,hT(px,pz))){
      let lo=prev,hi=x;for(let i=0;i<10;i++){const m=(lo+hi)/2;if(o.y+d.y*m<hT(o.x+d.x*m,o.z+d.z*m))hi=m;else lo=m;}
      hit=hi;break;
    }
    prev=x;x+=x<200?4:x<800?10:22;
  }
  const b=boxHit(o.x,o.y,o.z,d.x,d.y,d.z,hit);if(b>from)hit=Math.min(hit,b);
  for(const t of tanks){
    if(t===player)continue;
    const cx=t.x-o.x,cy=t.y+1.5-o.y,cz=t.z-o.z,k=cx*d.x+cy*d.y+cz*d.z;
    if(k<from||k>hit+4)continue;
    const e=cx*cx+cy*cy+cz*cz-k*k;
    if(e<16){const r=testTank(t,o,d,k+8,0);if(r&&r.dist>from&&r.dist<hit)hit=r.dist;else if(e<3&&k<hit)hit=k;}
  }
  return hit;
}
const _eye=V3(0,0,0),_look=V3(0,0,0);
const sightWorld=out=>out.fromArray(player.def.sightPos).applyMatrix4(player.model.turret.matrixWorld);
function chaseEye(out,dir){
  const p=player,h=Math.hypot(dir.x,dir.z)||1;
  out.set(p.x-dir.x/h*14,p.y+Math.max(5.6,7-dir.y*9),p.z-dir.z/h*14);
  const g=Math.max(0,hT(out.x,out.z))+1.1;if(out.y<g)out.y=g;
  return out;
}
const eyeOf=(out,dir)=>V.sight?sightWorld(out):chaseEye(out,dir);
/* Zielpunkt für das Rohr */
function updateAim(dt){
  aimDir(_look);
  eyeOf(_eye,_look);
  if(V.sight)V.aimDist=V.range||500;
  else{
    V.dryD-=dt;
    if(V.dryD<=0){V.dryD=.05;V.aimDist=worldRay(_eye,_look,16,2600);if(V.aimDist>=2600)V.aimDist=1500;}
  }
  V.aimPt.copy(_eye).addScaledVector(_look,V.aimDist);
  if(mode&&mode.aim&&mode.aim(dt,ctx))return;
  aimTurret(player,dt,V.aimPt,manualRange(player.def)?V.range:V.aimDist);
}
function setSightUi(){el.hud.classList.toggle('sight',V.sight);if(xray.t>0)xray.rect=el.hit.getBoundingClientRect();el.sight.classList.toggle('on',V.sight);el.sight.textContent=V.sight?'ZURÜCK':'VISIER';setZoomKnob();}
function setSight(on){
  if(!player||player.dead||V.sight===!!on)return;
  player.model.group.updateMatrixWorld(true);
  /* Blickpunkt behalten */
  if(on){
    aimDir(_a);chaseEye(_b,_a);const d=worldRay(_b,_a,16,2600);_c.copy(_b).addScaledVector(_a,d>=2600?1500:d);sightWorld(_b);_c.sub(_b).normalize();
    V.aimYaw=Math.atan2(-_c.x,-_c.z);V.look=Math.asin(clamp(_c.y,-1,1));
  }else{
    sightWorld(_b);aimDir(_a);_c.copy(_b).addScaledVector(_a,V.range||800);
    for(let i=0;i<3;i++){chaseEye(_b,_a);_a.copy(_c).sub(_b).normalize();V.aimYaw=Math.atan2(-_a.x,-_a.z);V.look=clamp(Math.asin(clamp(_a.y,-1,1)),-.35,.45);aimDir(_a);}
  }
  V.sight=!!on;V.dryD=0;V.penT=0;
  setSightUi();
}
function setZoom(z){const r=player?player.def.zoom:[4,12];V.zoom=clamp(z,r[0],r[1]);setZoomKnob();}
function rangeStep(n){
  if(!player||player.dead||!manualRange(player.def))return;
  V.range=clamp(Math.round(V.range/100+n)*100,100,3000);V.penT=0;audio.tone(n>0?900:700,n>0?900:700,.04,'square',.05);
}
function laser(){
  if(!player||player.dead||manualRange(player.def))return;
  if(player.ab&&!player.ab.optik){msg('Optik defekt',true,1.5);return;}
  player.model.group.updateMatrixWorld(true);
  aimDir(_a);eyeOf(_b,_a);
  const d=worldRay(_b,_a,16,4000);
  if(d>=4000){V.range=0;msg('Keine Messung',true,1.2);return;}
  V.range=Math.round(d/10)*10;V.laserT=2.5;audio.tone(1800,1500,.09,'square',.08);
}
function playerFire(){
  if(!player||player.dead||game.paused)return false;
  if(mode&&mode.fire)return mode.fire(ctx);
  if(player.ammo<=0){msg('Keine Munition',true,2);return false;}
  const ab=player.ab||abilities(player.dmg);
  if(!ab.schuss){msg('Kanone defekt',true,1.5);return false;}
  return fire(player);
}
/* Durchschlag-Anzeige für die Mitte: trockene Rechnung */
function penColor(){
  if(!cfg.showPen||player.dead||mode)return null;
  aimDir(_a);eyeOf(_b,_a);
  let best=null,bd=1e9;
  for(const t of tanks){
    if(t===player||t.team===player.team||t.dead)continue;
    const d=Math.hypot(t.x-_b.x,t.z-_b.z),r=testTank(t,_b,_a,d+12,penAt(player.def.round,d),player.def.round.typ);
    if(r&&r.dist<bd){bd=r.dist;best=r.res;}
  }
  if(!best)return null;
  if(best.result==='durchschlag')return best.rest<90?'#ffd23a':'#4dff6a';
  if(best.result==='gestoppt'){const s=best.steps[best.steps.length-1];return s&&s.penVor>s.los*.85?'#ffd23a':'#ff4636';}
  return '#ff4636';
}

/* ---------- Röntgenbild nach Treffern ---------- */
const xray={t:0,scene:null,cam:null,root:null,rect:null};
const condColor=(z,c)=>c.setHSL(clamp((z-.25)/.75,0,1)*.33,.75,.5);
function plateMesh(P){
  const q=P.p.q,pos=[],cl=[],idx=[],c=new THREE.Color();
  const push=(u,v)=>{for(let k=0;k<3;k++)pos.push((q[0][k]*(1-u)+q[1][k]*u)*(1-v)+(q[3][k]*(1-u)+q[2][k]*u)*v);};
  const quad=(u0,v0,u1,v1)=>{const b=pos.length/3;push(u0,v0);push(u1,v0);push(u1,v1);push(u0,v1);for(let i=0;i<4;i++)cl.push(c.r,c.g,c.b);idx.push(b,b+1,b+2,b,b+2,b+3);};
  if(P.p.kind==='basis'){
    const nu=Math.min(14,P.cu),nv=Math.min(10,P.cv);
    for(let j=0;j<nv;j++)for(let i=0;i<nu;i++){
      /* schwächste Zelle im Feld zeigt den Schaden */
      let z=1;
      for(let y=Math.floor(j*P.cv/nv);y<Math.ceil((j+1)*P.cv/nv);y++)for(let x=Math.floor(i*P.cu/nu);x<Math.ceil((i+1)*P.cu/nu);x++)z=Math.min(z,P.cond[y*P.cu+x]);
      condColor(z,c);if(z>.995)c.setRGB(.33,.55,.7);
      quad(i/nu,j/nv,(i+1)/nu,(j+1)/nv);
    }
  }else{
    for(let j=0;j<P.nv;j++)for(let i=0;i<P.nu;i++){
      const s=P.tiles[j*P.nu+i];if(s<=0)continue;
      if(P.p.kind==='era')c.setRGB(.55,.45,.85);else condColor(s,c);
      quad((i+.08)/P.nu,(j+.08)/P.nv,(i+.92)/P.nu,(j+.92)/P.nv);
    }
  }
  const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('color',new THREE.Float32BufferAttribute(cl,3));g.setIndex(idx);
  return g;
}
function xrayShow(t,res,after,dirW,side,ev,popped){
  if(!xray.scene){
    xray.scene=new THREE.Scene();xray.scene.background=new THREE.Color(0x07131d);
    xray.cam=new THREE.PerspectiveCamera(34,1.7,.1,80);
  }
  const S=xray.scene;
  if(xray.root){S.remove(xray.root);xray.root.traverse(o=>{if(o.geometry)o.geometry.dispose();if(o.material)o.material.dispose();});}
  const root=new THREE.Group(),hull=new THREE.Group(),turret=new THREE.Group(),gun=new THREE.Group();
  xray.root=root;S.add(root);root.add(hull);hull.add(turret);turret.add(gun);
  turret.position.fromArray(t.def.turretPos);turret.rotation.y=t.turretYaw;gun.position.fromArray(t.def.gunPos);gun.rotation.x=t.gunPitch;
  const fr={hull,turret,gun};
  const pm=new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.34,side:THREE.DoubleSide,depthWrite:false});
  const lm=new THREE.LineBasicMaterial({color:0x8fc4dc,transparent:true,opacity:.45});
  for(const P of t.armor.plates){
    const g=plateMesh(P);if(!g.index.count){g.dispose();continue;}
    fr[P.p.frame].add(new THREE.Mesh(g,pm));
    const q=P.p.q,pts=[0,1,1,2,2,3,3,0].map(i=>V3(q[i][0],q[i][1],q[i][2]));
    fr[P.p.frame].add(new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts),lm));
  }
  for(const m of t.armor.data.modules){
    const s=t.dmg.mods[m.id],hit=res.modules.some(x=>x.id===m.id);
    const sx=m.max[0]-m.min[0],sy=m.max[1]-m.min[1],sz=m.max[2]-m.min[2];
    const col=s&&s.hp<=0?0xff2a1a:hit?0xff8a2a:m.typ==='crew'?0x9ff0c0:m.typ==='munition'?0xd9c25a:0x8aa0ad;
    const box=new THREE.Mesh(new THREE.BoxGeometry(sx,sy,sz),new THREE.MeshBasicMaterial({color:col,transparent:true,opacity:hit?.85:.2,depthWrite:false}));
    box.position.set(m.min[0]+sx/2,m.min[1]+sy/2,m.min[2]+sz/2);fr[m.frame].add(box);
  }
  /* Flugbahn und Splitter */
  root.updateMatrixWorld(true);
  const hp=V3(0,0,0).fromArray(res.hit.p).applyMatrix4(fr[res.hit.frame].matrixWorld);
  const d=dirW.clone().applyQuaternion(t.model.group.quaternion.clone().invert()).normalize();
  const col=res.result==='durchschlag'?0xffe23a:0xff5040;
  const rod=(a,b,w,c)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,w,a.distanceTo(b)),new THREE.MeshBasicMaterial({color:c,depthTest:false,transparent:true,opacity:.95}));m.position.copy(a).add(b).multiplyScalar(.5);m.lookAt(b);m.renderOrder=5;root.add(m);};
  rod(hp.clone().addScaledVector(d,-3.5),hp,.06,col);
  const dot=new THREE.Mesh(new THREE.SphereGeometry(.14,10,8),new THREE.MeshBasicMaterial({color:col,depthTest:false,transparent:true}));dot.position.copy(hp);dot.renderOrder=6;root.add(dot);
  if(res.result==='durchschlag'){
    rod(hp,hp.clone().addScaledVector(d,1.6),.045,0xffe23a);
    const lc=new THREE.LineBasicMaterial({color:0xffa040,depthTest:false,transparent:true});
    for(const f of res.frags)fr[f.frame].add(new THREE.Line(new THREE.BufferGeometry().setFromPoints([V3(f.from[0],f.from[1],f.from[2]),V3(f.to[0],f.to[1],f.to[2])]),lc));
  }else if(res.result==='abpraller'){
    const st=res.steps[res.steps.length-1],P=t.armor.plates[t.armor.byId[st.plate]],n=V3(P.n[0],P.n[1],P.n[2]).applyQuaternion(fr[P.p.frame].getWorldQuaternion(new THREE.Quaternion()));
    rod(hp,hp.clone().addScaledVector(d.clone().reflect(n),2),.045,0xff9a40);
  }
  /* Blick schräg von der Trefferseite */
  const view=d.clone().negate();view.y=0;view.normalize().applyAxisAngle(UP,hp.x*d.z-hp.z*d.x>0?.75:-.75);
  const mid=V3(hp.x*.5,t.def.turretPos[1]*.85+(hp.y-t.def.turretPos[1]*.85)*.4,hp.z*.6);
  xray.cam.position.copy(mid).addScaledVector(view,11.5);xray.cam.position.y+=4.2;xray.cam.lookAt(mid);
  /* Text */
  const s=decisive(res);
  let head=RES_TXT[res.result]||'Treffer',info='';
  xray.zustand=1;xray.plate='';
  if(s){
    head+=' · '+s.name;
    if(res.result==='abpraller')info=Math.round(s.theta)+'° Auftreffwinkel – zu flach';
    else{
      info=Math.round(s.penVor)+' mm gegen '+Math.round(s.los)+' mm · Winkel '+Math.round(s.theta)+'°';
      const a=after.steps.find(x=>x.plate===s.plate);
      const z0=Math.round(s.zustand*100),z1=a?Math.round(a.zustand*100):z0;
      info+='<br>Zustand '+z0+' %'+(z1<z0?' → '+z1+' %':'');
    }
    xray.zustand=s.zustand;xray.plate=s.plate;
  }else head+=' · '+res.modules.map(m=>t.dmg.mods[m.id]&&t.dmg.mods[m.id].m.name).filter(Boolean).join(', ');
  const lost=ev.filter(e=>e.typ!=='getroffen').map(evText);
  if(lost.length)info+='<br>'+lost.slice(0,3).join(' · ');
  if(popped)info+='<br>Reaktivelement gezündet';
  el.hitTxt.className=res.result;el.hitTxt.innerHTML='<b>'+head+' <small>('+side+')</small></b>'+info;
  el.hit.classList.remove('hide');xray.t=3.6;xray.rect=el.hit.getBoundingClientRect();
  xray.text=el.hitTxt.textContent;xray.result=res.result;
}
function renderXray(){
  if(xray.t<=0||!xray.rect||!xray.rect.width)return;
  const r=xray.rect,w=Math.round(r.width)-2,h=Math.round(r.height)-2,x=Math.round(r.left)+1,y=H-Math.round(r.top)-1-h;
  xray.cam.aspect=w/h;xray.cam.updateProjectionMatrix();
  const sa=renderer.shadowMap.autoUpdate;renderer.shadowMap.autoUpdate=false;
  renderer.setScissorTest(true);renderer.setViewport(x,y,w,h);renderer.setScissor(x,y,w,h);
  renderer.render(xray.scene,xray.cam);
  renderer.setScissorTest(false);renderer.setViewport(0,0,W,H);renderer.shadowMap.autoUpdate=sa;
}

/* ---------- Anzeige ---------- */
const $l=id=>document.getElementById(id);
const el={};
function initEl(){
  for(const [k,id] of Object.entries({hud:'lhud',joy:'lJoy',base:'lBase',knob:'lKnob',aim:'lAim',tank:'lTank',spd:'lSpd',radar:'lRadar',count:'lCount',hit:'lHit',hitTxt:'lHitTxt',msg:'lMsg',ammo:'lAmmo',
    fire:'lFire',sight:'lSight',range:'lRange',rminus:'lRminus',rplus:'lRplus',night:'lNight',ammoTxt:'lAmmoTxt',ammoBar:'lAmmoBar',zoom:'lZoom',zoomKnob:'lZoomKnob',zoomVal:'lZoomVal',menu:'lMenu',flash:'lFlash',pause:'lPause'}))el[k]=$l(id);
  el.tc=el.tank.getContext('2d');el.rc=el.radar.getContext('2d');
}
function msg(text,bad,secs,big){el.msg.textContent=text;el.msg.className=(bad?'bad':'')+(big?' big':'');V.msgT=secs||2;}
function setZoomKnob(){
  if(!player)return;
  const [a,b]=player.def.zoom,k=Math.log(V.zoom/a)/Math.log(b/a);
  el.zoomKnob.style.top=((1-k)*100)+'%';el.zoomVal.textContent=de(V.zoom,1)+'×';
}
const modCol=f=>f>.66?'#5fd07a':f>.33?'#ffc23c':f>0?'#ff7a3c':'#e8261c';
function drawState(){
  const c=el.tc,p=player,d=p.def.dims,S=208,k=Math.min(23,176/d.len);
  c.clearRect(0,0,S,S);c.save();c.translate(S/2,S/2+6);c.scale(k,k);c.lineWidth=2/k;
  c.fillStyle='#0f2a3a';c.strokeStyle='#bfe4f4';
  c.beginPath();c.rect(-d.width/2,-d.len/2,d.width,d.len);c.fill();c.stroke();
  const draw=m=>{
    const s=p.dmg.mods[m.id],f=s.hp/s.max;
    if(m.typ==='rohr')return;
    if(m.typ==='kette'){c.fillStyle=f>.99?'#5b7687':modCol(f);c.fillRect((m.min[0]+m.max[0])<0?-d.width/2-.1:d.width/2-.5,-d.trackLen/2,.6,d.trackLen);return;}
    c.fillStyle=modCol(f);c.globalAlpha=f>.99?(m.typ==='crew'?.9:.4):1;
    if(m.typ==='crew'){c.beginPath();c.arc((m.min[0]+m.max[0])/2,(m.min[2]+m.max[2])/2,.28,0,2*PI);c.fill();}
    else c.fillRect(m.min[0],m.min[2],m.max[0]-m.min[0],m.max[2]-m.min[2]);
    c.globalAlpha=1;
  };
  for(const m of p.armor.data.modules)if(m.frame==='hull')draw(m);
  c.translate(p.def.turretPos[0],p.def.turretPos[2]);c.rotate(-p.turretYaw);
  c.fillStyle='rgba(120,170,195,.2)';c.beginPath();c.arc(0,0,1.45,0,2*PI);c.fill();c.strokeStyle='#e9f7ff';c.lineWidth=2.5/k;c.stroke();
  let gun='#e9f7ff';for(const id in p.dmg.mods){const s=p.dmg.mods[id];if(s.m.typ==='rohr'&&s.hp<=0)gun='#e8261c';}
  c.strokeStyle=gun;c.lineWidth=6/k;c.beginPath();c.moveTo(0,-1.3);c.lineTo(0,-4.3);c.stroke();
  for(const m of p.armor.data.modules)if(m.frame==='turret')draw(m);
  c.restore();
}
function drawRadarL(){
  const c=el.rc,p=player,S=312,Rr=100,range=1800;
  c.clearRect(0,0,S,S);c.save();c.translate(S/2,S/2);c.scale(S/224,S/224);
  c.fillStyle='rgba(5,35,52,.73)';c.beginPath();c.arc(0,0,Rr+6,0,PI*2);c.fill();
  c.strokeStyle='rgba(241,234,216,.55)';c.lineWidth=1.4;c.stroke();
  c.lineWidth=1;c.strokeStyle='rgba(241,234,216,.2)';c.beginPath();c.arc(0,0,Rr*.5,0,PI*2);c.stroke();c.beginPath();c.moveTo(0,-Rr);c.lineTo(0,Rr);c.moveTo(-Rr,0);c.lineTo(Rr,0);c.stroke();
  const f=[-Math.sin(V.aimYaw),-Math.cos(V.aimYaw)],r=[-f[1],f[0]];
  const xy=(x,z)=>{const dx=x-p.x,dz=z-p.z;return[(dx*r[0]+dz*r[1])*Rr/range,-(dx*f[0]+dz*f[1])*Rr/range];};
  c.save();c.beginPath();c.arc(0,0,Rr,0,2*PI);c.clip();c.beginPath();
  const left=p.x-range-200,right=p.x+range+200;
  for(let x=left;x<right;x+=110){const a=xy(x,coastZ(x));c.lineTo(a[0],a[1]);}
  for(const [x,z] of [[right,coastZ(right)],[right,16000],[left,16000]]){const a=xy(x,z);c.lineTo(a[0],a[1]);}
  c.closePath();c.fillStyle='rgba(139,174,107,.26)';c.fill();c.strokeStyle='rgba(200,234,217,.56)';c.stroke();
  for(const v of VILLAGES){const a=xy(v[0],v[1]);c.fillStyle='rgba(214,205,180,.35)';c.beginPath();c.arc(a[0],a[1],v[2]*Rr/range,0,2*PI);c.fill();}
  const half=Math.atan(Math.tan((V.sight?fovOf(V.zoom):BASE_FOV)*D2R/2)*W/H);
  c.beginPath();c.moveTo(0,0);c.arc(0,0,Rr,-PI/2-half,-PI/2+half);c.closePath();c.fillStyle='#e8f6ff2a';c.fill();
  c.restore();
  for(const t of tanks){
    if(t===p||(t.team!==p.team&&simT-t.spot>6&&!t.dead))continue;
    let a=xy(t.x,t.z);const l=Math.hypot(a[0],a[1]);if(l>Rr)a=[a[0]*Rr/l,a[1]*Rr/l];
    c.fillStyle=t.dead?'#777':t.team===p.team?'#6cc8ff':'#ff4a3c';
    c.beginPath();c.arc(a[0],a[1],t.dead?4:6,0,2*PI);c.fill();
  }
  /* Flugplätze: hier gibt es neue Munition */
  c.font='700 15px Arial';c.textAlign='center';c.textBaseline='middle';c.fillStyle=p.ammo<p.def.rounds*.2?'#ffcf6a':'rgba(241,234,216,.7)';
  for(const [x,z] of [[AFX,AFZ],[EFX,EFZ]]){let a=xy(x,z);const l=Math.hypot(a[0],a[1]);if(l>Rr-9)a=[a[0]*(Rr-9)/l,a[1]*(Rr-9)/l];c.fillText('✚',a[0],a[1]);}
  if(mode&&mode.drawRadar)mode.drawRadar(c,xy,Rr,ctx);
  c.rotate(-wrap(p.yaw-V.aimYaw));
  c.fillStyle='#fff';c.beginPath();c.moveTo(0,-10);c.lineTo(-6,8);c.lineTo(6,8);c.closePath();c.fill();
  c.restore();
}
function updateHudL(){
  const p=player;if(!p)return;
  el.spd.innerHTML=Math.round(Math.abs(p.v)*3.6)+'<small>km/h'+(p.v<-.3?' rückw.':'')+'</small>';
  drawState();drawRadarL();
  let n=0,a=0;for(const t of tanks)if(!t.dead){if(t.team==='foe')n++;else if(t!==p)a++;}
  el.count.innerHTML='Gegner: <b>'+n+'</b><br>Verbündete: '+a;
  const ab=p.ab||abilities(p.dmg),left=p.reload>0?p.reload*(ab.lade||1):0;
  el.ammoTxt.innerHTML=p.def.round.name+(isAp(p.def.round)?'':' (APFSDS)')+'<b>'+p.ammo+'</b>';
  const f=p.ammo/p.def.rounds;el.ammoBar.style.width=(f*100)+'%';el.ammoBar.style.background=f<.1?'#e2513b':f<.2?'#e8b934':'';
  el.fire.style.setProperty('--p',String(clamp(1-p.reload/p.def.reload,0,1)));
  el.fire.classList.toggle('wait',p.reload>0||!ab.schuss||p.ammo<=0);
  el.fire.lastChild.textContent=!ab.schuss?'DEFEKT':left>.05?de(left,1)+' s':'FEUER';
  if(mode&&mode.updateHud)mode.updateHud(ctx);
}
/* ---------- Zeichnen über dem Bild ---------- */
const scr={x:0,y:0,f:false};
function project(v){_e.copy(v).applyMatrix4(camera.matrixWorldInverse);scr.f=_e.z<0;_e.copy(v).project(camera);scr.x=(_e.x*.5+.5)*W;scr.y=(-_e.y*.5+.5)*H;return scr;}
function strokeBoth(c,w){c.lineWidth=w+2.2;c.strokeStyle='rgba(255,255,255,.5)';c.stroke();c.lineWidth=w;c.strokeStyle='#050505';c.stroke();}
function textBoth(c,t,x,y){c.lineWidth=3;c.strokeStyle='rgba(255,255,255,.72)';c.strokeText(t,x,y);c.fillStyle='#050505';c.fillText(t,x,y);}
function ring(c,x,y,r){c.beginPath();c.arc(x,y,r,0,2*PI);c.lineWidth=3.5;c.strokeStyle='rgba(0,0,0,.6)';c.stroke();c.lineWidth=1.6;c.strokeStyle='#fff';c.stroke();}
function drawReload(c,x,y,r){
  const p=player;if(p.reload<=0||p.dead)return;
  c.beginPath();c.arc(x,y,r,-PI/2,-PI/2+2*PI*(1-p.reload/p.def.reload));c.lineWidth=4;c.strokeStyle='rgba(0,0,0,.55)';c.stroke();c.lineWidth=2;c.strokeStyle='#ffcf6a';c.stroke();
}
function gunPoint(){
  muzzleWorld(player,_c,_d);
  const d=V.aimDist;
  _c.addScaledVector(_d,d);_c.y-=Math.tan(elevAt(player.type,d))*d;
  return project(_c);
}
function drawOverlayL(){
  const c=octx;c.clearRect(0,0,W,H);
  const p=player;if(!p||p.dead)return;
  camera.updateMatrixWorld(true);camera.matrixWorldInverse.copy(camera.matrixWorld).invert();
  const cx=W/2,cy=H/2,pen=V.penCol;
  if(!V.sight){
    for(const t of tanks){
      if(t.team===p.team||t.dead||simT-t.spot>6)continue;
      _c.set(t.x,t.y+4,t.z);const s=project(_c);if(!s.f)continue;
      c.fillStyle='#ff4a3c';c.strokeStyle='#000a';c.lineWidth=1;c.beginPath();c.moveTo(s.x-5,s.y-8);c.lineTo(s.x+5,s.y-8);c.lineTo(s.x,s.y);c.closePath();c.fill();c.stroke();
    }
    /* Punkt = Blickrichtung */
    c.beginPath();c.arc(cx,cy,3.4,0,2*PI);c.fillStyle=pen||'#fff';c.fill();c.lineWidth=1.3;c.strokeStyle='#000';c.stroke();
    /* Kreis = Rohr */
    const g=gunPoint();
    if(g.f){ring(c,g.x,g.y,11);drawReload(c,g.x,g.y,16);}
    if(V.range&&V.laserT>0){c.font='600 14px "Segoe UI",sans-serif';c.textAlign='left';c.lineWidth=3;c.strokeStyle='#000a';c.strokeText(V.range+' m',cx+22,cy+5);c.fillStyle='#fff';c.fillText(V.range+' m',cx+22,cy+5);}
    return;
  }
  /* ---- Zielfernrohr ---- */
  const rad=H*.492,mil=(H/2)/Math.tan(camera.fov*D2R/2)/1000,ru=p.def.reticle==='ru',tzf=p.def.reticle==='tzf';
  c.save();
  c.fillStyle='#000';c.beginPath();c.rect(0,0,W,H);c.arc(cx,cy,rad,0,2*PI,true);c.fill();
  const vg=c.createRadialGradient(cx,cy,rad*.7,cx,cy,rad);vg.addColorStop(0,'rgba(0,0,0,0)');vg.addColorStop(.85,'rgba(0,0,0,.22)');vg.addColorStop(1,'rgba(0,0,0,.82)');
  c.fillStyle=vg;c.beginPath();c.arc(cx,cy,rad,0,2*PI);c.fill();
  c.beginPath();c.arc(cx,cy,rad,0,2*PI);c.clip();
  c.textAlign='center';c.font='600 11px "Segoe UI",Arial,sans-serif';
  if(tzf)drawTzf(c,cx,cy,rad,mil);else{
  /* waagerechte Teilung (Vorhalt, in mil) */
  let st=2;while(st*mil<12)st*=2;
  const gap=Math.max(18,st*mil*.9),end=rad*.74;
  c.beginPath();
  for(let s=-1;s<=1;s+=2){
    c.moveTo(cx+s*gap,cy);c.lineTo(cx+s*end,cy);
    for(let i=1;i*st*mil<end;i++){
      if(i*st*mil<gap)continue;
      const x=cx+s*i*st*mil,big=i%2===0;c.moveTo(x,cy-(ru?0:big?7:3.5));c.lineTo(x,cy+(big?7:3.5));
    }
  }
  strokeBoth(c,1.2);
  c.beginPath();c.moveTo(cx+end,cy);c.lineTo(cx+rad,cy);c.moveTo(cx-end,cy);c.lineTo(cx-rad,cy);strokeBoth(c,3.2);
  for(let i=2;i*st*mil<end-8;i+=2){textBoth(c,String(i*st),cx+i*st*mil,cy-11);textBoth(c,String(i*st),cx-i*st*mil,cy-11);}
  /* Mitte */
  c.beginPath();
  if(ru){
    c.moveTo(cx-10,cy+13);c.lineTo(cx,cy);c.lineTo(cx+10,cy+13);
    for(let k=0;k<2;k++){const dy=30+k*17,w=6-k;c.moveTo(cx-w,cy+dy+w);c.lineTo(cx,cy+dy);c.lineTo(cx+w,cy+dy+w);}
  }else{
    c.moveTo(cx,cy+7);c.lineTo(cx,cy+rad*.24);c.moveTo(cx,cy-7);c.lineTo(cx,cy-22);
    c.moveTo(cx-11,cy);c.lineTo(cx-4,cy);c.moveTo(cx+4,cy);c.lineTo(cx+11,cy);
  }
  strokeBoth(c,1.4);
  c.beginPath();c.moveTo(cx,cy-rad);c.lineTo(cx,cy-rad*.7);c.moveTo(cx,cy+rad*.76);c.lineTo(cx,cy+rad);strokeBoth(c,3.2);
  }
  c.beginPath();c.arc(cx,cy,2.2,0,2*PI);c.fillStyle=pen||'#050505';c.fill();c.lineWidth=1;c.strokeStyle=pen?'#000':'#fff';c.stroke();
  if(pen){c.beginPath();c.arc(cx,cy,6.5,0,2*PI);c.lineWidth=3.4;c.strokeStyle='#000a';c.stroke();c.lineWidth=1.8;c.strokeStyle=pen;c.stroke();}
  if(!tzf){
  /* Entfernungsleiter nach der Fallkurve (Zahlen ×100 m) */
  const zero=elevAt(p.type,V.range||500),lx=cx+(ru?-1:1)*rad*.3;
  const yOf=d=>cy+(elevAt(p.type,d)-zero)*1000*mil;
  c.beginPath();c.moveTo(lx,yOf(0));c.lineTo(lx,yOf(4000));
  let lastLab=-1e9;const labs=[];
  for(let d=0;d<=4000;d+=200){
    const y=yOf(d),big=d%1000===0;
    if(!big&&yOf(d+200)-y<3.5)continue;
    c.moveTo(lx-(big?8:4),y);c.lineTo(lx+(big?8:4),y);
    if((big||d%400===0)&&y-lastLab>=11){labs.push(d);lastLab=y;}
  }
  strokeBoth(c,1.1);
  c.textAlign=ru?'right':'left';for(const d of labs)textBoth(c,String(d/100),lx+(ru?-11:11),yOf(d)+4);
  if(V.range){const y=yOf(V.range);c.beginPath();c.moveTo(lx-13,y);c.lineTo(lx+13,y);c.lineWidth=3;c.strokeStyle='#ff5a2a';c.stroke();}
  }
  /* Rohrkreis, falls der Turm noch nachläuft */
  const g=gunPoint();
  if(g.f&&Math.hypot(g.x-cx,g.y-cy)>6)ring(c,g.x,g.y,9);
  drawReload(c,cx,cy,rad*.11);
  c.textAlign='center';c.font='700 14px "Segoe UI",Arial,sans-serif';
  textBoth(c,V.range?V.range+' m':'– – – m',cx-rad*.34,cy+rad*.46);
  textBoth(c,de(V.zoom,1)+'×',cx+rad*.52,cy+rad*.46);
  c.font='600 11px "Segoe UI",Arial,sans-serif';textBoth(c,isAp(p.def.round)?'PANZERGRANATE':'APFSDS',cx-rad*.34,cy+rad*.46+15);
  c.restore();
}

/* Deutsches Zielfernrohr: Dreiecke im Abstand von 4 mil, Entfernungstrommel am oberen Rand */
function drawTzf(c,cx,cy,rad,mil){
  const tri=(x,y,b,h)=>{c.moveTo(x-b/2,y+h);c.lineTo(x,y);c.lineTo(x+b/2,y+h);c.closePath();};
  const gap=Math.max(14,4*mil);
  c.beginPath();tri(cx,cy,16,18);
  for(let i=1;i<=3;i++){if(i*gap>rad*.62)break;tri(cx-i*gap,cy,9,10);tri(cx+i*gap,cy,9,10);}
  strokeBoth(c,1.4);
  c.beginPath();c.moveTo(cx-rad,cy);c.lineTo(cx-rad*.66,cy);c.moveTo(cx+rad,cy);c.lineTo(cx+rad*.66,cy);c.moveTo(cx,cy+rad*.62);c.lineTo(cx,cy+rad);strokeBoth(c,3.2);
  const Rr=rad*.82,cur=(V.range||500)/100,step=9*D2R;
  c.beginPath();c.arc(cx,cy,Rr,-PI/2-1.05,-PI/2+1.05);strokeBoth(c,1.1);
  c.beginPath();
  const labs=[];
  for(let n=1;n<=30;n++){
    const a=-PI/2+(n-cur)*step;if(Math.abs(a+PI/2)>1.02)continue;
    const big=n%2===0,l=big?9:5;c.moveTo(cx+Math.cos(a)*Rr,cy+Math.sin(a)*Rr);c.lineTo(cx+Math.cos(a)*(Rr-l),cy+Math.sin(a)*(Rr-l));
    if(big)labs.push([n,a]);
  }
  strokeBoth(c,1.2);
  c.textAlign='center';for(const [n,a] of labs)textBoth(c,String(n),cx+Math.cos(a)*(Rr-18),cy+Math.sin(a)*(Rr-18)+4);
  c.beginPath();tri(cx,cy-Rr+2,10,-11);c.fillStyle='#ff5a2a';c.fill();c.lineWidth=1;c.strokeStyle='#000';c.stroke();
}

/* ---------- Nacht und Nachtsicht ---------- */
const NV_NAMES=['NACHT','RESTLICHT','WÄRME'];
let nv=0,nightSaved=null,nvRT=null,nvQuad=null,nvCam=null,nvScene=null,heatMats=null;
const canNv=()=>!!player&&epochOf(player.def)!=='ww2';
function cycleNv(){
  if(!player||player.dead||!V.sight)return;
  if(!canNv())return;
  nv=(nv+1)%3;nvUi();
}
function nvUi(){if(el.night){el.night.textContent=NV_NAMES[nv];el.night.classList.toggle('on',nv>0);el.night.classList.toggle('gone',!canNv());}}
/* Nacht: Licht, Nebel und Himmel umstellen; die alten Werte werden gemerkt */
function setNight(on){
  if(!on){
    if(!nightSaved)return;
    const o=nightSaved;nightSaved=null;
    for(const [l,i,c,g] of o.lights){l.intensity=i;l.color.copy(c);if(g)l.groundColor.copy(g);}
    world.scene.fog.color.copy(o.fog);world.sky.material.dispose();world.sky.material=o.sky;
    if(world.cloudMesh)world.cloudMesh.visible=o.clouds;
    return;
  }
  if(nightSaved)return;
  const lights=world.scene.children.filter(o=>o.isLight).map(l=>[l,l.intensity,l.color.clone(),l.groundColor&&l.groundColor.clone()]);
  nightSaved={lights,fog:world.scene.fog.color.clone(),sky:world.sky.material,clouds:!!(world.cloudMesh&&world.cloudMesh.visible)};
  for(const [l] of lights){
    if(l.isHemisphereLight){l.intensity=.82;l.color.setHex(0x8ea8e0);l.groundColor.setHex(0x56607a);}
    else{l.intensity=.85;l.color.setHex(0xa9c0f0);}
  }
  world.scene.fog.color.setHex(0x131f38);
  if(world.cloudMesh)world.cloudMesh.visible=false;
  world.sky.material=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{uMoon:{value:sunDir.clone()}},
    vertexShader:'varying vec3 vD;void main(){vD=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
    fragmentShader:'varying vec3 vD;uniform vec3 uMoon;void main(){vec3 d=normalize(vD);vec3 col=mix(vec3(.06,.1,.18),vec3(.006,.01,.028),pow(clamp(d.y,0.,1.),.5));'+
      'float s=max(dot(d,uMoon),0.);col+=vec3(.85,.88,.95)*smoothstep(.99982,.99992,s)+vec3(.2,.25,.4)*pow(s,200.)*.4;'+
      'vec2 q=floor(d.xz/(abs(d.y)+.25)*190.);float h=fract(sin(dot(q,vec2(12.99,78.23)))*43758.55);col+=vec3(.55)*step(.997,h)*step(.03,d.y);gl_FragColor=vec4(col,1.);}'});
}
/* Wärmebild: Fahrzeuge bekommen für dieses Bild Ersatzmaterial; Rot=1, Grün=0 markiert, Blau = Wärme */
function heatMat(h){
  if(!heatMats)heatMats={};
  return heatMats[h]||(heatMats[h]=new THREE.MeshBasicMaterial({color:new THREE.Color(1,0,h),fog:false,toneMapped:false,side:THREE.DoubleSide}));
}
function heatParts(t){
  if(t.heat)return t.heat;
  const m=t.model,list=[],tm=[];
  m.group.traverse(o=>{
    if(!o.isMesh||!o.material||o.userData.scar)return;
    let h=.5;
    if(o.parent===m.turret)h=.58;else if(o.parent===m.gun)h=.55;else if(o.parent===m.barrel)h=.68;
    if(o.isInstancedMesh&&o.parent===m.hull&&m.wheels.L.length&&!Object.values(m.era).some(e=>e.mesh===o))h=.8;
    if(o.material.map&&o.material.map.wrapS===THREE.RepeatWrapping&&o.parent===m.hull&&o.material.map.image&&o.material.map.image.width===128)h=.86;
    list.push([o,o.material,h]);
  });
  /* Motorraum als heiße Fläche */
  const e=t.armor.data.modules.find(x=>x.typ==='motor');
  if(e&&e.frame==='hull'){
    const b=new THREE.Mesh(new THREE.BoxGeometry((e.max[0]-e.min[0])*1.15,.06,e.max[2]-e.min[2]),heatMat(1));
    const top=t.def.turretPos[1]+.03;            // knapp über dem Wannendach
    b.userData.noLod=true;b.position.set((e.min[0]+e.max[0])/2,top,(e.min[2]+e.max[2])/2);b.visible=false;m.hull.add(b);tm.push(b);
  }
  return t.heat={list,engine:tm};
}
function heatOn(on){
  for(const t of tanks){
    const H=heatParts(t);
    for(const [o,mat,h] of H.list)o.material=on?heatMat(h):mat;
    for(const b of H.engine)b.visible=on;
  }
  world.sky.visible=!on;if(world.cloudMesh&&!nightSaved)world.cloudMesh.visible=!on;
}
const _size=new THREE.Vector2(),_clear=new THREE.Color();
function renderNv(){
  renderer.getDrawingBufferSize(_size);
  const k=isTouch?.75:1,w=Math.round(_size.x*k),h=Math.round(_size.y*k);
  if(!nvRT){
    nvRT=new THREE.WebGLRenderTarget(w,h);
    nvCam=new THREE.OrthographicCamera(-1,1,1,-1,0,1);nvScene=new THREE.Scene();
    nvQuad=new THREE.Mesh(new THREE.PlaneGeometry(2,2),new THREE.ShaderMaterial({depthTest:false,depthWrite:false,
      uniforms:{map:{value:nvRT.texture},uT:{value:0},uMode:{value:1},uGain:{value:1},uPx:{value:new THREE.Vector2()}},
      vertexShader:'varying vec2 vU;void main(){vU=uv;gl_Position=vec4(position.xy,0.,1.);}',
      fragmentShader:'uniform sampler2D map;uniform float uT,uMode,uGain;uniform vec2 uPx;varying vec2 vU;float lu(vec2 q){return sqrt(dot(texture2D(map,q).rgb,vec3(.3,.59,.11)));}void main(){vec3 c=texture2D(map,vU).rgb;'+
        'float n=fract(sin(dot(vU*vec2(641.,367.)+uT,vec2(12.9898,78.233)))*43758.5453)-.5;float l=dot(c,vec3(.3,.59,.11));vec3 o;'+
        'if(uMode<1.5){float x=sqrt(l);vec2 d=uPx*1.5;x+=(x-.25*(lu(vU+vec2(d.x,0.))+lu(vU-vec2(d.x,0.))+lu(vU+vec2(0.,d.y))+lu(vU-vec2(0.,d.y))))*.9;x=max(x,0.)*uGain;'+
        'if(x>.45)x=.45+.27*(1.-exp(-(x-.45)/.35));float v=clamp(x+n*.11,0.,1.);o=vec3(.14,1.,.25)*v;}'+
        'else{float v=sqrt(l)*.42*min(uGain,1.6);if(c.r>.9&&c.g<.06)v=c.b;o=vec3(clamp(v+n*.05,0.,1.));}gl_FragColor=vec4(o,1.);}'}));
    nvQuad.frustumCulled=false;nvScene.add(nvQuad);
  }
  if(nvRT.width!==w||nvRT.height!==h)nvRT.setSize(w,h);
  const u=nvQuad.material.uniforms;u.uT.value=simT%10;u.uMode.value=nv;u.uGain.value=nightSaved?1.55:.85;u.uPx.value.set(1/w,1/h);
  if(nv===2){heatOn(true);renderer.getClearColor(_clear);var a=renderer.getClearAlpha();renderer.setClearColor(0x101010,1);}
  renderer.setRenderTarget(nvRT);renderer.clear();renderer.render(world.scene,camera);renderer.setRenderTarget(null);
  if(nv===2){heatOn(false);renderer.setClearColor(_clear,a);}
  renderer.render(nvScene,nvCam);
}
function disposeNv(){if(nvRT){nvRT.dispose();nvQuad.material.dispose();nvQuad.geometry.dispose();nvRT=null;}}

/* ---------- Ferne Panzer vereinfacht zeichnen ----------
   Nur die Bildgeometrie wird getauscht; Panzerung und Treffer kommen aus den Daten und bleiben gleich. */
const LOD_AB=250,farGeo=new WeakMap();
/* Punkte in Würfeln zusammenlegen; zusammengefallene Dreiecke entfallen */
function cluster(g,cell){
  const P=g.attributes.position,idx=g.index?g.index.array:null,n=idx?idx.length:P.count,sum=new Map(),key=new Array(P.count);
  for(let i=0;i<P.count;i++){
    const x=P.getX(i),y=P.getY(i),z=P.getZ(i),k=Math.round(x/cell)+','+Math.round(y/cell)+','+Math.round(z/cell);key[i]=k;
    let c=sum.get(k);if(!c)sum.set(k,c=[0,0,0,0]);c[0]+=x;c[1]+=y;c[2]+=z;c[3]++;
  }
  const keep=[];
  for(let i=0;i<n;i+=3){
    const a=idx?idx[i]:i,b=idx?idx[i+1]:i+1,c=idx?idx[i+2]:i+2;
    if(key[a]!==key[b]&&key[b]!==key[c]&&key[a]!==key[c])keep.push(a,b,c);
  }
  const out=new THREE.BufferGeometry();
  for(const name in g.attributes){
    const A=g.attributes[name];
    if(A.isInstancedBufferAttribute){out.setAttribute(name,A);continue;}
    const m=A.itemSize,d=new Float32Array(keep.length*m);
    keep.forEach((v,j)=>{
      if(name==='position'){const c=sum.get(key[v]);d[j*3]=c[0]/c[3];d[j*3+1]=c[1]/c[3];d[j*3+2]=c[2]/c[3];}
      else for(let k=0;k<m;k++)d[j*m+k]=A.array[v*m+k];
    });
    out.setAttribute(name,new THREE.BufferAttribute(d,m,A.normalized));
  }
  out.boundingSphere=g.boundingSphere;return out;
}
/* Reaktivkachel aus der Ferne: schlichter Kasten mit derselben Farbe und Tarnung */
function eraBox(g){
  const out=new THREE.BoxGeometry(1,1,1).toNonIndexed(),C=g.attributes.color,n=out.attributes.position.count,col=new Float32Array(n*3);
  for(let i=0;i<n;i++){col[i*3]=C.getX(0);col[i*3+1]=C.getY(0);col[i*3+2]=C.getZ(0);}
  out.setAttribute('color',new THREE.BufferAttribute(col,3));
  for(const k of ['eraOff','eraAxes'])out.setAttribute(k,g.attributes[k]);
  return out;
}
function lodParts(t){
  if(t.lod)return t.lod;
  const m=t.model,list=[],eras=Object.values(m.era).map(e=>e.mesh);
  m.group.traverse(o=>{
    if(!o.isMesh||o.userData.scar||o.userData.noLod)return;
    const g=o.geometry;
    let f=farGeo.get(g);
    if(!f){f=eras.includes(o)?eraBox(g):cluster(g,o.parent===m.barrel||o.parent===m.gun?.05:o.isInstancedMesh?.13:.12);farGeo.set(g,f);}
    /* Räder und Kacheln werfen keinen sichtbaren eigenen Schatten */
    if(o.isInstancedMesh)o.castShadow=false;
    list.push([o,g,f,o.castShadow]);
  });
  return t.lod=list;
}
function setLod(t,far){
  const list=lodParts(t);
  if(!!t.far===far)return;
  t.far=far;
  for(const [o,near,f,sh] of list){o.geometry=far?f:near;o.castShadow=far?false:sh;}
}
/* Vergrößerung zählt mit: im Visier bleibt ein herangezoomter Panzer voll aufgelöst */
function updateLod(){
  const mag=TAN0/Math.tan(camera.fov*D2R/2);
  for(const t of tanks){
    const d=Math.hypot(t.x-camera.position.x,t.z-camera.position.z)/mag;
    setLod(t,t!==player&&d>(t.far?LOD_AB-20:LOD_AB+20));
  }
}

/* ---------- Kamera und Welt ---------- */
function updateCameraL(dt){
  const p=player;
  V.sightK=ap(V.sightK,V.sight?1:0,dt*6);
  let fov=BASE_FOV,near=.5;
  camera.up.set(0,1,0);
  if(p.dead){
    V.orbit+=dt*.25;
    camera.position.set(p.x+Math.sin(V.orbit)*17,p.y+7,p.z+Math.cos(V.orbit)*17);
    camera.position.y=Math.max(camera.position.y,hT(camera.position.x,camera.position.z)+2);
    camera.lookAt(p.x,p.y+2,p.z);
  }else{
    aimDir(_look);
    if(V.sight){
      sightWorld(camera.position);
      fov=BASE_FOV*Math.pow(fovOf(V.zoom)/BASE_FOV,smooth(0,1,V.sightK));near=3.5;
    }else chaseEye(camera.position,_look);
    _a.copy(camera.position).add(_look);camera.lookAt(_a);
    if(V.shake>0){
      const k=V.shake*V.shake*(V.sight?.008/V.zoom:.02);
      camera.rotateX((Math.random()-.5)*k);camera.rotateY((Math.random()-.5)*k);
    }
    if(V.sight&&p.wp){camera.rotateX(p.wp);camera.rotateY(p.wy);}   // Bild wackelt mit dem Rohr
  }
  if(Math.abs(camera.fov-fov)>1e-3||camera.near!==near){camera.fov=fov;camera.near=near;camera.updateProjectionMatrix();}
}
function setShadow(on){
  const cam=world.sun.shadow.camera,s=on?36:90;
  cam.left=cam.bottom=-s;cam.right=cam.top=s;cam.updateProjectionMatrix();world.sun.shadow.normalBias=on?.04:0;
}
let worldDist=900;
function updateWorld(){
  const p=player;
  world.sky.position.copy(camera.position);
  if(V.sight&&!p.dead){aimDir(_a);_b.copy(camera.position).addScaledVector(_a,Math.min(V.range||worldDist,2000));}
  else _b.set(p.x-Math.sin(V.aimYaw)*12,p.y,p.z-Math.cos(V.aimYaw)*12);
  world.sun.position.copy(_b).addScaledVector(sunDir,500);world.sun.target.position.copy(_b);world.sun.target.updateMatrixWorld();
  particles.uniforms.uScale.value=renderer.domElement.height/(2*Math.tan(camera.fov*D2R/2));
  world.seaMat.uniforms.uT.value=simT;
}

/* ---------- Eingabe ---------- */
const In={jx:0,jy:0,joyId:-1,aimId:-1,fireId:-1,zoomId:-1,ox:0,oy:0,lx:0,ly:0,fx:0,fy:0,keys:{}};
function lookBy(dx,dy,k){
  const s=k*cfg.sens*(V.sight?camera.fov/BASE_FOV:1);
  V.aimYaw=wrap(V.aimYaw-dx*s);
  V.look=clamp(V.look-dy*s*(cfg.invert?-1:1),V.sight?-.3:-.35,V.sight?.4:.45);
  V.dryD=0;
}
function resetKnob(){el.knob.style.left=el.knob.style.top='35px';el.base.style.left=el.base.style.top=el.base.style.bottom='';}
function resetInput(){
  In.jx=In.jy=0;In.joyId=In.aimId=In.fireId=In.zoomId=-1;In.keys={};In.mouse=false;
  if(el.knob)resetKnob();
}
function bindInput(){
  const cap=(o,e)=>{try{o.setPointerCapture(e.pointerId);}catch(x){}};
  const on=(o,ev,f)=>o.addEventListener(ev,f);
  const end=(o,f)=>{for(const ev of ['pointerup','pointercancel','lostpointercapture'])on(o,ev,f);};
  function moveJoy(e){
    let dx=e.clientX-In.ox,dy=e.clientY-In.oy;const l=Math.hypot(dx,dy),M=52;if(l>M){dx*=M/l;dy*=M/l;}
    In.jx=dx/M;In.jy=dy/M;el.knob.style.left=(35+dx)+'px';el.knob.style.top=(35+dy)+'px';
  }
  on(el.joy,'pointerdown',e=>{
    e.preventDefault();if(In.joyId>=0)return;In.joyId=e.pointerId;cap(el.joy,e);audio.init();
    const r=el.joy.getBoundingClientRect();
    In.ox=clamp(e.clientX,r.left+70,r.right-60);In.oy=clamp(e.clientY,r.top+60,r.bottom-64);
    el.base.style.left=(In.ox-r.left-66)+'px';el.base.style.top=(In.oy-r.top-66)+'px';el.base.style.bottom='auto';
    moveJoy(e);
  });
  on(el.joy,'pointermove',e=>{if(e.pointerId===In.joyId)moveJoy(e);});
  end(el.joy,e=>{if(e.pointerId!==In.joyId)return;In.joyId=-1;In.jx=In.jy=0;resetKnob();});
  on(el.aim,'pointerdown',e=>{e.preventDefault();if(In.aimId>=0)return;In.aimId=e.pointerId;In.lx=e.clientX;In.ly=e.clientY;cap(el.aim,e);audio.init();});
  on(el.aim,'pointermove',e=>{if(e.pointerId!==In.aimId)return;lookBy(e.clientX-In.lx,e.clientY-In.ly,.0042);In.lx=e.clientX;In.ly=e.clientY;});
  end(el.aim,e=>{if(e.pointerId===In.aimId)In.aimId=-1;});
  on(el.fire,'pointerdown',e=>{e.preventDefault();e.stopPropagation();audio.init();if(In.fireId<0){In.fireId=e.pointerId;In.fx=e.clientX;In.fy=e.clientY;cap(el.fire,e);}playerFire();});
  on(el.fire,'pointermove',e=>{if(e.pointerId!==In.fireId)return;lookBy(e.clientX-In.fx,e.clientY-In.fy,.0042);In.fx=e.clientX;In.fy=e.clientY;});
  end(el.fire,e=>{if(e.pointerId===In.fireId)In.fireId=-1;});
  const tap=(o,f)=>on(o,'pointerdown',e=>{e.preventDefault();e.stopPropagation();audio.init();if(!game.paused)f();});
  tap(el.sight,()=>setSight(!V.sight));tap(el.range,laser);tap(el.rminus,()=>rangeStep(-1));tap(el.rplus,()=>rangeStep(1));tap(el.night,cycleNv);tap(el.menu,()=>pause());
  const zm=e=>{
    const r=el.zoom.getBoundingClientRect(),k=1-clamp((e.clientY-r.top)/r.height,0,1),[a,b]=player.def.zoom;
    setZoom(a*Math.pow(b/a,k));
  };
  on(el.zoom,'pointerdown',e=>{e.preventDefault();e.stopPropagation();In.zoomId=e.pointerId;cap(el.zoom,e);zm(e);});
  on(el.zoom,'pointermove',e=>{if(e.pointerId===In.zoomId)zm(e);});
  end(el.zoom,e=>{if(e.pointerId===In.zoomId)In.zoomId=-1;});
  /* Kein Browser-Zoom, keine Markierung, kein Kontextmenü */
  for(const o of [el.hud,el.pause]){on(o,'contextmenu',e=>e.preventDefault());on(o,'dblclick',e=>e.preventDefault());}
  el.hud.addEventListener('touchstart',e=>e.preventDefault(),{passive:false});
  el.hud.addEventListener('touchmove',e=>e.preventDefault(),{passive:false});
  el.pause.addEventListener('touchmove',e=>e.stopPropagation(),{passive:true});   // Pause darf rollen
  document.addEventListener('gesturestart',e=>{if(game.mode==='land')e.preventDefault();},{passive:false});
  /* Tastatur und Maus (nur im Land-Gefecht) */
  addEventListener('keydown',e=>{
    if(game.mode!=='land')return;
    const c=e.code;
    if(c==='KeyP'&&!e.ctrlKey&&!e.metaKey)return;          // Vollbild wie gehabt
    e.stopImmediatePropagation();
    if(['Space','ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Tab'].includes(c))e.preventDefault();
    audio.init();In.keys[c]=true;
    if(e.repeat)return;
    if(c==='Escape'){if(game.paused)resume();else pause();return;}
    if(game.paused)return;
    if(c==='ShiftLeft'||c==='ShiftRight')setSight(!V.sight);
    else if(c==='KeyE'){if(manualRange(player.def))rangeStep(1);else laser();}
    else if(c==='KeyQ')rangeStep(-1);
    else if(c==='KeyM')toggleSound();
    else if(c==='KeyN')cycleNv();
    else if(c==='KeyF'||c==='Enter')playerFire();
  },true);
  addEventListener('keyup',e=>{In.keys[e.code]=false;});
  addEventListener('blur',resetInput);
  document.addEventListener('visibilitychange',()=>{if(document.hidden&&game.mode==='land'){resetInput();pause();}});
  renderer.domElement.addEventListener('mousedown',e=>{
    if(game.mode!=='land'||game.paused||isTouch)return;
    audio.init();
    if(e.button===2){setSight(!V.sight);return;}
    if(e.button!==0)return;
    In.mouse=true;
    if(!document.pointerLockElement)lock();
    playerFire();
  });
  addEventListener('mouseup',e=>{if(e.button===0)In.mouse=false;});
  addEventListener('mousemove',e=>{
    if(game.mode!=='land'||game.paused||isTouch||!document.pointerLockElement)return;
    lookBy(e.movementX||0,e.movementY||0,.0022);
  });
  addEventListener('wheel',e=>{
    if(game.mode!=='land'||game.paused)return;
    if(e.ctrlKey){e.preventDefault();rangeStep(e.deltaY<0?1:-1);}
    else if(V.sight)setZoom(V.zoom*(e.deltaY<0?1.12:1/1.12));
  },{passive:false});
  document.addEventListener('pointerlockchange',()=>{if(game.mode==='land'&&!document.pointerLockElement&&!game.paused&&!isTouch)pause();});
  addEventListener('resize',()=>{if(game.mode==='land'){applyPR();resetInput();setZoomKnob();if(xray.t>0)xray.rect=el.hit.getBoundingClientRect();}});
  /* Pause */
  $l('lResume').onclick=()=>{resume();lock();};
  $l('lHangar').onclick=()=>toLandHangar();
  $l('lSound').onchange=e=>{if(e.target.checked!==settings.sound)toggleSound();};
  $l('lSens').oninput=e=>{cfg.sens=parseFloat(e.target.value)||1;save();};
  $l('lInvert').onchange=e=>{cfg.invert=e.target.checked;save();};
  $l('lShowPen').onchange=e=>{cfg.showPen=e.target.checked;save();V.penCol=null;};
  $l('lDiff').onchange=e=>{settings.diff=e.target.value==='veteran'?'veteran':'rekrut';saveSettings();};
  $l('lQual').onchange=e=>{settings.quality=QUAL[e.target.value]?e.target.value:'mid';saveSettings();applyQuality();PR=0;applyPR();env.gx=1e9;};
}
function lock(){
  if(isTouch||game.mode!=='land')return;
  try{if(!document.pointerLockElement){const r=renderer.domElement.requestPointerLock();if(r&&r.catch)r.catch(()=>{});}}catch(e){}
}
function pause(){
  if(game.mode!=='land'||game.paused)return;
  game.paused=true;resetInput();
  $l('lSound').checked=settings.sound;$l('lSens').value=cfg.sens;$l('lInvert').checked=cfg.invert;$l('lShowPen').checked=cfg.showPen;$l('lDiff').value=settings.diff;$l('lQual').value=settings.quality;
  el.pause.classList.remove('hide');
  try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}
  audio.update(0,0,false);
}
function resume(){game.paused=false;el.pause.classList.add('hide');}

/* ---------- Bildschärfe nach Leistung ---------- */
let PR=0,perfT=0,perfN=0;
const maxPR=()=>Math.min(window.devicePixelRatio||1,{low:1,mid:1.35,high:2}[settings.quality]);
function applyPR(){if(!PR||PR>maxPR())PR=maxPR();renderer.setPixelRatio(PR);renderer.setSize(W,H);}
function adapt(dt){
  perfT+=dt;perfN++;if(perfT<2.5)return;
  const f=perfN/perfT;perfT=perfN=0;
  if(f<30&&PR>.75){PR=Math.max(.7,PR-.15);applyPR();}
  else if(f>55&&PR<maxPR()){PR=Math.min(maxPR(),PR+.1);applyPR();}
}

/* ---------- Nachladen: Stillstand auf den Platten eines Flugplatzes ---------- */
const REARM_S=6;
function rearm(p,dt){
  if(p.ammo>=p.def.rounds||Math.abs(p.v)>.5||slabH(p.x,p.z)<.05){p.rearmT=0;return;}
  p.rearmT=(p.rearmT||0)+dt;
  if(p.rearmT>=REARM_S){p.ammo=p.def.rounds;p.rearmT=0;msg('Aufmunitioniert',false,2.5);reloadClack();}
  else if(p.rearmT>1)msg('Nachladen in '+Math.ceil(REARM_S-p.rearmT)+' …',false,.25);
}

/* ---------- Simulation ---------- */
const dz=v=>Math.abs(v)<.14?0:Math.sign(v)*Math.min(1,(Math.abs(v)-.14)/.72);
function playerControls(){
  const k=In.keys;
  let thr=-dz(In.jy),steer=dz(In.jx);
  if(k.KeyW||k.ArrowUp)thr=1;if(k.KeyS||k.ArrowDown)thr=-1;
  if(k.KeyA||k.ArrowLeft)steer=-1;if(k.KeyD||k.ArrowRight)steer=1;
  player.thr=thr;player.steer=steer;player.brake=!!k.Space;
}
function sim(dt){
  simT+=dt;
  const p=player;
  if(!p.dead)playerControls();else p.thr=p.steer=0;
  for(const t of tanks){
    drive(t,dt);
    if(t.reload>0)t.reload=Math.max(0,t.reload-dt/((t.ab&&t.ab.lade)||1));
    t.recoil*=Math.exp(-dt*5);t.model.barrel.position.z=t.barrelZ+t.recoil;
    if(t.dead){t.model.group.updateMatrixWorld(true);wreck(t,dt);continue;}
    const ev=tickDamage(t.dmg,dt,Math.abs(t.v)<.6&&Math.abs(t.om)<.05);
    if(t===p)for(const e of ev)msg(evText(e),false,2);
    if(t.dmg.brand>0&&Math.random()<dt*14)particles.emit(t.x+rnd(-.5,.5),t.y+2,t.z+rnd(-.5,.5),rnd(-.5,.5),rnd(1,3),rnd(-.5,.5),rnd(.5,1.2),1,2.5,C_FIRE0,C_FIRE1,0,.5);
    if(t.dmg.tot){destroy(t,t.ai&&t.ai.attacker);continue;}
    if(t!==p){if(t.ai)runAI(t,dt);else t.model.group.updateMatrixWorld(true);}
  }
  if(!p.dead){updateAim(dt);if(!mode)rearm(p,dt);}
  if(mode)mode.update(dt,ctx);
  stepProjectiles(dt);
  updateTrees(dt);
  particles.update(dt);
  /* Sichtbarkeit für das Radar */
  V.spotT-=dt;
  if(V.spotT<=0){
    V.spotT=.5;
    for(const t of tanks){
      if(t.team===p.team||t.dead)continue;
      if(los(p.x,hullTop(p),p.z,t.x,t.y+2,t.z))t.spot=simT;
    }
    aimDir(_a);
    worldDist=worldRay(_b.copy(p.pos).setY(p.y+2.6),_a,16,2000);
  }
  V.penT-=dt;if(V.penT<=0){V.penT=.13;V.penCol=p.dead?null:penColor();}
  if(V.shake>0)V.shake=Math.max(0,V.shake-dt*2.2);
  if(V.flash>0)V.flash=Math.max(0,V.flash-dt*1.4);
  if(V.laserT>0)V.laserT-=dt;
  if(xray.t>0){xray.t-=dt;if(xray.t<=0)el.hit.classList.add('hide');}
  if(V.msgT>0){V.msgT-=dt;}
  el.msg.classList.toggle('hide',V.msgT<=0);
  /* Sieg und Neustart */
  if(p.dead){
    V.deadT-=dt;
    if(V.msgT<=0)msg('Neustart in '+Math.ceil(Math.max(0,V.deadT))+' s',false,.3);
    if(V.deadT<=0){setupBattle(p.type);el.hit.classList.add('hide');setSightUi();msg('Neues Gefecht',false,2);}
  }else if(!mode&&!tanks.some(t=>t.team==='foe'&&!t.dead)){
    if(!(V.winT>0)){V.winT=7;msg('Gefecht gewonnen',false,5,true);audio.tone(520,780,.4,'triangle',.25);}
    V.winT-=dt;if(V.winT<=0)nextWave();
  }
}

/* ---------- Ein Bild ---------- */
let hudT=0,frameN=0;
const portrait=()=>isTouch&&window.matchMedia&&matchMedia('(orientation:portrait)').matches;
function step(sec){for(let t=0;t<sec-1e-9&&player;t+=1/60)sim(1/60);}
function render(dt){
  const p=player;
  updateCameraL(dt);updateWorld();
  updateEnv(V.sight?p.x:camera.position.x,V.sight?p.z:camera.position.z);
  if(++frameN%30===0)sortClouds(camera.position);
  const vis=p.model.group.visible;
  if(V.sight&&!p.dead)p.model.group.visible=false;
  if(mode&&mode.render)mode.render(dt,ctx);
  updateLod();
  if(nv&&V.sight&&!p.dead)renderNv();else renderer.render(world.scene,camera);
  p.model.group.visible=vis;
  renderXray();
  drawOverlayL();
  if(mode&&mode.drawHud&&!p.dead)mode.drawHud(octx,W,H,ctx);
  el.flash.style.opacity=String(V.flash*.85);
}
function landFrame(dt){
  if(!player||portrait())return;
  if(!game.paused){
    if(!V.manual){if(dt>1/45){sim(dt/2);sim(dt/2);}else sim(dt);}
    adapt(dt);
    engineSound();
  }
  render(dt);
  hudT+=dt;if(hudT>.1){hudT=0;updateHudL();}
}
function engineSound(){
  const p=player,v=Math.abs(p.v),thr=Math.min(1,Math.abs(p.thr)*.7+v/20+Math.abs(p.steer)*.3);
  audio.update(thr,v,!p.dead,null);
  if(!audio.ctx||p.dead)return;
  const t=audio.ctx.currentTime,turb=p.type==='abrams',f=turb?62+55*thr:27+34*thr+(v%5)*2;
  audio.o1.frequency.setTargetAtTime(f,t,.08);audio.o2.frequency.setTargetAtTime(f*(turb?7.03:.502),t,.08);
  audio.f.frequency.setTargetAtTime(turb?700+900*thr:170+420*thr,t,.1);
  audio.wf.frequency.setTargetAtTime(turb?2600+thr*1400:110+v*16,t,.1);
  audio.wg.gain.setTargetAtTime(turb?.025+.03*thr:v*.008+Math.abs(p.om)*.05,t,.1);
}

/* ---------- Start und Ende ---------- */
let ready=false;
function prepare(){
  ensureWorld();
  if(!ready){initTerrain();initObstacles();initTrees();buildEnv();ready=true;}
}
function start(type){
  if(!TANKS[type])type=cfg.type;
  try{audio.init();}catch(e){}
  if(game.mode==='land')cleanup();
  endRescue();prepare();
  /* Flugzeug-Reste wegräumen */
  if(game.player)world.scene.remove(game.player.group);
  game.player=null;game.bots.forEach(b=>world.scene.remove(b.ac.group));game.bots=[];game.respawns=[];
  clearDebris();particles.clear();bulletsP.clear();bulletsE.clear();bulletsF.clear();resetAirfield();resetConvoy();resetBombers();resetRadar();stopSpeech();
  if(game.bombs)game.bombs.length=0;if(bombMesh)bombMesh.count=0;
  if(airfield.parked)airfield.parked.visible=false;
  cfg.type=type;cfg.tab=true;save();
  world.scene.add(env.group);setShadow(true);
  game.mode='land';game.paused=false;game.pauseMenu=false;
  document.body.classList.add('landing');document.body.classList.remove('rescued','armor');
  showUI('land');
  el.hud.classList.remove('hide');el.hud.classList.toggle('touch',isTouch);el.pause.classList.add('hide');el.hit.classList.add('hide');
  resetInput();PR=0;applyPR();
  setupBattle(type);setSightUi();
  V.penT=0;updateHudL();
  el.hud.classList.toggle('manual',manualRange(player.def));
  setNight(cfg.night);nvUi();
  if(cfg.night)for(const m of player.model.mats)if(m.emissive)m.emissive.setHex(0x070b12);   // eigener Panzer bleibt bei Nacht erkennbar
  /* Bedienhinweis nur beim allerersten Gefecht, danach nie wieder */
  if(!cfg.hint){cfg.hint=true;save();msg(rangeHint(player.def),false,3);}
}
function cleanup(){
  stopMode();resetInput();clearTanks();player=null;
  setNight(false);disposeNv();nv=0;
  world.scene.remove(env.group);
  restoreTrees();setShadow(false);
  particles.clear();
  if(airfield.parked)airfield.parked.visible=true;
  el.hud.classList.add('hide');el.pause.classList.add('hide');el.msg.classList.add('hide');el.hit.classList.add('hide');xray.t=0;V.msgT=0;
  document.body.classList.remove('landing');
  camera.fov=70;camera.near=.3;camera.up.set(0,1,0);camera.updateProjectionMatrix();
  octx.clearRect(0,0,W,H);
  audio.update(0,0,false);
  game.mode='hangar';game.paused=false;
  resize();
}

/* ============================================================
   HANGAR-REITER
   ============================================================ */
const shown={};let hm=null,goHtml='',overlay=null,_toHangar=null;
const inTab=()=>document.body.classList.contains('landtab');
function toLandHangar(){
  cleanup();
  try{if(document.pointerLockElement)document.exitPointerLock();}catch(e){}
  _toHangar();enterTab();
}
function showTank(type){
  const camo=camoOf(type),key=type+'|'+camo;
  if(hm)hangar.turn.remove(hm.group);
  armorView(false);
  if(!shown[type]||shown[type].key!==key){
    if(shown[type])shown[type].m.group.traverse(c=>{if(c.geometry)c.geometry.dispose();const m=c.material;if(m)(Array.isArray(m)?m:[m]).forEach(x=>x.dispose());});
    const m=newModel(type,camo);m.turret.rotation.y=-.22;m.gun.rotation.x=.04;shown[type]={key,m};
  }
  hm=shown[type].m;hangar.turn.add(hm.group);hm.group.position.set(0,0,0);
}
function setTank(type){
  cfg.type=type;save();
  showTank(type);
  hangar.contact.scale.set(.55,1.45,1);
  const d=TANKS[type];
  $('maker').textContent=d.maker;$('airName').textContent=d.name;$('planeInfo').textContent=d.summary;
  for(const b of document.querySelectorAll('[data-tank]')){b.classList.toggle('on',b.dataset.tank===type);b.setAttribute('aria-pressed',String(b.dataset.tank===type));}
  if(typeof TARN!=='undefined'){
    const l=camoList(type);
    if(l)TARN.showPicker(l,camoOf(type),id=>{TARN.set(type,id);if(inTab()&&cfg.type===type)showTank(type);});
    else TARN.hidePicker();
  }
}
function enterTab(){
  if(!hangar.contact||game.mode!=='hangar')return;
  if(hangar.plane){hangar.turn.remove(hangar.plane.group);hangar.plane=null;}
  cfg.tab=true;save();
  document.body.classList.add('landtab');
  for(const id of ['classicMode','jetMode']){$(id).classList.remove('on');$(id).setAttribute('aria-pressed','false');}
  $('landMode').classList.add('on');$('landMode').setAttribute('aria-pressed','true');
  if(!goHtml)goHtml=$('goBtn').innerHTML;
  $('goBtn').innerHTML='Losfahren &nbsp; ›';
  $('hint').textContent='W/S fahren    ·    A/D lenken    ·    Umschalt Visier    ·    E Entfernung    ·    Maus zielt und schießt';
  setTank(cfg.type);
}
function leaveTab(){
  if(!inTab())return;
  armorView(false);
  if(hm){hangar.turn.remove(hm.group);hm=null;}
  if(typeof TARN!=='undefined')TARN.hidePicker();
  document.body.classList.remove('landtab');
  $('landMode').classList.remove('on');$('landMode').setAttribute('aria-pressed','false');
  $('goBtn').innerHTML=goHtml;
  cfg.tab=false;save();
}
/* Panzerungs-Ansicht: Platten nach Stärke eingefärbt */
const LEG=[[60,0xd8443a,'unter 60 mm'],[150,0xe89a2e,'60–150 mm'],[350,0xe6d634,'150–350 mm'],[600,0x6cc84a,'350–600 mm'],[1e9,0x2f9d8f,'über 600 mm']];
const legCol=p=>p.kind==='era'?0x8a6cf0:p.kind==='nera'?0x3fb4e8:LEG.find(l=>p.ke<l[0])[1];
function armorView(on){
  if(overlay){
    for(const o of overlay.meshes){if(o.parent)o.parent.remove(o);o.geometry.dispose();o.material.dispose();}
    for(const [m,a,b,c] of overlay.mats){m.transparent=a;m.opacity=b;m.depthWrite=c;m.needsUpdate=true;}
    overlay=null;
  }
  const info=$l('armorInfo');info.textContent='';
  document.body.classList.toggle('armor',!!on&&!!hm);
  const btn=$l('armorBtn');if(btn)btn.classList.toggle('on',!!on&&!!hm);
  if(!on||!hm)return;
  overlay={meshes:[],mats:[]};
  hm.group.traverse(o=>{
    if(!o.material)return;
    for(const m of Array.isArray(o.material)?o.material:[o.material]){
      if(overlay.mats.some(x=>x[0]===m))continue;
      overlay.mats.push([m,m.transparent,m.opacity,m.depthWrite]);m.transparent=true;m.opacity=.13;m.depthWrite=false;m.needsUpdate=true;
    }
  });
  const S=makeArmorState(cfg.type);
  for(const P of S.plates){
    const q=P.p.q,o=P.p.kind==='basis'?.004:.012,pos=[];
    for(const i of [0,1,2,0,2,3])pos.push(q[i][0]+P.n[0]*o,q[i][1]+P.n[1]*o,q[i][2]+P.n[2]*o);
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:legCol(P.p),transparent:true,opacity:.78,toneMapped:false,fog:false}));
    m.userData.P=P;hm[P.p.frame].add(m);overlay.meshes.push(m);
    const e=new THREE.LineSegments(new THREE.EdgesGeometry(g,20),new THREE.LineBasicMaterial({color:0x061018,transparent:true,opacity:.7}));
    hm[P.p.frame].add(e);overlay.meshes.push(e);
  }
}
const rayc=new THREE.Raycaster(),ndc=new THREE.Vector2();
function tapPlate(x,y){
  if(!overlay)return null;
  ndc.set(x/W*2-1,1-y/H*2);hangar.cam.updateMatrixWorld();rayc.setFromCamera(ndc,hangar.cam);
  const hit=rayc.intersectObjects(overlay.meshes.filter(m=>m.isMesh),false)[0],info=$l('armorInfo');
  for(const m of overlay.meshes)if(m.isMesh)m.material.opacity=.78;
  if(!hit){info.textContent='';return null;}
  const P=hit.object.userData.P,p=P.p;hit.object.material.opacity=1;
  const n=_a.fromArray(P.n).transformDirection(hit.object.matrixWorld),cos=Math.abs(n.dot(rayc.ray.direction)),th=Math.acos(clamp(cos,0,1))/D2R;
  info.innerHTML='<b>'+p.name+'</b>'+(p.kind==='era'?'Reaktivpanzerung · nimmt '+Math.round(p.cut*100)+' % vom Durchschlag · wirkt nur einmal':
    p.ke+' mm'+(p.kind==='nera'?' · Verbundmodul':'')+' · aus diesem Winkel ('+Math.round(th)+'°): '+(th>ABPRALL?'Abpraller':Math.round(p.ke/Math.max(.05,cos))+' mm'));
  return info.textContent;
}

/* ---------- Verdrahten (einmal, am Anfang von boot) ---------- */
let done=false;
function init(){
  if(done)return;done=true;
  initEl();
  const tools=$('tools'),b=document.createElement('button');b.id='armorBtn';b.className='btn sm';b.textContent='Panzerung';
  tools.insertBefore(b,$('previewDamage'));
  b.onclick=()=>armorView(!overlay);
  $l('armorLegend').innerHTML=LEG.map(l=>'<div><i style="background:#'+l[1].toString(16).padStart(6,'0')+'"></i>'+l[2]+'</div>').join('')+
    '<div><i style="background:#8a6cf0"></i>Reaktivpanzerung</div><div><i style="background:#3fb4e8"></i>Verbundmodul</div>';
  bindInput();
  $('landMode').onclick=()=>enterTab();
  const day=document.createElement('div');day.id='landDay';
  day.innerHTML='<button class="btn sm" data-night="0">Tag</button><button class="btn sm" data-night="1">Nacht</button>';
  $('menuR').insertBefore(day,$('goBtn'));
  const dayUi=()=>{for(const x of day.children){const on=(x.dataset.night==='1')===!!cfg.night;x.classList.toggle('on',on);x.setAttribute('aria-pressed',String(on));}};
  for(const x of day.children)x.onclick=()=>{cfg.night=x.dataset.night==='1';save();dayUi();};
  dayUi();
  for(const t of document.querySelectorAll('[data-tank]'))t.onclick=()=>setTank(t.dataset.tank);
  /* Panzer- und Tarnleiste dürfen seitlich rollen (das Original sperrt sonst jedes Wischen) */
  $('menuL').addEventListener('touchmove',e=>{if(e.target.closest&&e.target.closest('#tankRow,#tarnPick'))e.stopPropagation();},{passive:true});
  let down=null;
  renderer.domElement.addEventListener('pointerdown',e=>{down={x:e.clientX,y:e.clientY};});
  renderer.domElement.addEventListener('pointerup',e=>{if(game.mode==='hangar'&&overlay&&down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)<8)tapPlate(e.clientX,e.clientY);});
  const go=$('goBtn').onclick;
  $('goBtn').onclick=function(e){
    if(!inTab())return go.call(this,e);
    start(cfg.type);
    if(isTouch){try{const r=document.documentElement.requestFullscreen&&document.documentElement.requestFullscreen();if(r&&r.catch)r.catch(()=>{});}catch(x){}}
    else lock();
  };
  /* Flugzeug-Funktionen ergänzen: Reiter verlassen bzw. Gefecht aufräumen */
  const setPlane=hangarSetPlane,hUpd=hangarUpdate,sg=startGame,th=toHangar,loop=frame;
  _toHangar=th;
  const wasTab=cfg.tab;
  hangarSetPlane=function(t){if(game.mode==='land')cleanup();leaveTab();return setPlane(t);};
  startGame=function(t,m){if(game.mode==='land')cleanup();return sg(t,m);};
  toHangar=function(t){if(game.mode==='land')cleanup();return th(t);};
  hangarUpdate=function(dt){
    if(!inTab())return hUpd(dt);
    hangar.turn.rotation.y=hangar.ang;
    const asp=innerWidth/innerHeight,dist=Math.max(14.8,23/asp)/hangar.zoom,tilt=clamp(hangar.tilt,.04,1.35);
    hangar.cam.position.set(0,1.5+dist*Math.sin(tilt),dist*Math.cos(tilt));hangar.cam.lookAt(0,1.5,0);
    hangar.cam.setViewOffset(innerWidth,innerHeight,0,innerHeight*(asp<.86?.12:.025),innerWidth,innerHeight);
  };
  /* Hauptschleife: im Land-Modus eigene Bilder (requestAnimationFrame nimmt den neuen Namen) */
  let last=0;
  frame=function(){
    if(game.mode!=='land'){last=0;return loop();}
    requestAnimationFrame(frame);
    const t=performance.now(),dt=last?clamp((t-last)/1000,.001,.05):.016;last=t;
    landFrame(dt);
  };
  /* zuletzt offenen Reiter wieder zeigen (nach boot) */
  if(wasTab)setTimeout(enterTab,0);
}
const ctx={
  THREE,V3,world,camera,renderer,particles,audio,octx,game,settings,isTouch,W:()=>W,H:()=>H,
  player:()=>player,tanks:()=>tanks,time:()=>simT,view:V,
  buildVehicle(type,team,x,z,yaw,camo){const t=makeTank(type,team,x,z,yaw,camo||(team==='own'?camoOf(type):randomCamo(type)));tanks.push(t);return t;},
  removeVehicle(t){const i=tanks.indexOf(t);if(i>=0){tanks.splice(i,1);disposeTank(t);}},
  buildModel:newModel,height:hT,blocked,findFree,los,worldRay,drive,aimTurret,muzzleWorld,aimDir,eyeOf,testTank,
  impact:impactTank,destroy,damage(t,list){return applyHits(t.dmg,list,R);},
  explode(p,big){
    for(let i=0;i<(big?18:8);i++)particles.emit(p.x+rnd(-1,1),p.y,p.z+rnd(-1,1),rnd(-5,5),rnd(1,8),rnd(-5,5),rnd(.4,1),1.5,rnd(3,7),C_FIRE0,C_FIRE1,0,1.2);
    particles.emit(p.x,p.y,p.z,0,0,0,.18,big?8:3,big?16:6,C_FLASH0,C_FLASH1,0,0);audio.boom(p);
  },
  dirtBurst,
  input:{fireHeld:()=>In.fireId>=0||!!In.mouse||!!(In.keys.KeyF||In.keys.Enter),get keys(){return In.keys;},joy:()=>({x:In.jx,y:In.jy})},
  hud:{get root(){return el.hud;},msg,get ammo(){return el.ammo;},get count(){return el.count;},get fire(){return el.fire;},project,ring,
    addButton(id,text,onTap){const b=document.createElement('button');b.id=id;b.textContent=text;el.hud.appendChild(b);
      b.addEventListener('pointerdown',e=>{e.preventDefault();e.stopPropagation();if(!game.paused)onTap();});return b;}},
  shake(k){V.shake=Math.max(V.shake,k);},flash(k){V.flash=Math.max(V.flash,k);},
  hangar:()=>toLandHangar(),registerMode
};
const api={start,init,enterTab,leaveTab,toLandHangar,registerMode,ctx};

/* ---------- Testzugänge ---------- */
const foes=()=>tanks.filter(t=>t.team==='foe');
window.__land={
  start(type){start(type);return true;},
  setTank(type){enterTab();setTank(type);},
  tab(){enterTab();},
  hangar(){if(game.mode==='land')toLandHangar();},
  state(){
    const p=player;
    return{mode:game.mode,tab:inTab(),type:p?p.type:cfg.type,camo:p?p.camo:camoOf(cfg.type),paused:game.paused,
      speed:p?p.v*3.6:0,x:p?p.x:0,z:p?p.z:0,y:p?p.y:0,yaw:p?p.yaw:0,aimYaw:V.aimYaw,look:V.look,turretYaw:p?p.turretYaw:0,gunPitch:p?p.gunPitch:0,
      sight:V.sight,zoom:V.zoom,fov:camera.fov,range:V.range,wob:p?p.wp||0:0,nv,night:!!nightSaved,reload:p?p.reload:0,ammo:p?p.ammo:0,shots:V.shots,dead:p?p.dead:false,deadT:V.deadT,wave:V.wave,kills:V.kills,win:V.winT>0,
      enemies:foes().filter(t=>!t.dead).length,penColor:V.penCol,pr:PR,
      xray:xray.t>0?{text:xray.text,result:xray.result,zustand:xray.zustand,plate:xray.plate}:null,
      msg:el.msg?el.msg.textContent:'',time:simT};
  },
  enemies(){return foes().map(t=>({type:t.type,camo:t.camo,dead:t.dead,x:t.x,y:t.y,z:t.z,dist:Math.hypot(t.x-player.x,t.z-player.z),spotted:simT-t.spot<6,
    visible:los(player.x,hullTop(player),player.z,t.x,t.y+2,t.z),crew:crewAlive(t.dmg),
    era:t.armor.plates.reduce((n,P)=>n+(P.p.kind==='era'?P.tiles.reduce((s,v)=>s+(v>0?0:1),0):0),0)}));},
  tanks(){return tanks.map(t=>({type:t.type,camo:t.camo,team:t.team,dead:t.dead,x:t.x,y:t.y,z:t.z,v:t.v,yaw:t.yaw,ammo:t.ammo,hp:Object.values(t.dmg.mods).reduce((s,m)=>s+m.hp/m.max,0)}));},
  /* Blick auf einen Gegner richten; h = Höhe über dessen Boden, side = seitlich (m) */
  aimAt(i,h,side){
    const t=foes()[i];if(!t)return false;
    player.model.group.updateMatrixWorld(true);
    const y=t.y+(h===undefined?t.def.turretPos[1]+.4:h),sx=Math.cos(V.aimYaw)*(side||0),sz=-Math.sin(V.aimYaw)*(side||0);
    for(let k=0;k<4;k++){
      aimDir(_a);eyeOf(_b,_a);
      _c.set(t.x+sx,y,t.z+sz).sub(_b).normalize();V.aimYaw=Math.atan2(-_c.x,-_c.z);V.look=Math.asin(clamp(_c.y,-1,1));
    }
    V.dryD=0;V.penT=0;return true;
  },
  look(yaw,p){V.aimYaw=yaw;V.look=p;V.dryD=0;},
  fire(){return playerFire();},
  setSight(b){setSight(b);},setZoom(z){setZoom(z);},laser(){laser();return V.range;},
  setRange(d){V.range=d;},rangeStep(n){rangeStep(n);return V.range;},lodInfo(){return tanks.map(t=>({type:t.type,far:!!t.far}));},cycleNv(){cycleNv();return nv;},setNightCfg(b){cfg.night=!!b;},setAmmo(n){player.ammo=n;},
  teleport(x,z,yaw){const p=player;p.x=x;p.z=z;if(yaw!==undefined){p.yaw=yaw;V.aimYaw=yaw;}p.v=0;place(p,1);env.px=env.gx=1e9;},
  /* Gegner i in Blickrichtung aufstellen (face: Drehung; 0 = Front zum Spieler) */
  place(i,dist,face){const t=foes()[i];t.x=player.x-Math.sin(V.aimYaw)*dist;t.z=player.z-Math.cos(V.aimYaw)*dist;t.yaw=wrap(V.aimYaw+PI+(face||0));t.v=0;t.turretYaw=0;t.model.turret.rotation.y=0;place(t,1);t.model.group.updateMatrixWorld(true);},
  freeze(on){for(const t of tanks)if(t!==player){t.ai=on?null:newAI();t.thr=t.steer=0;}},
  step(s){step(s);},
  render(){render(0);updateHudL();},
  manual(on){V.manual=!!on;},
  invulnerable(on){V.god=!!on;},
  seed(n){R=mulberry(n);},
  /* Schuss genau auf die Mitte einer Platte, entlang ihrer Normalen (gedreht um angle Grad) */
  forceHit(plate,i,angle){
    const t=i===-1?player:foes()[i||0];t.model.group.updateMatrixWorld(true);
    const P=t.armor.plates[t.armor.byId[plate]];if(!P)return null;
    const c=V3(0,0,0);for(const q of P.p.q)c.add(V3(q[0],q[1],q[2]).multiplyScalar(.25));
    const m=t.model[P.p.frame].matrixWorld,n=V3(P.n[0],P.n[1],P.n[2]);
    c.applyMatrix4(m);n.transformDirection(m);if(angle)n.applyAxisAngle(UP,angle*D2R);
    const o=c.clone().addScaledVector(n,3),d=n.clone().negate(),by=t===player?foes()[0]:player;
    const res=impactTank(t,{owner:by,round:by.def.round},o,d,500);
    return res?{result:res.result,steps:res.steps.map(s=>({plate:s.plate,zustand:s.zustand,los:s.los,theta:s.theta})),modules:res.modules.map(x=>x.id)}:null;
  },
  kill(i){const t=i===-1?player:foes()[i];t.dmg.tot=true;t.dmg.ursache='Test';},
  plates(i){const t=i===-1?player:foes()[i];return t.armor.plates.map(P=>({id:P.p.id,kind:P.p.kind,ke:P.p.ke,frame:P.p.frame}));},
  armorView(on){armorView(on);},tapPlate(x,y){return tapPlate(x,y);},
  site(){return site;},
  height(x,z){return hT(x,z);},
  info(){return{calls:renderer.info.render.calls,tris:renderer.info.render.triangles,boxes:boxes?boxes.length:0,geo:renderer.info.memory.geometries};}
};
return api;
})();
