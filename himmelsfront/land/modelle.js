/* Himmelsfront Land – 3D-Modelle. buildTank(type,{camo}) baut aus ARMOR die sichtbare Außenhaut, damit Panzerung und Bild
   übereinstimmen, und setzt die Details darauf. Braucht THREE (r128), canvasTex, mulberry, TANKS, ARMOR, CAMOS.
   Geometrie je Typ und Tarnbilder je Typ+Tarnung nur einmal; jedes Exemplar bekommt eigene Materialien und Laufband-Texturen. */
const buildTank=(function(){
  const PI2=Math.PI*2,HP=Math.PI/2,UVS=5.5;   // UVS: Meter je Texturwiederholung, überall gleich
  const v3=(a,b,c)=>new THREE.Vector3(a,b,c),vv=a=>new THREE.Vector3(a[0],a[1],a[2]);
  const add=(a,b)=>[a[0]+b[0],a[1]+b[1],a[2]+b[2]],sub=(a,b)=>[a[0]-b[0],a[1]-b[1],a[2]-b[2]],
    mul=(a,s)=>[a[0]*s,a[1]*s,a[2]*s],mix=(a,b,t)=>add(a,mul(sub(b,a),t)),
    cross=(a,b)=>[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],
    dot=(a,b)=>a[0]*b[0]+a[1]*b[1]+a[2]*b[2],nrm=a=>mul(a,1/(Math.hypot(a[0],a[1],a[2])||1));
  const qn=q=>nrm(cross(sub(q[2],q[0]),sub(q[3],q[1])));
  const at=(q,u,v)=>mix(mix(q[0],q[1],u),mix(q[3],q[2],u),v);
  const mean=ps=>mul(ps.reduce(add),1/ps.length);
  const sm=(a,b,x)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
  const lin=hex=>new THREE.Color(hex).convertSRGBToLinear();
  /* Projektion für UV: je nach Hauptrichtung der Fläche */
  const proj=(p,n)=>{const ax=Math.abs(n[0]),ay=Math.abs(n[1]),az=Math.abs(n[2]);
    return ay>=ax&&ay>=az?[p[0],p[2]]:ax>=az?[p[2],p[1]]:[p[0]+.37,p[1]];};

  /* ---------- Mustergeneratoren (kachelbar, 1024 px = 5,5 m) ---------- */
  const TS=1024;
  /* kachelbares Wertrauschen mit n Zellen je Kachel */
  function noise(seed,n){
    const r=mulberry(seed),a=[];for(let i=0;i<n*n;i++)a.push(r());
    return(x,y)=>{
      const fx=x/TS*n,fy=y/TS*n,ix=Math.floor(fx),iy=Math.floor(fy),u=(fx-ix)*(fx-ix)*(3-2*(fx-ix)),v=(fy-iy)*(fy-iy)*(3-2*(fy-iy));
      const i0=((ix%n)+n)%n,i1=(i0+1)%n,j0=((iy%n)+n)%n,j1=(j0+1)%n;
      return a[j0*n+i0]*(1-u)*(1-v)+a[j0*n+i1]*u*(1-v)+a[j1*n+i0]*(1-u)*v+a[j1*n+i1]*u*v;
    };
  }
  const rgb=h=>[parseInt(h.slice(1,3),16),parseInt(h.slice(3,5),16),parseInt(h.slice(5,7),16)];
  /* pixelweise in halber Auflösung zeichnen und hochziehen */
  function pix(g,fn,res){
    const s=res||512,c=document.createElement('canvas');c.width=c.height=s;
    const x=c.getContext('2d'),img=x.createImageData(s,s),d=img.data,k=TS/s;
    for(let j=0;j<s;j++)for(let i=0;i<s;i++){const col=fn(i*k,j*k),o=(j*s+i)*4;d[o]=col[0];d[o+1]=col[1];d[o+2]=col[2];d[o+3]=255;}
    x.putImageData(img,0,0);g.drawImage(c,0,0,TS,TS);
  }
  /* weicher Fleck als geschlossene Kurve, über den Kachelrand fortgesetzt */
  function blob(g,rand,cx,cy,rx,ry,rot,col){
    const pts=[];for(let k=0;k<10;k++){const a=k/10*PI2,q=.55+rand()*.75,x=Math.cos(a)*rx*q,y=Math.sin(a)*ry*q;
      pts.push([x*Math.cos(rot)-y*Math.sin(rot),x*Math.sin(rot)+y*Math.cos(rot)]);}
    g.fillStyle=col;
    for(const ox of [-TS,0,TS])for(const oy of [-TS,0,TS]){
      g.beginPath();
      for(let k=0;k<=10;k++){
        const a=pts[k%10],b=pts[(k+1)%10],mx=cx+ox+(a[0]+b[0])/2,my=cy+oy+(a[1]+b[1])/2;
        if(!k)g.moveTo(mx,my);else g.quadraticCurveTo(cx+ox+a[0],cy+oy+a[1],mx,my);
      }
      g.fill();
    }
  }
  const PAT={
    plain(g,c,rand,seed){
      const a=noise(seed,5),b=noise(seed+1,18),c0=rgb(c.colors[0]),c1=rgb(c.colors[1]),c2=rgb(c.colors[2]||c.colors[0]);
      pix(g,(x,y)=>{const t=a(x,y)*.7+b(x,y)*.3,k=t<.5?sm(.3,.5,t):sm(.5,.72,t),p=t<.5?c1:c0,q=t<.5?c0:c2;
        return[p[0]+(q[0]-p[0])*k,p[1]+(q[1]-p[1])*k,p[2]+(q[2]-p[2])*k];},256);
    },
    parade(g,c,rand,seed){   // sattes Lackgrün, kaum Schmutz, saubere Kanten
      g.fillStyle=c.colors[0];g.fillRect(0,0,TS,TS);
      const a=noise(seed,6);
      pix(g,(x,y)=>{const k=1+(a(x,y)-.5)*.09,c0=rgb(c.colors[0]);return[c0[0]*k,c0[1]*k,c0[2]*k];},128);
    },
    fleck(g,c,rand){   // NATO-Art: große weiche Flecken mit ausgefransten Rändern
      const s=c.big||1;g.fillStyle=c.colors[0];g.fillRect(0,0,TS,TS);
      const lay=(col,n,rx,ry)=>{for(let i=0;i<n;i++){
        const cx=((i%4)+rand()*.9)*TS/4,cy=((i/4|0)+rand()*.9)*TS/Math.ceil(n/4),r=(.65+rand()*.7)*s,rot=(rand()-.5)*1.2;
        blob(g,rand,cx,cy,rx*r,ry*r,rot,col);
        for(let k=0;k<3;k++)blob(g,rand,cx+(rand()-.5)*rx*2.4*r,cy+(rand()-.5)*ry*2*r,rx*r*.35,ry*r*.35,rot,col);
      }};
      lay(c.colors[1],12,120,75);lay(c.colors[2],9,95,48);
    },
    splinter(g,c,rand){   // harte, kantige Splitter (verzerrte Voronoi-Zellen)
      const s=c.big||1,pts=[],n=Math.round(46/(s*s)),cols=c.colors.map(rgb);
      for(let i=0;i<n;i++)pts.push([rand()*TS,rand()*TS,i%cols.length]);
      const ca=Math.cos(.55),sa=Math.sin(.55);
      pix(g,(x,y)=>{
        let best=1e12,k=0;
        for(const p of pts){
          let dx=x-p[0],dy=y-p[1];dx-=Math.round(dx/TS)*TS;dy-=Math.round(dy/TS)*TS;
          const u=dx*ca+dy*sa,v=-dx*sa+dy*ca,d=Math.abs(u)*.55+Math.abs(v)*1.5+Math.abs(u+v)*.25;
          if(d<best){best=d;k=p[2];}
        }
        return cols[k];
      },512);
    },
    digital(g,c){   // Pixelmuster
      const cols=c.colors.map(rgb),B=16,n1=noise(c.seed+2,7),n2=noise(c.seed+3,9),n3=noise(c.seed+4,13),j=noise(c.seed+5,TS/B);
      pix(g,(x,y)=>{
        const bx=Math.floor(x/B)*B,by=Math.floor(y/B)*B,q=(j(bx,by)-.5)*.22;
        let k=0;
        if(n1(bx,by)+q>.56)k=1;
        if(cols[2]&&n2(bx,by)+q>.6)k=2;
        if(cols[3]&&n3(bx,by)+q>.67)k=3;
        return cols[k];
      },TS/4);
    },
    winter(g,c,rand,seed){   // Kalkanstrich, ungleich abgewaschen
      const under=rgb(c.colors[1]),under2=rgb(c.colors[2]),white=rgb(c.colors[0]);
      const a=noise(seed,6),b=noise(seed+1,22),f=noise(seed+2,90),st=noise(seed+3,70),u=noise(seed+4,5);
      pix(g,(x,y)=>{
        const wear=a(x,y)*.55+b(x,y)*.3+f(x,y)*.15+(st(x,y*.16)-.5)*.34;
        const base=u(x,y)>.55?under2:under,k=sm(.32,.47,wear),shade=1-(1-b(x,y))*.09;
        return[base[0]+(white[0]*shade-base[0])*k,base[1]+(white[1]*shade-base[1])*k,base[2]+(white[2]*shade-base[2])*k];
      },640);
    },
    mottle(g,c,rand,seed){   // Grundton mit Spritzern und Sprühflecken
      PAT.plain(g,c,rand,seed);
      for(let i=0;i<110;i++){
        const x=rand()*TS,y=rand()*TS,r=10+rand()*26;
        blob(g,rand,x,y,r*1.4,r,rand()*3,c.colors[1+i%2]+(i%3?'cc':'88'));
      }
      for(let i=0;i<2200;i++){g.fillStyle=c.colors[1+i%2];g.fillRect(rand()*TS,rand()*TS,2+rand()*5,2+rand()*4);}
    },
    stripes(g,c,rand,seed){   // wellige Schrägstreifen
      const cols=c.colors.map(rgb),a=noise(seed,7),b=noise(seed+1,30),w=noise(seed+2,4);
      pix(g,(x,y)=>{
        const ph=(3*x+2*y)/TS*PI2+(a(x,y)-.5)*5+(b(x,y)-.5)*1.1,v=Math.sin(ph)+(w(x,y)-.5)*.9;
        const v2=Math.sin(ph*2+1.3+(a(y,x)-.5)*4);
        return v>.3?cols[1]:(v<-.55&&v2>.2?cols[2]:cols[0]);
      },640);
    },
    net(g,c,rand,seed){   // Tarnnetz: Maschen und Blattfetzen
      PAT.plain(g,{colors:[c.colors[0],c.colors[3]||c.colors[1],c.colors[2]]},rand,seed);
      for(let i=0;i<520;i++){
        const x=rand()*TS,y=rand()*TS;
        blob(g,rand,x,y,14+rand()*20,6+rand()*8,rand()*PI2,c.colors[1+(rand()*3|0)]);
      }
      g.strokeStyle='rgba(60,48,28,.2)';g.lineWidth=2;
      for(let k=-16;k<32;k++)for(const s of [-1,1]){g.beginPath();g.moveTo(k*64,0);g.lineTo(k*64+s*TS,TS);g.stroke();}
    },
    ambush(g,c,rand,seed){   // Hinterhalt: Dreifarbflecken mit Tupfen in Gegenfarbe
      PAT.fleck(g,c,rand,seed);
      const d=g.getImageData(0,0,TS,TS).data,cols=c.colors.map(rgb),n=cols.length;
      for(let i=0;i<520;i++){
        const x=rand()*TS,y=rand()*TS,o=((y|0)*TS+(x|0))*4;
        let k=0,best=1e9;cols.forEach((q,j)=>{const e=Math.abs(q[0]-d[o])+Math.abs(q[1]-d[o+1])+Math.abs(q[2]-d[o+2]);if(e<best){best=e;k=j;}});
        g.fillStyle=c.colors[k===0?1+(rand()*(n-1)|0):0];
        for(let j=0;j<5;j++){g.beginPath();g.arc(x+(rand()-.5)*62,y+(rand()-.5)*62,5+rand()*7,0,PI2);g.fill();}
      }
    },
    masster(g,c,rand){   // breite Bänder mit dunklen Trennkanten
      g.fillStyle=c.colors[0];g.fillRect(0,0,TS,TS);
      for(let i=0;i<15;i++){
        const cx=((i%5)+rand())*TS/5,cy=((i/5|0)+rand())*TS/3,col=c.colors[1+i%2],rot=-.5+(rand()-.5)*.35;
        blob(g,rand,cx,cy,190,52,rot,c.colors[3]);blob(g,rand,cx+6,cy-8,172,38,rot,col);
      }
    }
  };
  const texes={};
  function camo(type,c){
    const key=type+'/'+c.id;
    if(texes[key])return texes[key];
    let seed=0;for(const ch of key)seed=(seed*31+ch.charCodeAt(0))|0;
    seed=Math.abs(seed)%100000;
    const cc=Object.assign({seed},c);
    const t=canvasTex(TS,TS,(g,w,h)=>{
      const rand=mulberry(seed);
      (PAT[c.pat]||PAT.plain)(g,cc,rand,seed);
      /* Korn */
      const img=g.getImageData(0,0,w,h),d=img.data,amp=c.pat==='parade'?6:15;
      for(let i=0;i<d.length;i+=4){const v=(rand()-.5)*amp;d[i]+=v;d[i+1]+=v;d[i+2]+=v;}
      g.putImageData(img,0,0);
      const clean=c.pat==='parade';
      /* Staub, Ölflecken, Kratzer */
      for(let i=0;i<(clean?500:2400);i++){
        g.fillStyle=rand()<.6?'rgba(170,145,105,.14)':'rgba(10,12,8,.16)';
        const x=rand()*w,y=rand()*h;g.fillRect(x,y,1+rand()*5,1+rand()*(rand()<.08?30:4));
      }
      for(let i=0;i<(clean?40:240);i++){g.fillStyle='rgba(225,225,200,.2)';g.fillRect(rand()*w,rand()*h,2+rand()*9,1);}
      /* Blechstöße und Schraubenreihen */
      for(const y of [96,388,700]){g.fillStyle='rgba(0,0,0,.25)';g.fillRect(0,y,w,2);g.fillStyle='rgba(255,255,235,.12)';g.fillRect(0,y+2,w,2);}
      for(const x of [210,560,872]){g.fillStyle='rgba(0,0,0,.2)';g.fillRect(x,0,2,h);g.fillStyle='rgba(255,255,235,.1)';g.fillRect(x+2,0,2,h);
        for(let y=14;y<h;y+=42){g.fillStyle='rgba(0,0,0,.3)';g.fillRect(x+9,y,4,4);g.fillStyle='rgba(255,255,235,.22)';g.fillRect(x+9,y,3,2);}}
    });
    t.wrapS=t.wrapT=THREE.RepeatWrapping;
    return texes[key]=t;
  }
  let trackImg=null;
  function trackTex(){
    if(trackImg)return trackImg;
    trackImg=canvasTex(128,64,(g,w,h)=>{
      g.fillStyle='#171817';g.fillRect(0,0,w,h);
      g.fillStyle='#4a4842';g.fillRect(0,6,w,44);
      g.fillStyle='#23241f';for(const x of [12,70]){g.fillRect(x,10,46,36);}
      g.fillStyle='#34352f';for(const x of [15,73])g.fillRect(x,13,40,26);
      g.fillStyle='#7b746a';g.fillRect(0,6,9,44);g.fillRect(w-9,6,9,44);g.fillRect(60,6,8,44);
      g.fillStyle='#9a9286';g.fillRect(0,6,w,3);
      g.fillStyle='#000';g.fillRect(0,52,w,12);
      g.fillStyle='#57534b';for(const x of [2,30,94,118])g.fillRect(x,52,9,12);
      const rand=mulberry(9);
      for(let i=0;i<260;i++){g.fillStyle='rgba(150,122,86,.35)';g.fillRect(rand()*w,rand()*h,1+rand()*4,1+rand()*3);}
    });
    trackImg.wrapS=trackImg.wrapT=THREE.RepeatWrapping;
    return trackImg;
  }

  /* ---------- Sammel-Geometrie (eigene Zusammenführung) ----------
     Farbe {s:k} = Anstrichfarbe der Tarnung mal k (wird je Tarnung eingesetzt) */
  const SOL=k=>({r:k,g:k,b:k,s:true});
  function Bag(y0){this.p=[];this.n=[];this.u=[];this.c=[];this.s=[];this.y0=y0||0;}
  Bag.prototype.vert=function(p,n,fn,col,dirt){
    this.p.push(p[0],p[1],p[2]);this.n.push(n[0],n[1],n[2]);
    const u=proj(p,fn);this.u.push(u[0]/UVS,u[1]/UVS);
    let r=col.r,g=col.g,b=col.b;
    if(dirt){const k=sm(1.35,.25,p[1]+this.y0);r*=1+k*.42;g*=1+k*.16;b*=1-k*.2;
      const s=.8+.2*sm(.1,1.0,p[1]+this.y0);r*=s;g*=s;b*=s;}
    if(col.s)this.s.push(this.c.length/3);
    this.c.push(r,g,b);
  };
  Bag.prototype.tri=function(a,b,c,col,dirt){
    const n=nrm(cross(sub(b,a),sub(c,a)));
    for(const p of [a,b,c])this.vert(p,n,n,col,dirt);
  };
  /* konvexer Körper aus Flächen: jede Fläche wird nach außen gedreht */
  Bag.prototype.solid=function(faces,col,dirt){
    const all=[];for(const f of faces)for(const p of f)all.push(p);
    const c=mean(all);
    for(let f of faces){
      let n=[0,0,0];for(let i=0;i<f.length;i++)n=add(n,cross(sub(f[i],f[0]),sub(f[(i+1)%f.length],f[0])));
      if(Math.hypot(...n)<1e-7)continue;
      if(dot(n,sub(mean(f),c))<0)f=f.slice().reverse();
      for(let i=1;i<f.length-1;i++)this.tri(f[0],f[i],f[i+1],col,dirt);
    }
  };
  Bag.prototype.geo=function(){
    const g=new THREE.BufferGeometry();
    g.setAttribute('position',new THREE.Float32BufferAttribute(this.p,3));
    g.setAttribute('normal',new THREE.Float32BufferAttribute(this.n,3));
    g.setAttribute('uv',new THREE.Float32BufferAttribute(this.u,2));
    g.setAttribute('color',new THREE.Float32BufferAttribute(this.c,3));
    g.userData.solid=this.s;g.computeBoundingSphere();return g;
  };
  Bag.prototype.merge=function(geom,m,col,dirt){
    const g=geom.index?geom.toNonIndexed():geom.clone();g.applyMatrix4(m);
    const p=g.attributes.position.array,n=g.attributes.normal.array;
    for(let i=0;i<p.length;i+=9){
      const a=[p[i],p[i+1],p[i+2]],b=[p[i+3],p[i+4],p[i+5]],c=[p[i+6],p[i+7],p[i+8]];
      const fn=nrm(cross(sub(b,a),sub(c,a)));
      [a,b,c].forEach((q,k)=>this.vert(q,[n[i+k*3],n[i+k*3+1],n[i+k*3+2]],fn,col,dirt));
    }
  };
  /* Geometrie mit eingesetzter Anstrichfarbe (teilt Positionen) */
  function tint(geo,col){
    if(!geo.userData.solid.length)return geo;
    const g=new THREE.BufferGeometry();
    for(const k of ['position','normal','uv'])g.setAttribute(k,geo.attributes[k]);
    const c=geo.attributes.color.clone();
    for(const i of geo.userData.solid)c.setXYZ(i,c.getX(i)*col.r,c.getY(i)*col.g,c.getZ(i)*col.b);
    g.setAttribute('color',c);g.boundingSphere=geo.boundingSphere;return g;
  }
  const M=(pos,rot,scale)=>new THREE.Matrix4().compose(vv(pos),new THREE.Quaternion().setFromEuler(new THREE.Euler(...(rot||[0,0,0]))),scale?vv(scale):v3(1,1,1));
  /* Stab/Zylinder zwischen zwei Punkten */
  function cyl(bag,a,b,r0,r1,seg,col,dirt,open){
    const d=vv(b).sub(vv(a)),l=d.length();if(l<1e-4)return;
    const g=new THREE.CylinderGeometry(r1,r0,l,seg||8,1,!!open);
    const m=new THREE.Matrix4().compose(vv(a).add(vv(b)).multiplyScalar(.5),
      new THREE.Quaternion().setFromUnitVectors(v3(0,1,0),d.normalize()),v3(1,1,1));
    bag.merge(g,m,col,dirt);
  }
  /* Kasten mit gefasten Kanten */
  function cbox(bag,pos,size,col,rot,ch,dirt){
    const h=mul(size,.5),c=Math.min(ch===undefined?.035:ch,h[0]*.45,h[1]*.45,h[2]*.45);
    const m=M(pos,rot);
    const V=(s,ax)=>{const p=[0,1,2].map(i=>s[i]*(h[i]-(i===ax?0:c)));return vv(p).applyMatrix4(m).toArray();};
    const faces=[];
    for(let ax=0;ax<3;ax++)for(const s of [-1,1]){
      const a=(ax+1)%3,b=(ax+2)%3,f=[[-1,-1],[1,-1],[1,1],[-1,1]].map(([x,y])=>{const k=[0,0,0];k[ax]=s;k[a]=x;k[b]=y;return V(k,ax);});
      faces.push(f);
    }
    if(c>0){
      for(let ax=0;ax<3;ax++){const a=(ax+1)%3,b=(ax+2)%3;
        for(const x of [-1,1])for(const y of [-1,1]){
          const k0=[0,0,0],k1=[0,0,0];k0[a]=k1[a]=x;k0[b]=k1[b]=y;k0[ax]=-1;k1[ax]=1;
          faces.push([V(k0,a),V(k1,a),V(k1,b),V(k0,b)]);
        }
      }
      for(const x of [-1,1])for(const y of [-1,1])for(const z of [-1,1])faces.push([V([x,y,z],0),V([x,y,z],1),V([x,y,z],2)]);
    }
    bag.solid(faces,col,dirt);
  }
  /* Platte mit Dicke d nach innen */
  function slab(bag,q,d,col,dirt){
    const n=qn(q),b=q.map(p=>sub(p,mul(n,d)));
    bag.solid([q,b,...[0,1,2,3].map(i=>[q[i],q[(i+1)%4],b[(i+1)%4],b[i]])],col,dirt);
  }
  function quad(bag,q,col,dirt){bag.tri(q[0],q[1],q[2],col,dirt);bag.tri(q[0],q[2],q[3],col,dirt);}
  /* Ziffern als Strichzüge im Raster 2 x 4 */
  const STROKE={0:[[0,0,2,0],[2,0,2,4],[2,4,0,4],[0,4,0,0]],1:[[1,0,1,4],[1,4,0,3]],2:[[0,4,2,4],[2,4,2,2],[2,2,0,0],[0,0,2,0]],
    3:[[0,4,2,4],[2,4,2,0],[2,0,0,0],[0,2,2,2]],4:[[0,4,0,2],[0,2,2,2],[2,4,2,0]],5:[[2,4,0,4],[0,4,0,2],[0,2,2,2],[2,2,2,0],[2,0,0,0]],
    6:[[2,4,0,4],[0,4,0,0],[0,0,2,0],[2,0,2,2],[2,2,0,2]],7:[[0,4,2,4],[2,4,.5,0]]};
  const NUMBER={leo2a6:'214',leo2a8:'321',merkava4:'413',t14:'104',t90m:'227',abrams:'32',tiger1:'131',tiger2:'213',m84as1:'517',gepard:'412',tunguska:'326'};

  /* ---------- Aufbau eines Typs ---------- */
  const cache={};
  function design(type){
    if(cache[type])return cache[type];
    const T=TANKS[type],A=ARMOR[type],g=T.geo,ww2=T.epoche==='ww2';
    const hullB={paint:new Bag(),metal:new Bag(),glass:new Bag()};
    const turB={paint:new Bag(T.turretPos[1]),metal:new Bag(T.turretPos[1]),glass:new Bag(T.turretPos[1])};
    const gunB={paint:new Bag(T.turretPos[1]+T.gunPos[1])};
    const barB={paint:new Bag(T.turretPos[1]+T.gunPos[1]),metal:new Bag(T.turretPos[1]+T.gunPos[1])};
    const W1=new THREE.Color(1,1,1),SHADE=new THREE.Color(.74,.74,.74),LIGHT=new THREE.Color(1.16,1.16,1.13);
    const DARK=lin(0x262825),RUB=lin(0x1b1c1b),STEEL=lin(0x5c5e58),BLK=lin(0x0b0c0c),SOLID=SOL(1),
      WOOD=lin(0x57422b),CANVAS=SOL(.66),RED=lin(0x8a1f16),LENS=lin(0x2d5f7a),WARM=lin(0xfff0c0);
    const P={};for(const p of A.plates)P[p.id]=p;
    const H=hullB,TU=turB,flak=T.klasse==='flak';
    let radB=null,radPos=null,samGeo=null;const samPos=[];
    const on=(id,u,v,off)=>add(at(P[id].q,u,v),mul(qn(P[id].q),off||0));

    /* ----- Außenhaut aus den Panzerplatten ----- */
    const keil={};
    for(const p of A.plates){
      const B=p.frame==='hull'?H:p.frame==='turret'?TU:gunB,q=p.q;
      if(p.kind==='era')continue;
      if(p.keil){(keil[p.keil]=keil[p.keil]||[]).push(p);continue;}
      if(p.kind==='nera'){slab(B.paint,q,p.d,W1,true);
        const n=qn(q);for(const [u,v] of [[.08,.12],[.92,.12],[.08,.88],[.92,.88],[.5,.12],[.5,.88]]){const a=add(at(q,u,v),mul(n,.001));cyl(B.metal,a,add(a,mul(n,.022)),.022,.018,6,SOLID);}
        continue;}
      if(p.teil==='skirt'){
        /* Schürzen als einzelne Tafeln mit Fuge, Gummilappen darunter */
        const k=Math.max(1,Math.round(Math.abs(q[1][2]-q[0][2])/.82)),s=Math.sign(q[0][0]);
        for(let i=0;i<k;i++){
          const a=(i+.012)/k,b=(i+.988)/k;
          const pq=[at(q,a,0),at(q,b,0),at(q,b,1),at(q,a,1)];
          slab(H.paint,pq,.045,W1,true);
          const n=qn(pq);
          for(const [u,v] of [[.1,.1],[.9,.1],[.1,.9],[.9,.9]]){const c=at(pq,u,v);cyl(H.metal,c,add(c,mul(n,.022)),.024,.018,6,SOLID,true);}
          const z=pq.map(x=>x[2]),lo=Math.min(...pq.map(x=>x[1]));
          cbox(H.metal,[s*(g.W+.01),lo-.055,(Math.min(...z)+Math.max(...z))/2],[.02,.11,Math.max(...z)-Math.min(...z)-.03],RUB,null,0,true);
        }
        continue;
      }
      if(p.id==='g_blende'){
        const d=p.d+.22,c=mean(q),back=q.map(x=>[c[0]+(x[0]-c[0])*1.12,c[1]+(x[1]-c[1])*1.08,x[2]+d]),mid=q.map(x=>[c[0]+(x[0]-c[0])*1.12,c[1]+(x[1]-c[1])*1.08,x[2]+.1]);
        const fr=[0,1,2,3];
        gunB.paint.solid([q,...fr.map(i=>[q[i],q[(i+1)%4],mid[(i+1)%4],mid[i]])],W1,true);
        gunB.paint.solid([mid,back,...fr.map(i=>[mid[i],mid[(i+1)%4],back[(i+1)%4],back[i]])],SHADE,true);
        continue;
      }
      quad(B.paint,q,p.id==='h_boden'||/kettenblech/.test(p.id)?SHADE:W1,true);
    }
    for(const L in keil){
      const [o,u]=keil[L][0].q.some(v=>v[1]>.6)?keil[L]:keil[L].slice().reverse();
      const same=(a,b)=>Math.hypot(...sub(a,b))<.002;
      const apex=o.q.filter(a=>u.q.some(b=>same(a,b))),top=o.q.filter(a=>!apex.includes(a)),bot=u.q.filter(a=>!apex.some(b=>same(a,b)));
      quad(TU.paint,o.q,W1,true);quad(TU.paint,u.q,W1,true);
      const pick=(a,outer)=>a.reduce((x,y)=>(outer?Math.abs(x[0])>Math.abs(y[0]):Math.abs(x[0])<Math.abs(y[0]))?x:y);
      for(const s of [0,1]){
        const tri=[pick(apex,s),pick(top,s),pick(bot,s)];
        const n=nrm(cross(sub(tri[1],tri[0]),sub(tri[2],tri[0])));
        const want=(s?1:-1)*Math.sign(tri[0][0]);
        if(n[0]*want<0)TU.paint.tri(tri[0],tri[2],tri[1],SHADE,true);else TU.paint.tri(tri[0],tri[1],tri[2],SHADE,true);
      }
      /* Rückwand */
      TU.paint.solid([[pick(top,0),pick(top,1),pick(bot,1),pick(bot,0)]],SHADE,true);
      cyl(TU.metal,apex[0],apex[1],.022,.022,5,SOLID);
      for(const t of [.15,.4,.65,.9]){const a=at(o.q,t,.5),n=qn(o.q);cyl(TU.metal,a,add(a,mul(n,.03)),.03,.025,6,SOLID);}
    }
    /* Schweißnähte: helle Kante entlang der Grundplatten */
    const seen={};
    for(const p of A.plates){
      if(p.kind!=='basis'||p.frame==='gun'||p.teil==='skirt'||/boden|kettenblech|t_unter/.test(p.id))continue;
      for(let i=0;i<4;i++){
        const a=p.q[i],b=p.q[(i+1)%4],key=p.frame+[a,b].map(String).sort().join('|');
        if(seen[key]||Math.hypot(...sub(a,b))<.3)continue;seen[key]=1;
        const bg=(p.frame==='hull'?H:TU).paint;
        cyl(bg,a,b,.014,.014,4,LIGHT,true,true);
      }
    }

    /* ----- Bauteile ----- */
    const bolt=(b,a,n,r)=>cyl(b.metal,a,add(a,mul(n,.025)),r||.025,(r||.025)*.8,6,SOLID);
    function hatch(b,x,y,z,r,cup){
      if(cup){cyl(b.paint,[x,y-.03,z],[x,y+cup,z],r*1.22,r*1.12,18,W1,true);y+=cup;
        for(let i=0;i<7;i++){const a=i/7*PI2+.2,px=x+Math.sin(a)*r*1.12,pz=z-Math.cos(a)*r*1.12;
          cbox(b.paint,[px,y-cup*.38,pz],[.15,.09,.07],W1,[0,-a,0],.015);
          cbox(b.glass,[x+Math.sin(a)*r*1.18,y-cup*.36,z-Math.cos(a)*r*1.18],[.11,.045,.035],LENS,[0,-a,0],0);}}
      cyl(b.paint,[x,y-.02,z],[x,y+.045,z],r,r*.95,18,SHADE,true);
      cyl(b.paint,[x,y+.04,z],[x,y+.07,z],r*.72,r*.6,18,W1,true);
      cbox(b.metal,[x+r*.45,y+.09,z],[.05,.035,.2],DARK,null,.008);
      cbox(b.metal,[x,y+.06,z+r*.93],[r*.9,.05,.08],STEEL,null,.01);
      for(let i=0;i<8;i++){const a=i/8*PI2;bolt(b,[x+Math.sin(a)*r*.86,y+.04,z+Math.cos(a)*r*.86],[0,1,0],.018);}
    }
    function peri(b,x,y,z,yaw){
      cbox(b.paint,[x,y+.05,z],[.2,.11,.14],W1,[0,yaw||0,0],.02);
      const n=[-Math.sin(yaw||0),0,-Math.cos(yaw||0)];
      cbox(b.glass,[x+n[0]*.072,y+.06,z+n[2]*.072],[.14,.05,.02],LENS,[0,yaw||0,0],0);
    }
    function light(b,x,y,z){
      cbox(b.paint,[x,y,z],[.17,.14,.14],SHADE,null,.03);
      cyl(b.glass,[x,y,z-.065],[x,y,z-.085],.05,.05,10,WARM);
      for(const dx of [-.09,.09])cyl(b.metal,[x+dx,y-.08,z-.09],[x+dx,y+.09,z-.09],.012,.012,5,DARK);
      cyl(b.metal,[x-.09,y+.09,z-.09],[x+.09,y+.09,z-.09],.012,.012,5,DARK);
    }
    function line(b,pts,r,col){for(let i=1;i<pts.length;i++)cyl(b.metal,pts[i-1],pts[i],r,r,5,col||STEEL,false,true);}
    function eye(b,p,r){b.metal.merge(new THREE.TorusGeometry(r||.07,.022,6,10),M(p,[HP,0,0]),STEEL);}
    function shackle(b,x,y,z){cbox(b.metal,[x,y,z+.02],[.09,.17,.14],DARK,null,.02);b.metal.merge(new THREE.TorusGeometry(.07,.022,6,10),M([x,y-.02,z-.06],[0,HP,0]),STEEL);}
    function antenna(b,x,y,z,l){cyl(b.metal,[x,y,z],[x,y+.16,z],.055,.045,8,DARK);cyl(b.metal,[x,y+.16,z],[x+x*.04,y+l,z+l*.16],.012,.006,4,BLK,false,true);}
    /* Nebelwerfer: Becher in Reihen, schräg nach außen/vorn */
    function smoke(x,y,z,s,cols,rows,yaw){
      cbox(TU.paint,[x-s*.03,y,z],[.1,.3,cols*.15+.06],SHADE,[0,s*yaw,0],.02);
      for(let i=0;i<cols;i++)for(let j=0;j<rows;j++){
        const zz=z+(i-(cols-1)/2)*.15,a=[x-s*(i-(cols-1)/2)*.15*Math.sin(yaw),y+(j-(rows-1)/2)*.13,zz];
        const b=add(a,[s*.17,.12,-.13+i*.03]);
        cyl(TU.metal,a,b,.052,.052,8,SOLID);cyl(TU.metal,b,add(b,mul(sub(b,a),.04)),.038,.038,8,BLK);
      }
    }
    function mg(x,y,z,big,shield){
      const l=big?1.0:.7,r=big?.028:.018;
      cyl(TU.metal,[x,y-.3,z],[x,y,z],.045,.035,8,DARK);
      cbox(TU.metal,[x,y+.07,z],[.11,.14,.5],DARK,null,.015);
      cyl(TU.metal,[x,y+.08,z-.25],[x,y+.08,z-.25-l],r,r*.8,8,BLK);
      cyl(TU.metal,[x,y+.08,z-.25],[x,y+.08,z-.25-l*.45],r*1.55,r*1.55,8,DARK);
      cyl(TU.metal,[x,y+.08,z-.2-l],[x,y+.08,z-.3-l],r*1.4,r*1.4,6,BLK);
      cbox(TU.paint,[x+.15,y+.04,z+.02],[.17,.19,.25],SHADE,null,.02);
      cbox(TU.metal,[x,y+.04,z+.31],[.05,.13,.09],DARK,null,.01);
      if(shield)for(const s of [-1,1])cbox(TU.paint,[x+s*.22,y+.13,z-.2],[.3,.32,.035],W1,[0,s*.45,0],.008);
    }
    function sightHead(b,x,y,z,r,h){   // Rundblickperiskop
      cyl(b.paint,[x,y,z],[x,y+h*.45,z],r*.7,r*.62,12,W1,true);
      cbox(b.paint,[x,y+h*.72,z],[r*2,h*.55,r*1.8],W1,null,.05);
      cbox(b.metal,[x,y+h*.72,z-r*.91],[r*1.5,h*.4,.02],BLK,null,0);
      cbox(b.glass,[x,y+h*.72,z-r*.93],[r*1.2,h*.28,.02],LENS,null,0);
      cbox(b.paint,[x,y+h*1.02,z-r*.1],[r*2.15,.045,r*2.1],SHADE,null,.015);
    }
    /* Gitterkorb aus Rohren */
    function rack(x0,x1,y0,y1,z0,z1,n){
      const c=SOLID,pts=[[x0,z0],[x0,z1],[x1,z1],[x1,z0]];
      for(const y of [y0,(y0+y1)/2,y1])line(TU,pts.map(p=>[p[0],y,p[1]]),.018,c);
      for(let i=0;i<=n;i++){const x=x0+(x1-x0)*i/n;cyl(TU.metal,[x,y0,z1],[x,y1,z1],.015,.015,5,c);cyl(TU.metal,[x,y0,z0],[x,y0,z1],.014,.014,4,c);}
      for(const x of [x0,x1])for(let k=1;k<4;k++){const z=z0+(z1-z0)*k/4;cyl(TU.metal,[x,y0,z],[x,y1,z],.014,.014,5,c);}
    }
    function bag(b,x,y,z,sx,sy,sz,col){cbox(b.metal,[x,y,z],[sx,sy,sz],col||CANVAS,[0,(x*7%1)*.08,0],Math.min(sy,sz)*.3);
      for(const dx of [-.28,.28])cbox(b.metal,[x+dx*sx,y,z],[.04,sy*1.04,sz*1.04],DARK,null,.005);}
    function grille(x,y,z,w,d,n){   // liegendes Lüftungsgitter auf dem Deck
      cbox(H.metal,[x,y+.006,z],[w,.012,d],BLK,null,0);
      for(let i=0;i<n;i++)cbox(H.paint,[x,y+.028,z-d/2+(i+.5)*d/n],[w,.022,d/n*.45],W1,[.35,0,0],.004);
      for(const s of [-1,1]){cbox(H.paint,[x+s*(w/2+.03),y+.03,z],[.06,.06,d+.12],W1,null,.012);cbox(H.paint,[x,y+.03,z+s*(d/2+.03)],[w,.06,.06],W1,null,.012);}
    }
    function fanRound(x,y,z,r){   // runde Lüftergitter am Heck
      cyl(H.metal,[x,y,z-.03],[x,y,z+.012],r,r,20,BLK);
      for(const k of [1,.72,.44])H.paint.merge(new THREE.TorusGeometry(r*k,k===1?.04:.015,5,20),M([x,y,z+.035]),k===1?W1:SHADE);
      for(let i=0;i<6;i++){const a=i*Math.PI/6;cyl(H.metal,[x-Math.cos(a)*r,y-Math.sin(a)*r,z+.04],[x+Math.cos(a)*r,y+Math.sin(a)*r,z+.04],.012,.012,4,SOLID);}
      cyl(H.paint,[x,y,z],[x,y,z+.07],.07,.05,10,W1);
    }
    function engineDeck(z0,z1){
      const y=g.ry;
      for(const s of [-1,1])grille(s*.85,y,(z0+z1)/2,.95,(z1-z0),9);
      cbox(H.paint,[0,y+.025,(z0+z1)/2],[.55,.05,z1-z0],W1,null,.012);
      for(let i=0;i<4;i++)for(const x of [-.22,.22])bolt(H,[x,y+.05,z0+.15+i*(z1-z0-.3)/3],[0,1,0]);
    }
    function rearLights(z){for(const s of [-1,1]){cbox(H.paint,[s*1.6,g.ry-.12,z+.04],[.22,.14,.1],SHADE,null,.02);cbox(H.glass,[s*1.6,g.ry-.12,z+.095],[.14,.07,.02],RED,null,0);}}
    function fenderStow(s,z,l){const h=type==='t90m'?.14:.22;cbox(H.paint,[s*(g.W-.36),g.ry+h/2,z],[.62,h,l],W1,null,.045);
      for(const d of [-.3,.3])cbox(H.metal,[s*(g.W-.36),g.ry+h+.005,z+d*l],[.4,.02,.05],DARK,null,.004);}
    function tools(z){
      line(H,[[-g.W+.18,g.ry+.035,z],[-g.W+.18,g.ry+.035,z+1.5]],.025,WOOD);
      cbox(H.metal,[-g.W+.18,g.ry+.05,z-.1],[.16,.05,.22],DARK,null,.01);
      line(H,[[-g.W+.34,g.ry+.04,z+.3],[-g.W+.34,g.ry+.04,z+1.7]],.022,STEEL);
    }
    function cables(y,z){ for(const s of [-1,1]){
      const x=s*(g.W-.1);line(H,[[x,y,z-2.4],[x-s*.03,y+.01,z-1.2],[x,y,z],[x-s*.14,y,z+.3]],.028);eye(H,[x,y,z-2.45]);eye(H,[x-s*.16,y,z+.36]);}}
    /* taktische Nummer auf einer Platte (nur Ziffern) */
    function number(id,u,v,h,off){
      const q=P[id].q,n=qn(q),ex=nrm(sub(q[1],q[0])),ey=nrm(cross(n,ex)),txt=NUMBER[type],w=h/2;
      const c=add(at(q,u,v),mul(n,off||.02)),t=h*.07;
      const white=lin(0xdcdcd2);
      [...txt].forEach((ch,i)=>{
        const ox=(i-(txt.length-1)/2)*w*1.55;
        const fr=P[id].frame==='turret'?TU:H;
        for(const [t2,lift,col,bg] of ww2?[[t*1.7,0,white,fr.metal],[t*.75,.006,W1,fr.paint]]:[[t*1.75,0,BLK,fr.metal],[t,.006,white,fr.metal]])for(const [x0,y0,x1,y1] of STROKE[ch]){
          const pt=(x,y)=>add(add(add(c,mul(n,lift)),mul(ex,ox+(x/2-.5)*w)),mul(ey,(y/4-.5)*h));
          const a=pt(x0,y0),b=pt(x1,y1),d=nrm(sub(b,a)),s=mul(nrm(cross(n,d)),t2),a2=sub(a,mul(d,t2)),b2=add(b,mul(d,t2));
          quad(bg,[sub(a2,s),sub(b2,s),add(b2,s),add(a2,s)],col);
        }
      });
    }
    const roof=g.h,gy=z=>g.ys+(g.ry-g.ys)*Math.max(0,Math.min(1,(z-g.zf)/(g.zg-g.zf)));
    const slope=-Math.atan2(g.ry-g.ys,g.zg-g.zf);
    /* Gemeinsames an Bug und Heck */
    if(!ww2)for(const s of [-1,1]){
      light(H,s*(g.W-.32),gy(g.zf+.3)+.1,g.zf+.3);
      shackle(H,s*.72,g.ys-.14,g.zf+.02);
      shackle(H,s*.72,g.ys-.3,g.zr-.1);
      cbox(H.paint,[s*((g.W+g.wl)/2),g.ys-.02,g.zf+.04],[g.W-g.wl,.07,.12],SHADE,null,.015);
      cbox(H.metal,[s*((g.W+g.wl)/2),g.ys-.2,g.zf+.1],[g.W-g.wl-.06,.3,.025],RUB,[.25,0,0],.006,true);
      cbox(H.metal,[s*((g.W+g.wl)/2),g.ys-.14,g.zr-.14],[g.W-g.wl-.06,.36,.025],RUB,[-.2,0,0],.006,true);
    }

    /* ===== Einzelne Typen ===== */
    if(type==='leo2a6'||type==='leo2a8'){
      const a8=type==='leo2a8';
      /* Fahrerluke rechts vorn */
      hatch(H,.66,g.ry,-1.08,.28);for(const d of [-.28,0,.28])peri(H,.66+d,g.ry,-1.45+Math.abs(d)*.25,-d);
      /* Ersatzkettenglieder und Leisten auf der Schräge */
      for(let i=0;i<5;i++)cbox(H.metal,[-.8+i*.19,gy(-2.6)+.06,-2.6],[.17,.07,.52],DARK,[slope,0,0],.015);
      for(const s of [-1,1])line(H,[[s*.15,gy(-1.75)+.05,-1.75],[s*1.55,gy(-2.1)+.05,-2.1]],.025,SOLID);
      cables(g.ry+.04,2.6);tools(-.4);
      fenderStow(1,.2,1.3);fenderStow(1,1.75,1.4);fenderStow(-1,1.75,1.4);
      engineDeck(1.9,3.5);
      cyl(H.paint,[0,g.ry,1.55],[0,g.ry+.05,1.55],.3,.3,16,W1,true);
      /* Heck: zwei runde Lüftergitter */
      for(const s of [-1,1])fanRound(s*1.15,g.ys+.29,g.zr-.035,.27);
      grille(0,g.ry,3.66,1.2,.2,3);
      for(let i=0;i<9;i++)cbox(H.metal,[0,g.ys+.08+i*.055,g.zr-.09+i*.012],[1.25,.022,.05],DARK,null,.004);
      rearLights(g.zr-.08);
      /* Turmdach */
      hatch(TU,.62,roof,.3,.3,a8?.12:.14);hatch(TU,-.62,roof,.12,.31);
      peri(TU,-.62,roof,-.33,0);peri(TU,-.95,roof,-.2,.5);
      /* Hauptzielgerät EMES in der rechten Dachhaube */
      cbox(TU.paint,[.72,roof+.08,-.62],[.55,.2,.52],W1,null,.05);
      cbox(TU.metal,[.72,roof+.085,-.885],[.44,.13,.02],BLK,null,0);
      cbox(TU.glass,[.62,roof+.085,-.897],[.17,.09,.02],LENS,null,0);cbox(TU.glass,[.83,roof+.085,-.897],[.17,.09,.02],LENS,null,0);
      cbox(TU.paint,[.72,roof+.19,-.86],[.6,.035,.14],SHADE,null,.01);
      sightHead(TU,a8?.22:.32,roof,.82,.17,.42);
      mg(-.62,roof+.3,-.26,false,false);
      TU.paint.merge(new THREE.TorusGeometry(.4,.03,5,20),M([-.62,roof+.03,.12],[HP,0,0]),SHADE);
      /* Wetterfühler, Antennen */
      cyl(TU.metal,[0,roof,1.75],[0,roof+.55,1.75],.018,.012,6,DARK);cyl(TU.metal,[-.05,roof+.55,1.75],[.05,roof+.55,1.75],.035,.035,6,DARK);
      antenna(TU,-1.15,roof,1.75,1.7);antenna(TU,1.15,roof,1.75,1.3);
      for(const x of [-.55,.5])cbox(TU.paint,[x,roof+.015,1.55],[.8,.035,.75],SHADE,null,.008);
      /* Nebelwerfer und Heckkorb */
      for(const s of [-1,1]){
        smoke(s*1.69,.45,a8?2.0:1.05,s,a8?3:4,2,.05);
        for(const z of [-.15,.45])eye(TU,[s*1.45,roof+.04,z],.06);
        if(!a8)cbox(TU.paint,[s*1.55,.5,1.65],[.2,.48,.82],W1,[0,-s*.22,0],.035);
      }
      rack(-1.36,1.36,.22,.7,2.12,2.55,8);
      bag(TU,-.75,.4,2.33,.95,.3,.34);bag(TU,.35,.36,2.33,.6,.24,.34,DARK);
      cbox(TU.paint,[1.02,.43,2.33],[.45,.36,.34],W1,null,.03);
      if(a8){
        /* Trophy: Radarflächen und Werfer */
        for(const s of [-1,1]){
          const boxAt=(z,x,yaw)=>{
            cbox(TU.paint,[s*x,.56,z],[.26,.56,.66],W1,[0,s*yaw,s*-.06],.07);
            const n=[s*Math.cos(yaw),0,-Math.sin(yaw)];
            cbox(TU.metal,[s*x+n[0]*.135,.58,z+n[2]*.135],[.02,.36,.4],DARK,[0,s*yaw,s*-.06],.004);
            cbox(TU.glass,[s*x+n[0]*.146,.58,z+n[2]*.146],[.012,.27,.3],lin(0x39423e),[0,s*yaw,s*-.06],0);
          };
          boxAt(-.12,1.83,.14);boxAt(1.38,1.8,-.2);
          cbox(TU.paint,[s*1.72,.55,.63],[.36,.44,.7],SHADE,null,.06);
          cyl(TU.paint,[s*1.72,.77,.63],[s*1.72,.98,.63],.17,.14,12,W1);
          cbox(TU.metal,[s*1.79,.98,.63],[.14,.1,.3],DARK,[0,0,s*-.35],.02);
        }
        /* Fernbedienbare Waffenstation */
        cyl(TU.paint,[-.1,roof,.5],[-.1,roof+.22,.5],.14,.11,12,W1);
        cbox(TU.paint,[.14,roof+.33,.52],[.19,.22,.24],W1,null,.03);cbox(TU.glass,[.14,roof+.35,.39],[.12,.08,.02],LENS,null,0);
        mg(-.13,roof+.33,.45,false,false);
        light(H,-1.1,gy(-2.9)+.1,-2.9);
        for(const s of ['l','r'])number('h_seite_h_'+s,.3,.5,.3,.02);
      }else for(const s of ['l','r'])number('t_seite1_'+s,.37,.5,.27,.015);
    }

    if(type==='merkava4'){
      /* Motorraum vorn rechts: erhöhte Klappe und Kühlgitter; Fahrer links */
      const yy=z=>gy(z);
      cbox(H.paint,[.66,yy(-2.0)+.035,-2.0],[1.35,.14,1.75],W1,[slope,0,0],.06);
      for(let i=0;i<9;i++){const z=-2.55+i*.11;cbox(H.metal,[.78,yy(z)+.11,z],[.8,.02,.055],BLK,[slope,0,0],.003);}
      for(const x of [.08,1.24])for(const z of [-2.7,-2.0,-1.3])bolt(H,[x,yy(z)+.1,z],[0,1,0],.035);
      hatch(H,-.78,yy(-1.45)+.02,-1.45,.29);for(const d of [-.26,0,.26])peri(H,-.78+d,yy(-1.85),-1.85,-d);
      /* Auspuffgitter rechts seitlich */
      for(let i=0;i<8;i++)cbox(H.metal,[g.W+.012,1.43,-1.0+i*.11],[.025,.3,.055],BLK,null,.004);
      cbox(H.paint,[g.W+.015,1.6,-.62],[.07,.05,1.0],W1,null,.01);
      /* Heck: Heckklappe mit Körben */
      cbox(H.paint,[0,g.ys-.05,g.zr-.07],[.95,.8,.08],SHADE,null,.02);
      cbox(H.metal,[.3,g.ys,g.zr-.01],[.06,.2,.04],DARK,null,.008);
      for(const s of [-1,1]){
        cbox(H.paint,[s*1.2,g.ys+.12,g.zr],[.95,.62,.14],W1,null,.035);
        for(const d of [-.3,0,.3])cbox(H.metal,[s*1.2+d,g.ys+.12,g.zr+.075],[.04,.64,.02],DARK,null,.004);
      }
      rearLights(g.zr-.08);
      fenderStow(-1,1.6,1.8);fenderStow(1,2.3,1.6);fenderStow(1,.3,1.0);tools(-.9);cables(g.ry+.04,2.9);
      grille(-.55,g.ry,-.45,.55,.5,5);
      /* Turm: Kuppel, Luken, Visiere */
      hatch(TU,.66,roof,.4,.3,.13);hatch(TU,-.66,roof,.35,.31,.04);
      sightHead(TU,-.35,roof,.95,.15,.36);
      cbox(TU.paint,[.62,roof+.1,-.32],[.46,.24,.5],W1,null,.07);
      cbox(TU.metal,[.62,roof+.1,-.575],[.36,.15,.02],BLK,null,0);cbox(TU.glass,[.62,roof+.1,-.588],[.28,.1,.02],LENS,null,0);
      mg(-.66,roof+.36,-.02,false,true);mg(.66,roof+.42,.05,false,false);
      /* Maschinengewehr über der Blende */
      cbox(TU.metal,[0,roof-.05,-.75],[.17,.14,.5],DARK,null,.02);cyl(TU.metal,[0,roof-.04,-.95],[0,roof-.04,-2.0],.028,.022,8,BLK);
      cyl(TU.metal,[0,roof-.3,-.7],[0,roof-.1,-.7],.04,.04,8,DARK);
      /* Trophy-Werfer und Radar */
      for(const s of [-1,1]){
        cbox(TU.paint,[s*1.5,.74,.95],[.3,.34,.6],W1,[0,0,s*-.25],.06);
        cbox(TU.glass,[s*1.66,.73,.95],[.015,.2,.36],lin(0x3a423c),[0,0,s*-.25],0);
        cyl(TU.paint,[s*1.25,roof,.95],[s*1.25,roof+.13,.95],.14,.12,10,W1);
        smoke(s*1.56,.5,1.62,s,3,2,.1);
      }
      antenna(TU,-1.0,roof,1.65,1.7);antenna(TU,1.0,roof,1.65,1.7);
      /* Heckkorb und Kettenvorhang mit Kugeln */
      rack(-1.3,1.3,.34,.82,1.98,2.55,9);
      bag(TU,-.65,.52,2.27,1.0,.3,.42);bag(TU,.5,.5,2.27,.85,.26,.42,DARK);
      for(let i=0;i<=24;i++){
        const x=-1.3+i*2.6/24,z=2.55,y=.34,l=.24+((i*7)%5)*.01;
        cyl(TU.metal,[x,y,z],[x,y-l,z],.011,.011,4,DARK,false,true);
        TU.metal.merge(new THREE.IcosahedronGeometry(.047,0),M([x,y-l-.03,z],[i,i*2,0]),STEEL);
      }
      for(const s of [-1,1])for(let i=1;i<4;i++){const z=1.98+i*.14,x=s*1.3;cyl(TU.metal,[x,.34,z],[x,.1,z],.011,.011,4,DARK);TU.metal.merge(new THREE.IcosahedronGeometry(.047,0),M([x,.08,z]),STEEL);}
      for(const s of ['l','r'])number('t_seite2_'+s,.5,.42,.3,.02);
    }

    if(type==='t14'){
      /* Drei Luken in der Kapsel */
      for(const x of [-.66,0,.66]){hatch(H,x,g.ry,-2.02,.26);peri(H,x-.13,g.ry,-2.46,0);peri(H,x+.13,g.ry,-2.46,0);}
      for(const s of [-1,1]){
        cbox(H.paint,[s*1.45,g.ry+.07,.9],[.75,.14,3.4],W1,null,.05);
        for(const z of [-.4,.5,1.4,2.3])cbox(H.metal,[s*1.45,g.ry+.145,z],[.7,.012,.025],DARK,null,0);}
      engineDeck(2.15,3.95);
      for(const s of [-1,1]){
        cbox(H.paint,[s*1.5,g.ry-.22,g.zr+.02],[.62,.34,.32],SHADE,null,.05);
        for(let i=0;i<4;i++)cbox(H.metal,[s*1.5,g.ry-.33+i*.075,g.zr+.185],[.5,.028,.015],BLK,null,0);
      }
      for(let i=0;i<=12;i++){const x=-1.05+i*.175;cbox(H.metal,[x,g.ys+.14,g.zr+.14],[.025,.62,.07],SOLID,null,.004);}
      for(const y of [g.ys-.16,g.ys+.45])line(H,[[-1.1,y,g.zr+.14],[1.1,y,g.zr+.14]],.02,SOLID);
      rearLights(g.zr-.08);
      /* Schutzsystem Afganit: Werferrohre am Turmfuß */
      for(const s of [-1,1]){
        cbox(TU.paint,[s*1.33,.2,.42],[.26,.2,1.45],SHADE,null,.04);
        for(let i=0;i<5;i++){
          const z=-.14+i*.27,a=[s*1.28,.19,z+.07],b=[s*1.66,.37,z-.07];
          cyl(TU.paint,a,b,.085,.085,10,W1);cyl(TU.metal,b,add(b,mul(sub(b,a),.03)),.062,.062,10,BLK);
        }
        /* Radarflächen und Splitterwerfer */
        const fl=on('t_seite1_'+(s<0?'l':'r'),.72,.62,.11);
        cbox(TU.paint,fl,[.11,.4,.46],W1,[0,s*.1,s*.22],.03);
        cbox(TU.metal,add(fl,[s*.06,.012,0]),[.012,.28,.32],lin(0x1f261f),[0,s*.1,s*.22],0);
        cbox(TU.paint,[s*.72,roof+.07,.55],[.5,.14,.75],W1,null,.03);
        for(let i=0;i<4;i++)for(let j=0;j<3;j++){const a=[s*(.56+i*.11),roof+.14,.34+j*.16];cyl(TU.metal,a,add(a,[s*.03,.05,-.02]),.037,.037,6,BLK);}
        antenna(TU,s*.65,roof,1.6,1.1);
      }
      /* Panoramavisier auf Mast, MG-Station, Kanoniervisier */
      cbox(TU.paint,[0,roof+.06,.6],[.55,.13,.55],W1,null,.035);
      sightHead(TU,0,roof+.11,.62,.16,.46);
      mg(0,roof+.66,.62,false,false);
      cbox(TU.paint,[.4,roof+.12,-.2],[.36,.28,.48],W1,null,.08);
      cbox(TU.metal,[.4,roof+.12,-.445],[.28,.18,.02],BLK,null,0);cbox(TU.glass,[.4,roof+.12,-.458],[.2,.12,.02],LENS,null,0);
      sightHead(TU,-.42,roof,-.1,.13,.3);
      cbox(TU.paint,[0,roof+.025,-.55],[.65,.05,.6],SHADE,null,.012);
      cbox(TU.paint,[0,roof+.025,1.35],[1.1,.05,.6],SHADE,null,.012);
      for(let i=0;i<6;i++)cbox(TU.metal,[0,roof+.052,1.12+i*.09],[.8,.008,.035],BLK,null,0);
      /* Heckstaukorb (glatt verkleidet) */
      cbox(TU.paint,[0,.55,2.0],[1.35,.6,.34],W1,null,.09);
      for(const s of ['l','r'])number('t_seite2_'+s,.55,.55,.32);
    }

    if(type==='t90m'){
      hatch(H,0,g.ry,-1.72,.29);peri(H,0,g.ry,-2.08,0);
      /* V-förmiges Spritzschutzblech */
      for(const s of [-1,1]){line(H,[[0,gy(-3.0)+.2,-3.0],[s*1.2,gy(-2.35)+.14,-2.35]],.03,SOLID);light(H,s*.95,gy(-2.3)+.2,-2.3);}
      engineDeck(1.0,2.55);
      /* Auspuff links seitlich, Unterfahrbalken und Zusatzfässer am Heck */
      cbox(H.paint,[-g.W+.14,g.ry+.1,1.9],[.34,.2,.9],SHADE,null,.05);
      for(let i=0;i<5;i++)cbox(H.metal,[-g.W-.04,g.ry+.1,1.6+i*.14],[.02,.12,.07],BLK,null,0);
      for(const s of [-1,1]){
        const x=s*.62,z=g.zr+.34,y=g.ry-.12;
        cyl(H.paint,[x-.52,y,z],[x+.52,y,z],.29,.29,16,W1,true);
        for(const d of [-.3,.3])H.metal.merge(new THREE.TorusGeometry(.297,.018,5,16),M([x+d,y,z],[0,HP,0]),DARK);
        for(const d of [-.52,.52])cyl(H.metal,[x+d,y,z],[x+d*1.04,y,z],.2,.2,12,DARK);
        cbox(H.metal,[x,y-.22,z-.24],[.08,.08,.45],DARK,null,.01);
      }
      cyl(H.metal,[-1.45,g.ys+.02,g.zr+.02],[1.45,g.ys+.02,g.zr+.02],.14,.14,10,WOOD);
      for(const x of [-1.1,0,1.1])H.metal.merge(new THREE.TorusGeometry(.148,.016,4,12),M([x,g.ys+.02,g.zr+.02],[0,HP,0]),DARK);
      rearLights(g.zr-.08);
      fenderStow(1,-.9,1.2);fenderStow(1,.6,1.6);fenderStow(1,2.3,1.4);fenderStow(-1,-.6,1.8);
      cables(g.ry+.04,2.7);
      /* Turm */
      hatch(TU,.6,roof,.2,.28,.1);hatch(TU,-.6,roof,.2,.28);
      for(const s of [-1,1])peri(TU,-.6+s*.2,roof,-.2,-s*.4);
      cbox(TU.paint,[.52,roof+.11,-.42],[.4,.26,.42],W1,null,.05);
      cbox(TU.metal,[.52,roof+.11,-.64],[.32,.19,.02],BLK,null,0);cbox(TU.glass,[.52,roof+.11,-.652],[.24,.12,.02],LENS,null,0);
      sightHead(TU,.2,roof,.55,.15,.44);
      /* Fernbedientes 12,7-mm-MG */
      cyl(TU.paint,[-.35,roof,.68],[-.35,roof+.2,.68],.15,.12,10,W1);
      mg(-.35,roof+.3,.62,true,false);cbox(TU.paint,[-.6,roof+.3,.7],[.16,.2,.26],W1,null,.03);
      for(const s of [-1,1]){
        smoke(s*1.56,.45,.38,s,4,2,.12);
        antenna(TU,s*.85,roof,.85,s<0?1.8:1.2);
        /* Gitterschirm um den Heckkasten */
        for(let i=0;i<=7;i++){const z=.95+i*.16;if(i>0&&i<6)continue;cbox(TU.metal,[s*1.4,.4,z],[.07,.56,.022],SOLID,null,.004);}
        for(const y of [.13,.66]){line(TU,[[s*1.4,y,.95],[s*1.4,y,2.14],[0,y,2.14]],.018,SOLID);line(TU,[[s*1.15,y,1.1],[s*1.4,y,1.1]],.015,SOLID);}
        /* Dachkacheln (Reaktivelemente) */
        for(const [x,z] of [[.28,-.66],[.62,-.72],[.96,-.4],[.98,-.02]])cbox(TU.paint,[s*x,roof+.045,z],[.3,.09,.3],W1,[0,-s*.25,0],.025);
      }
      for(let i=0;i<=14;i++){const x=-1.35+i*.193;cbox(TU.metal,[x,.4,2.14],[.022,.56,.07],SOLID,null,.004);}
      cbox(TU.paint,[0,roof+.04,1.45],[1.8,.08,.72],SHADE,null,.025);
      /* Kettenschutz unter dem Turmheck */
      for(let i=0;i<=16;i++){const x=-1.1+i*.1375;cyl(TU.metal,[x,.12,2.14],[x,-.12,2.14],.009,.009,4,DARK);}
      for(const s of ['l','r'])number('t_kasten_'+s,.5,.55,.32,.32);
    }

    if(type==='abrams'){
      hatch(H,0,gy(-1.35)+.01,-1.35,.3);for(const d of [-.28,0,.28])peri(H,d,gy(-1.75)-.02,-1.75,-d);
      engineDeck(2.0,3.55);
      cyl(H.paint,[-1.1,g.ry,1.5],[-1.1,g.ry+.05,1.5],.2,.2,14,W1,true);cyl(H.paint,[1.1,g.ry,1.5],[1.1,g.ry+.05,1.5],.2,.2,14,W1,true);
      /* Turbinen-Auslassgitter im Heck */
      cbox(H.metal,[0,g.ys+.2,g.zr-.1],[2.2,.52,.06],BLK,[.1,0,0],.008);
      for(let i=0;i<7;i++)cbox(H.paint,[0,g.ys-.02+i*.074,g.zr-.055+i*.007],[2.2,.028,.06],W1,[-.4,0,0],.005);
      for(const x of [-1.13,0,1.13])cbox(H.paint,[x,g.ys+.2,g.zr-.04],[.08,.56,.09],W1,[.1,0,0],.012);
      for(const s of [-1,1])cbox(H.paint,[s*1.5,g.ys+.2,g.zr-.05],[.46,.4,.18],SHADE,null,.04);
      rearLights(g.zr);
      fenderStow(1,-1.1,1.1);fenderStow(1,.5,1.4);fenderStow(-1,-1.1,1.1);fenderStow(-1,.5,1.4);
      cables(g.ry+.04,3.0);tools(1.6);
      /* Kommandantenkuppel mit CROWS */
      hatch(TU,.72,roof,.38,.3,.12);
      cyl(TU.paint,[.72,roof+.2,.38],[.72,roof+.36,.38],.13,.1,12,W1);
      cbox(TU.paint,[.93,roof+.52,.4],[.22,.27,.34],W1,null,.035);cbox(TU.glass,[.93,roof+.55,.215],[.14,.1,.02],LENS,null,0);
      cbox(TU.metal,[.93,roof+.45,.22],[.12,.07,.02],BLK,null,0);
      mg(.68,roof+.46,.3,true,false);
      /* Ladeschütze mit Schutzschilden */
      hatch(TU,-.68,roof,.2,.31);mg(-.68,roof+.32,-.2,false,true);
      TU.paint.merge(new THREE.TorusGeometry(.4,.03,5,20),M([-.68,roof+.03,.2],[HP,0,0]),SHADE);
      /* Kanonier-Hauptvisier (»Hundehütte«) rechts, Panoramavisier links vorn */
      cbox(TU.paint,[.68,roof+.13,-.68],[.56,.28,.58],W1,null,.04);
      cbox(TU.metal,[.68,roof+.13,-.975],[.46,.2,.02],BLK,null,0);
      cbox(TU.glass,[.57,roof+.13,-.988],[.19,.14,.02],LENS,null,0);cbox(TU.glass,[.8,roof+.13,-.988],[.19,.14,.02],LENS,null,0);
      cbox(TU.paint,[.68,roof+.285,-.93],[.62,.035,.2],SHADE,null,.01);
      sightHead(TU,-.62,roof,-.62,.17,.4);
      /* Stauraum und Korb am Heck */
      rack(-1.55,1.55,.18,.66,2.24,2.85,10);
      for(const s of [-1,1])rack(s*1.8,s*1.66,.2,.62,.85,2.2,1);
      bag(TU,-.9,.4,2.55,.95,.34,.48);bag(TU,.15,.34,2.55,.8,.24,.48,DARK);
      cbox(TU.paint,[1.05,.43,2.55],[.6,.42,.46],W1,null,.035);
      for(const x of [-.5,-.1])cbox(TU.paint,[x,.62,2.55],[.14,.34,.24],SHADE,null,.03);
      cbox(TU.paint,[-.1,roof+.03,1.6],[1.9,.06,.8],SHADE,null,.015);
      for(const s of [-1,1]){
        smoke(s*1.77,.5,-.62,s,3,2,0);
        antenna(TU,s*1.2,roof,1.95,s<0?1.7:1.2);
        for(const z of [-.5,1.3])eye(TU,[s*1.45,roof+.04,z],.06);
        cbox(TU.paint,[s*.95,roof+.012,.95],[.85,.025,.55],SHADE,null,.006);
      }
      cyl(TU.metal,[0,roof,1.9],[0,roof+.45,1.9],.02,.015,6,DARK);cyl(TU.metal,[-.05,roof+.45,1.9],[.05,roof+.45,1.9],.035,.035,6,DARK);
      for(const s of ['l','r'])number('t_seite2_'+s,.5,.55,.32);
    }

    /* ===== Tiger I und II ===== */
    if(ww2){
      const t1=type==='tiger1',ry=g.ry,ys=g.ys,W=g.W;
      const link=(b,x,y,z,rot,w)=>{cbox(b.metal,[x,y,z],[w||.17,.05,.4],DARK,rot,.012);
        cbox(b.metal,[x,y,z],[(w||.17)*.45,.09,.3],lin(0x3a342c),rot,.012);};
      /* Fahrerfront: Sehklappe links, Kugelblende mit MG rechts */
      const fz=y=>t1?-2.225+(y-1.3)/(ry-1.3)*(g.zg+2.225):g.zf+(y-ys)/(ry-ys)*(g.zg-g.zf);
      const fy=t1?1.56:1.52,fn=t1?[0,0,-1]:nrm([0,.77,-.64]);
      const vor=(x,y,d)=>add([x,y,fz(y)],mul(fn,d));
      cbox(H.paint,vor(-.62,fy,.04),[.44,.2,.1],SHADE,t1?null:[.87,0,0],.02);
      cbox(H.metal,vor(-.62,fy+.01,.095),[.3,.05,.02],BLK,t1?null:[.87,0,0],0);
      H.paint.merge(new THREE.SphereGeometry(.17,12,8),M(vor(.62,fy,0)),SHADE);
      cyl(H.paint,vor(.62,fy,.06),vor(.62,fy,.18),.09,.075,10,W1);
      cyl(H.metal,vor(.62,fy,.1),add(vor(.62,fy,.1),[0,0,-.42]),.022,.02,7,BLK);
      /* Luken von Fahrer und Funker, Scheinwerfer */
      for(const x of [-.66,.66]){hatch(H,x,ry,t1?-1.72:-2.35,.27);peri(H,x,ry,t1?-2.05:-2.68,0);}
      cyl(H.paint,[-.18,ry,g.zg+.16],[-.18,ry+.13,g.zg+.16],.025,.02,8,SHADE);
      cyl(H.metal,[-.18,ry+.17,g.zg+.24],[-.18,ry+.17,g.zg+.04],.075,.095,12,DARK);
      cyl(H.glass,[-.18,ry+.17,g.zg+.04],[-.18,ry+.17,g.zg+.025],.075,.075,12,WARM);
      /* Kettenschutzbleche vorn und hinten, Randleisten */
      for(const s of [-1,1]){
        const fx=s*(g.wl+.4),bw=W-g.wl-.04;
        cbox(H.paint,[fx,ys+.035,g.zf-.14],[bw,.025,.42],W1,[-.2,0,0],.006);
        cbox(H.paint,[fx,ys-.05,g.zr+.14],[bw,.025,.42],SHADE,[.4,0,0],.006);
        for(let i=0;i<5;i++)cbox(H.paint,[s*(W+(t1?.045:.035)),ys+.02,g.zf+.75+i*1.18-(t1?0:0)],[.07,.03,t1?1.0:1.25],W1,null,.006);
        /* Abschleppösen: verlängerte Seitenwände */
        for(const [z,d] of [[g.zf+.2,-1],[g.zr-.2,1]]){
          cbox(H.paint,[s*(g.wl-.05),.86,z+d*.12],[.09,.22,.34],W1,null,.03);
          H.metal.merge(new THREE.TorusGeometry(.085,.028,6,10),M([s*(g.wl-.05),.84,z+d*.3],[0,HP,0]),DARK);
        }
      }
      /* Stahlseile, Werkzeug, Wagenheber */
      const sx=y=>t1?W:W-(y-ys)*Math.tan(25*Math.PI/180);
      for(const s of [-1,1]){
        const c=[[-1.9,1.5],[-1.2,1.42],[-.2,1.6],[.8,1.42],[1.7,1.55],[2.45,1.5]].map(([z,y])=>[s*(sx(y)+.035),y,z]);
        line(H,c,.025,STEEL);eye(H,c[0],.06);eye(H,c[5],.06);
      }
      const rx=t1?W-.2:W-.48;
      line(H,[[-rx,ry+.04,-.95],[-rx,ry+.04,.55]],.024,WOOD);cbox(H.metal,[-rx,ry+.045,-1.1],[.2,.03,.3],DARK,null,.01);
      line(H,[[rx,ry+.04,-1.2],[rx,ry+.04,.2]],.022,WOOD);cbox(H.metal,[rx,ry+.055,.26],[.24,.07,.1],STEEL,null,.01);
      line(H,[[rx-.18,ry+.035,-.8],[rx-.18,ry+.035,.7]],.018,STEEL);
      cyl(H.metal,[-.55,ys-.1,g.zr+.02],[.3,ys-.1,g.zr+.02],.09,.09,8,DARK);
      cbox(H.metal,[.4,ys-.1,g.zr+.02],[.14,.24,.14],DARK,null,.02);
      /* Motordeck: Gitter und runde Lüfter */
      for(const s of [-1,1]){
        const x=s*(t1?1.08:.92);
        grille(x,ry,1.45,.6,.46,4);grille(x,ry,2.85,.6,.4,4);
        cyl(H.metal,[x,ry,2.18],[x,ry+.015,2.18],.34,.34,18,BLK);
        for(const k of [.34,.22,.1])H.paint.merge(new THREE.TorusGeometry(k,k===.34?.035:.012,4,18),M([x,ry+.03,2.18],[HP,0,0]),k===.34?W1:SHADE);
        for(let i=0;i<4;i++){const a=i*Math.PI/4;cbox(H.metal,[x,ry+.035,2.18],[.66,.012,.022],SOLID,[0,a,0],0);}
      }
      cbox(H.paint,[0,ry+.025,2.15],[1.0,.05,1.45],W1,null,.015);
      for(const x of [-.4,.4])for(const z of [1.55,2.75])bolt(H,[x,ry+.05,z],[0,1,0],.035);
      /* zwei Auspuffrohre am Heck */
      for(const s of [-1,1]){
        const x=s*.48,z=g.zr+(t1?.12:.0),y0=ys-.02,y1=ry+(t1?.02:.16);
        cyl(H.metal,[x,y0,z],[x,y1,z+(t1?0:.12)],.15,.15,12,lin(0x54382a));
        cyl(H.metal,[x,y1,z+(t1?0:.12)],[x,y1+.1,z+(t1?0:.16)],.11,.11,10,BLK);
        cyl(H.metal,[x,y0-.14,z-.12],[x,y0,z],.09,.11,8,DARK);
        if(t1){cbox(H.paint,[x,(y0+y1)/2,z+.18],[.38,y1-y0-.04,.025],SHADE,null,.008);
          for(const d of [-1,1])cbox(H.paint,[x+d*.185,(y0+y1)/2,z+.08],[.025,y1-y0-.04,.2],SHADE,null,.008);}
        else cbox(H.paint,[x,y0+.06,z+.1],[.42,.3,.2],SHADE,null,.05);
      }
      /* Ersatzkettenglieder an der Front */
      if(t1)for(let i=0;i<9;i++)link(H,-.72+i*.18,.8,g.zf+.02,[HP-.3,0,0],.16);
      else for(let i=0;i<8;i++)link(H,(i<4?-1.42:.62)+(i%4)*.21,1.34,g.zf+(1.34-ys)/(ry-ys)*(g.zg-g.zf)-.04,[.87,0,0],.18);

      /* ----- Turm ----- */
      const tx=i=>{const q=P['t_seite'+i+'_r'].q;return q;};
      if(t1){
        /* zylindrische Kommandantenkuppel mit Sehschlitzen */
        cyl(TU.paint,[-.6,roof-.02,.45],[-.6,roof+.3,.45],.37,.36,20,W1,true);
        for(let i=0;i<6;i++){const a=i/6*PI2+.3,x=-.6+Math.sin(a)*.365,z=.45-Math.cos(a)*.365;
          cbox(TU.metal,[x,roof+.19,z],[.17,.045,.04],BLK,[0,-a,0],0);cbox(TU.paint,[x,roof+.25,z],[.21,.035,.07],SHADE,[0,-a,0],.008);}
        TU.paint.merge(new THREE.TorusGeometry(.33,.035,5,20),M([-.6,roof+.31,.45],[HP,0,0]),W1);
        hatch(TU,-.6,roof+.29,.45,.27);
        /* Gepäckkasten am Heck */
        const bin=[[-.78,1.3],[-.62,1.66],[0,1.76],[.62,1.66],[.78,1.3]];
        TU.paint.solid([bin.map(([x,z])=>[x,.24,z]),bin.map(([x,z])=>[x,.68,z]),...bin.map((a,i)=>{const b=bin[(i+1)%bin.length];return[[a[0],.24,a[1]],[b[0],.24,b[1]],[b[0],.68,b[1]],[a[0],.68,a[1]]];})],W1,true);
        for(const x of [-.4,.4])cbox(TU.metal,[x,.6,1.73],[.08,.1,.03],DARK,null,.008);
        /* Kettenglieder an den Turmseiten hinten */
        for(const s of [-1,1])for(let i=0;i<3;i++){const z=.45+i*.19,x=s*(1.24-Math.max(0,z-.3)*.27+.04);
          cbox(TU.metal,[x,.44,z],[.05,.42,.17],DARK,[0,s*.27,0],.012);cbox(TU.metal,[x+s*.02,.44,z],[.06,.32,.075],lin(0x3a342c),[0,s*.27,0],.012);}
        /* Nebelwurfbecher */
        for(const s of [-1,1])for(let i=0;i<3;i++){const a=[s*1.22,.42+i*.04,-.72+i*.13];cyl(TU.metal,a,add(a,[s*.17,.16,-.06]),.055,.055,8,SOLID);}
      }else{
        cyl(TU.paint,[-.55,roof-.02,.55],[-.55,roof+.2,.55],.42,.34,20,W1,true);
        for(let i=0;i<7;i++){const a=i/7*PI2,x=-.55+Math.sin(a)*.34,z=.55-Math.cos(a)*.34;
          cbox(TU.paint,[x,roof+.2,z],[.16,.1,.1],W1,[0,-a,0],.02);cbox(TU.glass,[-.55+Math.sin(a)*.395,roof+.2,.55-Math.cos(a)*.395],[.11,.045,.02],LENS,[0,-a,0],0);}
        hatch(TU,-.55,roof+.2,.55,.27);
        /* runde Heckluke und Kettenglieder-Halter */
        cyl(TU.paint,[0,.46,2.05],[0,.46,2.19],.33,.3,18,W1);
        cbox(TU.metal,[0,.46,2.21],[.34,.06,.04],DARK,null,.01);
        for(const s of [-1,1])for(let i=0;i<5;i++){
          const u=.4+i*.09,z=.3+i*.2,w=1.3-.11*(z-.3),x=s*(w-.11);
          cbox(TU.metal,[x,.42,z],[.05,.4,.17],DARK,[0,s*-.11,s*.32],.012);cbox(TU.metal,[x+s*.025,.425,z],[.06,.3,.075],lin(0x3a342c),[0,s*-.11,s*.32],.012);
        }
      }
      hatch(TU,.58,roof,t1?.45:.75,.29);
      peri(TU,.5,roof,-.35,0);
      cyl(TU.paint,[.05,roof,.05],[.05,roof+.08,.05],.19,.13,14,W1);
      for(const s of [-1,1])eye(TU,[s*(t1?.95:.6),roof+.04,t1?-.55:-.6],.07);
      for(const s of ['l','r'])number(t1?'t_seite1_'+s:'t_seite0_'+s,t1?.5:.62,.52,t1?.32:.3,.012);
    }

    if(type==='m84as1'){
      hatch(H,0,g.ry,-1.75,.28);peri(H,0,g.ry,-2.12,0);
      for(const s of [-1,1]){line(H,[[0,gy(-2.9)+.19,-2.9],[s*1.45,gy(-2.45)+.16,-2.45]],.028,SOLID);light(H,s*1.2,gy(-2.3)+.18,-2.3);}
      engineDeck(1.05,2.55);
      cables(g.ry+.04,2.6);
      /* flache Staukästen auf den Kotflügeln, Auspuff links */
      for(const [s,z,l] of [[1,-.9,.8],[1,.1,.9],[1,1.15,.9],[1,2.25,.9],[-1,-.9,.8],[-1,.1,.9]]){
        cbox(H.paint,[s*(g.W-.27),g.ry+.08,z],[.46,.16,l],W1,null,.035);cbox(H.metal,[s*(g.W-.27),g.ry+.165,z],[.3,.02,.07],DARK,null,.004);}
      cbox(H.paint,[-g.W+.2,g.ry+.1,1.85],[.46,.2,1.05],SHADE,null,.05);
      for(let i=0;i<6;i++)cbox(H.metal,[-g.W-.04,g.ry+.1,1.45+i*.15],[.02,.12,.07],BLK,null,0);
      cyl(H.metal,[-1.35,g.ys+.05,g.zr+.08],[1.35,g.ys+.05,g.zr+.08],.15,.15,10,WOOD);
      for(const x of [-1,1])H.metal.merge(new THREE.TorusGeometry(.158,.018,4,12),M([x,g.ys+.05,g.zr+.08],[0,HP,0]),DARK);
      rearLights(g.zr-.08);
      /* Turm: Kuppel mit Fla-MG, Richtschützenvisier, Waffenstation, Wettermast */
      hatch(TU,.6,roof,.28,.28,.16);mg(.6,roof+.45,.22,true,false);
      hatch(TU,-.6,roof,.25,.27,.04);
      cbox(TU.paint,[-.5,roof+.12,-.48],[.36,.27,.4],W1,null,.06);
      cbox(TU.metal,[-.5,roof+.12,-.69],[.28,.19,.02],BLK,null,0);cbox(TU.glass,[-.5,roof+.12,-.702],[.2,.12,.02],LENS,null,0);
      cyl(TU.paint,[-.1,roof,.72],[-.1,roof+.18,.72],.16,.12,10,W1);
      cbox(TU.paint,[.14,roof+.3,.74],[.2,.24,.26],W1,null,.03);cbox(TU.glass,[.14,roof+.32,.6],[.13,.09,.02],LENS,null,0);
      mg(-.12,roof+.3,.68,false,false);cbox(TU.paint,[-.36,roof+.3,.74],[.17,.2,.28],W1,null,.025);
      cyl(TU.metal,[.15,roof,1.1],[.15,roof+.85,1.1],.022,.015,6,DARK);
      cyl(TU.metal,[.02,roof+.85,1.1],[.28,roof+.85,1.1],.012,.012,5,DARK);
      for(const x of [.02,.28])cyl(TU.metal,[x,roof+.82,1.1],[x,roof+.9,1.1],.035,.035,7,STEEL);
      antenna(TU,-.75,roof,.95,1.6);
      /* Nebelwerfer in Reihe rund ums Turmheck, Schnorchelrohr, Kästen */
      for(const s of [-1,1]){
        for(let i=0;i<6;i++){const a=[s*(1.42-i*.075),.46,.42+i*.15],d=[s*.16,.15,.03+i*.012];
          cyl(TU.metal,a,add(a,d),.056,.056,8,SOLID);cyl(TU.metal,add(a,d),add(a,mul(d,1.04)),.04,.04,8,BLK);}
        cbox(TU.paint,[s*.68,.36,1.5],[.5,.34,.34],W1,[0,s*.5,0],.05);
      }
      cyl(TU.paint,[-.75,.6,1.62],[.75,.6,1.62],.13,.13,12,W1);
      for(const x of [-.5,.5])TU.metal.merge(new THREE.TorusGeometry(.137,.016,4,12),M([x,.6,1.62],[0,HP,0]),DARK);
      cbox(TU.paint,[0,.32,1.46],[.6,.26,.3],SHADE,null,.05);
      for(const s of ['l','r'])number('t_seite3_'+s,.5,.55,.24,.02);
    }

    /* ===== Flakpanzer: Aufbauten, Radar, Lenkwaffen ===== */
    if(flak){
      const gep=type==='gepard',gp=T.gunPos,ry=g.ry;
      const gunPaint=gunB.paint;
      /* Suchradar: gewölbter Reflektor auf drehbarem Sockel am Turmheck */
      radPos=[0,roof+(gep?.34:.5),gep?1.3:1.35];
      radB=new Bag(T.turretPos[1]+radPos[1]);
      const sockel=radPos[1]-roof;
      cyl(TU.paint,[0,roof,radPos[2]],[0,roof+sockel-.06,radPos[2]],gep?.2:.24,.12,12,W1);
      for(const x of [-.32,.32])cyl(TU.metal,[x,roof,radPos[2]+.12],[x*.2,roof+sockel-.1,radPos[2]],.03,.03,6,DARK);
      cyl(radB,[0,-.08,0],[0,.14,0],.11,.09,10,SHADE);
      const bw=gep?1.66:1.9,bh=gep?.46:.62,k=7,tief=gep?.22:.3;
      for(let i=0;i<k;i++){
        const u=(i+.5)/k-.5,x=u*bw,z=-tief*4*u*u+.04,h=bh*(gep?1-.25*4*u*u:1-.55*4*u*u);
        cbox(radB,[x,.36,z],[bw/k+.02,h,.055],W1,[0,Math.atan(8*tief*u/bw),0],.008);
        cbox(radB,[x,.36,z-.034],[bw/k*.82,h*.82,.012],SHADE,[0,Math.atan(8*tief*u/bw),0],0);
      }
      cbox(radB,[0,.18,.12],[bw*.5,.09,.1],DARK,null,.015);
      cyl(radB,[0,.14,.04],[0,.08,-.34],.028,.02,6,DARK);
      cbox(radB,[0,.1,-.38],[.22,.09,.1],DARK,null,.02);
      if(gep){cbox(radB,[0,.66,.0],[.7,.1,.08],SHADE,null,.02);}
      /* Zielfolgeradar vorn: runde Trommel mit Radom */
      const fz=g.out[0][1]+g.ins[0]*.62,cy=gep?.72:.66,r=gep?.4:.48;
      cbox(TU.paint,[0,cy-.02,fz+.02],[r*1.3,r*1.3,.22],SHADE,null,.05);
      cyl(TU.paint,[0,cy,fz-.05],[0,cy,fz-(gep?.34:.26)],r,r,24,W1);
      TU.metal.merge(new THREE.TorusGeometry(r*.97,.03,5,28),M([0,cy,fz-(gep?.34:.26)]),DARK);
      cyl(TU.paint,[0,cy,fz-(gep?.34:.26)],[0,cy,fz-(gep?.44:.31)],r*.9,r*(gep?.45:.75),24,gep?LIGHT:SHADE);
      if(!gep)for(const d of [-.3,0,.3])cbox(TU.metal,[0,cy+d*r,fz-.32],[r*1.5,.02,.012],DARK,null,0);
      /* Optiken und Luken auf dem Dach */
      sightHead(TU,gep?.55:.6,roof,gep?-.5:-.6,.17,.36);
      sightHead(TU,gep?-.55:-.6,roof,gep?-.45:-.55,gep?.17:.13,gep?.34:.26);
      hatch(TU,.55,roof,.35,.27);hatch(TU,-.55,roof,.35,.27);
      antenna(TU,.9,roof,.95,1.5);antenna(TU,-.9,roof,.95,1.3);
      for(const s of [-1,1]){
        /* Nebelwerfer und Staukästen am Turm */
        if(gep)smoke(s*1.2,.34,.85,s,4,2,.12);
        cbox(TU.paint,[s*.55,.5,g.out[3][1]+.04],[.62,.5,.3],W1,null,.06);
        for(const d of [-.18,.18])cbox(TU.metal,[s*.55+d,.62,g.out[3][1]+.2],[.06,.14,.025],DARK,null,.006);
        /* Wiege: Drehzapfen vom Turm zum Waffengehäuse */
        const x=s*(gep?1.45:1.47);
        cyl(TU.paint,[s*1.02,gp[1],gp[2]],[s*(Math.abs(x)-.14),gp[1],gp[2]],.24,.2,16,SHADE);
        if(gep){
          cbox(gunPaint,[x,.0,-.12],[.34,.44,1.45],W1,null,.09);
          cbox(gunPaint,[x,-.02,.72],[.3,.34,.34],SHADE,null,.07);
          cbox(gunPaint,[x,.24,-.1],[.2,.07,.8],SHADE,null,.02);
          cbox(gunPaint,[x-s*.2,-.04,.05],[.1,.24,.5],SHADE,null,.03);
        }else{
          cbox(gunPaint,[x,.0,-.15],[.3,.36,1.15],W1,null,.07);
          cbox(gunPaint,[x,-.02,.55],[.26,.28,.3],SHADE,null,.05);
        }
      }
      /* Fahrerluke, Deck, Werkzeug, Kästen auf den Kotflügeln */
      const dx=gep?.6:-.55;
      hatch(H,dx,ry,gep?-1.95:-2.2,.28);peri(H,dx,ry,gep?-2.25:-2.45,0);
      engineDeck(gep?1.75:2.0,gep?3.05:3.35);
      if(gep){
        for(const s of [-1,1]){fenderStow(s,-.7,1.5);fenderStow(s,.9,1.2);
          cyl(H.metal,[s*1.2,ry-.22,g.zr+.03],[s*.5,ry-.22,g.zr+.03],.13,.13,10,DARK);}
        fanRound(0,(g.ys+ry)/2,g.zr-.04,.2);tools(-1.55);
      }else{
        for(const s of [-1,1])for(const [z,l] of [[-1.7,.9],[-.6,1.2],[.75,1.3],[2.1,1.0]]){
          cbox(H.paint,[s*(g.W-.02),(g.ys+ry)/2+.04,z],[.06,.34,l],W1,null,.02);
          for(const d of [-.3,.3])cbox(H.metal,[s*(g.W+.015),(g.ys+ry)/2+.04,z+d*l],[.02,.22,.04],DARK,null,0);}
        cyl(H.metal,[-g.W+.12,ry+.1,1.2],[-g.W+.12,ry+.1,2.4],.11,.11,10,DARK);
        tools(-1.9);cables(ry+.04,1.6);
        for(const z of [-1.7,0,1.7])for(const s of [-1,1])cyl(H.metal,[s*g.wl,g.ys-.12,z],[s*(T.dims.gauge/2+.1),g.ys-.12,z],.09,.09,8,DARK);
      }
      for(const s of ['l','r'])number('h_seite_h_'+s,gep?.62:.3,.5,.3,gep?.02:.07);
      /* Lenkwaffenrohre außen an den Kanonen, Spitzen als eigene Teile (sams) */
      const spitze=(r,col)=>{const b=new Bag(T.turretPos[1]+gp[1]);
        cyl(b,[0,0,.02],[0,0,-.05],r,r,12,col);cyl(b,[0,0,-.05],[0,0,-.17],r*.82,r*.14,12,DARK);return b.geo();};
      if(gep){   // Stinger: je Seite zwei schlanke Rohre übereinander
        for(const s of [-1,1]){
          cbox(gunPaint,[s*1.67,.08,.0],[.12,.14,.55],SHADE,null,.03);
          for(const y of [-.05,.2]){
            cyl(gunPaint,[s*1.8,y,-1.05],[s*1.8,y,.55],.078,.078,12,W1);
            for(const z of [-1.0,-.2,.5])cyl(gunPaint,[s*1.8,y,z-.035],[s*1.8,y,z+.035],.092,.092,12,SHADE);
            cbox(gunPaint,[s*1.8,y-.085,-.55],[.07,.06,.22],DARK,null,.012);
            samPos.push([s*1.8,y,-1.05]);
          }
          cbox(gunPaint,[s*1.73,.075,.3],[.08,.34,.09],SHADE,null,.015);
        }
        samGeo=spitze(.072,LIGHT);
      }else{
        for(const s of [-1,1]){
          cbox(gunPaint,[s*1.72,.1,.05],[.14,.12,.5],SHADE,null,.03);
          for(const [x,y] of [[1.79,-.03],[1.99,-.03],[1.79,.2],[1.99,.2]]){
            cyl(gunPaint,[s*x,y,-1.45],[s*x,y,.95],.092,.092,12,W1);
            for(const z of [-1.4,-.4,.9])cyl(gunPaint,[s*x,y,z-.04],[s*x,y,z+.04],.104,.104,12,SHADE);
            samPos.push([s*x,y,-1.45]);
          }
          cbox(gunPaint,[s*1.89,.085,-.4],[.26,.1,.1],SHADE,null,.02);
        }
        samGeo=spitze(.086,LIGHT);
      }
    }

    /* ----- Rohr (im Rohrrahmen) ----- */
    const len=-T.muzzle[2],mz=P.g_blende?P.g_blende.q[0][2]:-.6;
    const tube=(z0,z1,r0,r1,col)=>cyl(barB.paint,[0,0,z0],[0,0,z1],r0,r1,16,col||W1,false);
    const ring=(z,r,col)=>cyl(barB.paint,[0,0,z+.025],[0,0,z-.025],r,r,16,col||SHADE);
    if(flak){   // Rohre außen am Turm, Rücklauf gemeinsam
      const gep=type==='gepard';
      for(const [x,y] of T.muzzles){
        const c=(r0,r1,z0,z1,col,n)=>cyl(barB.paint,[x,y,z0],[x,y,z1],r0,r1,n||12,col||W1);
        if(gep){c(.1,.095,-.8,-1.55,SHADE);c(.058,.047,-1.55,-len+.34);for(const z of [-1.55,-2.3])c(.078,.078,z+.03,z-.03,SHADE);
          c(.082,.082,-len+.36,-len+.06);c(.095,.095,-len+.32,-len+.27,DARK);c(.064,.064,-len+.06,-len,SHADE);}
        else{c(.062,.058,-.7,-1.25,SHADE);c(.043,.038,-1.25,-len+.16);for(const z of [-1.25,-2.0])c(.056,.056,z+.025,z-.025,SHADE);
          c(.058,.058,-len+.18,-len,SHADE);}
        cyl(barB.metal,[x,y,-len+.004],[x,y,-len-.004],gep?.028:.022,gep?.028:.022,10,BLK);
      }
      if(!gep)for(const s of [-1,1])for(const z of [-1.3,-2.3])cbox(barB.paint,[s*1.47,0,z],[.22,.06,.07],SHADE,null,.012);
    }else if(ww2){   // 8,8 cm mit Mündungsbremse aus zwei Prallflächen
      const t1=type==='tiger1';
      if(t1){tube(mz+.05,mz-.14,.25,.23);tube(mz-.14,mz-.55,.175,.165);tube(mz-.55,mz-1.7,.128,.122);tube(mz-1.7,-len+.4,.104,.082);ring(mz-.55,.182);ring(mz-1.7,.135);}
      else{tube(mz+.14,mz-.16,.34,.29);tube(mz-.16,mz-.42,.29,.215);tube(mz-.42,mz-.68,.215,.155);tube(mz-.68,-len*.56,.132,.112);tube(-len*.56,-len+.4,.104,.083);ring(-len*.56,.128);}
      tube(-len+.45,-len+.25,.085,.085,SHADE);tube(-len+.41,-len+.27,.165,.165);tube(-len+.27,-len+.2,.09,.09,SHADE);
      tube(-len+.2,-len+.03,.15,.15);tube(-len+.03,-len,.11,.11,SHADE);
      cyl(barB.metal,[0,0,-len+.004],[0,0,-len-.004],.046,.046,14,BLK);
      cyl(barB.metal,[t1?.45:.25,.02,mz],[t1?.45:.25,.02,mz-.14],.04,.04,8,BLK);
    }else{
    /* Außenmaße samt Wärmeschutzhülle: 0,20 m an der Blende, 0,165 m an der Mündung, Rauchabsauger 0,28 m */
    const R0=.102,R1=.082,RX=.14,rad=z=>R0+(R1-R0)*Math.max(0,Math.min(1,(mz-.4-z)/(len+mz-.4)));
    tube(mz+.05,mz-.4,.16,.13);                    // Wiege / Manschette
    ring(mz-.4,.135);
    tube(mz-.4,-len,R0,R1);
    const zz=f=>mz-(len+mz)*f;                     // f = Anteil der sichtbaren Länge ab Blende
    if(type!=='t14'){
      const f={leo2a6:.45,leo2a8:.45,m84as1:.45,merkava4:.5,t90m:.45,abrams:.5}[type],c=zz(f),l=.62;
      tube(c+l/2+.1,c+l/2,rad(c),RX);tube(c+l/2,c-l/2,RX,RX);tube(c-l/2,c-l/2-.1,RX,rad(c));
    }else{ tube(zz(.14),zz(.46),.115,.108); }
    for(const f of [.16,.3,.68,.82])ring(zz(f),rad(zz(f))+.008);
    /* Mündung: Ring, Feldjustierspiegel, dunkle Bohrung */
    tube(-len+.24,-len,R1+.006,R1+.006);
    cyl(barB.metal,[0,0,-len+.004],[0,0,-len-.004],.06,.06,16,BLK);
    if(type!=='t90m')cbox(barB.paint,[0,R1+.025,-len+.14],[.07,.07,.15],SHADE,null,.012);
    cyl(barB.metal,[type[0]==='l'?.27:.24,.01,mz],[type[0]==='l'?.27:.24,.01,mz-.2],.03,.03,8,BLK);   // Koaxial-MG
    }
    if(!flak)cyl(TU.metal,[0,T.gunPos[1],T.gunPos[2]+.2],[0,T.gunPos[1],T.gunPos[2]-.05],.2,.2,12,DARK);

    /* ----- Laufwerk ----- */
    const tt=.07,wr=g.wr,xc=T.dims.gauge/2,n=g.wheels,mid=.08;
    const z0=mid-T.dims.trackLen/2,z1=mid+T.dims.trackLen/2,yw=wr+tt,ye=g.ys-g.sprR-tt-.06;
    const zi=ww2?g.zf+.52:z0-wr-.3,zs=ww2?g.zr-.5:z1+wr+.27,roadZ=[];
    for(let i=0;i<n;i++)roadZ.push(z0+(z1-z0)*i/(n-1));
    /* Laufband: konvexe Hülle um die Rollen */
    const pts=[];
    const circ=(z,y,r)=>{for(let i=0;i<40;i++){const a=i/40*PI2;pts.push([z+Math.cos(a)*r,y+Math.sin(a)*r]);}};
    circ(z0,yw,yw);circ(z1,yw,yw);circ(zi,ye,g.sprR+tt);circ(zs,ye,g.sprR+tt);
    pts.sort((a,b)=>a[0]-b[0]||a[1]-b[1]);
    const cr2=(o,a,b)=>(a[0]-o[0])*(b[1]-o[1])-(a[1]-o[1])*(b[0]-o[0]);
    const half=list=>{const h=[];for(const p of list){while(h.length>1&&cr2(h[h.length-2],h[h.length-1],p)<=0)h.pop();h.push(p);}h.pop();return h;};
    const hullPts=half(pts).concat(half(pts.slice().reverse()));
    const path=[];
    for(let i=0;i<hullPts.length;i++){
      const a=hullPts[i],b=hullPts[(i+1)%hullPts.length],l=Math.hypot(b[0]-a[0],b[1]-a[1]),k=Math.max(1,Math.ceil(l/.3));
      for(let j=0;j<k;j++){
        const t=j/k,p=[a[0]+(b[0]-a[0])*t,a[1]+(b[1]-a[1])*t];
        if(p[1]>ye&&l>2){const u=(p[0]-a[0])/(b[0]-a[0]);p[1]-=.05*Math.pow(Math.sin(u*Math.PI*4),2);}   // Durchhang
        path.push(p);
      }
    }
    const trackGeo=(s)=>{
      const pos=[],uv=[],nor=[],hw=g.tw/2,m=path.length;
      const nAt=i=>{const a=path[(i+m-1)%m],b=path[(i+1)%m],dz=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dz,dy);return[dy/l,-dz/l];};   // außen
      let len2=0;
      const x=s*xc;
      const quadT=(A,B,C,D,na,nb,uva,uvb,uvc,uvd)=>{
        const P4=[A,B,C,D],U=[uva,uvb,uvc,uvd],N=[na,nb,nb,na];
        let idx=[0,1,2,0,2,3];
        const fn=cross(sub(B,A),sub(C,A));
        if(dot(fn,na)<0)idx=[0,2,1,0,3,2];
        for(const k of idx){pos.push(...P4[k]);uv.push(...U[k]);nor.push(...N[k]);}
      };
      for(let i=0;i<m;i++){
        const a=path[i],b=path[(i+1)%m],na=nAt(i),nb=nAt((i+1)%m);
        const l=Math.hypot(b[0]-a[0],b[1]-a[1]),v0=len2/.17,v1=(len2+l)/.17;len2+=l;
        const oa=(xx)=>[xx,a[1],a[0]],ob=(xx)=>[xx,b[1],b[0]];
        const ia=(xx)=>[xx,a[1]-na[1]*tt,a[0]-na[0]*tt],ib=(xx)=>[xx,b[1]-nb[1]*tt,b[0]-nb[0]*tt];
        const Na=[0,na[1],na[0]],Nb=[0,nb[1],nb[0]];
        quadT(oa(x-hw),ob(x-hw),ob(x+hw),oa(x+hw),Na,Nb,[0,v0],[0,v1],[1,v1],[1,v0]);
        quadT(ia(x-hw),ib(x-hw),ib(x+hw),ia(x+hw),mul(Na,-1),mul(Nb,-1),[0,v0],[0,v1],[1,v1],[1,v0]);
        for(const e of [-1,1]){const xx=x+e*hw,ne=[e,0,0];quadT(oa(xx),ob(xx),ib(xx),ia(xx),ne,ne,[.02,v0],[.02,v1],[.07,v1],[.07,v0]);}
      }
      const geo=new THREE.BufferGeometry();
      geo.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
      geo.setAttribute('normal',new THREE.Float32BufferAttribute(nor,3));
      geo.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
      geo.computeBoundingSphere();return geo;
    };
    /* Laufrolle (Achse X, Außenseite +X) */
    const wb=new Bag(yw);
    if(ww2){   // große Scheibenräder, je Achse zwei Scheiben; die Achsen greifen ineinander
      for(const [x,aussen] of [[.17,1],[-.13,0]]){
        cyl(wb,[x-.045,0,0],[x+.045,0,0],wr,wr,18,RUB);
        cyl(wb,[x+.03,0,0],[x+.062,0,0],wr*.84,wr*.82,18,SOL(aussen?1:.7));
        wb.merge(new THREE.TorusGeometry(wr*.72,wr*.05,3,16),M([x+.064,0,0],[0,HP,0]),SOL(1.22));
        cyl(wb,[x+.06,0,0],[x+.11,0,0],wr*.27,wr*.2,10,SOLID);cyl(wb,[x+.1,0,0],[x+.135,0,0],wr*.09,wr*.07,6,STEEL);
        if(aussen)for(let i=0;i<8;i++){const a=i/8*PI2,y=Math.cos(a)*wr*.5,z=Math.sin(a)*wr*.5;cyl(wb,[x+.06,y,z],[x+.085,y,z],wr*.07,wr*.055,4,DARK);}
      }
    }else{
    const disc2=(x0,x1,r,r2,col,seg,open)=>cyl(wb,[x0,0,0],[x1,0,0],r,r2,seg||20,col,false,open);
    for(const x of [-.15,.15]){disc2(x-.075,x+.075,wr,wr,RUB,16);}
    disc2(.17,.232,wr*.8,wr*.76,SOLID,16);
    wb.merge(new THREE.TorusGeometry(wr*.66,wr*.07,3,14),M([.232,0,0],[0,HP,0]),SOL(1.22));
    disc2(.23,.27,wr*.33,wr*.27,SOLID,10);disc2(.26,.31,wr*.16,wr*.1,STEEL,6);
    for(let i=0;i<6;i++){const a=i/6*PI2,y=Math.cos(a)*wr*.48,z=Math.sin(a)*wr*.48;cyl(wb,[.22,y,z],[.255,y,z],wr*.08,wr*.06,4,DARK);}
    }
    const wheelGeo=wb.geo();
    const sb=new Bag(ye),sr=g.sprR;
    for(const x of [-.17,.17]){
      cyl(sb,[x-.04,0,0],[x+.04,0,0],sr*.86,sr*.86,16,SOLID);
      for(let i=0;i<12;i++){const a=i/12*PI2;cbox(sb,[x,Math.cos(a)*sr*.92,Math.sin(a)*sr*.92],[.06,sr*.22,sr*.17],STEEL,[a,0,0],0);}
    }
    cyl(sb,[-.2,0,0],[.2,0,0],sr*.45,sr*.45,12,DARK);cyl(sb,[.2,0,0],[.27,0,0],sr*.5,sr*.36,12,SOLID);
    cyl(sb,[.27,0,0],[.31,0,0],sr*.16,sr*.12,8,STEEL);
    for(let i=0;i<6;i++){const a=i/6*PI2,y=Math.cos(a)*sr*.66,z=Math.sin(a)*sr*.66;cyl(sb,[.2,y,z],[.232,y,z],sr*.14,sr*.14,6,DARK);}
    const sprGeo=sb.geo();
    /* Stützarme und Federung */
    if(!ww2)for(const s of [-1,1])for(const z of roadZ){
      cbox(H.metal,[s*(g.wl+.05),(yw+g.fy)/2+.06,z-.16],[.1,.13,.48],DARK,[.55,0,0],.02,true);
      cyl(H.metal,[s*g.wl,yw,z],[s*(xc-.1),yw,z],.07,.07,6,DARK,true);
    }
    /* ----- Reaktivpanzerung: Raster (gefaster Einheitskasten mit Schrauben) ----- */
    const eb=new Bag(9);
    cbox(eb,[0,0,0],[1,1,1],W1,null,.09);
    for(const x of [-.33,.33])cyl(eb,[x,.3,.49],[x,.3,.57],.05,.03,3,SHADE);
    /* Rückseiten liegen auf der Platte und entfallen */
    {const keep={p:[],n:[],u:[],c:[]};
      for(let i=0;i<eb.p.length/9;i++){if([2,5,8].every(k=>eb.p[i*9+k]<0))continue;
        keep.p.push(...eb.p.slice(i*9,i*9+9));keep.n.push(...eb.n.slice(i*9,i*9+9));keep.c.push(...eb.c.slice(i*9,i*9+9));keep.u.push(...eb.u.slice(i*6,i*6+6));}
      Object.assign(eb,keep);}
    const eraBase=eb.geo(),era=[];
    for(const p of A.plates){
      if(p.kind!=='era')continue;
      const q=p.q,L=(a,b)=>Math.hypot(...sub(a,b));
      const nu=Math.max(1,Math.round(L(q[0],q[1])/p.tile[0])),nv=Math.max(1,Math.round(L(q[0],q[3])/p.tile[1]));
      const nn=qn(q),t=Math.min(.14,p.d*.85),mats=[],rect=[];
      for(let iv=0;iv<nv;iv++)for(let iu=0;iu<nu;iu++){
        const u=(iu+.5)/nu,v=(iv+.5)/nv,face=at(q,u,v),c=sub(face,mul(nn,t/2));
        const fx=type==='t14'?.975:type==='m84as1'?.88:.93,ex=mul(sub(at(q,(iu+1)/nu,v),at(q,iu/nu,v)),fx),ey=mul(sub(at(q,u,(iv+1)/nv),at(q,u,iv/nv)),fx-.02);
        const m=new THREE.Matrix4().makeBasis(vv(ex),vv(ey),vv(mul(nn,t)));m.setPosition(c[0],c[1],c[2]);
        mats.push(m);
        /* Kachel zeigt denselben Ausschnitt des Tarnmusters wie die Wanne darunter */
        const uv0=proj(face,nn),ux=sub(proj(add(face,ex),nn),uv0),uy=sub2(proj(add(face,ey),nn),uv0);
        rect.push([uv0,ux,uy]);
      }
      const geo=new THREE.BufferGeometry();
      for(const k of ['position','normal','uv','color'])geo.setAttribute(k,eraBase.attributes[k]);
      const a=new Float32Array(rect.length*2),bx=new Float32Array(rect.length*4);
      rect.forEach(([o,ux,uy],i)=>{a.set([o[0]/UVS,o[1]/UVS],i*2);bx.set([ux[0]/UVS,ux[1]/UVS,uy[0]/UVS,uy[1]/UVS],i*4);});
      geo.setAttribute('eraOff',new THREE.InstancedBufferAttribute(a,2));
      geo.setAttribute('eraAxes',new THREE.InstancedBufferAttribute(bx,4));
      geo.boundingSphere=eraBase.boundingSphere;
      era.push({id:p.id,frame:p.frame,nu,nv,mats,geo});
    }
    const geos={
      hull:{paint:H.paint.geo(),metal:H.metal.geo(),glass:H.glass.geo()},
      turret:{paint:TU.paint.geo(),metal:TU.metal.geo(),glass:TU.glass.geo()},
      mantlet:gunB.paint.geo(),barrel:{paint:barB.paint.geo(),metal:barB.metal.geo()},
      track:[trackGeo(-1),trackGeo(1)],wheel:wheelGeo,spr:sprGeo,radar:radB&&radB.geo(),sam:samGeo
    };
    const mats={
      paint:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.66,metalness:.14}),
      metal:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.62,metalness:.28}),
      glass:new THREE.MeshStandardMaterial({vertexColors:true,roughness:.12,metalness:.6,emissive:0x07131a}),
      track:new THREE.MeshStandardMaterial({roughness:.72,metalness:.38})
    };
    return cache[type]={geos,mats,era,roadZ,xc,yw,ye,zi,zs,versatz:ww2?.13:0,radPos,samPos,tints:{}};
  }
  function sub2(a,b){return[a[0]-b[0],a[1]-b[1]];}
  /* ERA-Material: UV je Instanz aus Ursprung und Achsen auf dem Tarnmuster */
  function eraShader(sh){
    sh.vertexShader='attribute vec2 eraOff;attribute vec4 eraAxes;\n'+sh.vertexShader.replace('#include <uv_vertex>',
      '#include <uv_vertex>\n#ifdef USE_UV\n vUv=eraOff+eraAxes.xy*position.x+eraAxes.zw*position.y;\n#endif');
  }
  /* Anstrich für Naben und Ausrüstung je Typ+Tarnung */
  function paints(D,c){
    if(D.tints[c.id])return D.tints[c.id];
    const col=lin(c.solid||c.colors[0]).multiplyScalar(.74),G=D.geos;
    return D.tints[c.id]={hm:tint(G.hull.metal,col),tm:tint(G.turret.metal,col),bm:tint(G.barrel.metal,col),wheel:tint(G.wheel,col),spr:tint(G.spr,col)};
  }

  return function buildTank(type,opts){
    const D=design(type),T=TANKS[type];
    const list=CAMOS[type],c=list.find(x=>x.id===(opts&&opts.camo))||list[0],tex=camo(type,c),Q=paints(D,c);
    const paint=D.mats.paint.clone(),metal=D.mats.metal.clone(),glass=D.mats.glass.clone(),eraMat=D.mats.paint.clone();
    paint.map=eraMat.map=tex;
    paint.color.setScalar(.74);eraMat.color.setScalar(.74);
    eraMat.onBeforeCompile=eraShader;eraMat.customProgramCacheKey=()=>'landera';
    if(c.pat==='parade'){paint.roughness=eraMat.roughness=.45;}
    const mesh=(geo,mat,parent)=>{const m=new THREE.Mesh(geo,mat);m.castShadow=m.receiveShadow=true;parent.add(m);return m;};
    const group=new THREE.Group(),hull=new THREE.Group(),turret=new THREE.Group(),gun=new THREE.Group(),barrel=new THREE.Group();
    group.add(hull);hull.add(turret);turret.add(gun);gun.add(barrel);
    turret.position.fromArray(T.turretPos);gun.position.fromArray(T.gunPos);
    mesh(D.geos.hull.paint,paint,hull);mesh(Q.hm,metal,hull);mesh(D.geos.hull.glass,glass,hull);
    mesh(D.geos.turret.paint,paint,turret);mesh(Q.tm,metal,turret);mesh(D.geos.turret.glass,glass,turret);
    mesh(D.geos.mantlet,paint,gun);mesh(D.geos.barrel.paint,paint,barrel);mesh(Q.bm,metal,barrel);
    const tracks={},wheels={L:[],R:[]},mats=[paint,metal,glass,eraMat];
    [['L',-1],['R',1]].forEach(([side,s],i)=>{
      const map=trackTex().clone();map.needsUpdate=true;
      const tm=D.mats.track.clone();tm.map=map;mats.push(tm);
      mesh(D.geos.track[i],tm,hull);tracks[side]={map};
      /* Räder: Stellvertreter-Objekte (rotation.x) steuern Instanzen */
      const make=(geo,pos)=>{
        const im=new THREE.InstancedMesh(geo,metal,pos.length);im.castShadow=im.receiveShadow=true;
        const proxies=pos.map(([z,y,dx])=>{const o=new THREE.Object3D();o.position.set(s*(D.xc-(dx||0)),y,z);wheels[side].push(o);return o;});
        const q=new THREE.Quaternion(),e=new THREE.Euler(),m=new THREE.Matrix4(),one=v3(1,1,1),last=[];
        const sync=()=>{
          let changed=false;
          proxies.forEach((o,k)=>{
            if(last[k]===o.rotation.x)return;last[k]=o.rotation.x;changed=true;
            e.set(o.rotation.x,s<0?Math.PI:0,0,'XYZ');im.setMatrixAt(k,m.compose(o.position,q.setFromEuler(e),one));
          });
          if(changed)im.instanceMatrix.needsUpdate=true;
        };
        sync();
        im.updateMatrixWorld=function(f){sync();THREE.InstancedMesh.prototype.updateMatrixWorld.call(this,f);};
        im.frustumCulled=false;hull.add(im);
      };
      make(Q.wheel,D.roadZ.map((z,k)=>[z,D.yw,k%2?D.versatz:0]));
      make(Q.spr,[[D.zi,D.ye],[D.zs,D.ye]]);
    });
    /* Flakpanzer: drehende Suchantenne und Lenkwaffenspitzen */
    let radar=null;
    if(D.geos.radar){radar=mesh(D.geos.radar,paint,turret);radar.position.fromArray(D.radPos);}
    const sams=D.samPos.map(p=>{const m=mesh(D.geos.sam,paint,gun);m.position.fromArray(p);return m;});
    const era={};
    for(const e of D.era){
      const im=new THREE.InstancedMesh(e.geo,eraMat,e.mats.length);
      e.mats.forEach((m,i)=>im.setMatrixAt(i,m));im.instanceMatrix.needsUpdate=true;
      im.castShadow=im.receiveShadow=true;im.frustumCulled=false;
      (e.frame==='turret'?turret:hull).add(im);era[e.id]={mesh:im,nu:e.nu,nv:e.nv};
    }
    return{type,camo:c.id,group,hull,turret,gun,barrel,tracks,wheels,era,radar,sams,mats,radius:Math.hypot(T.dims.len/2,T.dims.width/2)+.3};
  };
})();
