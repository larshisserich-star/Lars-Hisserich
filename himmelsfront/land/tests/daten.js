/* Prüft panzerdaten.js: node tests/daten.js */
const {TANKS,ARMOR,CAMOS}=require('../panzerdaten.js');
const sub=(a,b)=>a.map((v,i)=>v-b[i]),add=(a,b)=>a.map((v,i)=>v+b[i]),mul=(a,s)=>a.map(v=>v*s),
  dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],
  cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],len=a=>Math.hypot(...a),nrm=a=>mul(a,1/len(a));
let fail=0;const bad=(m)=>{fail++;if(fail<60)console.log('FEHLER',m);};
const normal=q=>nrm(cross(sub(q[2],q[0]),sub(q[3],q[1])));
/* Strahl gegen konvexes Viereck: Abstand oder null */
function hit(o,d,q){
  const n=normal(q),den=dot(n,d);if(Math.abs(den)<1e-9)return null;
  const t=dot(n,sub(q[0],o))/den;if(t<1e-6)return null;
  const p=add(o,mul(d,t));
  for(let i=0;i<4;i++){const a=q[i],b=q[(i+1)%4];if(len(sub(b,a))<1e-6)continue;if(dot(cross(sub(b,a),sub(p,a)),n)<-1e-6)return null;}
  return{t,cos:Math.abs(den)};
}
const TYPES=['leo2a6','leo2a8','merkava4','t14','t90m','abrams','tiger1','tiger2','m84as1','gepard','tunguska'];
const crewMin=A=>A.modules.filter(m=>m.typ==='crew').length;
let seed=7;const rnd=()=>(seed=(seed*16807)%2147483647)/2147483647;
for(const type of TYPES){
  const T=TANKS[type],A=ARMOR[type];
  if(!T||!A){bad(type+' fehlt');continue;}
  for(const k of ['maker','name','summary','side','mass','power','vmax','vrev','turretRate','gunRate','elevMin','elevMax','reload','auto','rounds','round','zoom','reticle','turretPos','gunPos','muzzle','sightPos','dims','epoche','stab','laser'])
    if(T[k]===undefined)bad(type+' TANKS.'+k);
  for(const k of ['typ','name','v0','pen0','loss'])if(T.round[k]===undefined)bad(type+' round.'+k);
  for(const k of ['len','width','height','gauge','trackLen'])if(!(T.dims[k]>0))bad(type+' dims.'+k);
  const ww2=type.startsWith('tiger');
  if(T.epoche!==(ww2?'ww2':'modern')||T.stab===ww2||T.laser===ww2||T.round.typ!==(ww2?'apcbc':'apfsds')||(T.reticle==='tzf')!==ww2)bad(type+' Epoche/Stab/Laser/Visier');
  if(crewMin(A)!==(ww2?5:type.match(/t14|t90m|m84|gepard/)?3:4))bad(type+' Besatzung');
  if((T.klasse==='flak')!==!!type.match(/gepard|tunguska/))bad(type+' klasse');
  if(T.klasse==='flak'){
    for(const k of ['kal','rate','v0','reach','ammo','burst'])if(!(T.flak[k]>0))bad(type+' flak.'+k);
    const sam=T.flak.sam;if(!sam||sam.n!==(type==='gepard'?4:8)||sam.typ!==(type==='gepard'?'ir':'funk')||!(sam.reach>0&&sam.speed>0)||T.elevMax!==85||!T.muzzles||T.muzzles.length<2||T.flak.ammo!==T.rounds)bad(type+' Flak-Felder');
  }
  const C=CAMOS[type];
  if(!C||C.length<4||C.length>6||new Set(C.map(c=>c.id)).size!==C.length||C.some(c=>!c.name||!c.pat||c.colors.length<2))bad(type+' Tarnungen');
  const ids=new Set();
  const centre={hull:[0,(T.geo.ys+T.geo.ry)/2,0],turret:[0,T.geo.h/2,.2],gun:[0,0,0]};
  for(const p of A.plates){
    if(ids.has(p.id))bad(type+' doppelte id '+p.id);ids.add(p.id);
    if(!p.name||!['hull','turret','gun'].includes(p.frame)||!['basis','era','nera'].includes(p.kind)||!(p.ke>=0)||p.q.length!==4)bad(type+' Feld '+p.id);
    if(p.kind!=='basis'&&!(p.tile&&p.tile[0]>0&&p.tile[1]>0))bad(type+' tile '+p.id);
    if(p.kind==='era'&&!(p.cut>0&&p.cut<1&&p.ke===0))bad(type+' cut '+p.id);
    const q=p.q,n=normal(q);
    for(const v of q)if(Math.abs(dot(sub(v,q[0]),n))>.01)bad(type+' nicht eben '+p.id);
    for(let i=0;i<4;i++){
      const a=sub(q[(i+1)%4],q[i]),b=sub(q[(i+2)%4],q[(i+1)%4]);
      if(dot(cross(a,b),n)<-1e-4)bad(type+' nicht konvex '+p.id);
    }
    const mid=mul(q.reduce(add),.25);
    /* Blendenschacht ist einspringend: Normale zeigt zur Mitte */
    if(p.id.startsWith('t_schacht')?n[0]*mid[0]>=0:dot(sub(mid,centre[p.frame]),n)<=0)bad(type+' Normale nach innen '+p.id);
  }
  /* Geschlossenheit */
  let holes=0;
  for(const frame of ['hull','turret']){
    const base=A.plates.filter(p=>p.frame===frame&&p.kind==='basis');
    for(let i=0;i<3000;i++){
      const z=rnd()*2-1,a=rnd()*2*Math.PI,r=Math.sqrt(1-z*z),d=[r*Math.cos(a),z,r*Math.sin(a)];
      const c=centre[frame],o=sub(c,mul(d,30));
      if(!base.some(p=>hit(o,d,p.q)))holes++;
    }
  }
  if(holes)bad(type+' Löcher: '+holes);
  /* Module innen */
  const base=f=>A.plates.filter(p=>p.frame===f&&p.kind==='basis');
  for(const m of A.modules){
    if(!m.id||!m.name||!(m.hp>0)||!m.min.every((v,i)=>v<m.max[i]))bad(type+' Modul '+m.id);
    if(m.typ==='munition'&&typeof m.blowout!=='boolean')bad(type+' blowout '+m.id);
    if(['rohr','kette','optik'].includes(m.typ))continue;
    for(let c=0;c<8;c++){
      const p=[0,1,2].map(i=>(c>>i&1)?m.max[i]-.01:m.min[i]+.01);
      for(const d of [[1,.001,.002],[-1,.002,.001],[.001,1,.002],[.002,-1,.001],[.001,.002,-1],[.002,.001,1]])
        if(!base(m.frame).some(q=>hit(p,nrm(d),q.q))){bad(type+' Modul ragt raus '+m.id+' '+m.name+' '+p.map(v=>v.toFixed(2))+' Richtung '+d.map(Math.round));c=8;break;}
    }
  }
  const crew=A.modules.filter(m=>m.typ==='crew').length;
  /* Frontschutz: Strahl waagerecht von vorn */
  const tp=T.turretPos;
  const world=p=>{const o=p.frame==='hull'?[0,0,0]:p.frame==='turret'?tp:add(tp,T.gunPos);return p.q.map(v=>add(v,o));};
  const los=(x,y)=>{
    const h=A.plates.map(p=>({p,h:hit([x,y,-20],[0,0,1],world(p))})).filter(e=>e.h).sort((a,b)=>a.h.t-b.h.t);
    let s=0,txt=[],n=0;for(const e of h){if(n++>=0&&e.h.t>26)break;const v=e.p.kind==='era'?'ERA':Math.round(e.p.ke/e.h.cos);s+=e.p.kind==='era'?0:v;txt.push(e.p.id+':'+v);if(e.p.kind==='basis'&&e.p.id!=='g_blende'&&!e.p.teil)break;}
    return Math.round(s)+' ['+txt.join(' ')+']';
  };
  const g=T.geo,ty=tp[1];
  console.log('\n'+type,'Platten',A.plates.length,'Module',A.modules.length,'Besatzung',crew);
  console.log('  Wange      ',los(.8,ty+.43));
  console.log('  Blende     ',los(.15,ty+T.gunPos[1]+.05));
  console.log('  Drehkranz  ',los(.3,ty+.05));
  console.log('  Oberwanne  ',los(.4,g.ys+.2));
  console.log('  Unterwanne ',los(.4,(g.fy+g.ys)/2));
}
console.log(fail?'\n'+fail+' Fehler':'\nalles in Ordnung');process.exit(fail?1:0);
