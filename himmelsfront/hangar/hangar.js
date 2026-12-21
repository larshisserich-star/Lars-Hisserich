/* ============================================================
   HANGAR: Halle, Licht, Kamera, Aufstellung der Fahrzeuge und sichtbare Zuladung
   Kommt innerhalb von GAME() vor boot(). HANGAR.init() nach TARN und SCHADEN, vor LAND und FLAK.
   ============================================================ */
const HANGAR=(()=>{
  'use strict';
  const HALL={w:36,back:-30,front:44,h:21};
  const lin=h=>new THREE.Color(h).convertSRGBToLinear();

  /* ---------- Zusammenfassen: viele Körper mit Farbe, ein Zeichenaufruf ---------- */
  function Batch(){
    const pos=[],nor=[],col=[],v=new THREE.Vector3(),n=new THREE.Vector3(),m=new THREE.Matrix4(),q=new THREE.Quaternion(),e=new THREE.Euler(),nm=new THREE.Matrix3();
    function addMatrix(geo,color,matrix){
      const g=geo.index?geo.toNonIndexed():geo,p=g.attributes.position,a=g.attributes.normal;
      nm.getNormalMatrix(matrix);
      for(let i=0;i<p.count;i++){
        v.fromBufferAttribute(p,i).applyMatrix4(matrix);pos.push(v.x,v.y,v.z);
        n.fromBufferAttribute(a,i).applyMatrix3(nm).normalize();nor.push(n.x,n.y,n.z);
        col.push(color.r,color.g,color.b);
      }
    }
    return {addMatrix,
      add(geo,hex,x=0,y=0,z=0,rx=0,ry=0,rz=0){addMatrix(geo,lin(hex),m.compose(v.set(x,y,z).clone(),q.setFromEuler(e.set(rx,ry,rz)),new THREE.Vector3(1,1,1)));},
      mesh(mat){
        const g=new THREE.BufferGeometry();
        g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
        g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
        g.setAttribute('color',new THREE.Float32BufferAttribute(col,3));
        return new THREE.Mesh(g,mat);
      }};
  }
  const box=(w,h,d)=>new THREE.BoxGeometry(w,h,d),cyl=(r,h,s=14,r2)=>new THREE.CylinderGeometry(r,r2===undefined?r:r2,h,s);

  /* ---------- Halle ---------- */
  function floorTex(size){
    return canvasTex(size,size,(g,w)=>{
      const span=HALL.w*2,u=w/span,rand=mulberry(75),X=x=>(x+HALL.w)*u,Z=z=>(z-HALL.back)*u;
      g.fillStyle='#6a6c6c';g.fillRect(0,0,w,w);
      /* Betonfelder mit leichten Unterschieden, Körnung, Fugen */
      for(let x=-36;x<36;x+=6)for(let z=-30;z<44;z+=6){
        const d=(rand()-.5)*9;g.fillStyle='rgb('+(104+d)+','+(106+d)+','+(107+d)+')';g.fillRect(X(x),Z(z),6*u,6*u);
      }
      for(let i=0;i<size*14;i++){g.fillStyle=rand()<.5?'rgba(20,22,26,.13)':'rgba(235,235,228,.09)';g.fillRect(rand()*w,rand()*w,1+rand()*2,1+rand()*2);}
      for(let i=0;i<90;i++){
        const x=rand()*w,y=rand()*w,r=(.4+rand()*2.2)*u,f=g.createRadialGradient(x,y,0,x,y,r);
        f.addColorStop(0,'rgba(28,30,32,'+(.07+rand()*.1)+')');f.addColorStop(1,'rgba(28,30,32,0)');g.fillStyle=f;g.fillRect(x-r,y-r,2*r,2*r);
      }
      g.strokeStyle='rgba(25,28,32,.45)';g.lineWidth=Math.max(1,u*.05);
      for(let x=-36;x<=36;x+=6){g.beginPath();g.moveTo(X(x),0);g.lineTo(X(x),w);g.stroke();}
      for(let z=-30;z<=44;z+=6){g.beginPath();g.moveTo(0,Z(z));g.lineTo(w,Z(z));g.stroke();}
      /* Standplatz: Ring, Teilstriche, Rollgasse, Sicherheitslinie vor der Einrichtung */
      const ring=(r,wd,c)=>{g.beginPath();g.arc(X(0),Z(0),r*u,0,2*PI);g.lineWidth=wd*u;g.strokeStyle=c;g.stroke();};
      ring(12.4,.14,'rgba(214,165,70,.85)');ring(11.9,.05,'rgba(225,228,215,.45)');
      g.save();g.translate(X(0),Z(0));
      for(let i=0;i<72;i++){g.fillStyle=i%6?'rgba(230,232,222,.45)':'rgba(255,186,70,.85)';g.fillRect(-.04*u,11*u,(i%6?.06:.12)*u,(i%6?.3:.7)*u);g.rotate(PI/36);}
      g.restore();
      g.fillStyle='rgba(214,165,70,.8)';
      for(const s of [-1,1])g.fillRect(X(s*3.2)-.08*u,Z(12.6),.16*u,31*u);
      g.strokeStyle='rgba(214,165,70,.55)';g.lineWidth=.13*u;
      g.strokeRect(X(-24),Z(-21.5),48*u,70*u);
      g.fillStyle='rgba(235,238,228,.34)';g.font='700 '+(1.7*u)+'px sans-serif';g.textAlign='center';g.fillText('HF 1',X(0),Z(-15.2));
    });
  }
  /* Rückwand mit Tor und Oberlichtern */
  function wallTex(){
    return canvasTex(1024,320,(g,w,h)=>{
      const rand=mulberry(36);
      g.fillStyle='#56636c';g.fillRect(0,0,w,h);
      for(let x=0;x<w;x+=16){g.fillStyle='rgba(10,20,30,.22)';g.fillRect(x,0,3,h);g.fillStyle='rgba(235,245,255,.07)';g.fillRect(x+3,0,2,h);}
      /* Lichtband mit Sprossen */
      const sky=g.createLinearGradient(0,18,0,118);sky.addColorStop(0,'#7fa4bf');sky.addColorStop(1,'#d5dfe0');
      g.fillStyle=sky;g.fillRect(0,22,w,92);
      g.fillStyle='#2b3a46';for(let x=0;x<=w;x+=34)g.fillRect(x,22,4,92);
      for(const y of [20,66,112])g.fillRect(0,y,w,5);
      /* Rolltor in der Mitte */
      const x0=w*.26,dw=w*.48,y0=136;
      g.fillStyle='#3d4a54';g.fillRect(x0,y0,dw,h-y0);
      for(let y=y0;y<h;y+=15){g.fillStyle='rgba(10,18,26,.45)';g.fillRect(x0,y,dw,2);g.fillStyle='rgba(230,240,250,.09)';g.fillRect(x0,y+2,dw,2);}
      g.fillStyle='#d6a355';g.fillRect(x0-7,y0-7,dw+14,7);
      for(let y=y0;y<h;y+=22){for(const x of [x0-7,x0+dw]){g.fillStyle='#d6a355';g.fillRect(x,y,7,11);g.fillStyle='#1b242c';g.fillRect(x,y+11,7,11);}}
      g.fillStyle='rgba(232,236,226,.55)';g.font='700 40px sans-serif';g.textAlign='center';g.fillText('HANGAR 1',w/2,y0+44);
      for(const x of [80,190,834,944]){g.fillStyle='#46545e';g.fillRect(x-34,206,68,h-206);g.fillStyle='#2a363f';g.fillRect(x-30,212,60,h-212);g.fillStyle='#d6a355';g.fillRect(x+16,262,8,4);}
      for(let i=0;i<2600;i++){g.fillStyle='rgba(8,14,20,.09)';g.fillRect(rand()*w,140+rand()*180,2+rand()*5,2);}
      const dirt=g.createLinearGradient(0,h-60,0,h);dirt.addColorStop(0,'rgba(10,14,18,0)');dirt.addColorStop(1,'rgba(10,14,18,.45)');g.fillStyle=dirt;g.fillRect(0,h-60,w,60);
    });
  }
  function furniture(b,lamps){
    const R=(x,y,z,w,h,d,c,ry)=>b.add(box(w,h,d),c,x,y,z,0,ry||0,0);
    function cabinet(x,z,c){
      R(x,.78,z,1.9,1.25,.8,c);R(x,1.45,z,2,.08,.9,0x2b3034);
      for(let i=0;i<4;i++){R(x,.34+i*.28,z+.41,1.74,.025,.02,0x20262a);R(x,.45+i*.28,z+.42,1.2,.05,.04,0xb9c0c4);}
      for(const s of [-.8,.8])b.add(cyl(.12,.12,10),0x17191b,x+s,.12,z+.2,0,0,PI/2);
    }
    function bench(x,z){
      R(x,.95,z,3.2,.12,1,0x8a6a44);for(const s of [-1.45,1.45])for(const t of [-.38,.38])R(x+s,.45,z+t,.1,.9,.1,0x3b444a);
      R(x,.35,z,3,.06,.8,0x3b444a);R(x-1,1.16,z,.55,.3,.4,0xb0382c);R(x+.4,1.09,z,.9,.16,.45,0x55636b);b.add(cyl(.11,.35,10),0x9aa2a6,x+1.25,1.19,z);
      R(x,2.1,z-.55,3.2,1.5,.08,0x46525a);for(let i=0;i<9;i++)R(x-1.3+i*.32,2.1+(i%3)*.12,z-.48,.07,.55+(i%2)*.2,.04,0xb9c0c4);
    }
    function crate(x,y,z,w,h,d){
      R(x,y+h/2,z,w,h,d,0x6d7047);
      for(const s of [-1,1]){R(x+s*(w/2-.08),y+h/2,z,.12,h+.03,d+.03,0x4f5234);}
      R(x,y+h/2,z+d/2+.01,w*.5,h*.22,.02,0xd8d3b8);
    }
    const drum=(x,z,c)=>{b.add(cyl(.42,1.15),c,x,.575,z);for(const y of [.28,.86])b.add(cyl(.44,.06),0x2b3034,x,y,z);b.add(cyl(.09,.05,8),0xb9c0c4,x+.18,1.17,z);};
    function ladder(x,z){
      for(const s of [-.55,.55]){b.add(box(.09,3.3,.09),0xd9a02c,x+s,1.55,z-.45,.36,0,0);b.add(box(.09,3.2,.09),0xd9a02c,x+s,1.5,z+.5,-.3,0,0);}
      for(let i=0;i<6;i++)R(x,.4+i*.46,z+.93-i*.165,1.1,.07,.3,0x8c969c);
      R(x,3.05,z,1.35,.09,.8,0x8c969c);
    }
    function trolley(x,z,ry){
      const c=Math.cos(ry),s=Math.sin(ry),P=(dx,dz)=>[x+dx*c+dz*s,z-dx*s+dz*c];
      const T=(dx,y,dz,g,col,rz)=>{const [px,pz]=P(dx,dz);b.add(g,col,px,y,pz,0,ry,rz||0);};
      T(0,.55,0,box(3,.14,1.3),0xd9a02c);T(-1.95,.6,0,box(.95,.08,.08),0x2b3034);
      for(const dx of [-1.15,1.15])for(const dz of [-.7,.7])T(dx,.28,dz,cyl(.28,.18,12).rotateX(PI/2),0x17191b);
      for(const dz of [-.33,.33]){
        T(0,.88,dz,cyl(.22,1.5,12).rotateZ(PI/2),0x55603f);T(-.98,.88,dz,cyl(.04,.46,12,.22).rotateZ(PI/2),0x55603f);
        T(.9,.88,dz,cyl(.22,.3,12,.1).rotateZ(PI/2),0x55603f);T(1.15,.88,dz,box(.3,.46,.03),0x3c432d);T(1.15,.88,dz,box(.3,.03,.46),0x3c432d);
        T(-.45,.88,dz,cyl(.228,.09,12).rotateZ(PI/2),0xe0b830);
      }
    }
    function engine(x,z){
      for(const s of [-.7,.7]){R(x+s,.55,z,.12,1.1,1.1,0x35607a);R(x+s,.08,z,.2,.16,1.6,0x2b3034);}
      b.add(cyl(.62,1.7,16).rotateZ(PI/2),0x6f777c,x,1.55,z);
      for(const dx of [-.45,0,.45])b.add(cyl(.68,.12,16).rotateZ(PI/2),0x3f474c,x+dx,1.55,z);
      b.add(cyl(.3,.5,14,.55).rotateZ(PI/2),0x8a6a50,x+1.1,1.55,z);b.add(cyl(.12,.4,10).rotateZ(PI/2),0xb9c0c4,x-1.05,1.55,z);
    }
    function tug(x,z){
      R(x,.75,z,3,.6,1.6,0xd9a02c);R(x+.8,1.25,z,1.2,.45,1.5,0xd9a02c);R(x-.55,1.2,z,.7,.3,.9,0x2b3034);
      R(x+.25,1.55,z,.1,.7,1.3,0x2b3034);R(x-1.58,.62,z,.2,.3,1.7,0x2b3034);
      for(const dx of [-.95,.95])for(const dz of [-.82,.82])b.add(cyl(.42,.34,14).rotateX(PI/2),0x17191b,x+dx,.42,z+dz);
      b.add(cyl(.09,.14,8),0xe86a2a,x+.3,1.95,z);
    }
    function extinguisher(x,z){R(x,.08,z,.7,.16,.5,0x2b3034);b.add(cyl(.2,.95,12),0xc23a2e,x,.63,z);b.add(cyl(.06,.18,8),0x17191b,x,1.19,z);}
    /* Aufstellung: entlang der Rückwand und der Seiten, weit außerhalb des Standplatzes */
    cabinet(-19,-27.6,0xa8352c);cabinet(-16.8,-27.6,0xa8352c);cabinet(-14.6,-27.6,0x2f5f86);
    bench(-10,-27.8);ladder(-5.6,-26);extinguisher(-23,-28);
    crate(14,0,-27,2.4,1.2,1.6);crate(16.7,0,-27,2.4,1.2,1.6);crate(15.3,1.2,-27,2.4,1.1,1.6);crate(19.6,0,-26.6,2,.9,1.4);
    drum(23,-27.5,0x2f5f86);drum(24,-27.5,0x2f5f86);drum(23.5,-26.6,0xa8352c);extinguisher(12,-28);
    engine(8,-25.5);
    trolley(-22,-16,PI/2);tug(22,-17);
    cabinet(-31,-10,0x2f5f86);bench(-30,-18);ladder(29,-7);
    crate(31,0,-22,2,1.2,2);crate(31,1.2,-22,1.8,.9,1.8);drum(31,-12,0xd9a02c);drum(31.9,-11.3,0x2f5f86);
    trolley(27,2,PI/2);crate(-31,0,2,2,1.1,2);drum(-30,6,0x2f5f86);
    /* Stahlbau: Stützen, Binder, Leuchtenkästen */
    for(let x=-30;x<=30;x+=12){R(x,HALL.h/2,HALL.back+.35,.5,HALL.h,.5,0x2c3942);R(x,.6,HALL.back+.65,.62,1.2,.14,0xd9a02c);}
    for(const s of [-1,1])for(let z=-18;z<=30;z+=12){R(s*(HALL.w-.35),HALL.h/2,z,.5,HALL.h,.5,0x2c3942);R(s*(HALL.w-.65),.6,z,.14,1.2,.62,0xd9a02c);}
    for(let z=-24;z<=36;z+=12){
      R(0,19.6,z,HALL.w*2,.3,.3,0x2c3942);R(0,17.9,z,HALL.w*2,.2,.2,0x2c3942);
      for(let x=-33;x<33;x+=6)b.add(box(.14,3.45,.14),0x2c3942,x+3,18.75,z,0,0,(x/6&1)?-1.05:1.05);
      for(const x of [-18,-6,6,18]){R(x,17.7,z,2.6,.22,.7,0x222c33);lamps.add(box(2.3,.06,.45),0xffefd2,x,17.56,z);}
    }
    for(const x of [-30,-18,18,30])lamps.add(box(2.6,.14,.12),0xffefd2,x,12.4,HALL.back+.4);
  }
  function buildHall(){
    const sc=hangar.scene,touch=isTouch;
    sc.background=new THREE.Color(0x1b262f);
    sc.fog=new THREE.FogExp2(0x28353f,.0042);
    /* Licht: weiches Grundlicht, ein Hauptlicht mit Schatten, Aufhellung und Kante. Zusammen rund 1 auf Oberseiten. */
    sc.add(new THREE.HemisphereLight(0xdbe8f5,0x6d655a,.56));
    const key=new THREE.DirectionalLight(0xfff0da,.74);key.position.set(-10,22,14);key.castShadow=true;
    const s=touch?1024:2048;key.shadow.mapSize.set(s,s);
    Object.assign(key.shadow.camera,{left:-14,bottom:-14,right:14,top:14,near:4,far:56});
    key.shadow.camera.updateProjectionMatrix();key.shadow.bias=-.0004;key.shadow.normalBias=.03;key.shadow.radius=3;sc.add(key);
    const fill=new THREE.DirectionalLight(0xcfe0f4,.24);fill.position.set(14,6,10);sc.add(fill);
    const rim=new THREE.DirectionalLight(0xbcdcff,.36);rim.position.set(9,13,-16);sc.add(rim);
    const depth=HALL.front-HALL.back;
    const floor=new THREE.Mesh(new THREE.PlaneGeometry(HALL.w*2,depth),new THREE.MeshStandardMaterial({color:0xb4b4b4,map:floorTex(touch?1024:2048),roughness:.8,metalness:0}));
    floor.rotation.x=-PI/2;floor.position.z=(HALL.front+HALL.back)/2;floor.receiveShadow=true;sc.add(floor);fit.floor=floor;
    const wm=new THREE.MeshLambertMaterial({map:wallTex()});
    const wall=(w,x,z,ry)=>{const m=new THREE.Mesh(new THREE.PlaneGeometry(w,HALL.h),wm);m.position.set(x,HALL.h/2,z);m.rotation.y=ry;sc.add(m);};
    wall(HALL.w*2,0,HALL.back,0);wall(depth,-HALL.w,floor.position.z,PI/2);wall(depth,HALL.w,floor.position.z,-PI/2);wall(HALL.w*2,0,HALL.front,PI);
    const roof=new THREE.Mesh(new THREE.PlaneGeometry(HALL.w*2,depth),new THREE.MeshBasicMaterial({color:0x222e37}));
    roof.rotation.x=PI/2;roof.position.set(0,HALL.h,floor.position.z);sc.add(roof);
    const b=Batch(),lamps=Batch();furniture(b,lamps);
    const things=b.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.68,metalness:.12}));things.receiveShadow=true;sc.add(things);
    sc.add(lamps.mesh(new THREE.MeshBasicMaterial({vertexColors:true,toneMapped:false,fog:false})));
    const ao=canvasTex(128,128,g=>{
      const f=g.createRadialGradient(64,64,0,64,64,64);
      f.addColorStop(0,'rgba(0,4,8,.85)');f.addColorStop(.5,'rgba(0,4,8,.45)');f.addColorStop(1,'rgba(0,4,8,0)');
      g.fillStyle=f;g.fillRect(0,0,128,128);
    });
    const contact=new THREE.Mesh(new THREE.PlaneGeometry(11,7),new THREE.MeshBasicMaterial({map:ao,transparent:true,opacity:.62,depthWrite:false}));
    contact.rotation.x=-PI/2;contact.position.y=.012;
    hangar.turn.add(contact);sc.add(hangar.turn);hangar.contact=contact;
    sc.onBeforeRender=(r,scene,cam)=>{if(cam===hangar.cam)frameCamera(cam);};
  }

  /* ---------- Kamera: Fahrzeug in den freien Teil des Bildschirms, nie aus der Halle ---------- */
  const fit={obj:null,half:6,h:3,rect:null,tick:0,w:0,hh:0};
  const _box=new THREE.Box3(),_m=new THREE.Matrix4(),_b=new THREE.Box3();
  function measure(obj){
    /* Ausdehnung im Rahmen des Drehtellers, ohne Effekte */
    const total=new THREE.Box3();
    obj.updateWorldMatrix(true,true);
    const inv=_m.copy(hangar.turn.matrixWorld).invert();
    obj.traverseVisible(o=>{
      if(!o.isMesh||o.isInstancedMesh||!o.geometry)return;
      if(!o.geometry.boundingBox)o.geometry.computeBoundingBox();
      _b.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(inv);total.union(_b);
    });
    if(total.isEmpty())return;
    const x=total.max.x-total.min.x,z=total.max.z-total.min.z;
    fit.half=Math.max(x,z)*.5;fit.h=total.max.y;
    hangar.contact.position.set((total.min.x+total.max.x)/2,.012,(total.min.z+total.max.z)/2);
    hangar.contact.scale.set(Math.max(x,3)*(x>z*.7?.92:1.25)/11,Math.max(z,3)*1.02/7,1);
  }
  function freeRect(W,H){
    const get=s=>{const e=document.querySelector(s);if(!e)return null;const r=e.getBoundingClientRect();return r.width&&r.height?r:null;};
    const title=get('#title'),left=get('#menuL'),right=get('#menuR');
    const top=Math.max(title?title.bottom:0,8);
    let bottom=left?left.top:H*.72;
    /* Zwei mögliche Felder: volle Breite über der rechten Spalte oder links neben ihr */
    const fields=[];
    if(right&&right.top<bottom){
      if(right.left<W*.66){
        fields.push({top,bottom:Math.max(top+H*.3,Math.min(bottom,Math.max(right.top,H*.5))),x1:W});
        fields.push({top,bottom:Math.max(top+H*.3,bottom),x1:right.left});
      }else fields.push({top,bottom:Math.max(top+H*.3,bottom),x1:right.left});
    }else fields.push({top,bottom:Math.max(top+H*.3,bottom),x1:W});
    return fields;
  }
  function frameCamera(cam){
    const W=innerWidth,H=innerHeight,child=hangar.turn.children.find(o=>o!==hangar.contact&&o.visible);
    if(child&&(child!==fit.obj||fit.tick%40===0)){fit.obj=child;measure(child);}
    if(!fit.fields||fit.tick%20===0||W!==fit.w||H!==fit.hh){fit.fields=freeRect(W,H);fit.w=W;fit.hh=H;}
    fit.tick++;
    const asp=W/H,tv=Math.tan(cam.fov*PI/360);
    hangar.tilt=clamp(hangar.tilt,.06,1.1);
    const tilt=hangar.tilt,ty=fit.h*.38;
    /* Das Feld nehmen, in dem das Fahrzeug am größten wird */
    let R=null,need=Infinity;
    for(const f of fit.fields){
      const fw=Math.min(.86,(f.x1/W)*.92),fh=(f.bottom-f.top)/H;
      const n=Math.max(fit.half*1.02/(tv*asp*fw),(fit.h*.5+fit.half*.62*Math.sin(tilt))/(tv*fh));
      if(n<need){need=n;R=f;}
    }
    fit.rect=R;
    let dist=(need+fit.half*.25)/hangar.zoom;
    dist=clamp(dist,7,Math.min(HALL.front-3,(HALL.h-4-ty)/Math.max(.05,Math.sin(tilt)),62));
    cam.position.set(0,ty+dist*Math.sin(tilt),Math.min(HALL.front-2,dist*Math.cos(tilt)));
    cam.lookAt(0,ty,0);
    /* Bildausschnitt verschieben, damit das Fahrzeug mittig im freien Feld steht */
    const cy=(R.top+R.bottom)/2,cx=R.x1<W?(R.x1<W*.66?R.x1/2:W/2-(W-R.x1)*.3):W/2;
    cam.setViewOffset(W,H,W/2-cx,H/2-cy,W,H);
    cam.updateMatrixWorld(true);
  }

  /* ---------- Räder genau auf den Boden ---------- */
  function standOnWheels(P){
    if(!P.gearLegs||!P.tailWheel)return;
    const leg=P.gearLegs[1],main=leg.children.find(c=>c.geometry&&c.geometry.type==='CylinderGeometry');
    const tail=P.tailWheel.children.find(c=>c.geometry&&c.geometry.type==='CylinderGeometry');
    if(!main||!tail)return;
    const yM=leg.position.y+main.position.y,zM=leg.position.z+main.position.z,rM=main.geometry.parameters.radiusTop;
    const yT=P.tailWheel.position.y+tail.position.y,zT=P.tailWheel.position.z+tail.position.z,rT=tail.geometry.parameters.radiusTop;
    /* a·cos θ − b·sin θ = c : beide Räder gleich tief */
    const a=yM-yT,b=zM-zT,c=rM-rT,r=Math.hypot(a,b),phi=Math.atan2(b,a),ac=Math.acos(clamp(c/r,-1,1));
    let best=P.gear.p3;
    const cand=[ac-phi,-ac-phi].map(t=>Math.atan2(Math.sin(t),Math.cos(t))).sort((x,y)=>Math.abs(x-P.gear.p3)-Math.abs(y-P.gear.p3))[0];
    if(Math.abs(cand-P.gear.p3)<.25)best=cand;
    P.group.rotation.x=best;
    P.group.position.y=-(yM*Math.cos(best)-zM*Math.sin(best)-rM);
    P.hangarPose={x:best,y:P.group.position.y,main:0,tail:(yT*Math.cos(best)-zT*Math.sin(best)-rT)+P.group.position.y};
  }

  /* ---------- Zuladung: Stationen messen, Träger bauen, Waffen direkt darunter hängen ---------- */
  const BOMB_X={spitfire:[1.25],bf109:[2.75],zero:[1.25],ju88:[1.75,4.96,5.92],blenheim:[1.6,4.5,5.6]};
  const seen=new Map();         // gemessene Unterseiten je Muster und Station
  const ray=new THREE.Raycaster(),_o=new THREE.Vector3(),UP=new THREE.Vector3(0,1,0),_p=new THREE.Vector3();
  let pylonMats=null;
  const pylonMat=type=>{
    if(!pylonMats)pylonMats={ww2:new THREE.MeshStandardMaterial({color:0x565d5c,roughness:.55,metalness:.35}),jet:new THREE.MeshStandardMaterial({color:0x77828b,roughness:.5,metalness:.4})};
    return isJet(type)?pylonMats.jet:pylonMats.ww2;
  };
  function hull(P){
    const skip=new Set([P.interior,P.pilot,P.tailWheel,P.prop,...(P.gearLegs||[]),...(P.stores||[]),...(P.bombMeshes||[]),...(P.brakes||[]),...(P.burners||[]),...(P.props||[]).map(p=>p.g)].filter(Boolean));
    const list=[];
    (function walk(o){
      if(skip.has(o)||o.userData.pylon)return;
      if(o.isMesh&&(Array.isArray(o.material)||!o.material.transparent))list.push(o);
      o.children.forEach(walk);
    })(P.group);
    return list;
  }
  /* tiefster Punkt der Außenhaut über (x,z); null, wenn dort nichts ist */
  function under(meshes,x,z){
    ray.set(_o.set(x,-12,z),UP);
    const hit=ray.intersectObjects(meshes,false)[0];
    return hit?hit.point.y:null;
  }
  /* Höhen für eine Station: low = tiefster Punkt im Grundriss der Last, a/b = Unterseite am Träger vorn/hinten */
  function probe(P,key,meshes,x,z,z0,z1,half,pz0,pz1){
    const k=P.type+'|'+key;
    let s=seen.get(k);if(s)return s;
    const meshList=meshes();
    let low=99;
    for(let dz=z0;dz<=z1+1e-6;dz+=(z1-z0)/8)for(const dx of [-half,0,half]){const y=under(meshList,x+dx,z+dz);if(y!==null&&y<low)low=y;}
    const at=zz=>{let y=under(meshList,x,zz);if(y===null)y=under(meshList,x-Math.sign(x||1)*.12,zz);return y===null?null:y;};
    let a=at(z+pz0),m=at(z+(pz0+pz1)/2),b=at(z+pz1);
    if(low===99)low=a??m??b??0;
    a=a??m??b??low;b=b??m??a;m=m??(a+b)/2;
    s={low,a,m,b};seen.set(k,s);return s;
  }
  /* Träger: oben der Unterseite folgend, unten gerade, dazu eine Schiene */
  function pylonGeo(x,z,pz0,pz1,s,yLoad,rail){
    const bottom=yLoad+rail,z0=z+pz0,z1=z+pz1,zm=(z0+z1)/2,L=z1-z0;
    const top=[s.a,s.m,s.b].map(y=>Math.max(y+.03,bottom+.02));
    const sh=new THREE.Shape();
    sh.moveTo(z0,top[0]);sh.lineTo(zm,top[1]);sh.lineTo(z1,top[2]);sh.lineTo(z1-L*.08,bottom);sh.lineTo(z0+L*.22,bottom);sh.closePath();
    const g=new THREE.ExtrudeGeometry(sh,{depth:.09,bevelEnabled:false});
    g.rotateY(-PI/2);g.translate(x+.045,0,0);   // Form-x wird z
    const r=box(.15,rail,L*1.02);r.translate(x,yLoad+rail/2,zm+L*.04);
    return [g,r];
  }
  function joined(parts,mat){
    const pos=[],nor=[];
    for(const p of parts){const g=p.index?p.toNonIndexed():p;pos.push(...g.attributes.position.array);nor.push(...g.attributes.normal.array);}
    const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));g.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
    const m=new THREE.Mesh(g,mat);m.userData.pylon=true;m.castShadow=true;return m;
  }
  /* position der Last = Unterkante der Schiene; dargestellt wird sie um ihren Radius (mal Größe) tiefer */
  function hang(mount,r){
    mount.userData.hangR=r;
    mount.updateMatrix=function(){
      this.matrix.compose(_p.copy(this.position).setY(this.position.y-r*this.scale.y),this.quaternion,this.scale);
      this.matrixWorldNeedsUpdate=true;
    };
  }
  const partFor=(P,x,cat)=>cat||Math.abs(x)<=P.zp.partX?P.group:x<0?P.wingL:P.wingR;
  function fitJet(P){
    const cat=P.type==='f14',r=cat?.176:.111,up=cat?.25:.2;
    /* alte Klötze unter den Stationen entfernen */
    for(const g of [P.group,P.wingL,P.wingR])for(const o of g.children.slice()){
      const q=o.geometry&&o.geometry.type==='BoxGeometry'&&o.geometry.parameters.width;
      if(q===.22||q===.145||q===.129)g.remove(o);
    }
    let all=null,body=null;
    const meshes=()=>all||(all=hull(P));
    /* F-14: die Außenflügel schwenken, ihre Träger sitzen deshalb am festen Handschuh */
    const fixed=()=>body||(body=hull(P).filter(m=>m.parent!==P.wingL&&m.parent!==P.wingR));
    const parts=new Map(),single=P.type==='f16',inner=P.stores.length>6||cat||P.type==='mig31';
    P.stores.forEach((mount,i)=>{
      const s=i%2?1:-1,belly=(cat||P.type==='mig31')&&i<4;
      let x=Math.abs(mount.position.x),z=mount.position.z;
      const tip=single&&i>=4;
      if(belly)x=cat?.53:.56;
      else if(cat)x=i<6?2.7:3.6;
      x*=s;
      if(tip){mount.position.y=.122;hang(mount,r);return;}    // Flügelspitze: auf der vorhandenen Schiene
      const wing=!belly&&!cat;
      const pz0=-.55,pz1=.75;
      const q=probe(P,'s'+i,cat?fixed:meshes,x,z,-2.1*(belly?1:.9),1.35,.2,pz0,pz1);
      const rail=.07,yLoad=Math.min(q.low-up-rail,q.m-up-rail);
      mount.position.set(x,yLoad,z);hang(mount,r);
      const g=partFor(P,x,cat||!wing);
      if(!parts.has(g))parts.set(g,[]);
      parts.get(g).push(...pylonGeo(x,z,pz0,pz1,q,yLoad,rail));
    });
    for(const [g,list] of parts)g.add(joined(list,pylonMat(P.type)));
  }
  function fitBombs(P){
    const heavy=isHeavy(P.type),r=.231,xs=BOMB_X[P.type];
    let all=null;const meshes=()=>all||(all=hull(P));
    const z=heavy?.68:.25,pz0=-.32,pz1=.4;
    const make=(key,x)=>{
      const q=probe(P,key,meshes,x,z,-.85,.95,.26,pz0,pz1);
      const rail=.06,yLoad=Math.min(q.low-.05-rail,q.m-.09-rail);
      const rack=joined(pylonGeo(x,z,pz0,pz1,q,yLoad,rail),pylonMat(P.type));
      partFor(P,x).add(rack);
      return {x,y:yLoad,z,rack};
    };
    P.hardpoints={pairs:[],centre:null};
    for(const x of xs)for(const s of [-1,1])P.hardpoints.pairs.push(make('b'+(s*x),s*x));
    if(!heavy)P.hardpoints.centre=make('bc',0);
    for(const m of P.bombMeshes){
      if(m.children[3])m.children[3].visible=false;      // alte Öse
      hang(m,r);
    }
  }
  function seatBombs(P,rack){
    const H=P.hardpoints;if(!H)return;
    const used=new Set();
    P.bombMeshes.forEach((m,i)=>{
      const h=rack.count===1&&H.centre?H.centre:H.pairs[i];if(!h)return;
      if(i<rack.count)used.add(h);
      m.position.set(h.x,h.y,h.z);
      const part=partFor(P,h.x);if(m.parent!==part)part.add(m);
    });
    for(const h of H.pairs)h.rack.visible=used.has(h);
    if(H.centre)H.centre.rack.visible=used.has(H.centre);
  }
  function arm(P){
    if(P.armed)return P;P.armed=true;
    if(P.stores&&P.stores.length)fitJet(P);
    if(P.bombMeshes&&BOMB_X[P.type]){fitBombs(P);seatBombs(P,rackFor(P.type,loadFor(P.type).rack));}
    return P;
  }
  /* Geparkte Maschinen: sichtbare Waffen zu einem einzigen Netz zusammenziehen (spart Zeichenaufrufe) */
  function bakeLoad(P){
    const b=Batch(),mounts=[...(P.stores||[]),...(P.bombMeshes||[])];
    P.group.updateMatrixWorld(true);
    const inv=new THREE.Matrix4().copy(P.group.matrixWorld).invert(),m=new THREE.Matrix4();
    let n=0;
    for(const mount of mounts){
      if(mount.visible)mount.traverseVisible(o=>{if(o.isMesh){b.addMatrix(o.geometry,o.material.color,m.multiplyMatrices(inv,o.matrixWorld));n++;}});
      mount.parent.remove(mount);
    }
    if(n){const mesh=b.mesh(new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,metalness:.2}));mesh.userData.load=true;P.group.add(mesh);}
    if(P.stores)P.stores=[];
    if(P.bombMeshes)P.bombMeshes=[];
  }

  let ready=false;
  function init(){
    if(ready)return;ready=true;
    const build=buildPlane,show=hangarSetPlane,sync=syncPayload;
    buildPlane=function(type,opts){
      const parked=!!opts&&!opts.cockpit&&!opts.combat&&!opts.displayRack;
      const P=build(type,parked?Object.assign({},opts,{displayRack:true}):opts);
      arm(P);
      if(parked){
        const cfg=loadFor(P.type);
        if(isJet(P.type))fitStores(P,cfg.mix);
        else{const rack=rackFor(P.type,cfg.rack);syncPayload(P,rack,rack.count);}
        bakeLoad(P);
      }
      return P;
    };
    syncPayload=function(P,rack,count){
      sync(P,rack,count);
      if(!P.bombMeshes||!P.hardpoints)return;
      P.bombMeshes.forEach((m,i)=>m.visible=i<count);
      seatBombs(P,rack);
    };
    hangarSetPlane=function(type){show(type);standOnWheels(hangar.plane);fit.obj=null;};
    buildHangar=function(){buildHall();hangarSetPlane(settings.plane);};
    /* Seitlich rollende Leisten (die Seite sperrt sonst jedes Wischen) */
    $('menuL').addEventListener('touchmove',e=>{if(e.target.closest&&e.target.closest('.row'))e.stopPropagation();},{passive:true});
    document.body.classList.add('hangarneu');
    window.__hangar={fit,hall:HALL,
      plane:()=>hangar.plane,
      cam(ang,tilt,zoom){hangar.ang=ang;hangar.tilt=tilt;hangar.zoom=zoom||1;},
      /* Nahaufnahme für Prüfbilder: eigene Kamera, auf Wunsch ohne Boden (Blick von unten) */
      shot(pos,look,fov,noFloor){
        const c=new THREE.PerspectiveCamera(fov,innerWidth/innerHeight,.2,200);c.position.fromArray(pos);c.lookAt(look[0],look[1],look[2]);
        fit.floor.visible=!noFloor;hangar.contact.visible=!noFloor;renderer.render(hangar.scene,c);
        const url=renderer.domElement.toDataURL('image/jpeg',.9);fit.floor.visible=hangar.contact.visible=true;return url;
      },
      info:()=>({calls:renderer.info.render.calls,tris:renderer.info.render.triangles,cam:hangar.cam.position.toArray()})};
  }
  return {init,arm};
})();
