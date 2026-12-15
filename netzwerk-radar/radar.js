/* radar.js – Radar auf der Seite Heute (schlanke Fassung des Radars aus lead-radar/radar.js, mit Radarstrahl und Ping).
   Jede sichtbare Firma ist ein Punkt. Ring = Stand im Funnel (innen = weiter), Sektor = Region, Größe = Punktzahl.
   Fahren oder Fokus zeigt die Firma, Klick öffnet die Firmenseite, Filter blenden aus. Liest nur (F ist je nach Modus Echt oder Simulation). */
const RDS={f:"alle"};
const RDG={R:[246,203,160,117,74],ARCH:290,LBL:318,SPAN:48};
const RD_STAGE=()=>[L("Longlist","Longlist"),"Shortlist",L("Angeschrieben","Contacted"),L("Antwort","Reply"),L("Gespräch","Conversation")];
function rdStage(f){ const st=f.status||"ziel", ks=Object.values(f.kontakte||{}).map(k=>k&&k.status);
  const sent=N.some(m=>m.firma_id===f.id&&m.richtung!=="ein"&&["versendet","antwort"].includes(m.status));
  const replied=N.some(m=>m.firma_id===f.id&&(m.status==="antwort"||m.status==="eingang"))||ks.includes("Antwort erhalten");
  const talk=(f.termine||[]).length>0||ks.includes("Gespräch vereinbart")||["Im Gespräch","Angebot besprochen","Zusage"].includes(f.stufe);
  return talk?4:replied?3:(sent||st==="kontakt")?2:st==="shortlist"?1:0 }
function rdItems(){ const neu=new Set(signale().filter(x=>x.f).map(x=>x.f.id)), out=[];
  F.forEach(f=>{ const st=f.status||"ziel"; if(f._out||st==="partner"||st==="nein") return;
    if(!(isLong(f)||["shortlist","kontakt","wv","abgelehnt"].includes(st))) return;
    const stage=rdStage(f), abs=st==="abgelehnt", wv=st==="wv", term=(f.termine||[]).length>0;
    out.push({f,stage,abs,wv,term,kind:abs?"abs":wv?"wv":term?"term":"firma",neu:neu.has(f.id),reg:Math.max(0,REGIONEN.indexOf(f.region))}) });
  const grp={}; out.forEach(o=>{ const k=o.reg+"|"+(o.abs?"a":o.stage); (grp[k]=grp[k]||[]).push(o) });
  Object.values(grp).forEach(a=>{ a.sort((x,y)=>x.f.name.localeCompare(y.f.name,"de")); a.forEach((o,j)=>{ const a0=-90+o.reg*72+(72-RDG.SPAN)/2, th=(a0+(j+.5)/a.length*RDG.SPAN)*Math.PI/180, r=o.abs?RDG.ARCH:RDG.R[o.stage];
    let x=r*Math.cos(th), y=r*Math.sin(th); const CH=58; if(y<0&&Math.abs(x)<CH){ x=(o.reg>=3?-1:1)*CH; y=-Math.sqrt(Math.max(0,r*r-x*x)) } o.x=Math.round(x*10)/10; o.y=Math.round(y*10)/10 }) });
  return out }
function rdShape(o){ const r=Math.max(7,Math.min(13,7+((o.f._score||3)-3)*3));
  if(o.kind==="abs") return `<circle class="rd-sh rd-abs" r="${r+2}"/><path class="rd-x" d="M${-r*.6} ${-r*.6}L${r*.6} ${r*.6}M${r*.6} ${-r*.6}L${-r*.6} ${r*.6}"/>`;
  if(o.kind==="wv") return `<circle class="rd-sh rd-wv" r="${r+1}"/><path class="rd-wvh" d="M0 ${-r*.55}V0L${r*.4} ${r*.25}"/>`;
  if(o.kind==="term") return `<path class="rd-sh rd-term rd-s${o.stage}" d="M0 ${-r-3}L${r+3} 0L0 ${r+3}L${-r-3} 0Z"/>`;
  return `<circle class="rd-sh rd-s${o.stage}" r="${r}"/>` }
/* Alles in CSS (Farben aus den Tokens, Bewegung nur mit transform und opacity, aus bei „weniger Bewegung“, pausiert im versteckten Tab) */
function rdSvg(items){ const st=RD_STAGE(), reg=REGIONEN.map(x=>lbl(x)), AR=RDG.ARCH;
  const rings=RDG.R.map((r,i)=>`<circle class="rd-ring${i?" rd-dash":""}" r="${r}"/><text class="rd-lb" x="0" y="${-r+4}" text-anchor="middle">${esc(st[i])}</text>`).join("")
    +`<circle class="rd-ring rd-arch" r="${AR}"/><text class="rd-lb" x="0" y="${-AR+4}" text-anchor="middle">${esc(L("Absage / Wiedervorlage","Declined / resubmission"))}</text>`;
  const secs=REGIONEN.map((_,i)=>{ const a=(-90+i*72)*Math.PI/180, m=(-90+i*72+36)*Math.PI/180; return `<line class="rd-sec" x1="0" y1="0" x2="${(AR+10)*Math.cos(a)}" y2="${(AR+10)*Math.sin(a)}"/><text class="rd-rg" x="${RDG.LBL*Math.cos(m)}" y="${RDG.LBL*Math.sin(m)+4}" text-anchor="middle">${esc(reg[i])}</text>` }).join("");
  const sweep=`<g class="rd-sweep" aria-hidden="true"><path class="rd-wedge" d="M0 0L0 ${-AR}A${AR} ${AR} 0 0 1 ${AR*Math.sin(.55)} ${-AR*Math.cos(.55)}Z"/><line class="rd-beam" x1="0" y1="0" x2="0" y2="${-AR}"/></g>`;
  const dots=items.map(o=>{ const f=o.f, talk=o.stage>=3||o.term, nm=`${f.name}, ${RD_STAGE()[o.stage]}${o.abs?", "+L("Absage","declined"):o.wv?", "+L("Wiedervorlage","resubmission"):""}, ${pkt(f._score)} ${L("Punkte","points")}`;
    const ping=o.neu?`<circle class="rd-ping rd-pw" r="10"/>`:(talk&&!o.abs&&!o.wv?`<circle class="rd-ping rd-pa" r="10"/>`:"");
    return `<g class="rd-dot" data-firma="${esc(f.id)}" data-stage="${o.stage}" data-new="${o.neu?1:0}" data-talk="${talk?1:0}" data-reg="${esc(f.region||"")}" tabindex="0" role="button" aria-label="${esc(nm)}" transform="translate(${o.x} ${o.y})">${ping}${rdShape(o)}</g>` }).join("");
  return `<svg class="rd-svg" viewBox="-420 -350 840 700" role="group" aria-label="${esc(L("Radar der Firmen nach Stand im Funnel","Radar of companies by funnel stage"))}"><defs><radialGradient id="rdbg" cx="0" cy="0" r="${AR+20}" gradientUnits="userSpaceOnUse"><stop class="rd-g0" offset="0"/><stop class="rd-g1" offset="1"/></radialGradient><radialGradient id="rdg" cx="0" cy="0" r="${AR}" gradientUnits="userSpaceOnUse"><stop class="rd-w0" offset="0"/><stop class="rd-w1" offset="1"/></radialGradient></defs><circle class="rd-bg" r="${AR+14}"/>${secs}${sweep}${rings}${dots}</svg>` }
const RD_FILTER=()=>[["alle",L("Alle","All")],["talk",L("Gespräche und Termine","Conversations and appointments")],["neu",L("Neue Signale","New signals")],["mh",L("Mittelhessen","Central Hesse")]];
function radarHtml(){ const items=rdItems(), n=items.length, c=k=>items.filter(k).length;
  const legend=`<ul class="rd-leg" aria-label="${L("Legende","Legend")}"><li><span aria-hidden="true">●</span> ${L("Firma, Größe = Punktzahl","Company, size = score")}</li><li><span aria-hidden="true">◆</span> ${L("Termin vereinbart","Appointment set")}</li><li><span aria-hidden="true">◷</span> ${L("Wiedervorlage","Resubmission")}</li><li><span aria-hidden="true">✕</span> ${L("Absage","Declined")}</li><li><span aria-hidden="true">◌</span> ${L("pulsiert = neues Signal","pulsing = new signal")}</li></ul>`;
  const sum=L(`${n} Firmen im Radar: ${c(o=>o.stage===0)} Longlist, ${c(o=>o.stage===1)} Shortlist, ${c(o=>o.stage===2)} angeschrieben, ${c(o=>o.stage===3)} mit Antwort, ${c(o=>o.stage===4)} im Gespräch.`,`${n} companies in the radar: ${c(o=>o.stage===0)} longlist, ${c(o=>o.stage===1)} shortlist, ${c(o=>o.stage===2)} contacted, ${c(o=>o.stage===3)} replied, ${c(o=>o.stage===4)} in conversation.`);
  return `<div class="tafel rd" id="radar"><div class="thead"><h2>Radar</h2><p>${L("Jede Firma ist ein Punkt. Je weiter innen, desto weiter im Funnel. Ein Klick auf einen Punkt öffnet die Firmenseite.","Every company is a dot. The further in, the further along the funnel. A click on a dot opens the company page.")}</p></div>
  <div class="tbody rd-body"><div class="rd-svgw" id="rd-svgw">${n?rdSvg(items):`<p class="empty rd-none">${L("Noch keine Firmen im Radar.","No companies in the radar yet.")}</p>`}</div>
  <div class="rd-side"><div class="seg" role="group" aria-label="${L("Radar filtern","Filter radar")}">${RD_FILTER().map(([k,l])=>`<button type="button" data-rdf="${k}" aria-pressed="${k===RDS.f}">${esc(l)}</button>`).join("")}</div>
    <div id="rd-info" class="rd-info" aria-live="polite" data-sum="${esc(sum)}"></div></div></div>${legend}</div>` }
function rdInfo(id){ const el=$("#rd-info"); if(!el) return; const f=F.find(x=>x.id===id);
  if(!f){ el.innerHTML=`<p class="small" style="margin:0">${esc(el.dataset.sum||"")}</p>`; return }
  const pr=protM().filter(x=>x.firma_id===id).sort((a,b)=>String(b.zeit||b.datum||"").localeCompare(String(a.zeit||a.datum||"")))[0];
  el.innerHTML=`<div class="rd-card"><b>${esc(f.name)}</b><div class="small muted">${esc(meta(f))}</div><div class="row" style="margin:8px 0 6px">${standChip(f)}<span class="chip">${pkt(f._score)} ${L("Punkte","points")}</span></div>
    ${pr?`<p class="small" style="margin:0"><b>${esc(fmtD(pr.datum||String(pr.zeit||"").slice(0,10)))}:</b> ${esc(tx(pr,"text"))}</p>`:`<p class="small muted" style="margin:0">${L("Noch kein Protokolleintrag.","No log entry yet.")}</p>`}
    <div style="margin-top:8px"><button type="button" class="btn sm" data-firma="${esc(f.id)}">${L("Firmenseite öffnen","Open company page")}</button></div></div>` }
function rdApply(){ document.querySelectorAll("#rd-svgw .rd-dot").forEach(d=>{ const k=RDS.f, ok=k==="alle"||(k==="talk"&&d.dataset.talk==="1")||(k==="neu"&&d.dataset.new==="1")||(k==="mh"&&d.dataset.reg==="Mittelhessen"); d.classList.toggle("rd-dim",!ok) });
  document.querySelectorAll("[data-rdf]").forEach(b=>b.setAttribute("aria-pressed",String(b.dataset.rdf===RDS.f))) }
/* Bewegung pausieren, wenn der Tab versteckt ist oder das Radar nicht im Bild liegt */
const rdPause=on=>{ const r=document.getElementById("radar"); if(r) r.classList.toggle("rd-off",on) };
let rdIO=null;
function rdInit(){ rdApply(); rdInfo(null); const r=document.getElementById("radar"); if(!r) return; rdPause(document.hidden);
  if(rdIO) rdIO.disconnect(); if("IntersectionObserver" in window){ rdIO=new IntersectionObserver(es=>rdPause(document.hidden||!es[es.length-1].isIntersecting)); rdIO.observe(r) } }
document.addEventListener("visibilitychange",()=>rdPause(document.hidden));
document.addEventListener("click",e=>{ const b=e.target.closest&&e.target.closest("[data-rdf]"); if(b){ RDS.f=b.dataset.rdf; rdApply() } });
document.addEventListener("mouseover",e=>{ const d=e.target.closest&&e.target.closest("#rd-svgw .rd-dot"); if(d) rdInfo(d.dataset.firma) });
document.addEventListener("focusin",e=>{ const d=e.target.closest&&e.target.closest("#rd-svgw .rd-dot"); if(d) rdInfo(d.dataset.firma) });
document.addEventListener("keydown",e=>{ const d=e.target.closest&&e.target.closest("#rd-svgw .rd-dot"); if(d&&(e.key==="Enter"||e.key===" ")){ e.preventDefault(); firmaOeffnen(d.dataset.firma) } });
