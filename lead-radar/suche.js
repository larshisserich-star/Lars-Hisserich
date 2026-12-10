/* suche.js – Suche und Befehle mit Strg+K / Cmd+K. Liest nur, schreibt nichts. */
const SU={open:false,q:"",sel:0,items:[],back:null};
const suFold=s=>fold(String(s||"").replace(/ß/g,"ss")).replace(/ae/g,"a").replace(/oe/g,"o").replace(/ue/g,"u");
function suGo(h){ if(location.hash==="#"+h) route(); else location.hash=h }
function suPages(){ const T=TITEL(); return ["heute","dashboard","wochenrunde","zielfirmen","shortlist","funnel","postausgang","einstellungen","baukasten"].concat(["abdeckung","forschung"].filter(k=>T[k])).filter(k=>T[k]).map(k=>({k,t:T[k][0],s:T[k][1]})) }
function suMatch(q,hay){ const h=suFold(hay), toks=q.split(/\s+/).filter(Boolean); if(!toks.length) return 1; let sc=0;
  for(const t of toks){ const i=h.indexOf(t); if(i>=0){ sc+=i===0||h[i-1]===" "?3:2; continue }
    if(t.length>=3){ let j=0; for(const c of h){ if(c===t[j]) j++; if(j===t.length) break } if(j===t.length){ sc+=1; continue } } return 0 }
  return sc }
function suBuild(raw){ const q=suFold(raw).trim(), out=[], sim=isSim();
  const top=(arr,n)=>arr.sort((a,b)=>b.sc-a.sc).slice(0,n);
  const fi=top(F.map(f=>({f,sc:suMatch(q,f.name+" "+(f.ort||"")+" "+(f.branche||""))*10+(f.name&&suFold(f.name).startsWith(q)?5:0)})).filter(x=>x.sc>0&&(q||x.f._rank&&x.f._rank<=5)),6);
  fi.forEach(({f})=>out.push({g:L("Firmen","Companies"),t:f.name,s:[f.ort,lbl(f.region||"")].filter(Boolean).join(" · "),chip:standChip(f),run:()=>firmaOeffnen(f.id)}));
  if(q){ const pe=[]; F.forEach(f=>(f.ansprechpartner||[]).forEach(p=>{ if(!sim&&p.quelle==="generiert") return; const sc=suMatch(q,p.name+" "+(p.funktion||"")+" "+f.name); if(sc>0) pe.push({f,p,sc}) }));
    top(pe,5).forEach(({f,p})=>out.push({g:L("Personen","People"),t:p.name,s:[p.funktion,f.name].filter(Boolean).join(" · "),chip:kChip(kstat(f,p)),run:()=>{ firmaOeffnen(f.id) }}));
    const ms=top(allMsgs().filter(m=>sim?true:!m.sim).map(m=>({m,sc:suMatch(q,(m.betreff||"")+" "+(m.firma||"")+" "+(m.person||""))})).filter(x=>x.sc>0),5);
    ms.forEach(({m})=>out.push({g:L("Mails","Mails"),t:m.betreff||L("(ohne Betreff)","(no subject)"),s:[m.firma,m.person].filter(Boolean).join(" · "),run:()=>fmMailOpen(m)}));
    const dr=top(F.map(f=>{ const m=OB.drafts.find(x=>x.firma_id===f.id); return m?{f,m,sc:suMatch(q,f.name+" "+L("entwurf öffnen","open draft"))}:null }).filter(x=>x&&x.sc>0),3);
    dr.forEach(({f,m})=>out.push({g:L("Aktionen und Seiten","Actions and pages"),t:L("Entwurf für "+f.name+" öffnen","Open draft for "+f.name),s:L("Postausgang","Outbox"),run:()=>fmMailOpen(m)})) }
  const pg=suPages().map(p=>({p,sc:suMatch(q,p.t+" "+L("seite öffnen","open page"))})).filter(x=>x.sc>0);
  pg.forEach(({p})=>out.push({g:L("Aktionen und Seiten","Actions and pages"),t:p.t,s:L("Seite öffnen","Open page"),run:()=>suGo(p.k)}));
  [["echt",L("Zu Echt wechseln","Switch to Real")],["sim",L("Zu Simulation wechseln","Switch to Simulation")]].filter(([m])=>m!==MODE&&suMatch(q,"modus "+L("echt simulation wechseln","real simulation switch")+" "+m)>0).forEach(([m,t])=>out.push({g:L("Aktionen und Seiten","Actions and pages"),t,s:L("Modus","Mode"),run:()=>{ const b=document.querySelector(`[data-mode="${m}"]`); if(b) b.click() }}));
  const order=[L("Firmen","Companies"),L("Personen","People"),L("Mails","Mails"),L("Aktionen und Seiten","Actions and pages")];
  return out.sort((a,b)=>order.indexOf(a.g)-order.indexOf(b.g)) }
function suHtml(){ let g="", i=0; const h=SU.items.map((x,n)=>{ let r=""; if(x.g!==g){ g=x.g; r=`<li class="su-g" role="presentation">${esc(g)}</li>` }
    return r+`<li id="su-o${n}" class="su-o" role="option" aria-selected="${n===SU.sel}" data-su="${n}"><span class="su-t">${esc(x.t)}</span>${x.chip||""}<span class="su-s small muted">${esc(x.s||"")}</span></li>` }).join("");
  return h||`<li class="su-e" role="presentation">${L("Nichts gefunden.","Nothing found.")}</li>` }
function suRender(){ const o=document.getElementById("su-list"), inp=document.getElementById("su-in"); if(!o) return; SU.items=suBuild(SU.q); if(SU.sel>=SU.items.length) SU.sel=0;
  o.innerHTML=suHtml(); inp.setAttribute("aria-activedescendant",SU.items.length?"su-o"+SU.sel:""); const a=document.getElementById("su-o"+SU.sel); if(a&&a.scrollIntoView) a.scrollIntoView({block:"nearest"}) }
function suOpen(){ if(SU.open||!loaded) return; SU.open=true; SU.q=""; SU.sel=0; SU.back=document.activeElement; const d=document.createElement("div"); d.id="su"; d.className="su"; compute();
  d.innerHTML=`<div class="su-box" role="dialog" aria-modal="true" aria-label="${L("Suche und Befehle","Search and commands")}"><input id="su-in" class="su-in" type="text" role="combobox" aria-expanded="true" aria-controls="su-list" aria-autocomplete="list" autocomplete="off" spellcheck="false" placeholder="${L("Firma, Person, Mail oder Seite suchen","Search company, person, mail or page")}" aria-label="${L("Suchen","Search")}"><ul id="su-list" class="su-l" role="listbox" aria-label="${L("Treffer","Results")}"></ul><p class="su-f small muted">${L("Pfeiltasten wählen, Enter öffnet, Esc schließt.","Arrow keys select, Enter opens, Esc closes.")}</p></div>`;
  document.body.appendChild(d); suRender(); document.getElementById("su-in").focus() }
function suClose(){ const d=document.getElementById("su"); if(d) d.remove(); SU.open=false; try{ if(SU.back&&SU.back.focus&&document.contains(SU.back)) SU.back.focus() }catch(e){} }
function suRun(n){ const x=SU.items[n]; if(!x) return; suClose(); x.run() }
document.addEventListener("keydown",e=>{
  if((e.ctrlKey||e.metaKey)&&!e.altKey&&String(e.key).toLowerCase()==="k"){ e.preventDefault(); return SU.open?suClose():suOpen() }
  if(!SU.open) return;
  if(e.key==="Escape"){ e.preventDefault(); e.stopPropagation(); return suClose() }
  if(e.key==="Tab"){ e.preventDefault(); return document.getElementById("su-in").focus() }
  if(e.key==="ArrowDown"||e.key==="ArrowUp"){ e.preventDefault(); const n=SU.items.length; if(n){ SU.sel=(SU.sel+(e.key==="ArrowDown"?1:-1)+n)%n; suRender() } return }
  if(e.key==="Enter"){ e.preventDefault(); suRun(SU.sel) } },true);
document.addEventListener("input",e=>{ if(e.target.id==="su-in"){ SU.q=e.target.value; SU.sel=0; suRender() } });
document.addEventListener("click",e=>{ if(!e.target.closest) return; const o=e.target.closest("[data-su]"); if(o&&SU.open){ e.preventDefault(); return suRun(+o.dataset.su) }
  if(e.target.closest("[data-su-open]")){ e.preventDefault(); return suOpen() } if(SU.open&&e.target.id==="su") suClose() });
function suKnopf(){ const bar=document.querySelector(".topbar"); if(!bar||document.getElementById("su-btn")) return; const b=document.createElement("button"); b.type="button"; b.id="su-btn"; b.className="su-btn"; b.setAttribute("data-su-open","");
  b.setAttribute("aria-label",L("Suchen (Strg K)","Search (Ctrl K)")); b.innerHTML=`<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6"/><path d="M16 16l4 4"/></svg><span class="su-t">${L("Firma, Person oder Mail suchen","Search company, person or mail")}</span><kbd>Strg K</kbd>`;
  const m=bar.querySelector(".mode"); bar.insertBefore(b,m||bar.firstChild.nextSibling) }
if(document.readyState==="loading") document.addEventListener("DOMContentLoaded",suKnopf); else suKnopf();
