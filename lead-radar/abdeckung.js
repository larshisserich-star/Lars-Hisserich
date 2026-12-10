/* abdeckung.js – drei reine Anzeige-Bausteine (schreiben nichts in die Datenbank):
   abdeckungHtml()          Kacheln „Abdeckung nach Landkreis“ (Dashboard)
   regelnWirkungHtml()      Karten „Gelernte Regeln und ihre Wirkung“ (Dashboard)
   entwurfPruefungHtml(m,f) Entwurf mit Quellen, Änderungen und Prüf-Chips (Postausgang-Lesebereich)
   Stellschrauben: config.js → ABDECKUNG, LERNEN. */

/* ---------- 1. Abdeckung nach Landkreis ---------- */
function abKreisCore(k){ return String(k).replace(/\(.*?\)/g,"").replace(/^Landkreis\s+/i,"").trim() }
function abKreisOf(f,kreise,orte){ const all=[].concat(...Object.values(kreise));
  if(f.kreis){ const k=all.find(x=>fold(x)===fold(f.kreis)||fold(abKreisCore(x))===fold(f.kreis)); if(k) return k }
  const o=fold(String(f.ort||"").replace(/^\d{4,5}\s*/,"").split(/[,\/(–]| - /)[0].trim()); if(!o) return "";
  if(orte[o]) return orte[o];
  const k=all.find(x=>fold(abKreisCore(x))===o); return k||"" }
function abLaufTreffer(k,fokus){ const t=fold(fokus), c=fold(abKreisCore(k)); if(!t||!c) return false;
  if(/^landkreis/i.test(k)) return t.includes("landkreis "+c);
  if(/\(stadt\)/i.test(k)) return t.includes(c)&&!t.includes("landkreis "+c);
  return t.includes(c) }
function abdeckungHtml(){ const C=ABDECKUNG, orte={}; Object.entries(C.orte).forEach(([o,k])=>{ orte[fold(o)]=k });
  const cnt={}; let ohne=0; (FR||[]).forEach(f=>{ const k=abKreisOf(f,C.kreise,orte); if(k) cnt[k]=(cnt[k]||0)+1; else ohne++ });
  const fokus=(LR||[]).map(l=>Array.isArray(l.region_fokus)?l.region_fokus.join(" "):String(l.region_fokus||""));
  const ST={voll:["●",L("vollständig","complete"),"acc"],teil:["◐",L("teilweise","partial"),""],nie:["○",L("nie gesucht","never searched"),"off"]};
  const stat=k=>{ const n=cnt[k]||0, laeufe=fokus.filter(t=>abLaufTreffer(k,t)).length; return {n,laeufe,s:n>=C.voll?"voll":(n>=C.teil||laeufe>0)?"teil":"nie"} };
  const tile=k=>{ const x=stat(k), s=ST[x.s], fl=L(x.n===1?"1 Firma":x.n+" Firmen",x.n===1?"1 company":x.n+" companies"), tip=`${k}: ${s[1]}, ${fl}${x.laeufe?", "+L(x.laeufe+" Suchlauf"+(x.laeufe===1?"":"läufe")+" mit diesem Kreis",x.laeufe+" search run"+(x.laeufe===1?"":"s")+" with this district"):""}`;
    return `<li class="ab-tile ab-${x.s}" title="${esc(tip)}" aria-label="${esc(tip)}"><b class="ab-n">${esc(k)}</b><span class="ab-s">${s[0]} ${esc(s[1])}</span><span class="ab-c small">${esc(fl)}</span></li>` };
  const reg=Object.entries(C.kreise).map(([r,ks])=>`<div class="ab-reg"><h4 class="ab-rh">${esc(lbl(r))}</h4><ul class="ab-grid">${ks.map(tile).join("")}</ul></div>`).join("");
  const leg=["voll","teil","nie"].map(k=>`<span class="ab-lg">${ST[k][0]} ${esc(ST[k][1])}${k==="voll"?" ("+L("ab ","from ")+C.voll+" "+L("Firmen","companies")+")":k==="teil"?" ("+L("ab ","from ")+C.teil+" "+L("Firma oder ein Suchlauf","company or a search run")+")":""}</span>`).join("");
  return `<div class="ab-block" aria-label="${L("Abdeckung nach Landkreis","Coverage by district")}"><h3 class="ws-h">${L("Abdeckung nach Landkreis","Coverage by district")}</h3><p class="small muted ws-sub">${L("Wo die Automatik schon Firmen gefunden hat und wo noch nicht.","Where the automation has found companies and where it has not yet.")}</p>${reg}<p class="ab-leg small">${leg}</p><p class="small muted">${L("Der Stand kommt aus den Suchläufen.","The status comes from the search runs.")}${ohne?" "+L(ohne+" Firmen ohne bekannten Kreis (Ort fehlt in config.js → ABDECKUNG.orte) sind nicht mitgezählt.",ohne+" companies with unknown district (town missing in config.js → ABDECKUNG.orte) are not counted."):""}</p></div>` }

/* ---------- 2. Gelernte Regeln und ihre Wirkung ---------- */
function regelnWirkungHtml(extra){ const sim=MODE==="sim", LS=lsM(), st=lernStats(), minN=LERNEN.min_n||5, M=MERK(), pcn=(p,n)=>n?Math.round(p/n*100):0;
  const hw=fold(tx(LS,"hinweise_entwurf")||LS.hinweise_entwurf||"");
  const inUse=t=>{ const s=fold(t); if(!hw||!s) return false; if(hw.includes(s.slice(0,40))) return true; const w=[...new Set(s.split(/[^a-z0-9]+/).filter(x=>x.length>4))]; return w.length>0&&w.filter(x=>hw.includes(x)).length/w.length>=.6 };
  const sc=(cls,txt)=>`<span class="chip ${cls}">${txt}</span>`;
  const bar=(q,mx,cls,aria)=>`<span class="dl-bar ${cls||""}" role="img" aria-label="${esc(aria)}"><i style="width:${Math.min(100,Math.round(q/Math.max(mx,.0001)*100))}%"></i></span>`;
  const row=(lab,q,n,mx,cls)=>`<div class="dl-cr"><span class="small">${esc(lab)}</span>${bar(q,mx,cls,Math.round(q*100)+" %, n = "+n)}<b class="small">${Math.round(q*100)} %</b><span class="small muted">n = ${n}</span></div>`;
  const cut14=plus(-14), XN=LERNEN.exp_min_n||30, XD=LERNEN.exp_abstand||8;
  const card=o=>{ const few=o.n!=null&&o.n<minN, use=o.use;
    return `<li class="dr-card ab-card${o.klein?" ab-klein":""}"><p class="dr-t">${esc(o.titel)}</p>${o.bars?`<div class="dl-cmp">${o.bars}</div>`:o.text?`<p class="dr-m">${esc(o.text)}</p>`:""}${o.sub?`<p class="small muted dr-m">${esc(o.sub)}</p>`:""}<p class="ab-meta">${o.neu?sc("warn","★ "+L("neu","new")):""}${o.entsch?sc("acc","✓ "+L("entschieden","decided")):""}${o.lauf?sc("","◷ "+L("läuft gerade","running now")):""}${sc(o.echt?"acc":"off",o.echt?L("Echt","Real"):L("Simulation","Simulation"))}${few?sc("warn","◐ "+L("Noch zu wenig Daten","Too little data so far")):""}${sc(use?"acc":"off",use?"● "+L("Läuft in neuen Entwürfen","Used in new drafts"):"○ "+L("Noch nicht im Einsatz","Not in use yet"))}</p></li>` };
  const cards=[], laeuft=[];
  if(sim){
    const regs=LS.regeln||[], ruleTx=regs.map(r=>fold(tx(r,"text")+" "+(tx(r,"belege")||"")));
    const passt=(e,w)=>{ const fw=fold(String(w||"")).slice(0,30), qw=[...new Set(fold(tx(e,"frage")).split(/[^a-z0-9]+/).filter(x=>x.length>4))]; return ruleTx.some(t=>(fw.length>=10&&t.includes(fw))||(qw.length>0&&qw.filter(x=>t.includes(x)).length/qw.length>=.6)) };
    regs.slice(0,8).forEach(r=>{ const be=tx(r,"belege")||"", m=/(\d+)\s*(?:von|of)\s*(\d+)\D+(\d+)\s*(?:von|of)\s*(\d+)/.exec(be), t=tx(r,"text"), echt=/\becht\b|\breal\b/i.test(String(r.herkunft||"")), neu=String(r.seit||"")>=cut14;
      if(m){ const a=+m[1],na=+m[2],b=+m[3],nb=+m[4], qa=na?a/na:0, qb=nb?b/nb:0, mx=Math.max(qa,qb,.01);
        cards.push({titel:t,bars:row(L("Mit","With"),qa,na,mx)+row(L("Sonst","Others"),qb,nb,mx,"alt"),n:Math.min(na,nb),use:inUse(t),echt,neu}) }
      else cards.push({titel:t,text:be?L("Beleg: ","Evidence: ")+be:"",n:null,use:inUse(t),echt,neu}) });
    (LS.experimente||[]).slice(0,6).forEach(e=>{ const nA=e.n_A||0, nB=e.n_B||0, qa=pcn(e.pos_A,nA)/100, qb=pcn(e.pos_B,nB)/100, mx=Math.max(qa,qb,.01), dn=e.status==="entschieden", wA=qa>=qb, w=wA?e.A:e.B, bars=row("A",qa,nA,mx)+row("B",qb,nB,mx,"alt");
      if(dn){ if(!passt(e,w)){ const wq=Math.round(Math.max(qa,qb)*100), lq=Math.round(Math.min(qa,qb)*100);
          cards.push({titel:tx(e,"frage"),bars,sub:L(`Variante ${wA?"A":"B"} gewinnt, ${wq} % gegen ${lq} %.`,`Variant ${wA?"A":"B"} wins, ${wq} % against ${lq} %.`),n:Math.min(nA,nB),use:inUse(String(w||"")+" "+tx(e,"ergebnis")),echt:false,entsch:true}) } }
      else laeuft.push({titel:tx(e,"frage"),bars,sub:L(`Entschieden wird ab ${XD} Prozentpunkten Abstand und ${XN} Kontakten je Variante.`,`Decided at a ${XD} percentage point gap and ${XN} contacts per variant.`),n:Math.min(nA,nB),use:false,echt:false,lauf:true,klein:true}) }) }
  else { st.list.filter(e=>e.n>0&&e.w>0).sort((a,b)=>Math.abs(b.abw)-Math.abs(a.abw)).slice(0,4).forEach(e=>{ const mx=Math.max(e.roh,st.base,.01);
      cards.push({titel:`${M[e.merkmal]}: ${wertLbl(e.merkmal,e.wert)} ${e.abw>=0?L("läuft besser als der Durchschnitt","does better than average"):L("läuft schlechter als der Durchschnitt","does worse than average")}`,bars:row(L("Dieses Merkmal","This feature"),e.roh,e.n,mx)+row(L("Durchschnitt","Average"),st.base,st.n,mx,"alt"),n:e.n,use:false,echt:true}) }) }
  const leerTxt=sim?`<p class="empty">${L("Noch keine Regeln gelernt.","No rules learned yet.")}</p>`:`<div class="dc-leer"><p><b>${L("Noch nichts gelernt: Es gibt noch keine echten Antworten.","Nothing learned yet: there are no real replies yet.")}</b></p><p>${L("Sobald echte Mails verschickt sind und Antworten kommen, erscheint hier, was die Automatik daraus lernt. (Die Simulation zeigt, wie das aussieht: oben auf „Simulation“ umschalten.)","Once real mails are sent and replies arrive, what the automation learns appears here. (The simulation shows what this looks like: switch to “Simulation” at the top.)")}</p><button type="button" class="btn sm" data-mode="sim">${L("Zur Simulation wechseln","Switch to simulation")}</button></div>`;
  const body=(cards.length?`<ul class="dr-list ab-list">${cards.map(card).join("")}</ul>`:(laeuft.length?"":leerTxt))+(laeuft.length?`<h3 class="dl-h4">${L("Läuft gerade","Running now")}</h3><ul class="dr-list ab-list">${laeuft.map(card).join("")}</ul>`:"")+(extra||"");
  return `<section class="part dc-block ab-block" aria-label="${L("Was die Automatik gelernt hat","What the automation has learned")}"><h2 class="dc-h">${L("Was die Automatik gelernt hat","What the automation has learned")}</h2><p class="dc-sub">${sim?L("Jede Karte zeigt, was die Automatik gelernt hat, mit wie vielen Fällen und ob es schon in neuen Entwürfen steckt.","Each card shows what the automation has learned, from how many cases, and whether it is already in new drafts."):L("Nur echte Antworten, keine Simulation.","Real replies only, no simulation.")}</p>${body}<p class="small muted">${L(`Eine echte Antwort zählt ${LERNEN.gewicht_echt}-fach, eine simulierte einfach.`,`A real reply counts ${LERNEN.gewicht_echt} times, a simulated one once.`)}${sim?" "+L("Zahlen der Simulation beruhen auf Annahmen, nichts davon ist echt.","Simulation figures rest on assumptions, none of it is real."):""}</p></section>` }

/* ---------- 3. Entwurf mit Quellen und Änderungen ---------- */
function abSaetze(text){ const out=[]; String(text||"").split(/\n\s*\n/).forEach((p,pi)=>{ p=p.trim(); if(!p) return;
    if(pi===0&&/^(sehr geehrte|guten tag|hallo|liebe|dear|hello|hi )/i.test(p)){ out.push({t:p,gruss:true}); return }
    (p.match(/[^.!?]+[.!?]+(\s|$)|[^.!?]+$/g)||[p]).forEach(s=>{ s=s.trim(); if(s) out.push({t:s}) }); out.push({br:true}) });
  return out }
const abTok=s=>[...new Set(fold(s).split(/[^a-z0-9]+/).filter(x=>x.length>=5||/^\d{3,}$/.test(x)))];
function abQuellen(f){ const q=[], D0=(typeof D!=="undefined"&&D[f.id])||{};
  (f.quellen||[]).forEach(x=>{ if(x&&x.claim) q.push({tok:abTok(x.claim),url:x.url,datum:f.stand||""}) });
  (f.stellen||[]).forEach(s=>{ if(s&&s.titel) q.push({tok:abTok(s.titel),url:s.quelle,datum:s.datum||"",full:fold(s.titel)}) });
  const ah=D0.aufhaenger, flat=v=>Array.isArray(v)?[].concat(...v.map(flat)):v&&typeof v==="object"?[v.text||v.titel||v.claim||"",v.url||v.quelle||""].filter(Boolean).length?[{t:v.text||v.titel||v.claim||"",u:v.url||v.quelle||""}]:[]:v?[{t:String(v),u:""}]:[];
  flat(ah).forEach(a=>{ if(a.t) q.push({tok:abTok(a.t),url:a.u,datum:D0.stand||""}) });
  return q }
function abKurz(u,d){ let h=""; try{ h=new URL(u).hostname.replace(/^www\./,"") }catch(e){} return (h||L("Quelle","source"))+(d?", "+fmtD(d):"") }
function entwurfPruefungHtml(m,f){ if(!m||m.richtung==="ein"||!["entwurf","freigegeben"].includes(m.status)||m.virtuell||(typeof PA!=="undefined"&&PA.edit)) return "";
  f=f||(typeof F!=="undefined"?F.find(x=>x.id===m.firma_id):null)||{}; const v=cur(m), full=String(v.text||""), i=full.indexOf("Team 3"), body=(i>0?full.slice(0,i):full).trim(); if(!body) return "";
  const p=(f.ansprechpartner||[]).find(a=>a.name===m.person)||null, en=m.sprache==="en"||(!m.sprache&&en_()), kk=m.kanal==="mail"?"mail":"req";
  let base=null; if(p&&(m.quelle==="hand"||m.quelle==="vorlage")){ try{ const b=vorlage(f,p).text; const j=b.indexOf("Team 3"); base=new Set(abSaetze(j>0?b.slice(0,j):b).filter(s=>s.t).map(s=>fold(s.t).replace(/\s+/g," "))) }catch(e){ base=null } }
  const qs=abQuellen(f), sa=abSaetze(body); let belegt=0, geaendert=0;
  const html=sa.map(s=>{ if(s.br) return "<br><br>"; if(s.gruss) return esc(s.t)+" ";
    const nt=fold(s.t).replace(/\s+/g," "), tk=abTok(s.t); let hit=null, best=0;
    qs.forEach(q=>{ const n=q.tok.filter(x=>tk.includes(x)).length, ok=n>=2||(q.full&&nt.includes(q.full))||(q.tok.length===1&&n===1); if(ok&&n>=best){ best=n; hit=q } });
    const chg=m.quelle==="hand"&&!base?false:base?!base.has(nt):false; if(chg) geaendert++;
    let h=esc(s.t); if(hit){ belegt++; h=`<mark class="ab-mark">${h}</mark>`+(/^https?:\/\//i.test(hit.url||"")?` <a class="ab-src small" href="${esc(hit.url)}" target="_blank" rel="noopener noreferrer">${L("Quelle","Source")}: ${esc(abKurz(hit.url,hit.datum))}</a>`:` <span class="ab-src small muted">${L("Quelle","Source")}: ${esc(hit.datum?fmtD(hit.datum):L("ohne Link","no link"))}</span>`) }
    if(chg) h=`<span class="ab-chg">${h}<span class="ab-chgl small"> ${L("geändert","changed")}</span></span>`;
    return h+" " }).join("");
  const wz=wortzahl(body), Lg=ABDECKUNG.laenge, req=m.kanal==="req", lenOk=req?body.length<=Lg.req_zeichen:wz<Lg.lang, lenTxt=req?`${body.length} ${L("Zeichen","characters")} (${L("Grenze","limit")} ${Lg.req_zeichen})`:`${wz} ${L("Wörter in Grenze","words within limit")} (${wz<Lg.kurz?L("kurz","short")+" <"+Lg.kurz:L("ausführlich","detailed")+" <"+Lg.lang})`;
  const anr=p?anredeFor(p,kk,en):"", anOk=p?fold(body).startsWith(fold(anr).replace(/[,\s]+$/,"")):null;
  const ch=(ok,t)=>`<span class="chip ${ok?"acc":"warn"}">${ok?"✓":"◐"} ${esc(t)}</span>`, qp=m.qualitaet&&m.qualitaet.punkte!=null?m.qualitaet.punkte:null;
  const chips=[anOk==null?`<span class="chip off">◐ ${L("Anrede nicht prüfbar","Salutation not checkable")}</span>`:ch(anOk,anOk?L("Anrede passt","Salutation fits"):L("Anrede weicht ab","Salutation differs")),
    ch(lenOk,lenOk?lenTxt:(req?lenTxt:`${wz} ${L("Wörter, über der Grenze","words, above the limit")} (<${Lg.lang})`)),
    ch(belegt>0,belegt>0?L(`Quelle belegt (${belegt} ${belegt===1?"Satz":"Sätze"})`,`Source given (${belegt} sentence${belegt===1?"":"s"})`):L("Quelle fehlt","Source missing")),
    qp!=null?`<span class="chip ${qp>=6?"acc":"warn"}">${qp>=6?"✓":"◐"} ${L("Qualität","Quality")} ${esc(qp)} ${L("von","of")} 10</span>`:"",
    m.quelle==="hand"||geaendert?`<span class="chip warn">${L("Von Hand geändert","Edited by hand")}${geaendert?": "+geaendert+" "+(geaendert===1?L("Satz","sentence"):L("Sätze","sentences")):""}</span>`:""].filter(Boolean).join("");
  return `<section class="ab-pruef" aria-label="${L("Prüfung des Entwurfs","Draft check")}"><h4 class="ab-ph small">${L("Entwurf mit Quellen und Änderungen","Draft with sources and changes")}</h4><div class="ab-text">${html}</div><div class="ab-chips">${chips}</div><p class="small muted">${L("Reine Anzeige: Markiert sind Sätze mit Belegen aus Quellen, Stellen und Recherche. Es wird nichts gespeichert.","Display only: marked sentences have support from sources, job ads and research. Nothing is saved.")}</p></section>` }
