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
let TD={};                   /* Themen-Dokumente aus der Datenbank: eigene Themen und Stakeholder-Markierungen */
let UI={thema:"gluecksspiel",frei:"",fraktion:"",land:"",q:"",seite:0,ebene:"bundestag",tab:"uebersicht",sort:"einfluss",sicht:"alle"};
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
  /* 3b Amt und Ressort (Bundesrat, Hessen) */
  const ta=treffer(p.rolle||"",[...(thema.stichworte||[]),...(thema.amt||[])]);
  if(ta.length){ const pk=Math.min(KOEFF.amt.max,ta.length*KOEFF.amt.je_treffer); roh+=pk; gr.push({art:"amt",text:"Amt: "+(p.rolle||"").slice(0,150),pkt:pk}) }
  /* 4 Reden (aus dem Reden-Lauf, p.reden[themaId] = Anzahl) */
  const rn=thema.id&&p.reden&&p.reden[thema.id]||0; if(rn){ const pk=Math.min(KOEFF.rede.max,rn*KOEFF.rede.je_rede); roh+=pk; gr.push({art:"rede",text:rn+" Rede"+(rn>1?"n":"")+" zum Thema",pkt:pk}) }
  /* 5 Regierungsfraktion */
  if(roh>0&&KOEFF.regierung.fraktionen.includes(p.fraktion)){ roh+=KOEFF.regierung.bonus; gr.push({art:"regierung",text:"Regierungsfraktion",pkt:KOEFF.regierung.bonus}) }
  return {punkte:Math.min(100,Math.round(100*roh/KOEFF.norm)),roh,gruende:gr} }
/* Themen: eingebaute (config.js) plus eigene und Änderungen aus der Datenbank (themen/<id>) */
const themenAlle=()=>{ const l=THEMEN.map(t=>({...t,...(TD[t.id]||{}),stakeholder:(TD[t.id]||{}).stakeholder||[]})); for(const d of Object.values(TD)) if(d.eigen) l.push({ausschuss:[],stichworte:[],ebene:"",hinweis:"",stakeholder:[],...d}); return l };
const themaById=id=>themenAlle().find(t=>t.id===id);
const aktThema=()=>UI.frei.trim()?{id:null,name:"„"+UI.frei.trim()+"“",ebene:"",ausschuss:[],stichworte:UI.frei.split(/[,;]/).map(s=>s.trim()).filter(Boolean),stakeholder:[]}:(themaById(UI.thema)||themenAlle()[0]);
const haltung=(p,t)=>t.id&&p.haltung&&typeof p.haltung[t.id]==="number"?p.haltung[t.id]:null;
/* Rangliste: alle Personen der Ebene mit Punkten > 0, absteigend */
function ranking(t,filter){ const r=[]; for(const p of P){ if(filter&&!filter(p)) continue; const k=koeff(p,t); if(k.punkte>0) r.push({p,k}) }
  return r.sort((a,b)=>b.k.roh-a.k.roh||a.p.nachname.localeCompare(b.p.nachname,"de")) }

/* ---------- Chance und Begründung ---------- */
/* Chance (0–100) = Schätzung, wie gut die Person zu uns passt und mit uns redet. Rückgabe {punkte, zeilen[{ton,titel,text,pkt}]} */
function chance(p,t,k){ const z=[]; let s=CHANCE.basis; k=k||koeff(p,t);
  const h=t.id&&p.haltung&&typeof p.haltung[t.id]==="number"?p.haltung[t.id]:null;
  if(h===null) z.push({ton:"neu",titel:"Haltung noch nicht eingestuft",text:"Es ist noch nicht belegt, ob die Person unserem Anliegen nahesteht. Das Ergebnis bleibt eine Schätzung, bis eine Haltung eingetragen ist.",pkt:0});
  else{ const d=CHANCE.haltung[String(h)]||0; s+=d; const nm=(HALTUNG.find(x=>x[0]===h)||[,""])[1]; z.push({ton:h>0?"pos":h<0?"neg":"neu",titel:"Haltung: "+nm,text:h>0?"Steht unserem Anliegen nahe, ein Gespräch ist wahrscheinlich und hilfreich.":h<0?"Steht dem Anliegen eher entgegen. Ein Gespräch ist unwahrscheinlich oder braucht starke Argumente.":"Keine klare Nähe oder Ablehnung.",pkt:d}) }
  const rn=t.id&&p.reden&&p.reden[t.id]||0;
  if(rn){ const d=rn>=CHANCE.hat_oft_geredet.ab?CHANCE.hat_oft_geredet.punkte:CHANCE.hat_geredet; s+=d; z.push({ton:"pos",titel:rn+" Rede"+(rn>1?"n":"")+" zum Thema",text:"Das Thema ist für die Person erkennbar wichtig. Wer öffentlich darüber spricht, ist meist auch für Gespräche dazu offen.",pkt:d}) }
  else if(p.ebene==="bundestag"&&(p.reden_n||0)>0&&t.id) z.push({ton:"neu",titel:"Noch keine Rede zum Thema",text:"Die Person hat im Plenum gesprochen (zu "+p.reden_n+" Themen), aber nicht erkennbar zu diesem.",pkt:0});
  if(k.gruende.some(g=>g.art==="nebentaetigkeit"||g.art==="lebenslauf"||g.art==="amt")){ s+=CHANCE.bezug; z.push({ton:"pos",titel:"Bezug zum Feld aus Beruf oder Ehrenamt",text:"Die Person kennt die Praxis aus eigener Erfahrung. Das erleichtert den Einstieg, kann aber auch eine feste Position bedeuten.",pkt:CHANCE.bezug}) }
  if(KOEFF.regierung.fraktionen.includes(p.fraktion)){ s+=CHANCE.regierung; z.push({ton:"pos",titel:"Regierungsfraktion",text:"Ein Gespräch kann direkt in einen Gesetzentwurf oder eine Verordnung wirken.",pkt:CHANCE.regierung}) }
  else if(p.ebene==="bundestag") z.push({ton:"neg",titel:"Opposition",text:"Ohne Regierungsmehrheit wirkt die Person über Anträge, Anfragen und Öffentlichkeit, selten über Gesetzestexte.",pkt:0});
  if(p.ebene==="bundestag"&&/direkt/i.test(p.gewaehlt||"")){ s+=CHANCE.direkt; z.push({ton:"pos",titel:"Direkt gewählt",text:"Wahlkreisabgeordnete haben ein Wahlkreisbüro und greifen Anliegen aus der Wirtschaft vor Ort eher auf (Annahme).",pkt:CHANCE.direkt}) }
  return {punkte:Math.max(0,Math.min(100,Math.round(s))),zeilen:z} }
const ERKL={ausschuss:["Ausschuss-Rolle","Im Fachausschuss entstehen Gesetze. Je höher die Rolle, desto mehr Hebel."],nebentaetigkeit:["Interessenbindung laut Angaben","Die Person ist über Funktionen und Verbände mit dem Feld verbunden. Das öffnet Türen, kann aber auch eine festgelegte Position bedeuten."],
  lebenslauf:["Fachbezug im Lebenslauf","Beruf oder Werdegang berühren das Thema."],amt:["Zuständiges Amt","Das Ressort entscheidet im Landeskabinett und im Bundesrat mit."],rede:["Reden im Plenum","Wer dazu öffentlich spricht, setzt das Thema aktiv."],regierung:["Regierungsfraktion","Kürzerer Weg in Gesetze und Verordnungen."]};
/* Begründung: warum Koeffizient und Chance so sind, farbig gut (pos), schlecht (neg) oder neutral (neu) */
function warum(p,t){ const k=koeff(p,t), ch=chance(p,t,k), ez=[];
  for(const g of k.gruende){ const e=ERKL[g.art]; ez.push({ton:g.art==="nebentaetigkeit"?"neu":"pos",titel:e[0],text:g.text+". "+e[1],pkt:g.pkt}) }
  if(!k.gruende.some(g=>g.art==="ausschuss")&&p.ebene!=="hessen") ez.push({ton:"neg",titel:"Kein passender Fachausschuss",text:"Die Person sitzt in keinem Ausschuss, der dieses Thema berät. Der direkte Einfluss auf Gesetzentwürfe ist gering.",pkt:0});
  if(!ez.length||k.punkte===0) ez.push({ton:"neg",titel:"Kein Treffer zum Thema",text:"Weder Gremien noch Angaben, Lebenslauf oder Reden nennen das Thema.",pkt:0});
  const E=k.punkte, C=ch.punkte; let fz;
  if(E>=50&&C>=50) fz={ton:"pos",text:"Sehr guter Ansprechpartner: großer Hebel und gute Aussicht auf ein Gespräch."};
  else if(E>=50&&C<40) fz={ton:"neg",text:"Großer Hebel, aber ein Gespräch ist unsicher. Nur mit guter Vorbereitung und einem klaren Nutzen für die Person ansprechen."};
  else if(E>=50) fz={ton:"neu",text:"Großer Hebel, Gesprächschance mittel. Haltung zuerst klären."};
  else if(C>=50) fz={ton:"neu",text:"Aufgeschlossen, aber kleiner Hebel. Eher Türöffner und Multiplikator als Entscheider."};
  else if(E>=25) fz={ton:"neu",text:"Mittlerer Hebel, mittlere Chance. Als Ergänzung sinnvoll."};
  else fz={ton:"neg",text:"Geringer Hebel und geringe Chance. Für dieses Thema nicht vorrangig."};
  return {einfluss:{punkte:E,zeilen:ez},chance:{punkte:C,zeilen:ch.zeilen},fazit:fz} }
/* Kombination für die Sortierung */
const kombi=(k,c)=>Math.round(Math.sqrt(k*c));

/* Ranking mit Chance */
function rankingX(t,filter){ return ranking(t,filter).map(r=>{ const c=chance(r.p,t,r.k); return {...r,c:c.punkte,kombi:kombi(r.k.punkte,c.punkte)} }) }
const sortRanking=(l,s)=>l.sort((a,b)=>s==="chance"?b.c-a.c||b.k.roh-a.k.roh:s==="kombi"?b.kombi-a.kombi||b.k.roh-a.k.roh:b.k.roh-a.k.roh||a.p.nachname.localeCompare(b.p.nachname,"de"));

/* ---------- Lebenslauf als Zeitleiste ---------- */
function lebenslauf(bio){ const out=[]; const ZEIT=/^((?:[Ss]eit|[Vv]on|[Aa]b|[Bb]is|[Ii]m Jahr|[Ii]m)\s+)?(\d{1,2}\.\s?(?:[A-ZÄÖÜ][a-zäöü]+|\d{1,2}\.)\s+)?(\d{4})(?:\s*(?:bis|–|-|und)\s*(?:(?:\d{1,2}\.\s?[A-ZÄÖÜ][a-zäöü]+\s+)?(\d{4})|heute|jetzt))?[:,]?\s*/;
  const SPLIT=/(?<=[.;])\s+(?=(?:[Ss]eit |[Vv]on |[Aa]b |[Bb]is )?(?:\d{1,2}\.\s?[A-ZÄÖÜ][a-zäöü]+ )?\d{4}\b)/;
  for(const par of String(bio||"").split(/\n+/)) for(const seg of par.split(SPLIT)){ const s=seg.trim().replace(/;$/,""); if(!s) continue; const m=ZEIT.exec(s);
    if(m&&!/^\d{4}\s*(Euro|EUR)/.test(s)){ const von=+m[3], bis=m[4]?+m[4]:null, seit=m[1]&&/seit|ab/i.test(m[1]); out.push({von,label:bis?von+" – "+bis:seit||/heute|jetzt/.test(s.slice(0,40))?"seit "+von:String(von),text:s.slice(m[0].length).replace(/^[a-zäöü]/,x=>x.toUpperCase()).replace(/\.$/,"")}) }
    else out.push({von:null,label:"",text:s.replace(/\.$/,"")}) }
  return out }

/* ---------- Kurzlebenslauf und Briefing ---------- */
function kurzvita(p){ const j=/(\d{4})$/.exec(p.geboren||""), seit=/[Ss]eit (\d{4}) Mitglied des Deutschen Bundestages/.exec(p.bio||"");
  const teile=[j?"Jahrgang "+j[1]:"",p.beruf,p.land,seit?"Mitglied des Bundestages seit "+seit[1]:""].filter(Boolean);
  return teile.join(" · ") }
const kurz=s=>String(s).replace(/^Ausschuss für (die )?/,"").replace(/^Unterausschuss /,"");
function organisationen(p){ const o=[]; for(const i of p.interessen||[]){ if(/Beruf/.test(i.abschnitt)) continue; for(const z of i.text.split("\n")){ const m=/^(.+?),\s*(?:[A-ZÄÖÜ][\wäöüß.\- /]+)?,\s*$/.exec(z.trim()); if(m&&!/^(\d{4}|Monatlich|Einmalig|Stufe)/.test(m[1])&&!o.includes(m[1])) o.push(m[1].replace(/\s+(e\.\s?V\.|gGmbH|GmbH.*|mbH|AG|SE)$/,"$&")) } } return o }
/* Briefing „Was beschäftigt die Person gerade“: nur aus öffentlichen Daten, keine Bewertung */
function briefing(p){ const b=[]; const all=themenAlle();
  const th=Object.entries(p.reden||{}).sort((a,b)=>b[1]-a[1]).slice(0,3).map(([id,n])=>{ const t=all.find(x=>x.id===id); return t?t.name+" ("+n+")":null }).filter(Boolean);
  const aus=(p.gremien||[]).filter(g=>/ausschuss/i.test(g.name)&&!/Stellv/i.test(g.rolle)).slice(0,3).map(g=>kurz(g.name));
  if(aus.length) b.push({k:"Arbeitsfelder",t:aus.join(", ")});
  if(th.length) b.push({k:"Spricht im Plenum über",t:th.join(", ")+" · "+(p.reden_n||0)+" Reden in der 21. Wahlperiode"});
  else if(p.reden_n) b.push({k:"Plenum",t:p.reden_n+" Reden in der 21. Wahlperiode, keine einem Thema klar zuzuordnen"});
  const l=(p.reden_liste||[]).slice().sort((a,b)=>b.sitzung-a.sitzung)[0]; if(l) b.push({k:"Zuletzt im Plenum",t:l.datum+" zu „"+(l.top||"Tagesordnung")+"“"});
  const org=organisationen(p).slice(0,4); if(org.length) b.push({k:"Verbände und Funktionen",t:org.join(", ")});
  if(p.rolle) b.push({k:"Amt",t:p.rolle});
  if(p.beruf&&p.ebene==="bundestag") b.push({k:"Beruf",t:p.beruf});
  return b }

/* ---------- Stakeholder ---------- */
async function saveThema(t){ const d={id:t.id,name:t.name,gruppe:t.gruppe||"",ausschuss:t.ausschuss||[],stichworte:t.stichworte||[],ebene:t.ebene||"",hinweis:t.hinweis||"",position:t.position||"",eigen:!!t.eigen||!!(TD[t.id]||{}).eigen,stakeholder:t.stakeholder||[]};
  if(await put("themen/"+t.id,d)){ TD[t.id]=d; return true } return false }
async function markiere(tid,pid,auto){ const t=themaById(tid); if(!t) return false; if(t.stakeholder.some(s=>s.id===pid)) return true; return saveThema({...t,stakeholder:[...t.stakeholder,{id:pid,notiz:"",auto:!!auto,seit:new Date().toISOString().slice(0,10)}]}) }
async function entferne(tid,pid){ const t=themaById(tid); return saveThema({...t,stakeholder:t.stakeholder.filter(s=>s.id!==pid)}) }
async function vorschlagen(tid,n){ const t=themaById(tid), r=sortRanking(rankingX(t),"kombi").filter(x=>!t.stakeholder.some(s=>s.id===x.p.id)).slice(0,n);
  return saveThema({...t,stakeholder:[...t.stakeholder,...r.map(x=>({id:x.p.id,notiz:"",auto:true,seit:new Date().toISOString().slice(0,10)}))]}) }
const istStake=(t,pid)=>(t.stakeholder||[]).some(s=>s.id===pid);

/* ---------- Import ---------- */
/* Schreibt die mitgelieferten Daten (daten/*.js) in die Datenbank. Bundestag + Reden (window.MDB, window.REDEN), Bundesrat + Hessen (window.WEITERE).
   Vorhandene Notizen, Mitarbeiter und Haltungen einer Person bleiben erhalten. */
async function importAlles(onStep){ const R=window.REDEN||{}, src=[...(window.MDB||[]),...(window.WEITERE||[])]; if(!src.length) return {n:0,bad:0}; let n=0,bad=0; const alt=Object.fromEntries(P.map(p=>[p.id,p]));
  for(let i=0;i<src.length;i+=20){ const teil=src.slice(i,i+20);
    const ok=await Promise.all(teil.map(async q=>{ const a=alt[q.id]||{}, r=R[q.id]||{}; const d={...q,notiz:a.notiz||"",mitarbeiter:a.mitarbeiter&&a.mitarbeiter.length?a.mitarbeiter:q.mitarbeiter,haltung:a.haltung||{},reden:r.themen||a.reden||{},reden_n:r.n||0,reden_liste:r.liste||[],stand:new Date().toISOString().slice(0,10)};
      if(await put("personen/"+q.id,d)){ const k=P.findIndex(x=>x.id===q.id); if(k<0) P.push(d); else P[k]=d; return true } return false }));
    ok.forEach(o=>o?n++:bad++); if(onStep) onStep(Math.min(src.length,i+20),src.length); if(bad&&!canWrite) break }
  return {n,bad} }
