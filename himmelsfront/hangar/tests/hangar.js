/* Browsertest Hangar: node hangar.js <testseite.html> <ausgabeordner> <teil> [typen]
   teil: ansichten (vorn/Seite/unten je Muster) · layout (4 Bildschirmgrößen mit Netlify-Platzhalter) · pruefen (Räder, Zuladung, Flug) */
const path=require('path'),fs=require('fs'),{chromium}=require('playwright');
const [,, page_,out,part,types_]=process.argv;
fs.mkdirSync(out,{recursive:true});
const ALL=['spitfire','bf109','zero','ju88','blenheim','f14','mig31','mig29','f16'],types=types_?types_.split(','):ALL;
let fail=0;const check=(ok,t)=>{if(!ok){fail++;console.log('FEHLER '+t);}else console.log('ok   '+t);};
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  const errors=[];
  async function open(w,h,touch){
    const c=await browser.newContext({viewport:{width:w,height:h},hasTouch:touch,isMobile:touch}),p=await c.newPage();
    p.on('pageerror',e=>errors.push(e.message));p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))errors.push(m.text().slice(0,300));});
    await p.route(/^https?:/,r=>r.abort());await p.goto('file://'+path.resolve(page_));
    await p.waitForFunction(()=>window.__hangar&&window.__game,null,{timeout:90000});await p.waitForTimeout(800);
    return p;
  }
  const frames=(p,n=3)=>p.evaluate(n=>new Promise(r=>{let i=0;const f=()=>++i<n?requestAnimationFrame(f):r();requestAnimationFrame(f);}),n);
  if(part==='ansichten'){
    const p=await open(900,560,false);
    await p.addStyleTag({content:'#menu>*{visibility:hidden}'});
    for(const t of types){
      await p.evaluate(t=>window.__game.hangar(t),t);
      let i=0;
      for(const [a,tilt,z] of [[2.45,.3,1.1],[1.571,.06,1.25],[2.7,.07,1.5]]){
        await p.evaluate(([a,t,z])=>__hangar.cam(a,t,z),[a,tilt,z]);await frames(p,3);
        await p.screenshot({path:path.join(out,t+'-'+(i++)+'.png')});
      }
    }
  }
  if(part==='nah'){
    /* von schräg unten und von vorn auf die Aufhängungen */
    const p=await open(900,560,false);
    for(const t of types){
      await p.evaluate(t=>window.__game.hangar(t),t);await frames(p);
      const shots=await p.evaluate(()=>{
        const P=__hangar.plane(),j=!!(P.stores&&P.stores.length),big=Math.max(1,__hangar.fit.half/6);
        hangar_ang(0);
        function hangar_ang(a){__hangar.cam(a,.2,1);}
        P.group.parent.rotation.y=0;P.group.parent.updateMatrixWorld(true);
        return [__hangar.shot([0,-9*big,-1],[0,1.5,0],48,true),__hangar.shot([0,1.1,-13*big],[0,1.3,0],40,false),__hangar.shot([8*big,.5,-5*big],[1,1.1,0],40,false)];
      });
      shots.forEach((u,i)=>fs.writeFileSync(path.join(out,t+'-'+i+'.jpg'),Buffer.from(u.split(',')[1],'base64')));
    }
  }
  if(part==='layout'){
    for(const [w,h,touch] of [[667,375,true],[844,390,true],[932,430,true],[1280,720,false]]){
      const p=await open(w,h,touch);
      await p.evaluate(()=>{const d=document.createElement('div');d.id='badge';d.style.cssText='position:fixed;right:0;bottom:0;width:220px;height:56px;background:#00c7b7;color:#000;z-index:99;font:600 14px sans-serif;display:flex;align-items:center;justify-content:center';d.textContent='Netlify-Schild';document.body.appendChild(d);});
      const land=await p.evaluate(()=>!!document.getElementById('landMode'));
      for(const t of ['spitfire','f14','ju88'].concat(land?['land']:[])){
        await p.evaluate(t=>{if(t==='land'){document.getElementById('landMode').click();}else window.__game.hangar(t);},t);
        await frames(p,30);
        await p.screenshot({path:path.join(out,'layout-'+w+'-'+t+'.png')});
        const r=await p.evaluate(()=>{
          const R=e=>e.getBoundingClientRect(),vis=e=>e&&R(e).width>0&&R(e).height>0;
          const q=s=>[...document.querySelectorAll(s)].filter(vis);
          const over=(a,b)=>a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1;
          const L=R(document.getElementById('menuL')),Rr=R(document.getElementById('menuR')),badge=R(document.getElementById('badge')),go=R(document.getElementById('goBtn'));
          const hits=[];
          if(over(L,Rr))hits.push('links/rechts');
          for(const [n,a] of [['links',L],['rechts',Rr]])if(over(a,badge))hits.push(n+'/Schild');
          for(const e of q('#title,#tools .btn'))for(const [n,a] of [['links',L],['rechts',Rr]])if(over(R(e),a))hits.push(n+'/oben');
          const small=q('#menuL button,#menuR button').filter(e=>R(e).height<36).map(e=>e.textContent||e.dataset.camo);
          return {hits,go:[Math.round(go.width),Math.round(go.height)],inView:L.top>=0&&Rr.top>=0&&go.right<=innerWidth,small,free:[Math.round(__hangar.fit.rect.top),Math.round(__hangar.fit.rect.bottom)]};
        });
        const min=touch?[230,60]:[300,72];
        check(!r.hits.length&&r.inView&&r.go[0]>=min[0]&&r.go[1]>=min[1]&&!r.small.length,w+'x'+h+' '+t+' '+JSON.stringify(r));
      }
      await p.context().close();
    }
  }
  if(part==='pruefen'){
    const p=await open(900,560,false);
    for(const t of types){
      await p.evaluate(t=>window.__game.hangar(t),t);await frames(p);
      const r=await p.evaluate(()=>{
        const P=__hangar.plane();P.group.updateMatrixWorld(true);
        const low=o=>{let y=1e9;const v=new THREE.Vector3();o.traverse(m=>{if(!m.isMesh)return;const a=m.geometry.attributes.position;for(let i=0;i<a.count;i++){v.fromBufferAttribute(a,i).applyMatrix4(m.matrixWorld);y=Math.min(y,v.y);}});return y;};
        const gear=[low(P.gearLegs[0]),low(P.gearLegs[1]),low(P.tailWheel)];
        const loads=[...(P.stores||[]),...(P.bombMeshes||[])].filter(m=>m.visible);
        return {gear:gear.map(v=>+v.toFixed(3)),loads:loads.length,lowest:loads.length?+Math.min(...loads.map(low)).toFixed(2):null};
      }).catch(e=>({err:e.message}));
      check(!r.err&&r.gear.every(v=>Math.abs(v)<.025),t+' Räder am Boden '+JSON.stringify(r));
      check(!r.err&&(r.lowest===null||r.lowest>.05),t+' Zuladung über dem Boden');
      /* jede Auswahl im Dialog zeigt sofort genau diese Anzahl */
      const counts=await p.evaluate(()=>{
        const out=[],jet=!document.getElementById('jetMix').hidden,sel=document.getElementById(jet?'jetMix':'rack');
        for(const o of [...sel.options]){
          sel.value=o.value;sel.onchange();
          const P=__hangar.plane(),n=[...(jet?P.stores:P.bombMeshes)].filter(m=>m.visible).length;
          const want=(o.textContent.match(/(\d+) ×/g)||[]).reduce((s,x)=>s+parseInt(x),0);
          out.push([o.value,n,want]);
        }
        sel.value=jet?'mixed':'normal';sel.onchange();
        return out;
      });
      check(counts.every(c=>c[1]===c[2]),t+' Anzahl je Auswahl '+JSON.stringify(counts));
    }
    for(const t of types){
      await p.evaluate(t=>window.__game.start(t),t);await p.waitForTimeout(700);
      const s=await p.evaluate(()=>({v:__game.state().speed,park:__hangar.info().calls}));
      const dropped=await p.evaluate(()=>__game.dropBomb());
      check(s.v>0,t+' Flug'+(dropped?' · Bombe abgeworfen':''));
    }
  }
  check(!errors.length,'keine Konsolenfehler '+[...new Set(errors)].slice(0,3).join(' | '));
  await browser.close();process.exit(fail?1:0);
})();
