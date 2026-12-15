/* events.js – Klicks, Eingaben, Laden, Start. */
function route(){ const h=(location.hash||"#start").slice(1); VIEW=TITEL[h]?h:"start"; render() }
let _deb; const deb=fn=>{ clearTimeout(_deb); _deb=setTimeout(fn,180) };
document.addEventListener("click",async e=>{ const t=e.target;
  const th=t.closest("[data-thema]"); if(th){ UI.thema=th.dataset.thema; UI.frei=""; return }   /* Link wechselt danach selbst zur Seite Themen */
  const row=t.closest("[data-p]"); if(row){ openDlg({id:row.dataset.p}); return }
  if(t.closest("[data-close]")){ $("#dlg").close(); DLG=null; return }
  const sp=t.closest("[data-seite]"); if(sp){ UI.seite=+sp.dataset.seite; render(); return }
  if(t.closest('[data-act="import"]')){ const pr=$("#prog"), pt=$("#prog-t"); pr.hidden=false;
    const r=await importBundestag((a,b)=>{ pr.firstElementChild.style.width=Math.round(100*a/b)+"%"; pt.textContent=a+" von "+b+" eingelesen" });
    toast(r.n+" Personen eingelesen"+(r.bad?", "+r.bad+" Fehler":"")); render(); return }
  const p=DLG&&P.find(x=>x.id===DLG.id);
  if(p&&t.closest("[data-ma-add]")){ const n=$("#ma-n").value.trim(); if(!n) return toast("Bitte einen Namen eintragen");
    const q=$("#ma-q").value.trim(); if(q&&!safeUrl(q)) return toast("Die Quelle muss ein Link mit https:// sein");
    p.mitarbeiter=[...(p.mitarbeiter||[]),{name:n,funktion:$("#ma-f").value.trim(),quelle:q}]; if(await put("personen/"+p.id,p)) toast("Eingetragen"); render(); return }
  if(p&&t.closest("[data-ma-del]")){ p.mitarbeiter.splice(+t.closest("[data-ma-del]").dataset.maDel,1); await put("personen/"+p.id,p); render(); return }
  if(p&&t.closest("[data-notiz-save]")){ p.notiz=$("#p-notiz").value; if(await put("personen/"+p.id,p)) toast("Gespeichert") } });
document.addEventListener("keydown",e=>{ if((e.key==="Enter"||e.key===" ")&&e.target.matches?.("[data-p]")){ e.preventDefault(); openDlg({id:e.target.dataset.p}) } });
document.addEventListener("change",e=>{ const id=e.target.id;
  if(id==="f-thema"){ UI.thema=e.target.value; UI.frei="" } else if(id==="f-fr"){ UI.fraktion=e.target.value; UI.seite=0 } else if(id==="f-land"){ UI.land=e.target.value; UI.seite=0 } else return; render() });
document.addEventListener("input",e=>{ const id=e.target.id;
  if(id==="f-frei"){ UI.frei=e.target.value; deb(render) } else if(id==="f-q"){ UI.q=e.target.value; UI.seite=0; deb(render) } });
$("#dlg").addEventListener("close",()=>{ DLG=null });

async function load(){ const r=await db.collection("personen").get(); P=r.docs.map(d=>({...d.data(),id:d.id})).filter(p=>p.name); loaded=true }
async function start(){ addEventListener("hashchange",route); route();
  const fail=m=>{ render.msg=m; render() }, timer=setTimeout(()=>{ if(!loaded) fail("Die Daten lassen auf sich warten. Bitte die Seite angemeldet in claude.ai öffnen.") },10000);
  try{ db=await window.claude?.use?.("db") }catch(e){ db=null }
  if(!db){ clearTimeout(timer); return fail("Die Daten sind in dieser Ansicht nicht verfügbar. Bitte die Seite angemeldet in claude.ai öffnen.") }
  try{ const u=await window.claude.use("user"); if(u&&await u.can("data.write")===false){ canWrite=false; roShow() } }catch(e){}
  try{ await load(); clearTimeout(timer); render() }catch(e){ clearTimeout(timer); fail("Die Daten konnten nicht geladen werden. Bitte die Seite neu laden.") } }
start();
