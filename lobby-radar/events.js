/* events.js – Klicks, Filter, Laden, Start. */
function route(){ const h=(location.hash||"#stakeholder").slice(1); VIEW=TITEL[h]?h:"stakeholder"; render() }
let _deb; const deb=fn=>{ clearTimeout(_deb); _deb=setTimeout(fn,180) };
const slugify=s=>fold(s).replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"thema";
const liste=s=>String(s||"").split(/[,;]/).map(x=>x.trim()).filter(Boolean);
document.addEventListener("click",async e=>{ const t=e.target;
  const th=t.closest("[data-thema]"); if(th){ UI.thema=th.dataset.thema; UI.frei=""; return }   /* Link wechselt danach selbst zur Seite Themen */
  const w=t.closest("[data-wahl]"); if(w){ UI.thema=w.dataset.wahl; UI.frei=""; render(); return }
  const eb=t.closest("[data-ebene]"); if(eb){ UI.ebene=eb.dataset.ebene; UI.land=""; UI.fraktion=""; UI.seite=0; render(); return }
  const st=t.closest("[data-star]"); if(st){ e.stopPropagation(); const tid=st.dataset.st, pid=st.dataset.star, th2=themaById(tid); if(!th2) return; const ok=istStake(th2,pid)?await entferne(tid,pid):await markiere(tid,pid,false); if(ok) toast(istStake(themaById(tid),pid)?"Als Stakeholder markiert":"Markierung entfernt"); render(); return }
  const tb=t.closest("[data-tab]"); if(tb){ UI.tab=tb.dataset.tab; render(); return }
  const cp=t.closest("[data-copy]"); if(cp){ try{ await navigator.clipboard.writeText(cp.dataset.copy); toast("Adresse kopiert") }catch(_){ toast("Kopieren nicht möglich, bitte von Hand markieren") } return }
  const row=t.closest("[data-p]"); if(row){ UI.tab="uebersicht"; openDlg({id:row.dataset.p}); return }
  if(t.closest("[data-close]")){ $("#dlg").close(); DLG=null; return }
  const sp=t.closest("[data-seite]"); if(sp){ UI.seite=+sp.dataset.seite; render(); return }
  if(t.closest("[data-thema-neu]")){ openDlg({t:"thema",id:""}); return }
  const te=t.closest("[data-thema-edit]"); if(te){ openDlg({t:"thema",id:te.dataset.themaEdit}); return }
  const ts=t.closest("[data-thema-save]"); if(ts){ const name=$("#t-name").value.trim(); if(!name) return toast("Bitte einen Namen eintragen"); const id=ts.dataset.themaSave||("eigen-"+slugify(name)), alt=themaById(id)||{stakeholder:[],eigen:true};
    if(!ts.dataset.themaSave&&themaById(id)) return toast("Ein Thema mit diesem Namen gibt es schon");
    const ok=await saveThema({...alt,id,name,stichworte:liste($("#t-st").value),ausschuss:liste($("#t-au").value),position:$("#t-po").value.trim(),hinweis:$("#t-hi").value.trim(),eigen:alt.eigen!==undefined?alt.eigen:true});
    if(ok){ UI.thema=id; UI.frei=""; $("#dlg").close(); DLG=null; toast("Thema gespeichert"); render() } return }
  const td=t.closest("[data-thema-del]"); if(td){ const id=td.dataset.themaDel; if(!(await del("themen/"+id))) return; delete TD[id]; if(UI.thema===id) UI.thema="gluecksspiel"; $("#dlg").close(); DLG=null; toast("Thema gelöscht"); render(); return }
  if(t.closest('[data-act="vorschlag"]')){ const n=S_DEF.vorschlag_n||10; if(await vorschlagen(UI.thema,n)) toast("Top "+n+" vorgeschlagen, bitte prüfen"); render(); return }
  if(t.closest('[data-act="import"]')){ const pr=$("#prog"), pt=$("#prog-t"); pr.hidden=false;
    const r=await importAlles((a,b)=>{ pr.firstElementChild.style.width=Math.round(100*a/b)+"%"; pt.textContent=a+" von "+b+" eingelesen" });
    toast(r.n+" Personen eingelesen"+(r.bad?", "+r.bad+" Fehler":"")); render(); return }
  const p=DLG&&DLG.id&&P.find(x=>x.id===DLG.id);
  if(p&&t.closest("[data-ma-add]")){ const n=$("#ma-n").value.trim(); if(!n) return toast("Bitte einen Namen eintragen");
    const q=$("#ma-q").value.trim(); if(q&&!safeUrl(q)) return toast("Die Quelle muss ein Link mit https:// sein");
    p.mitarbeiter=[...(p.mitarbeiter||[]),{name:n,funktion:$("#ma-f").value.trim(),quelle:q}]; if(await put("personen/"+p.id,p)) toast("Eingetragen"); render(); return }
  if(p&&t.closest("[data-ma-del]")){ p.mitarbeiter.splice(+t.closest("[data-ma-del]").dataset.maDel,1); await put("personen/"+p.id,p); render(); return }
  if(p&&t.closest("[data-notiz-save]")){ p.notiz=$("#p-notiz").value; if(await put("personen/"+p.id,p)) toast("Gespeichert") } });
document.addEventListener("keydown",e=>{ if((e.key==="Enter"||e.key===" ")&&e.target.matches?.("[data-p]")){ e.preventDefault(); UI.tab="uebersicht"; openDlg({id:e.target.dataset.p}) } });
document.addEventListener("change",async e=>{ const id=e.target.id;
  if(id==="f-thema"){ UI.thema=e.target.value; UI.frei="" } else if(id==="f-fr"){ UI.fraktion=e.target.value; UI.seite=0 } else if(id==="f-land"){ UI.land=e.target.value; UI.seite=0 } else if(id==="f-eb"){ UI.ebene=e.target.value; UI.seite=0 } else if(id==="f-sort"){ UI.sort=e.target.value }
  else if(id==="p-hal"){ const p=DLG&&P.find(x=>x.id===DLG.id), t=aktThema(); if(!p||!t.id) return; p.haltung={...(p.haltung||{})}; if(e.target.value==="") delete p.haltung[t.id]; else p.haltung[t.id]=+e.target.value; if(await put("personen/"+p.id,p)) toast("Haltung gespeichert") }
  else return; render() });
document.addEventListener("input",e=>{ const id=e.target.id;
  if(id==="f-frei"){ UI.frei=e.target.value; deb(render) } else if(id==="f-q"){ UI.q=e.target.value; UI.seite=0; deb(render) } });
$("#dlg").addEventListener("close",()=>{ DLG=null });
async function del(path){ if(!db||!canWrite){ roShow(true); return false } try{ await db.doc(path).delete(); return true }catch(e){ return false } }

async function load(){ const [r,tr]=await Promise.all([db.collection("personen").get(),db.collection("themen").get().catch(()=>({docs:[]}))]);
  P=r.docs.map(d=>({...d.data(),id:d.id})).filter(p=>p.name); TD={}; tr.docs.forEach(d=>{ TD[d.id]={...d.data(),id:d.id} }); loaded=true }
async function start(){ addEventListener("hashchange",route); route();
  const fail=m=>{ render.msg=m; render() }, timer=setTimeout(()=>{ if(!loaded) fail("Die Daten lassen auf sich warten. Bitte die Seite angemeldet in claude.ai öffnen.") },10000);
  try{ db=await window.claude?.use?.("db") }catch(e){ db=null }
  if(!db){ clearTimeout(timer); return fail("Die Daten sind in dieser Ansicht nicht verfügbar. Bitte die Seite angemeldet in claude.ai öffnen.") }
  try{ const u=await window.claude.use("user"); if(u&&await u.can("data.write")===false){ canWrite=false; roShow() } }catch(e){}
  try{ await load(); clearTimeout(timer); render() }catch(e){ clearTimeout(timer); fail("Die Daten konnten nicht geladen werden. Bitte die Seite neu laden.") } }
start();
