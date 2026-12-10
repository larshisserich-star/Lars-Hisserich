/* labor.js – Simulationsbereich: Menü, Titel, Statuszeile „Automatik“, Seiten „Wochenbericht“ und „Grenzen“.
   Nur Simulation (MODE==="sim"). Liest lernen/grenzen, lernen/wochenbericht, einstellungen/sperrliste (nur lesen, einmal laden).
   Klassisches Skript im globalen Bereich. Wird vor views.js geladen; nutzt quote()/qTxt() aus heute.js. */

/* ---------- Laden (Muster forschungLaden) ---------- */
const LAB={g:null,w:null,s:null,started:false,done:false}, WB={sel:"diese"};
function laborLaden(){ if(LAB.started||MODE!=="sim"||typeof db==="undefined"||!db||typeof loaded==="undefined"||!loaded) return; LAB.started=true;
  const rd=p=>db.doc(p).get().then(s=>s&&s.exists?(s.data()||null):null).catch(()=>null);
  Promise.all([rd("lernen/grenzen"),rd("lernen/wochenbericht"),rd("einstellungen/sperrliste")]).then(([g,w,s])=>{ LAB.g=g; LAB.w=w; LAB.s=s; LAB.done=true; render() }) }

/* ---------- Menü und Titel ---------- */
function laborNav(a,pa){
  return `<div class="navg first">${L("Überblick","Overview")}</div>${a("heute",L("Automatik heute","Automation today"))}${a("dashboard","Dashboard")}${a("wochenbericht",L("Wochenbericht","Weekly report"),L("neu","new"))}
  <div class="navg">${L("Firmen","Companies")}</div>${a("zielfirmen",L("Zielfirmen","Target companies"))}${a("shortlist","Shortlist")}${a("funnel","Funnel")}
  <div class="navg">${L("Post","Mail")}</div>${a("postausgang",L("Postausgang","Outbox"),pa||"")}
  <div class="navg">${L("Labor","Lab")}</div>${a("grenzen",L("Grenzen","Limits"),L("neu","new"))}${a("baukasten",L("So entstehen Mails","How emails are built"))}
  <div class="navg">${L("Mehr","More")}</div>${a("einstellungen",L("Einstellungen","Settings"))}` }
function laborTitel(T){ if(MODE!=="sim") return T; const o={...T}, s=(k,t,u)=>{ o[k]=[t,u] };
  s("heute",L("Automatik heute","Automation today"),L("Was gerade von selbst läuft.","What is running by itself right now."));
  s("dashboard",L("Dashboard","Dashboard"),L("Was die Automatik tut und lernt.","What the automation does and learns."));
  s("zielfirmen",L("Zielfirmen","Target companies"),L("Firmen in Hessen, sortiert nach Passung.","Companies in Hesse, sorted by fit."));
  s("shortlist","Shortlist",L("Wen die Automatik gerade anspricht.","Whom the automation is approaching."));
  s("funnel","Funnel",L("Wo die Firmen gerade stehen.","Where the companies stand right now."));
  s("postausgang",L("Postausgang","Outbox"),L("Entwürfe, Versand und Antworten (alles generiert).","Drafts, sending and replies (all generated)."));
  s("baukasten",L("So entstehen Mails","How emails are built"),L("Wie die Automatik eine Mail aus Bausteinen zusammensetzt.","How the automation assembles an email from blocks."));
  s("einstellungen",L("Einstellungen","Settings"),L("Team, Automatik, Simulation und Regeln.","Team, automation, simulation and rules."));
  s("wochenbericht",L("Wochenbericht","Weekly report"),L("Was in der Woche passiert ist und was jetzt dran ist.","What happened this week and what is next."));
  s("grenzen",L("Grenzen","Limits"),L("Wie weit die Automatik gehen darf.","How far the automation may go."));
  return o }

/* ---------- Hilfen ---------- */
const labIso=d=>iso(d);
const labWeek=off=>isoWeekOf(new Date(Date.now()-(off||0)*7*864e5));
const labWeekNo=s=>{ const m=/(\d+)\D*$/.exec(String(s||"")); return m?+m[1]:0 };
const labKw=k=>"KW "+labWeekNo(k);
const labNum=v=>v==null||v===""||isNaN(+v)?null:+v;
const labWerktag=()=>{ const d=new Date().getDay(); return d>=1&&d<=5 };
const labTs=p=>{ const t=Date.parse(p.zeit||p.datum||""); return isNaN(t)?0:t };
const labMark=()=>`<span class="chip off">${esc(L("generiert, Simulation","generated, simulation"))}</span>`;
const labFmtZ=t=>{ const d=new Date(t); return d.getTime()?fmtD(labIso(d))+" "+String(d.getHours()).padStart(2,"0")+":"+String(d.getMinutes()).padStart(2,"0"):"" };
const labEmpty=()=>`<p class="hint warn">${LAB.done?esc(L("Noch nicht berechnet. Der Simulationslauf am Freitag erstellt es.","Not calculated yet. The simulation run on Friday creates it.")):esc(L("Wird geladen …","Loading …"))}</p>`;
const labList=v=>Array.isArray(v)?v:v?[v]:[];
const labTxt=v=>typeof v==="string"?v:v&&typeof v==="object"?(v.text||v.regel||v.titel||JSON.stringify(v)):String(v??"");
const labSec=(h,p,body)=>`<section class="part lab-sec"><h2>${h}</h2>${p?`<p class="muted small">${p}</p>`:""}${body}</section>`;

/* ---------- Statuszeile „Automatik“ (unter #simbar) ---------- */
function laborStatus(){ const P=protM(), last=P.reduce((m,p)=>Math.max(m,labTs(p)),0), td=today();
  const pr=P.filter(p=>p.art==="pruefung"&&(p.datum===td||String(p.zeit||"").slice(0,10)===td)).length, k=LAB.g&&LAB.g.kapazitaet;
  const late=!!last&&labWerktag()&&Date.now()-last>30*36e5, parts=[];
  parts.push(late?`<b class="lab-late">◐ ${esc(L("Lauf überfällig","Run overdue"))}</b>`:`<b>● ${esc(L("Automatik läuft","Automation running"))}</b>`);
  if(last) parts.push(esc(L("letzter Lauf ","last run "))+esc(labFmtZ(last)));
  parts.push(pr+" "+esc(L("Prüfungen heute","checks today")));
  if(k&&labNum(k.teams)!=null){ const belegt=labNum(k.belegt)!=null?+k.belegt:labNum(k.zusagen)!=null?+k.zusagen:null; if(belegt!=null) parts.push(esc(L("Kapazität ","Capacity "))+belegt+esc(L(" von "," of "))+(+k.teams)+" Teams") }
  return parts.join(" · ") }
function laborRender(){ let el=document.getElementById("labstat"); const sb=$("#simbar");
  if(MODE!=="sim"||!sb){ if(el) el.remove(); return }
  if(!el){ el=document.createElement("div"); el.id="labstat"; el.className="lab-stat"; el.setAttribute("role","status"); sb.insertAdjacentElement("afterend",el) }
  el.innerHTML=laborStatus(); laborLaden() }

/* ---------- Zahlen einer Woche aus den Simulationsdaten ---------- */
function labZahlen(wk){ const z={kontakte:0,antworten:0,termine:0,zusagen:0,absagen:0,rueckfragen:0,abwesend:0,unzustellbar:0}, zus=new Set();
  N.forEach(m=>{ const ein=m.richtung==="ein"||m.status==="eingang"||m.status==="antwort";
    if(ein){ if(weekOfStr(m.erstellt_am||m.antwort_am)!==wk) return; z.antworten++;
      const e=m.ergebnis; if(e==="termin") z.termine++; else if(e==="absage") z.absagen++; else if(e==="rueckfrage") z.rueckfragen++; else if(e==="abwesend") z.abwesend++; else if(e==="unzustellbar") z.unzustellbar++; else if(e==="zusage") zus.add(m.firma_id||m.id) }
    else if(m.status==="versendet"&&weekOfStr(m.versendet_am||m.erstellt_am)===wk) z.kontakte++ });
  F.forEach(f=>{ if(f.stufe==="Zusage"&&weekOfStr(f.status_seit)===wk) zus.add(f.id) }); z.zusagen=zus.size; return z }
function labBericht(wk){ const comp=labZahlen(wk), d=LAB.w&&labWeekNo(LAB.w.kw)===labWeekNo(wk)?LAB.w:null, z={...comp};
  if(d&&d.zahlen) Object.keys(z).forEach(k=>{ const v=labNum(d.zahlen[k]); if(v!=null) z[k]=v });
  return {wk,z,doc:d} }
function labKurz(b){ const z=b.z;
  if(b.doc&&b.doc.kurz) return labList(b.doc.kurz).map(labTxt);
  return [L(`In ${labKw(b.wk)} hat die Automatik ${z.kontakte} Mails verschickt und ${z.antworten} Antworten bekommen.`,`In ${labKw(b.wk)} the automation sent ${z.kontakte} emails and received ${z.antworten} replies.`),
    L(`Es gab ${z.termine} Termine, ${z.zusagen} Zusagen und ${z.absagen} Absagen.`,`There were ${z.termine} appointments, ${z.zusagen} commitments and ${z.absagen} declines.`),
    L(`${z.rueckfragen} Rückfragen, ${z.abwesend} Abwesenheiten und ${z.unzustellbar} unzustellbare Mails kamen dazu.`,`${z.rueckfragen} questions, ${z.abwesend} out-of-office replies and ${z.unzustellbar} undeliverable emails came on top.`)] }
function labMail(b){ const z=b.z, e=b.doc&&b.doc.mail_entwurf, k=labKurz(b);
  const betreff=e&&e.betreff?e.betreff:`Lead-Radar (Simulation): Wochenbericht ${labKw(b.wk)}`;
  const text=e&&e.text?e.text:["Sehr geehrter Herr Professor Haas,","",
    "hier der Wochenbericht des Lead-Radars der Professur für Vertriebsmanagement aus der Simulation ("+labKw(b.wk)+"). Alle Zahlen sind generiert.","",
    ...k,"",
    `Kontakte: ${z.kontakte} | Antworten: ${z.antworten} | Termine: ${z.termine} | Zusagen: ${z.zusagen} | Absagen: ${z.absagen} | Rückfragen: ${z.rueckfragen} | Abwesend: ${z.abwesend} | Unzustellbar: ${z.unzustellbar}`,
    `Antwortquote: ${qTxt(z.antworten,z.kontakte).replace(/^◐\s*/,"")}`,"","Diese Zahlen stammen aus der Simulation und sind nicht echt.","","Mit freundlichen Grüßen","Lead-Radar"].join("\n");
  return {betreff,text} }

/* ---------- Seite Wochenbericht ---------- */
function vWochenbericht(){ const wk=labWeek(WB.sel==="letzte"?1:0), b=labBericht(wk), z=b.z, mail=labMail(b), td=today();
  const kopf=`<div class="lab-head"><div><h2>${esc(labKw(wk))} <span class="muted small">${esc(wk)}</span></h2><p class="small muted">${b.doc&&b.doc.erstellt_am?esc(L("Vom Simulationslauf erstellt am ","Created by the simulation run on "))+esc(fmtD(b.doc.erstellt_am)):esc(L("Aus den Simulationsdaten berechnet. Der Lauf am Freitag schreibt den fertigen Bericht.","Calculated from the simulation data. The Friday run writes the finished report."))}</p></div>
    <div class="row">${labMark()}<div class="seg" role="group" aria-label="${esc(L("Woche","Week"))}"><button type="button" data-lab-wk="diese" aria-pressed="${WB.sel!=="letzte"}">${esc(L("Diese Woche","This week"))}</button><button type="button" data-lab-wk="letzte" aria-pressed="${WB.sel==="letzte"}">${esc(L("Letzte Woche","Last week"))}</button></div></div></div>`;
  const kurz=`<ol class="lab-kurz">${labKurz(b).map(s=>`<li>${esc(s)}</li>`).join("")}</ol>`;
  const card=(l,n,pos)=>`<div class="kpi lab-kpi"><div class="n">${n}</div><div class="l">${esc(l)}</div><div class="small muted">${pos==null?"":esc(qTxt(pos,z.kontakte))}</div></div>`;
  const karten=`<div class="grid g3 lab-kpis">${card(L("Kontakte","Contacts"),z.kontakte,null)}${card(L("Antworten","Replies"),z.antworten,z.antworten)}${card(L("Termine","Appointments"),z.termine,z.termine)}${card(L("Zusagen","Commitments"),z.zusagen,z.zusagen)}${card(L("Absagen","Declines"),z.absagen,z.absagen)}${card(L("Rückfragen","Questions"),z.rueckfragen,z.rueckfragen)}${card(L("Abwesend","Away"),z.abwesend,z.abwesend)}${card(L("Unzustellbar","Undeliverable"),z.unzustellbar,z.unzustellbar)}</div><p class="small muted">${esc(L("Die Spanne zeigt, wie sicher eine Quote ist. Bei wenig Fällen ist sie breit. Quote bezogen auf die Kontakte der Woche.","The range shows how certain a rate is. With few cases it is wide. Rate relative to the contacts of the week."))}</p>`;
  const regeln=labList((lsM()||{}).regeln).filter(r=>r&&weekOfStr(r.seit)===wk), gel=regeln.length?`<ul class="lab-ul">${regeln.map(r=>`<li><b>${esc(labTxt(r))}</b>${r.belege!=null?` <span class="small muted">${esc(L("Belege: ","Evidence: "))}${esc(typeof r.belege==="object"?JSON.stringify(r.belege):r.belege)}</span>`:""}</li>`).join("")}</ul>`:`<p class="empty">${esc(L("Keine neuen Regeln in dieser Woche.","No new rules this week."))}</p>`;
  const rf=N.filter(m=>(m.richtung==="ein"||m.status==="eingang")&&m.ergebnis==="rueckfrage").length, wv=F.filter(f=>f.wiedervorlage&&f.wiedervorlage<=td&&!f._out).length, ent=OB.drafts.length, aufg=T.filter(t=>!t.erledigt).length;
  const dran=`<ul class="lab-ul"><li>${I.q} ${rf} ${esc(L("Rückfragen warten auf eine Antwort","questions are waiting for a reply"))}</li><li>${I.clock} ${wv} ${esc(L("Wiedervorlagen sind fällig","resubmissions are due"))}</li><li>${I.mail} ${ent} ${esc(L("Entwürfe liegen im Postausgang","drafts are in the outbox"))} <a href="#postausgang">${esc(L("Zum Postausgang","To the outbox"))}</a></li><li>${I.check} ${aufg} ${esc(L("offene Aufgaben","open tasks"))}</li></ul>`;
  const emp=LAB.g&&LAB.g.empfehlung?`<p>${esc(labTxt(LAB.g.empfehlung))}</p>`:labEmpty();
  const href="mailto:?subject="+encodeURIComponent(mail.betreff)+"&body="+encodeURIComponent(mail.text.replace(/\r?\n/g,"\r\n"));
  const ml=`<div class="lab-mail"><p class="small"><b>${esc(L("Betreff","Subject"))}:</b> ${esc(mail.betreff)}</p><div class="pre">${esc(mail.text)}</div></div>
    <div class="row" style="margin-top:12px"><button type="button" class="btn pri" data-lab="kopieren">${esc(L("Kopieren","Copy"))}</button><a class="btn" href="${esc(href)}">${I.mail}${esc(L("In Outlook öffnen","Open in Outlook"))}</a><span class="small muted">${esc(L("Wird nicht automatisch gesendet.","Is not sent automatically."))}</span></div>`;
  return kopf+labSec(esc(L("Kurzfassung","In short")),"",kurz)+labSec(esc(L("Zahlen der Woche","Numbers of the week")),"",karten)
    +labSec(esc(L("Was gelernt wurde","What was learned")),"",gel)+labSec(esc(L("Was jetzt dran ist","What is next")),"",dran)
    +labSec(esc(L("Empfehlung","Recommendation")),"",emp)+labSec(esc(L("Als Mail an Prof. Haas","As an email to Prof. Haas")),labMark().replace("chip off","chip off")+" "+esc(L("Zum Weiterleiten, nichts wird verschickt.","To pass on, nothing is sent.")),ml) }

/* ---------- Seite Grenzen ---------- */
function labUrteil(u){ const s=String(u||"").toLowerCase();
  if(/nicht|verbot|unzul/.test(s)) return ["off",L("○ nicht erlaubt","○ not allowed")];
  if(/pr(ü|u|ue)f|frei|bedingt/.test(s)) return ["warn",L("◐ nur mit Prüfung","◐ only with review")];
  if(/erlaub|ok|ja\b/.test(s)) return ["acc",L("● erlaubt","● allowed")];
  return ["off","◐ "+(u||"–")] }
function vGrenzen(){ const g=LAB.g, out=[];
  if(!g) out.push(labEmpty());
  else {
    const st=labList(g.stufen), pct=v=>labNum(v)==null?"–":(+v)+" %";
    out.push(labSec(esc(L("Vier Autonomiestufen","Four levels of autonomy")),esc(L("Wie viel die Automatik allein tun darf, mit dem Ergebnis aus der Simulation.","How much the automation may do alone, with the result from the simulation.")),
      st.length?`<div class="lab-stufen">${st.map(s=>{ const e=s.ergebnis||{}, u=labUrteil(s.urteil);
        return `<article class="lab-stufe"><h3>${esc(s.name||s.id||"")}</h3><p class="small muted">${esc(s.beschreibung||"")}</p>
        <dl class="lab-dl"><dt>${esc(L("Kontakte pro Woche","Contacts per week"))}</dt><dd>${esc(e.kontakte_woche??"–")}</dd><dt>${esc(L("Antwortquote","Reply rate"))}</dt><dd>${esc(pct(e.antwortquote_pct))}</dd><dt>${esc(L("Beschwerden","Complaints"))}</dt><dd>${esc(pct(e.beschwerden_pct))}</dd><dt>${esc(L("Spamrisiko","Spam risk"))}</dt><dd>${esc(pct(e.spamrisiko_pct))}</dd><dt>${esc(L("Aufwand pro Woche","Effort per week"))}</dt><dd>${esc(e.aufwand_min_woche==null?"–":e.aufwand_min_woche+" min")}</dd></dl>
        <p><span class="chip ${u[0]}">${esc(u[1])}</span></p>${s.urteil_grund?`<p class="small">${esc(s.urteil_grund)}</p>`:""}</article>` }).join("")}</div>`:`<p class="empty">${esc(L("Keine Stufen im Dokument.","No levels in the document."))}</p>`));
    const gr=labList(g.grenzen);
    out.push(labSec(esc(L("Harte Grenzen","Hard limits")),"",gr.length?`<ul class="lab-ul">${gr.map(x=>{ const o=typeof x==="object"?x:{regel:x}; return `<li><b>${esc(o.regel||"")}</b>${o.hart===false?` <span class="chip off">${esc(L("weich","soft"))}</span>`:` <span class="chip dark">${esc(L("hart","hard"))}</span>`}${o.grund?`<br><span class="small muted">${esc(o.grund)}</span>`:""}</li>` }).join("")}</ul>`:`<p class="empty">${esc(L("Keine Grenzen im Dokument.","No limits in the document."))}</p>`));
    const k=g.kapazitaet;
    if(k){ const t=labNum(k.teams), bel=labNum(k.belegt)!=null?+k.belegt:labNum(k.zusagen), p=labNum(k.auslastung_pct)!=null?+k.auslastung_pct:(t&&bel!=null?Math.round(bel/t*100):0);
      out.push(labSec(esc(L("Kapazität","Capacity")),"",`<div class="lab-kap"><div class="bar${k.drossel?" sim":""}" role="progressbar" aria-valuenow="${Math.min(100,p)}" aria-valuemin="0" aria-valuemax="100" aria-label="${esc(L("Kapazität","Capacity"))}"><i style="width:${Math.min(100,p)}%"></i></div>
        <p><b>${bel==null?"–":bel} ${esc(L("von","of"))} ${t==null?"–":t} Teams ${esc(L("belegt","taken"))}</b> · ${p} %${labNum(k.laufende_gespraeche)!=null?" · "+(+k.laufende_gespraeche)+" "+esc(L("laufende Gespräche","ongoing conversations")):""} ${k.drossel?`<span class="chip warn">◐ ${esc(L("Automatik gedrosselt","Automation throttled"))}</span>`:`<span class="chip acc">● ${esc(L("keine Drossel","no throttle"))}</span>`}</p>${k.hinweis?`<p class="small muted">${esc(k.hinweis)}</p>`:""}</div>`)) }
    const sa=g.saison;
    if(sa) out.push(labSec(esc(L("Jahreszeit","Season")),"",`<p><b>${esc(L("Faktor dieser Woche","Factor this week"))}: ${esc(sa.faktor??"–")}</b>${sa.woche!=null?` <span class="small muted">(${esc(L("Woche ","week "))}${esc(sa.woche)})</span>`:""}</p>${sa.text?`<p class="small muted">${esc(sa.text)}</p>`:""}`));
    const an=labList(g.annahmen);
    if(g.empfehlung||an.length) out.push(labSec(esc(L("Empfehlung und Annahmen","Recommendation and assumptions")),"",
      (g.empfehlung?`<p><b>${esc(L("Empfehlung","Recommendation"))}:</b> ${esc(labTxt(g.empfehlung))}</p>`:"")+(an.length?`<div class="hint warn lab-an"><div><b>${esc(L("Annahmen der Simulation, nichts davon ist echt","Assumptions of the simulation, none of it is real"))}</b><ul class="lab-ul">${an.map(x=>`<li>${esc(labTxt(x))}</li>`).join("")}</ul></div></div>`:"")));
  }
  /* Prüfungen vor Versand */
  const pm=N.filter(m=>m.pruefung&&typeof m.pruefung==="object"), c=(f)=>pm.filter(f).length, kr=pm.map(m=>m.pruefung.kritiker).filter(Boolean), pts=kr.map(x=>labNum(x.punkte)).filter(x=>x!=null), avg=pts.length?Math.round(pts.reduce((a,b)=>a+b,0)/pts.length*10)/10:null;
  const last=protM().filter(p=>p.art==="pruefung").sort((a,b)=>labTs(b)-labTs(a)).slice(0,6), sp=LAB.s&&Array.isArray(LAB.s.eintraege)?LAB.s.eintraege.length:null;
  const zn=(n,l)=>`<div class="kpi lab-kpi"><div class="n">${n}</div><div class="l">${esc(l)}</div></div>`;
  out.push(labSec(esc(L("Prüfungen vor Versand","Checks before sending")),esc(L("Jede Mail wird vor dem Versand auf Adresse, Sperrliste und Qualität geprüft.","Every email is checked for address, block list and quality before sending.")),
    (pm.length?`<div class="grid g3 lab-kpis">${zn(c(m=>m.pruefung.adresse==="ok"),L("Adresse ● ok","Address ● ok"))}${zn(c(m=>m.pruefung.adresse==="unsicher"),L("Adresse ◐ unsicher","Address ◐ unsure"))}${zn(c(m=>m.pruefung.adresse==="ungueltig"),L("Adresse ○ ungültig","Address ○ invalid"))}${zn(c(m=>m.pruefung.sperrliste==="gesperrt"),L("Gesperrt","Blocked"))}${zn(avg==null?"–":avg,L("Kritiker, Durchschnitt Punkte","Critic, average points"))}${zn(kr.filter(x=>x.neu_geschrieben).length,L("Neu geschrieben","Rewritten"))}</div>`:`<p class="empty">${esc(L("Noch keine geprüften Mails.","No checked emails yet."))}</p>`)
    +(sp!=null?`<p class="small muted">${esc(L("Sperrliste: ","Block list: "))}${sp} ${esc(L("Einträge","entries"))}</p>`:"")
    +`<h3 style="margin-top:16px">${esc(L("Letzte Prüfungen","Latest checks"))}</h3>`+(last.length?`<ul class="lab-ul">${last.map(p=>`<li><span class="small muted">${esc(labFmtZ(labTs(p))||fmtD(p.datum))}</span> <b>${esc(p.firma||"")}</b> ${esc(tx(p,"text"))}${p.warum?`<br><span class="small muted">${esc(tx(p,"warum"))}</span>`:""}</li>`).join("")}</ul>`:`<p class="empty">${esc(L("Noch keine Prüfungen im Protokoll.","No checks in the log yet."))}</p>`)));
  return `<p class="row">${labMark()}</p>`+out.join("") }

/* ---------- Klicks ---------- */
document.addEventListener("click",e=>{ const w=e.target.closest&&e.target.closest("[data-lab-wk]"); if(w){ WB.sel=w.dataset.labWk==="letzte"?"letzte":"diese"; render(); return }
  const b=e.target.closest&&e.target.closest("[data-lab=kopieren]"); if(!b) return;
  const m=labMail(labBericht(labWeek(WB.sel==="letzte"?1:0))), t=m.betreff+"\n\n"+m.text, ok=()=>toast(L("Kopiert.","Copied.")), fb=()=>{ try{ const a=document.createElement("textarea"); a.value=t; a.style.position="fixed"; a.style.opacity="0"; document.body.appendChild(a); a.select(); const r=document.execCommand("copy"); a.remove(); r?ok():toast(L("Kopieren nicht möglich.","Copy not possible.")) }catch(x){ toast(L("Kopieren nicht möglich.","Copy not possible.")) } };
  if(navigator.clipboard&&navigator.clipboard.writeText) navigator.clipboard.writeText(t).then(ok,fb); else fb() });
