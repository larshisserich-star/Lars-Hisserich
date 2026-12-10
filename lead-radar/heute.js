/* heute.js – Kartenstapel „Als Nächstes“ (Heute, nur Echt-Modus) und ehrliche Quoten mit Fallzahl.
   Klassisches Skript im globalen Bereich. Wird vor views.js geladen. */

/* ---------- Aufgabe B: Quote mit Fallzahl ---------- */
/* Wilson-Intervall 95 %. Liefert {pct, n, pos, lo, hi, wenig}; wenig = n < 5. Nichts wird erfunden. */
function quote(pos,n){ pos=Math.max(0,+pos||0); n=Math.max(0,+n||0); if(pos>n) pos=n;
  if(!n) return {pct:0,n:0,pos:0,lo:0,hi:0,wenig:true};
  const z=1.96, p=pos/n, d=1+z*z/n, c=(p+z*z/(2*n))/d, h=z*Math.sqrt(p*(1-p)/n+z*z/(4*n*n))/d;
  return {pct:Math.round(p*100),n,pos,lo:Math.max(0,Math.round((c-h)*100)),hi:Math.min(100,Math.round((c+h)*100)),wenig:n<5} }
/* Große Zahl: Prozent oder, bei n < 5, das Zeichen ◐ */
function qBig(pos,n){ const q=quote(pos,n); return q.wenig?`<span title="${esc(L("Noch zu wenig Daten","Not enough data yet"))}">◐</span>`:q.pct+" %" }
/* Text daneben: „x von n · wahrscheinlich a bis b %“ oder „◐ Noch zu wenig Daten (x von n)“ */
function qTxt(pos,n){ const q=quote(pos,n);
  if(q.wenig) return "◐ "+L("Noch zu wenig Daten","Not enough data yet")+(q.n?` (${q.pos} ${L("von","of")} ${q.n})`:"");
  return `${q.pos} ${L("von","of")} ${q.n} · ${L("wahrscheinlich","probably")} ${q.lo} ${L("bis","to")} ${q.hi} %` }
const qSub=qTxt;
/* Abschnitt nur, wenn Inhalt da ist */
const heuteSec=h=>h?`<section class="part">${h}</section>`:"";

/* ---------- Aufgabe A: Kartenstapel ---------- */
const HS_KEY=()=>"jlu-heute-spaeter-"+MODE;
function hsLater(){ try{ return JSON.parse(localStorage.getItem(HS_KEY())||"[]") }catch(e){ return [] } }
function hsLaterSave(a){ try{ localStorage.setItem(HS_KEY(),JSON.stringify(a.slice(-200))) }catch(e){} }
function hsQueue(){ const later=new Set(hsLater()), all=OB.drafts.slice(); return [...all.filter(m=>!later.has(m.id)),...all.filter(m=>later.has(m.id))] }
function heuteStapel(){ if(MODE==="sim"||!OB.drafts.length) return "";
  const q=hsQueue(), total=q.length, m=q[0], later=new Set(hsLater()), done=OB.approved.length;
  const pct=Math.round(done/Math.max(1,done+OB.drafts.length)*100);
  const f=F.find(x=>x.id===m.firma_id), name=m.person?String(m.person).trim():"";
  const titel=m.typ==="nachfass"?L("Nachfassen bei ","Follow up with ")+(name||m.firma):m.typ==="wiedervorlage"?L("Wiedervorlage an ","Resubmission to ")+(name||m.firma):m.typ==="weiterleitung"?L("Weiterleitung an ","Forward to ")+(name||m.firma):L("Entwurf an ","Draft to ")+(name||m.firma)+L(" freigeben"," – approve");
  const q2=m.qualitaet&&m.qualitaet.punkte!=null?`${L("Qualität","Quality")} ${esc(m.qualitaet.punkte)} / 10`:"";
  const ein=m.neu?`${L("Neu","New")}: ${esc(m.neu)}`:(m.grund?esc(m.grund):"");
  const txt=String(m.text||"").replace(/\s+/g," ").trim(), kurz=txt.length>320?txt.slice(0,320).replace(/\s+\S*$/,"")+" …":txt;
  const wasLater=later.has(m.id);
  const rest=q.slice(1,9).map(x=>`<li><span>${esc(x.firma||"")}${x.person?" · "+esc(x.person):""}</span><span class="small muted">${esc(x.typ==="erst"?L("Erstmail","First mail"):x.typ==="nachfass"?L("Nachfassen","Follow-up"):x.typ||"")}</span></li>`).join("");
  return `<section class="part"><article class="hs-card" aria-label="${L("Als Nächstes","Up next")}">
    <div class="hs-top"><span class="hs-lbl">${chip("warn","dot",L("Als Nächstes","Up next"))}</span><span class="hs-cnt"><b>${L("1 von","1 of")} ${total}</b> ${L("Entwürfen","drafts")}${wasLater?" · "+chip("","clock",L("später","later")):""}</span></div>
    <div class="bar hs-bar" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100" aria-label="${L("Fortschritt","Progress")}: ${done} ${L("freigegeben","approved")}, ${OB.drafts.length} ${L("offen","open")}"><i style="width:${pct}%"></i></div>
    <h2 class="hs-t">${esc(titel)}</h2>
    <p class="hs-f"><b>${esc(m.firma||"")}</b>${f&&f.ort?" · "+esc(f.ort):""}${q2?" · "+q2:""}</p>
    ${ein?`<p class="small muted hs-e">${ein}</p>`:""}
    ${m.betreff?`<p class="small hs-s"><b>${esc(m.betreff)}</b></p>`:""}
    <p class="hs-p">${esc(kurz)||`<span class="muted">${L("Kein Text.","No text.")}</span>`}</p>
    <div class="hs-act"><button type="button" class="btn pri" id="hs-free" data-act="approve" data-mid="${esc(m.id)}">${I.check}${L("Freigeben","Approve")} <kbd>J</kbd></button><button type="button" class="btn" id="hs-edit" data-hs="edit" data-mid="${esc(m.id)}">${L("Ändern","Edit")} <kbd>E</kbd></button><button type="button" class="btn" id="hs-later" data-hs="later" data-mid="${esc(m.id)}">${I.clock}${L("Später","Later")} <kbd>L</kbd></button></div>
    <p class="small muted hs-n">${L("Freigeben speichert nur die Freigabe. Verschickt wird nie automatisch. „Später“ merkt sich der Browser, nichts wird gespeichert.","Approving only saves the approval. Nothing is ever sent automatically. “Later” is remembered by the browser only.")}</p>
    ${rest?`<details class="hs-more"><summary>${L("Danach","Next")} (${total-1})</summary><ul class="hs-list">${rest}</ul></details>`:""}
  </article></section>` }

/* Ändern (Postausgang im Bearbeiten-Modus öffnen) und Später */
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-hs]"); if(!b) return; const id=b.dataset.mid;
  if(b.dataset.hs==="later"){ const a=hsLater().filter(x=>x!==id); a.push(id); hsLaterSave(a); render(); return }
  if(b.dataset.hs==="edit"){ PA.tab="entwurf"; PA.sel="m:"+id; PA.open=true; PA.edit=true; if(location.hash==="#postausgang") render(); else location.hash="#postausgang" } });

/* Tasten J / E / L: nur ohne Eingabefeld und ohne offenes Fenster, nur auf der Seite Heute */
document.addEventListener("keydown",e=>{ if(e.ctrlKey||e.metaKey||e.altKey||MODE==="sim"||(typeof VIEW!=="undefined"&&VIEW!=="heute")) return;
  const t=e.target, tag=t&&t.tagName||""; if(/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(tag)||(t&&t.isContentEditable)) return;
  const d=document.getElementById("dlg"); if(d&&d.open) return;
  const k=String(e.key).toLowerCase(), id=k==="j"?"hs-free":k==="e"?"hs-edit":k==="l"?"hs-later":""; if(!id) return;
  const b=document.getElementById(id); if(b){ e.preventDefault(); b.click() } });
