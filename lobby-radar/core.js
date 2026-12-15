/* core.js – Hilfsfunktionen, Zustand, Koeffizient, Speichern, Import. */
const $=s=>document.querySelector(s);
const esc=s=>String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const safeUrl=u=>/^https:\/\//i.test(String(u||""))?String(u):null;
const fold=s=>String(s||"").normalize("NFD").replace(/[̀-ͯ]/g,"").toLowerCase();
const nf=n=>Number(n).toLocaleString("de-DE");
const opts=(arr,val)=>arr.map(x=>{const [v,l]=Array.isArray(x)?x:[x,x]; return `<option value="${esc(v)}"${v===val?" selected":""}>${esc(l)}</option>`}).join("");
const I={search:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="M20 20l-4-4"/></svg>',
  mail:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 6h18v12H3zM3 7l9 6 9-6"/></svg>',
  link:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/></svg>',
  x:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
  star:'<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3l2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1L3.2 9.5l6.1-.9z"/></svg>'};

/* ---------- Zustand ---------- */
let db=null, canWrite=true, loaded=false, VIEW="start", DLG=null;
let P=[];                    /* Personen (alle Ebenen) */
let UI={thema:"gluecksspiel",frei:"",fraktion:"",land:"",q:"",seite:0,ebene:"bundestag"};
const cl=o=>JSON.parse(JSON.stringify(o));
const clean=o=>JSON.parse(JSON.stringify(o,(k,v)=>v===undefined?null:v));
function toast(t){ const el=$("#toast"); el.textContent=t; el.hidden=false; clearTimeout(toast.t); toast.t=setTimeout(()=>{el.hidden=true},3200) }
function roShow(fail){ if(fail) canWrite=false; const el=$("#ro"); el.hidden=canWrite; el.textContent="Diese Ansicht darf nur lesen. Änderungen werden nicht gespeichert." }
async function put(path,data){ if(!db||!canWrite){ roShow(true); return false } try{ await db.doc(path).set(clean(data)); return true }catch(e){ roShow(true); return false } }

/* ---------- Texttreffer ---------- */
/* Kurze Stichworte (bis 5 Zeichen) nur als ganzes Wort, längere am Wortanfang. Verhindert „gas“ in „Gastronomie“. */
const _re={};
function stichRe(w){ w=String(w).toLowerCase(); if(_re[w]) return _re[w]; const e=w.replace(/[.*+?^${}()|[\]\\]/g,"\\$&");
  return _re[w]=new RegExp("(^|[^a-zäöüß0-9])"+e+(w.length<=5?"($|[^a-zäöüß0-9])":""),"i") }
const treffer=(text,liste)=>{ const t=String(text||""); return liste.filter(w=>stichRe(w).test(t)) };

/* ---------- Rolle im Gremium ---------- */
function rollenArt(r){ r=String(r||"");
  if(/^(stellv|stellvertretende)\w*\s+(vorsitz|delegationsleit)/i.test(r)) return "sprecher";
  if(/vorsitz|amtierend|pr[äa]sident|vizepr/i.test(r)) return "vorsitz";
  if(/sprecher/i.test(r)) return "sprecher";
  if(/obmann|obfrau/i.test(r)) return "obmann";
  if(/^ordentliches mitglied/i.test(r)) return "mitglied";
  return "stellv" }
const ROLLE_TXT={vorsitz:"Vorsitz",sprecher:"Sprecher oder Stellvertretung",obmann:"Obmann oder Obfrau",mitglied:"ordentliches Mitglied",stellv:"stellvertretendes Mitglied"};

/* ---------- Koeffizient ---------- */
/* thema = {ausschuss:[], stichworte:[]} (ein Eintrag aus THEMEN oder ein freies Thema). Rückgabe: {punkte 0–100, roh, gruende[{art,text,pkt}]} */
function koeff(p,thema){ const gr=[]; let roh=0;
  /* 1 Ausschüsse: je Gremium die höchste Rolle, das beste zählt voll, die anderen anteilig */
  const je={}; for(const g of p.gremien||[]){ if(!/ausschuss/i.test(g.name)) continue; const ia=(thema.ausschuss||[]).findIndex(a=>g.name.includes(a)); if(ia<0) continue;
    const art=rollenArt(g.rolle), w=KOEFF.rolle[art]*(ia===0?1:KOEFF.rand_ausschuss);   /* erster Ausschuss der Liste = Kern, weitere = Rand */ if(!je[g.name]||w>je[g.name].w) je[g.name]={w,art,name:g.name} }
  const a=Object.values(je).sort((x,y)=>y.w-x.w); a.forEach((x,i)=>{ const pk=i?x.w*KOEFF.weitere_anteil:x.w; roh+=pk; gr.push({art:"ausschuss",text:x.name+" ("+ROLLE_TXT[x.art]+")",pkt:pk}) });
  /* 2 Nebentätigkeiten und Funktionen */
  const voa=(p.interessen||[]).map(i=>i.abschnitt+" "+i.text).join("\n"), tv=treffer(voa,thema.stichworte||[]);
  if(tv.length){ const pk=Math.min(KOEFF.nebentaetigkeit.max,tv.length*KOEFF.nebentaetigkeit.je_treffer); roh+=pk;
    const zeilen=(p.interessen||[]).flatMap(i=>i.text.split("\n")).filter(z=>treffer(z,tv).length).slice(0,2).join(" · ");
    gr.push({art:"nebentaetigkeit",text:"Angaben: "+tv.join(", ")+(zeilen?" – "+zeilen.slice(0,160):""),pkt:pk}) }
  /* 3 Lebenslauf und Beruf */
  const tl=treffer((p.beruf||"")+" "+(p.bio||""),thema.stichworte||[]);
  if(tl.length){ const pk=Math.min(KOEFF.lebenslauf.max,tl.length*KOEFF.lebenslauf.je_treffer); roh+=pk; gr.push({art:"lebenslauf",text:"Lebenslauf: "+tl.join(", "),pkt:pk}) }
  /* 4 Reden (aus dem Reden-Lauf, p.reden[themaId] = Anzahl) */
  const rn=thema.id&&p.reden&&p.reden[thema.id]||0; if(rn){ const pk=Math.min(KOEFF.rede.max,rn*KOEFF.rede.je_rede); roh+=pk; gr.push({art:"rede",text:rn+" Rede"+(rn>1?"n":"")+" zum Thema",pkt:pk}) }
  /* 5 Regierungsfraktion */
  if(roh>0&&KOEFF.regierung.fraktionen.includes(p.fraktion)){ roh+=KOEFF.regierung.bonus; gr.push({art:"regierung",text:"Regierungsfraktion",pkt:KOEFF.regierung.bonus}) }
  return {punkte:Math.min(100,Math.round(100*roh/KOEFF.norm)),roh,gruende:gr} }
const themaById=id=>THEMEN.find(t=>t.id===id);
const aktThema=()=>UI.frei.trim()?{id:null,name:"„"+UI.frei.trim()+"“",ebene:"",ausschuss:[],stichworte:UI.frei.split(/[,;]/).map(s=>s.trim()).filter(Boolean)}:(themaById(UI.thema)||THEMEN[0]);
const haltung=(p,t)=>t.id&&p.haltung&&typeof p.haltung[t.id]==="number"?p.haltung[t.id]:null;
/* Rangliste: alle Personen der Ebene mit Punkten > 0, absteigend */
function ranking(t,filter){ const r=[]; for(const p of P){ if(filter&&!filter(p)) continue; const k=koeff(p,t); if(k.punkte>0) r.push({p,k}) }
  return r.sort((a,b)=>b.k.roh-a.k.roh||a.p.nachname.localeCompare(b.p.nachname,"de")) }

/* ---------- Import ---------- */
/* Schreibt die mitgelieferten Bundestagsdaten (window.MDB aus daten/bundestag.js) in die Datenbank.
   Vorhandene Notizen, Mitarbeiter, Haltungen und Reden einer Person bleiben erhalten. */
async function importBundestag(onStep){ const src=window.MDB||[]; if(!src.length) return {n:0,bad:0}; let n=0,bad=0; const alt=Object.fromEntries(P.map(p=>[p.id,p]));
  for(let i=0;i<src.length;i+=20){ const teil=src.slice(i,i+20);
    const ok=await Promise.all(teil.map(async q=>{ const a=alt[q.id]||{}; const d={...q,notiz:a.notiz||"",mitarbeiter:a.mitarbeiter&&a.mitarbeiter.length?a.mitarbeiter:q.mitarbeiter,haltung:a.haltung||{},reden:a.reden||{},stand:new Date().toISOString().slice(0,10)};
      if(await put("personen/"+q.id,d)){ const k=P.findIndex(x=>x.id===q.id); if(k<0) P.push(d); else P[k]=d; return true } return false }));
    ok.forEach(o=>o?n++:bad++); if(onStep) onStep(Math.min(src.length,i+20),src.length); if(bad&&!canWrite) break }
  return {n,bad} }
