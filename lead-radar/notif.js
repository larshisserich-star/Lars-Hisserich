/* notif.js – Benachrichtigungen (Glocke oben rechts): neue Antworten, fällige Folgemails, neue Signale.
   „Gelesen“ merkt sich nur dieser Browser (localStorage), je Modus getrennt. Nichts davon geht in die Datenbank. */
const NOTIF_ERG={absage:["Absage","Declined"],spaeter:["Später","Later"],rueckfrage:["Rückfrage","Question"],interesse:["Interesse","Interested"],termin:["Termin","Appointment"],falsche_person:["Falsche Person","Wrong person"],zusage:["Zusage","Commitment"]};
const NOTIF_ART={folgemail:["Folgemail","Follow-up"],nachfass:["Nachfassen","Follow-up"],wiedervorlage:["Wiedervorlage","Resubmission"],weiterleitung:["Weiterleitung","Forwarding"],antwort:["Antwort","Reply"]};
const nSeenKey=()=>"lr-seen-"+(MODE==="sim"?"sim":"echt");
function nSeen(){ try{ return new Set(JSON.parse(localStorage.getItem(nSeenKey())||"[]")) }catch(e){ return new Set() } }
function nSave(s){ try{ localStorage.setItem(nSeenKey(),JSON.stringify([...s].slice(-600))) }catch(e){} }
function notifItems(){ const out=[], td=today(); if(MODE==="sim") return out; /* Simulation meldet nichts: generierte Antworten sind keine echten Nachrichten */
  N.filter(m=>m.richtung==="ein"&&m.status==="eingang").sort((a,b)=>String(b.erstellt_am||"").localeCompare(String(a.erstellt_am||""))).forEach(m=>{
    const er=NOTIF_ERG[m.ergebnis]; out.push({id:"in|"+m.id,kind:"in",datum:m.erstellt_am||"",fid:m.firma_id,
      titel:L("Neue Antwort","New reply")+": "+(m.person||"")+" · "+(m.firma||""),text:(er?L(er[0],er[1]):"")+(m.generiert?" · "+L("generiert","generated"):"")}) });
  (typeof GP!=="undefined"?GP:[]).filter(g=>String(g.faellig_am||"")<=td).forEach(g=>{ const a=NOTIF_ART[g.art]||NOTIF_ART.folgemail;
    out.push({id:"gp|"+g.firma_id+"|"+g.person_key+"|"+g.art+"|"+g.faellig_am,kind:"gp",datum:g.faellig_am,fid:g.firma_id,link:"postausgang",
      titel:L("Fällig","Due")+": "+L(a[0],a[1])+" · "+(g.person||"")+" · "+(g.firma||""),text:String(g.grund||"").slice(0,140)}) });
  signale().filter(s=>s.art!=="antwort").slice(0,5).forEach(s=>out.push({id:"sg|"+s.art+"|"+(s.firma||"")+"|"+(s.datum||""),kind:"sg",datum:s.datum||"",fid:s.f?s.f.id:"",
      titel:L("Neues Signal","New signal")+(s.firma?": "+s.firma:""),text:String(s.text||"").slice(0,140)}));
  return out }
const N_KIND={in:["Antworten","Replies"],gp:["Folgemails fällig","Follow-ups due"],sg:["Signale","Signals"]};
function notifUpdate(){ const b=$("#bell"); if(!b||!loaded) return; $(".bellw").hidden=MODE==="sim"; if(MODE==="sim"){ $("#notif").hidden=true; window.NF={items:[],neu:[]}; return } const seen=nSeen(), items=notifItems(), neu=items.filter(i=>!seen.has(i.id)); window.NF={items,neu};
  const n=neu.length, bd=$("#bell-n"); bd.textContent=n>9?"9+":String(n); bd.hidden=!n;
  b.setAttribute("aria-label",n?L(`Benachrichtigungen: ${n} neu`,`Notifications: ${n} new`):L("Benachrichtigungen: nichts Neues","Notifications: nothing new"));
  if(!$("#notif").hidden) notifPanel() }
function notifPanel(){ const p=$("#notif"), seen=nSeen(), items=(window.NF||{items:[]}).items;
  const grp=Object.keys(N_KIND).map(k=>{ const li=items.filter(i=>i.kind===k).slice(0,6); if(!li.length) return "";
    return `<div class="nf-g"><div class="nf-h">${esc(L(N_KIND[k][0],N_KIND[k][1]))}</div>${li.map(i=>{ const neu=!seen.has(i.id);
      return `<button type="button" class="nf-i${neu?" nf-new":""}" data-nf="${esc(i.id)}"${i.link?` data-nflink="${i.link}"`:""}${i.fid&&!i.link?` data-firma="${esc(i.fid)}"`:""}>${neu?`<span class="nf-dot" aria-hidden="true">●</span><span class="sr">${L("neu","new")}: </span>`:""}<b>${esc(i.titel)}</b><span class="small muted">${i.datum?esc(fmtD(i.datum))+" · ":""}${esc(i.text)}</span></button>` }).join("")}</div>` }).join("");
  p.innerHTML=`<div class="nf-top"><b>${L("Benachrichtigungen","Notifications")}</b><button type="button" class="btn sm" data-nfall>${L("Alle gelesen","Mark all read")}</button></div>${grp||`<p class="empty" style="padding:18px">${L("Nichts Neues.","Nothing new.")}</p>`}` }
function notifToggle(open){ const p=$("#notif"), b=$("#bell"); if(!p) return; const o=open===undefined?p.hidden:open; if(o) notifPanel(); p.hidden=!o; b.setAttribute("aria-expanded",String(o)) }
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("#bell"); if(b){ notifToggle(); return }
  const all=e.target.closest&&e.target.closest("[data-nfall]"); if(all){ const s=nSeen(); (window.NF?window.NF.items:[]).forEach(i=>s.add(i.id)); nSave(s); notifUpdate(); notifPanel(); return }
  const it=e.target.closest&&e.target.closest("[data-nf]"); if(it){ const s=nSeen(); s.add(it.dataset.nf); nSave(s); notifToggle(false); if(it.dataset.nflink) location.hash="#"+it.dataset.nflink; notifUpdate(); return }
  if(!(e.target.closest&&e.target.closest("#notif"))) notifToggle(false) });
document.addEventListener("keydown",e=>{ if(e.key==="Escape"&&$("#notif")&&!$("#notif").hidden){ notifToggle(false); $("#bell").focus() } });
