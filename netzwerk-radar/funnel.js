/* funnel.js – Funnel als ziehbares Brett (Kanban). Klassisches Skript, wird nach views.js geladen.
   Ziehen: HTML5-Drag-and-Drop. Tastatur: Karte fokussieren, Pfeil links/rechts verschiebt, Entf = „Nicht interessant“.
   Speichern: wie überall über saveF-Weg (put). Echt schreibt status/stufe der Firma, Simulation nur firmen.sim (simSave). */
const FN_COLS=()=>{ const st=f=>f.status||"ziel", k=f=>st(f)==="kontakt";
  return [["ziel",L("Longlist","Longlist"),f=>st(f)==="ziel",["ziel",null]],["shortlist","Shortlist",f=>st(f)==="shortlist",["shortlist",null]],
  ["kontakt",L("Kontakt","Contact"),f=>k(f)&&(!f.stufe||f.stufe==="Angesprochen"||f.stufe==="Geparkt"),["kontakt","Angesprochen"]],
  ["gespraech",L("Gespräch","Conversation"),f=>k(f)&&f.stufe==="Im Gespräch",["kontakt","Im Gespräch"]],
  ["angebot",L("Angebot","Offer"),f=>k(f)&&f.stufe==="Angebot besprochen",["kontakt","Angebot besprochen"]],
  ["zusage",L("Gewonnen","Won"),f=>k(f)&&f.stufe==="Zusage",["kontakt","Zusage"]]] };
const fnKey=f=>{ const c=FN_COLS().find(x=>x[2](f)); return c?c[0]:"" };
const fnName=k=>{ const c=FN_COLS().find(x=>x[0]===k); return c?c[1]:k };
/* Kontaktstand der Firma: der weiteste Stand unter ihren Personen (Wort plus Symbol über kChip) */
function fnKstat(f){ const rank=s=>s==="Absage"?.5:KSTAT.indexOf(s); let best="Noch nicht angeschrieben";
  Object.values(f.kontakte||{}).forEach(k=>{ if(k&&k.status&&rank(k.status)>rank(best)) best=k.status }); return best }
const FN={drag:null,undo:null};
const FN_KEYS=["status","stufe","status_seit","wiedervorlage","status_grund"];
const fnSnap=f=>{ const s={n:(f.updates||[]).length}; FN_KEYS.forEach(k=>{ s[k]=f[k] }); return s };
function fnBack(f,s){ FN_KEYS.forEach(k=>{ if(s[k]===undefined) delete f[k]; else f[k]=s[k] }); if(f.updates&&f.updates.length>s.n) f.updates.length=s.n }
const fnPersist=f=>put("firmen/"+f.id,f._real?simSave(f):f);
function fnToast(text,undo){ const el=$("#toast"); if(!el) return; el.textContent=text;
  if(undo){ el.appendChild(document.createTextNode(" ")); const b=document.createElement("button"); b.type="button"; b.className="lnk"; b.setAttribute("data-fn-undo",""); b.textContent=L("Rückgängig","Undo"); el.appendChild(b) }
  el.hidden=false; clearTimeout(toast.t); toast.t=setTimeout(()=>{ el.hidden=true },undo?9000:3200) }
/* Eine Firma in eine Spalte (oder nach „nein“) verschieben. Gibt true zurück, wenn gespeichert wurde. */
async function fnMove(id,to,grund,focus){ const f=F.find(x=>x.id===id); if(!f) return false;
  if(!canWrite){ fnToast(L("Nur lesen: Verschieben ist nicht erlaubt.","Read only: moving is not allowed.")); return false }
  const nein=to==="nein", from=fnKey(f), col=FN_COLS().find(x=>x[0]===to); if(!nein&&(!col||from===to)) return false;
  const fromN=from?fnName(from):(STATUS().find(s=>s[0]===(f.status||"ziel"))||[0,f.status||""])[1], toN=nein?L("Nicht interessant","Not interested"):col[1], snap=fnSnap(f), st0=f.status||"ziel";
  if(nein){ f.status="nein"; f.status_grund=grund||"" } else { f.status=col[3][0]; if(col[3][1]) f.stufe=col[3][1]; if(f.status!==st0){ delete f.status_grund } }
  if(f.status!==st0){ delete f.wiedervorlage }
  f.status_seit=today();
  (f.updates=f.updates||[]).push({id:uid("u"),datum:today(),wer:ICH||"",kanal:"Notiz",text:"Funnel: "+fromN+" → "+toN+(nein&&grund?": "+grund:"")});
  if(!(await fnPersist(f))){ fnBack(f,snap); if(f._real) simSave(f); render(); fnToast(L("Speichern nicht möglich.","Saving not possible.")); return false }
  if(to==="shortlist"&&!isSim()) await request(f);
  FN.undo={id,snap}; render(); if(focus) fnFocus(id); fnToast(f.name+": "+fromN+" → "+toN,true); return true }
async function fnUndo(){ const u=FN.undo; if(!u) return; FN.undo=null; const f=F.find(x=>x.id===u.id); if(!f) return; fnBack(f,u.snap);
  if(await fnPersist(f)) fnToast(L("Rückgängig gemacht.","Undone.")); render() }
function fnFocus(id){ const el=document.querySelector('.fn-card[data-fn="'+CSS.escape(id)+'"]'); if(el) el.focus() }
function fnNeinHtml(){ const f=F.find(x=>x.id===(DLG&&DLG.id)); if(!f) return "";
  return dhead(`<h2 id="dlg-t">${L("Nicht interessant","Not interested")}</h2>`,esc(f.name)+": "+L("Bitte kurz sagen, warum. Nichts wird gelöscht.","Please say briefly why. Nothing is deleted."))+`
  <div class="dbody"><label class="f"><span>${L("Grund (Pflicht)","Reason (required)")}</span><textarea id="fn-grund" rows="3" maxlength="300"></textarea></label><p class="small muted" id="fn-msg" role="status"></p>
  <div class="row"><button type="button" class="btn pri" data-act="fn-nein" data-id="${esc(f.id)}">${L("Als nicht interessant ablegen","File as not interested")}</button><button type="button" class="btn" data-close>${L("Abbrechen","Cancel")}</button></div></div>` }
/* Kurze Wörter für die Chips in der Karte, damit nichts abgeschnitten wird (Karte ist nur ca. 190 px breit) */
const FN_KURZ=()=>({"Noch nicht angeschrieben":L("Offen","Open"),"Angeschrieben":L("Gesendet","Sent"),"Nachgefasst":L("Nachgefasst","Chased"),"Antwort erhalten":L("Antwort","Reply"),"Gespräch vereinbart":L("Gespräch","Talk"),"Absage":L("Absage","Declined")});
function fnCard(f,k){ const cur=fnKstat(f), ort=[f.ort,lbl(f.region||"")].filter(Boolean).join(" · ");
  return `<div class="fn-card" draggable="${canWrite?"true":"false"}" tabindex="0" role="button" data-fn="${esc(f.id)}" data-firma="${esc(f.id)}" aria-label="${esc(f.name+", "+lbl(cur))}"><b title="${esc(f.name)}">${esc(f.name)}</b><span class="small muted fn-o" title="${esc(ort)}">${esc(ort)||"&nbsp;"}</span><span class="fn-s"><span class="chip">${pkt(f._score||0)} ${L("Pkt.","pts")}</span>${kChip(cur,FN_KURZ()[cur])}</span></div>` }
function vFunnel(){ const base=F.filter(f=>!f._out&&!f._pending&&f.status!=="partner"), sc=f=>f._score||0;
  const cols=FN_COLS().map(([k,t,fn])=>{ const l=base.filter(fn).sort((a,b)=>sc(b)-sc(a)||a.name.localeCompare(b.name,"de"));
    return `<section class="fn-col" data-fn-drop="${k}" aria-label="${esc(t)}"><h2 class="fn-h">${esc(t)} <span class="chip">${l.length}</span></h2>
    <div class="fn-list${l.length>30?" fn-scroll":""}">${l.map(f=>fnCard(f,k)).join("")||`<p class="empty small">${L("Keine Firma.","No company.")}</p>`}</div></section>` }).join("");
  return `<div class="fnw"><div class="fn-bar"><span class="small muted">${L("Karten ziehen oder mit den Pfeiltasten verschieben. Ein Klick öffnet die Firmenseite.","Drag cards or move them with the arrow keys. A click opens the company page.")}</span>${isSim()?"":`<button type="button" class="btn" data-act="neu" style="margin-left:auto">${L("Firma eintragen","Add company")}</button>`}</div>
  ${canWrite?"":`<p class="small muted">${L("Nur lesen: Verschieben ist nicht erlaubt.","Read only: moving is not allowed.")}</p>`}
  <div class="fn-trash" data-fn-drop="nein">${I.x}<span>${L("Nicht interessant: Karte hierher ziehen (Grund nötig, nichts wird gelöscht). Taste Entf auf einer Karte geht auch.","Not interested: drag a card here (reason required, nothing is deleted). The Delete key on a card works too.")}</span></div>
  <div class="fn" role="group" aria-label="Funnel">${cols}</div></div>` }
/* ---------- Ziehen ---------- */
const fnZone=e=>e.target.closest&&e.target.closest("[data-fn-drop]");
const fnClear=()=>{ document.querySelectorAll(".fn-over,.fn-drag").forEach(x=>x.classList.remove("fn-over","fn-drag")); const w=document.querySelector(".fnw"); if(w) w.classList.remove("fn-on") };
async function fnDrop(id,to){ if(!id||!to) return; if(to==="nein"){ if(!canWrite) return fnToast(L("Nur lesen: Verschieben ist nicht erlaubt.","Read only: moving is not allowed.")); return openDlg({t:"fnnein",id}) } return fnMove(id,to) }
document.addEventListener("dragstart",e=>{ const c=e.target.closest&&e.target.closest(".fn-card"); if(!c) return;
  if(!canWrite){ e.preventDefault(); return fnToast(L("Nur lesen: Verschieben ist nicht erlaubt.","Read only: moving is not allowed.")) }
  FN.drag=c.dataset.fn; try{ e.dataTransfer.setData("text/plain",FN.drag); e.dataTransfer.effectAllowed="move" }catch(x){}
  c.classList.add("fn-drag"); const w=c.closest(".fnw"); if(w) w.classList.add("fn-on") });
document.addEventListener("dragover",e=>{ if(!FN.drag) return; const z=fnZone(e), b=e.target.closest&&e.target.closest(".fn");
  if(b){ const r=b.getBoundingClientRect(); if(e.clientX<r.left+60) b.scrollLeft-=24; else if(e.clientX>r.right-60) b.scrollLeft+=24 }
  if(!z) return; e.preventDefault(); try{ e.dataTransfer.dropEffect="move" }catch(x){} document.querySelectorAll(".fn-over").forEach(x=>{ if(x!==z) x.classList.remove("fn-over") }); z.classList.add("fn-over") });
document.addEventListener("dragleave",e=>{ const z=fnZone(e); if(z&&!(e.relatedTarget&&z.contains(e.relatedTarget))) z.classList.remove("fn-over") });
document.addEventListener("drop",e=>{ const z=fnZone(e); if(!FN.drag||!z) return; e.preventDefault(); const id=FN.drag; FN.drag=null; fnClear(); fnDrop(id,z.dataset.fnDrop) });
document.addEventListener("dragend",()=>{ FN.drag=null; fnClear() });
document.addEventListener("click",e=>{ if(e.target.closest&&e.target.closest("[data-fn-undo]")){ fnUndo(); return }
  const b=e.target.closest&&e.target.closest("[data-act=fn-nein]"); if(!b) return; const g=($("#fn-grund")||{value:""}).value.trim(), m=$("#fn-msg");
  if(!g){ if(m) m.textContent=L("Bitte einen Grund eintragen.","Please enter a reason."); return } const id=b.dataset.id; $("#dlg").close(); fnMove(id,"nein",g) });
document.addEventListener("keydown",e=>{ const c=e.target.closest&&e.target.closest(".fn-card"); if(!c||e.target!==c||e.ctrlKey||e.metaKey||e.altKey) return; const id=c.dataset.fn;
  if(e.key==="Enter"){ e.preventDefault(); return firmaOeffnen(id) }
  if(e.key==="Delete"||e.key==="Backspace"){ e.preventDefault(); return fnDrop(id,"nein") }
  if(e.key!=="ArrowLeft"&&e.key!=="ArrowRight") return; e.preventDefault(); const f=F.find(x=>x.id===id), ks=FN_COLS().map(x=>x[0]), i=ks.indexOf(f?fnKey(f):""), j=Math.max(0,Math.min(ks.length-1,i+(e.key==="ArrowLeft"?-1:1)));
  if(f&&i>=0&&j!==i) fnMove(id,ks[j],"",true) });
