/* Browsertest Tarnungen: node tarnung.js <original.html> <three.min.js> <ausgabeordner> [all|sheets|ui|flug]  (Umgebung: TYPES=spitfire,…  VIEWS=0,1,2  WEBGL1=1)
   Baut eine Testkopie (tarnung.js/.css eingefügt), fotografiert jede Tarnung und prüft Flug, Bots, Flügelabriss. */
const fs=require('fs'),path=require('path');
const {chromium}=require('playwright');
const [,, src,three,out,part='all']=process.argv;
const dir=path.join(__dirname,'..');
fs.mkdirSync(out,{recursive:true});
let html=fs.readFileSync(src,'utf8');
const rep=(a,b)=>{if(!html.includes(a))throw new Error('Einhängepunkt fehlt: '+a);html=html.replace(a,()=>b);};
rep('function boot(data){',fs.readFileSync(path.join(dir,'tarnung.js'),'utf8')+'\nfunction boot(data){');
rep('initLoadout();buildHangar();resize();','TARN.init();initLoadout();buildHangar();resize();');
rep('</style>',fs.readFileSync(path.join(dir,'tarnung.css'),'utf8')+'\n</style>');
html=html.replace(/<script src="https:\/\/cdnjs[^>]*><\/script>/,()=>'<script>'+fs.readFileSync(three,'utf8')+'</script>');
const page_=path.join(out,'test.html');fs.writeFileSync(page_,html);
let fail=0;const check=(ok,t)=>{console.log((ok?'ok   ':'FEHLER ')+t);if(!ok)fail++;};
(async()=>{
  const browser=await chromium.launch({args:['--use-gl=swiftshader','--enable-webgl','--ignore-gpu-blocklist']});
  const errors=[];
  async function open(vp,touch){
    const ctx=await browser.newContext({viewport:vp,hasTouch:touch,isMobile:touch});
    const p=await ctx.newPage();
    if(process.env.WEBGL1)await p.addInitScript(()=>{const g=HTMLCanvasElement.prototype.getContext;HTMLCanvasElement.prototype.getContext=function(t,a){return t==='webgl2'?null:g.call(this,t,a);};});
    p.on('pageerror',e=>errors.push(e.message));
    p.on('console',m=>{if(m.type()==='error'&&!/ERR_|Failed to load/.test(m.text()))errors.push(m.text().slice(0,400));});
    await p.route(/^https?:/,r=>r.abort());
    await p.goto('file://'+page_);
    await p.waitForFunction(()=>window.__tarn&&window.__game,null,{timeout:60000});
    await p.waitForTimeout(1500);
    return p;
  }
  const p=await open({width:900,height:600},false);
  const types=await p.evaluate(()=>Object.keys(__tarn.PLANES));
  const only=process.env.TYPES?process.env.TYPES.split(','):types;
  if(part==='all'||part==='sheets'){
    for(const type of only){
      const ids=await p.evaluate(t=>__tarn.PLANES[t].map(s=>s.id),type);
      const shots=[];
      for(const view of (process.env.VIEWS||'0,1').split(',')){
        for(const id of ids){
          await p.evaluate(([t,id])=>{__tarn.pick(t,id);},[type,id]);
          /* Ansicht: 0 = schräg vorne oben, 1 = Seite, 2 = von unten */
          await p.addStyleTag({content:'#menu{visibility:hidden}'});
          const v=[{a:2.45,b:.72,z:1.55},{a:2.31,b:.32,z:1.45},{a:2.5,b:-.6,z:1.55}][view];
          await p.evaluate(v=>__tarn.cam(v),v);
          await p.waitForTimeout(250);
          shots.push({id:id+' '+view,data:(await p.screenshot({clip:{x:0,y:80,width:900,height:440}})).toString('base64')});
        }
      }
      const q=await (await browser.newContext({viewport:{width:1350,height:250*Math.ceil(shots.length/3)}})).newPage();
      await q.setContent('<body style="margin:0;background:#000;display:grid;grid-template-columns:repeat(3,450px)">'+shots.map(s=>'<div style="position:relative;height:250px;overflow:hidden"><img style="width:450px" src="data:image/png;base64,'+s.data+'"><b style="position:absolute;left:5px;top:3px;color:#ff0;font:14px sans-serif">'+type+' '+s.id+'</b></div>').join('')+'</body>');
      await q.screenshot({path:path.join(out,'bogen-'+type+'.png')});await q.close();
      console.log('Bogen '+type);
    }
  }
  if(part==='all'||part==='ui'){
    for(const [w,h,touch] of [[667,375,true],[844,390,true],[1366,768,false]]){
      const q=await open({width:w,height:h},touch);
      for(const t of ['spitfire','f14']){
        await q.evaluate(t=>__tarn.pick(t,__tarn.PLANES[t][1].id),t);
        await q.waitForTimeout(400);
        await q.screenshot({path:path.join(out,'menue-'+w+'-'+t+'.png')});
        const r=await q.evaluate(()=>{
          const box=e=>e.getBoundingClientRect(),vis=e=>e&&!e.hidden&&box(e).width>0;
          const a=box(document.getElementById('tarnPick')),hits=[];
          for(const s of ['#menuL .row .btn','#menuL .fleet','#title','#tools .btn','#goBtn','#startSel','#loadButton','#airName'])
            for(const e of document.querySelectorAll(s)){if(!vis(e))continue;const b=box(e);
              if(a.left<b.right-1&&a.right>b.left+1&&a.top<b.bottom-1&&a.bottom>b.top+1)hits.push(s);}
          const btn=[...document.querySelectorAll('#tarnPick button')].map(box);
          const t=box(document.getElementById('title')),mr=box(document.getElementById('menuR')),ml=box(document.getElementById('menuL'));
          return {hits,minW:Math.min(...btn.map(b=>b.width)),minH:Math.min(...btn.map(b=>b.height)),inView:a.bottom<=innerHeight+1&&a.right<=innerWidth+1,
            a:[a.left,a.top,a.width,a.height].map(Math.round),mlTop:Math.round(ml.top),mrBottom:Math.round(mr.bottom),titleBottom:Math.round(t.bottom)};
        });
        check(!r.hits.length&&r.inView&&r.minW>=40&&r.minH>=40,w+'x'+h+' '+t+' '+JSON.stringify(r));
      }
      /* Klick und Speicher */
      await q.click('#tarnPick button[data-camo="glanz"]');
      check(await q.evaluate(()=>__tarn.get('f14')==='glanz'&&__tarn.hangarPlane().tarnId==='glanz'&&JSON.parse(localStorage.getItem('himmelsfront_tarnung')).f14==='glanz'),w+' Klick wählt und speichert');
      await q.context().close();
    }
  }
  if(part==='all'||part==='flug'){
    for(const type of only){
      const id=await p.evaluate(t=>__tarn.PLANES[t][__tarn.PLANES[t].length-1].id,type);
      await p.evaluate(([t,id])=>{__tarn.pick(t,id);__game.start(t);},[type,id]);
      await p.waitForTimeout(1800);
      const s=await p.evaluate(()=>({p:__tarn.player(),bots:__tarn.bots(),parked:__tarn.parked(),info:__tarn.info(),st:__game.state()}));
      check(s.p===id&&s.st.speed>0,type+' Flug mit '+id+' Bots '+JSON.stringify(s.bots)+' '+JSON.stringify(s.info));
      const pair=s.bots.slice(-2);
      check(pair.length<2||pair[0][0]!==pair[1][0]||pair[0][1]===pair[1][1],type+' Rotte gleich getarnt');
      await p.evaluate(()=>{__game.freezeBots(true);__game.setDifficulty('rekrut');});
      await p.screenshot({path:path.join(out,'flug-'+type+'.png')});
      if(['spitfire','bf109','ju88','f16','f14'].includes(type)){
        await p.evaluate(()=>__game.damageZone('player','wingL',999));
        await p.waitForTimeout(700);
        await p.screenshot({path:path.join(out,'abriss-'+type+'.png')});
      }
    }
    await p.evaluate(()=>{__game.start('spitfire');__game.spawnBombers();});
    await p.waitForTimeout(600);
    const b=await p.evaluate(()=>__tarn.bombers());
    check(b.length===2&&b[0][1]===b[1][1],'Bomberpaar gleich getarnt '+JSON.stringify(b));
    await p.evaluate(()=>__game.hangar('bf109'));await p.waitForTimeout(500);
    check(await p.evaluate(()=>__tarn.hangarPlane().tarnId===__tarn.get('bf109')),'zurück im Hangar');
    /* Standard stellt die Originalmaterialien wieder her */
    check(await p.evaluate(()=>{__tarn.pick('bf109','winter');__tarn.pick('bf109','standard');return __tarn.hangarPlane().tarnMeshes.every(i=>i.mesh.material===i.orig);}),'Standard = Originalmaterial');
    /* Zeichenaufrufe mit und ohne Tarnung */
    const calls=[];
    for(const id of ['standard','splitter']){await p.evaluate(id=>__tarn.pick('bf109',id),id);await p.waitForTimeout(600);calls.push(await p.evaluate(()=>__tarn.info().calls));}
    check(calls[0]===calls[1],'Zeichenaufrufe gleich '+calls);
  }
  check(!errors.length,'keine Konsolenfehler '+[...new Set(errors)].slice(0,4).join(' | '));
  await browser.close();process.exit(fail?1:0);
})();
