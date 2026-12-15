#!/usr/bin/env node
/* Plenarreden der 21. Wahlperiode (tools/hole-reden.sh) -> daten/reden.js (window.REDEN, je Bundestags-Person).
   Aufruf: node lobby-radar/tools/import-reden.js <roh-Ordner>   (braucht <roh>/MDB_STAMMDATEN.XML aus MdB-Stammdaten.zip und daten/bundestag.js)
   Je Person: n (alle Reden), themen {themaId: Anzahl Reden mit Treffer}, liste (bis 14 Reden mit Auszug, Fundstelle). Zuordnung zu Themen nur über Stichworte aus config.js, KEINE Einstufung dafür oder dagegen. */
const fs=require('fs'), path=require('path'), vm=require('vm'); const R=process.argv[2]||'roh';
const ctx={window:{}}; vm.createContext(ctx); vm.runInContext(fs.readFileSync(path.join(__dirname,'..','config.js'),'utf8').replace(/\bconst (\w+)=/g,'var $1=')+';',ctx); vm.runInContext(fs.readFileSync(path.join(__dirname,'..','daten','bundestag.js'),'utf8'),ctx);
const THEMEN=ctx.THEMEN, MDB=ctx.window.MDB, fold=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z]+/g,' ').trim();
/* Stammdaten-ID (11000xxx, Redner-Kennung im Protokoll) -> eigene ID über Vor- und Nachname */
const mine={}; for(const p of MDB) mine[fold(p.vorname.split(' ')[0])+'|'+fold(p.nachname)]=p.id;
const map={}; for(const m of fs.readFileSync(path.join(R,'MDB_STAMMDATEN.XML'),'utf8').matchAll(/<MDB>\s*<ID>(\d+)<\/ID>([\s\S]*?)<\/NAMEN>/g)){ for(const n of m[2].matchAll(/<NACHNAME>([^<]*)<\/NACHNAME>\s*<VORNAME>([^<]*)<\/VORNAME>/g)){ const k=fold(n[2].split(' ')[0])+'|'+fold(n[1]); if(mine[k]){ map[m[1]]=mine[k]; break } } }
const dec=s=>s.replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"').replace(/&amp;/g,'&').replace(/&#x?\w+;/g,' ');
const strip=h=>dec(h.replace(/<[^>]+>/g,'')).replace(/\s+/g,' ').trim();
const reCache={}; const re=w=>reCache[w]||(reCache[w]=new RegExp('(^|[^a-zäöüß0-9])'+w.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+(w.length<=5?'($|[^a-zäöüß0-9])':''),'i'));
const hits=(t,l)=>l.filter(w=>re(w).test(t));
const out={}; let gesamt=0;
for(const f of fs.readdirSync(path.join(R,'pp')).sort()){ const x=fs.readFileSync(path.join(R,'pp',f),'utf8'), nr=/sitzung-nr="(\d+)"/.exec(x)[1], datum=/sitzung-datum="([^"]+)"/.exec(x)[1];
  /* Tagesordnungspunkte mit Titel (erste T_fett-Zeilen) */
  const tops=[...x.matchAll(/<tagesordnungspunkt top-id="([^"]*)">([\s\S]*?)(?=<tagesordnungspunkt |<\/sitzungsverlauf>|$)/g)].map(m=>({pos:m.index,titel:strip((/<p klasse="T_fett">([\s\S]*?)<\/p>/.exec(m[2])||[,m[1]])[1]).slice(0,160)}));
  for(const m of x.matchAll(/<rede id="[^"]*">([\s\S]*?)<\/rede>/g)){ const top=([...tops].reverse().find(t=>t.pos<m.index)||{titel:''}).titel;
    /* nach Rednerwechsel trennen: jede Rede gehört dem Redner des ersten Kopfes (Zwischenfragen anderer werden abgetrennt) */
    const teile=m[1].split(/(?=<p klasse="redner">)/).filter(t=>/^<p klasse="redner">/.test(t.trimStart())); if(!teile.length) continue; const kopf=/<redner id="(\d+)">/.exec(teile[0]); if(!kopf) continue; const pid=map[kopf[1]]; if(!pid) continue;
    const text=teile.filter(t=>(/<redner id="(\d+)">/.exec(t)||[])[1]===kopf[1]).map(t=>[...t.matchAll(/<p klasse="(?:J|J_1|O)">([\s\S]*?)<\/p>/g)].map(q=>strip(q[1])).join(' ')).join(' ').trim(); if(text.length<80) continue;
    gesamt++; const o=out[pid]||(out[pid]={n:0,themen:{},liste:[]}); o.n++;
    const th=[]; for(const t of THEMEN){ const h=hits(text,t.stichworte).length, ht=hits(top,t.stichworte).length; if(h>=2||ht>=1&&h>=1){ th.push(t.id); o.themen[t.id]=(o.themen[t.id]||0)+1 } }
    const auszug=text.replace(/^(?:[^.!?]{0,90}[!]\s*)+/,'').slice(0,330);
    o.liste.push({sitzung:+nr,datum:datum,top,themen:th,woerter:text.split(' ').length,auszug,url:'https://dserver.bundestag.de/btp/21/21'+nr.padStart(3,'0')+'.pdf'}) } }
for(const o of Object.values(out)){ o.liste.sort((a,b)=>b.themen.length-a.themen.length||b.woerter-a.woerter); o.liste=o.liste.slice(0,14) }
fs.writeFileSync(path.join(__dirname,'..','daten','reden.js'),'/* Plenarreden WP 21 (dserver.bundestag.de), Themenzuordnung per Stichwort. Erzeugt von tools/import-reden.js. */\nwindow.REDEN='+JSON.stringify(out)+';\n');
console.log('zugeordnet',Object.keys(map).length,'von',MDB.length,'| Reden',gesamt,'| Personen mit Reden',Object.keys(out).length,'|',(fs.statSync(path.join(__dirname,'..','daten','reden.js')).size/1e6).toFixed(2),'MB');
