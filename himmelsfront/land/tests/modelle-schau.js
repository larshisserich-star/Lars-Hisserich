/* Schaubilder aller Panzer: node tests/modelle-schau.js [typ …]
   Bilder je Typ (VIEWS) und je ein Kontaktbogen aller Tarnungen. SHEETS=0 lässt die Bögen weg.
   Umgebung: THREE_PATH, HF_PATH (Original-HTML für die Hilfsfunktionen), SHOTS (Zielordner) */
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const SP='/tmp/claude-0/s/866897421832/scratchpad';
const THREE_PATH=process.env.THREE_PATH||SP+'/three/node_modules/three/build/three.min.js';
const HF=process.env.HF_PATH||SP+'/hf.html',OUT=process.env.SHOTS||SP+'/shots-a';
const src=fs.readFileSync(HF,'utf8').split('\n');
const line=s=>{const l=src.find(x=>x.startsWith(s));if(!l)throw new Error('Helfer fehlt: '+s);return l;};
const helpers=['const $=','const clamp=','const lerp=','const sat=','const smooth=','const D2R=','const rnd=','const V3=',
  'function mulberry','function canvasTex','function std(','function shell('].map(line).join('\n');
const land=f=>fs.readFileSync(path.join(__dirname,'..',f),'utf8').replace(/if\(typeof module.*\n?/,'');
const types=process.argv.slice(2).length?process.argv.slice(2):['leo2a6','leo2a8','merkava4','t14','t90m','abrams','tiger1','tiger2','m84as1','gepard','tunguska'];
const page_=`<!doctype html><meta charset="utf-8"><body style="margin:0;background:#121e29"><script>${fs.readFileSync(THREE_PATH,'utf8')}</script><script>
${helpers}
${land('panzerdaten.js')}
${land('modelle.js')}
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});
renderer.setSize(1400,820);document.body.appendChild(renderer.domElement);
renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
renderer.outputEncoding=THREE.sRGBEncoding;renderer.toneMapping=THREE.ACESFilmicToneMapping;
const scene=new THREE.Scene();scene.background=new THREE.Color(0x121e29);scene.fog=new THREE.FogExp2(0x253644,.008);
scene.add(new THREE.HemisphereLight(0xd0e3ff,0x897254,.77));
const key=new THREE.DirectionalLight(0xffedcc,1.52);key.position.set(-7,12,-6);key.castShadow=true;key.shadow.mapSize.set(2048,2048);
Object.assign(key.shadow.camera,{left:-8,bottom:-8,right:8,top:8,near:.5,far:48});key.shadow.bias=-.0002;key.shadow.normalBias=.016;scene.add(key);
const rim=new THREE.DirectionalLight(0xb3ddff,1.82);rim.position.set(6,5,12);scene.add(rim);
const fill=new THREE.DirectionalLight(0xffedcc,.35);fill.position.set(9,4,-3);scene.add(fill);
const floor=new THREE.Mesh(new THREE.PlaneGeometry(60,60),std(0x1d252a,{roughness:.6,metalness:.1}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;scene.add(floor);
const cam=new THREE.PerspectiveCamera(30,1400/820,.25,160);
let tank=null,over=null;
function keCol(p){if(p.kind==='era')return new THREE.Color(0x30a0ff);const k=Math.min(1,p.ke/600);const c=new THREE.Color().setHSL((k)*.33,1,.5);if(p.kind==='nera')c.offsetHSL(.0,0,.2);return c;}
function place(view){
  const V={vorn:[2.45,.24,17],seite:[Math.PI/2,.07,19],hinten:[.66,.33,17],links:[-2.35,.3,17],front:[Math.PI,.08,16],oben:[2.6,1.0,18],nah:[2.3,.3,9.5],bogen:[2.38,.27,15.6]}[view];
  const [a,t,d]=V,tgt=new THREE.Vector3(0,1.3,view==='seite'?-1.1:view==='nah'?-.3:-.7);
  cam.position.set(tgt.x+d*Math.sin(a)*Math.cos(t),tgt.y+d*Math.sin(t),tgt.z+d*Math.cos(a)*Math.cos(t));cam.lookAt(tgt);
}
function use(type,camo){
  if(!tank||tank.type!==type||tank.camo!==(camo||CAMOS[type][0].id)){if(tank)scene.remove(tank.group);tank=buildTank(type,{camo});scene.add(tank.group);over=null;}
}
window.show=(type,view,overlay,camo)=>{
  use(type,camo);
  if(over){over.forEach(o=>o.parent.remove(o));over=null;}
  if(overlay){
    over=[];
    for(const p of ARMOR[type].plates){
      const q=p.q,pos=[0,1,2,0,2,3].flatMap(i=>q[i]);
      const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      const par=p.frame==='hull'?tank.hull:p.frame==='turret'?tank.turret:tank.gun;
      const m=new THREE.Mesh(g,new THREE.MeshBasicMaterial({color:keCol(p),transparent:true,opacity:.5,polygonOffset:true,polygonOffsetFactor:-6,polygonOffsetUnits:-6,depthWrite:false,fog:false}));
      const l=new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(q.map(v=>new THREE.Vector3(...v))),new THREE.LineBasicMaterial({color:0xffffff}));
      par.add(m,l);over.push(m,l);
    }
  }
  renderer.setSize(1400,820);place(view);renderer.render(scene,cam);
};
/* Kontaktbogen: alle Tarnungen eines Typs, 2 Spalten */
window.sheet=(type)=>{
  const c=document.createElement('canvas'),W=700,H=410,list=CAMOS[type];c.width=W*2;c.height=H*Math.ceil(list.length/2);
  const g=c.getContext('2d');g.fillStyle='#121e29';g.fillRect(0,0,c.width,c.height);
  list.forEach((k,i)=>{
    use(type,k.id);if(over){over.forEach(o=>o.parent.remove(o));over=null;}renderer.setSize(1400,820);place('bogen');renderer.render(scene,cam);
    const x=(i%2)*W,y=(i/2|0)*H;g.drawImage(renderer.domElement,x,y,W,H);
    g.fillStyle='#fff';g.font='22px sans-serif';g.fillText(type+' · '+k.name,x+14,y+28);
    k.colors.forEach((col,j)=>{g.fillStyle=col;g.fillRect(x+14+j*26,y+38,22,14);});
  });
  return c.toDataURL('image/png').split(',')[1];
};
window.stats=(type)=>{
  const t=buildTank(type);t.group.updateMatrixWorld(true);
  let calls=0,tris=0;t.group.traverse(o=>{if(o.isMesh){calls++;const g=o.geometry;tris+=(g.index?g.index.count:g.attributes.position.count)/3*(o.isInstancedMesh?o.count:1);}});
  const box=new THREE.Box3();t.group.traverse(o=>{if(o.isMesh&&!o.isInstancedMesh){o.geometry.computeBoundingBox();box.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld));}});
  const m=new THREE.Vector3(...TANKS[type].muzzle).applyMatrix4(t.gun.matrixWorld);
  t.wheels.L[0].rotation.x=1;t.group.updateMatrixWorld(true);
  return {calls,tris,min:box.min.toArray().map(v=>+v.toFixed(2)),max:box.max.toArray().map(v=>+v.toFixed(2)),muzzle:m.toArray().map(v=>+v.toFixed(2)),
    era:Object.keys(t.era).length,wheels:t.wheels.L.length,maps:t.tracks.L.map!==t.tracks.R.map,camos:CAMOS[type].length,radar:!!t.radar,sams:t.sams.length};
};
</script>`;
(async()=>{
  fs.mkdirSync(OUT,{recursive:true});
  const file=OUT+'/schau.html';fs.writeFileSync(file,page_);
  const b=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  const p=await b.newPage({viewport:{width:1400,height:820}});
  const errs=[];p.on('pageerror',e=>errs.push(e.message));p.on('console',m=>{if((m.type()==='error'||m.type()==='warning')&&!/GPU stall|willReadFrequently/.test(m.text()))errs.push(m.text());});
  await p.goto('file://'+file);
  const views=(process.env.VIEWS===undefined?'vorn,seite,hinten,panzerung':process.env.VIEWS).split(',').filter(Boolean);
  for(const t of types){
    for(const v of views){
      await p.evaluate(([t,v])=>show(t,v==='panzerung'?'vorn':v,v==='panzerung'),[t,v]);
      await p.screenshot({path:OUT+'/'+t+'-'+v+'.png'});
    }
    if(process.env.SHEETS!=='0')fs.writeFileSync(OUT+'/'+t+'-tarnungen.png',Buffer.from(await p.evaluate(t=>sheet(t),t),'base64'));
    console.log(t,JSON.stringify(await p.evaluate(t=>stats(t),t)));
  }
  console.log(errs.length?'Fehler:\n'+errs.slice(0,10).join('\n'):'keine Seitenfehler');
  await b.close();process.exit(errs.length?1:0);
})();
