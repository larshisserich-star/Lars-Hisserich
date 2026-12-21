/* views.js – Seiten: Stakeholder, Themen-Ranking, Personen, Quellen; Profil- und Themen-Dialog; render(). */
const TITEL={
  stakeholder:["Stakeholder","Pro Thema die Schlüsselpersonen: markieren, vorschlagen lassen, begründen."],
  themen:["Themen-Ranking","Wer zu einem Thema am meisten bewegen kann und wie wahrscheinlich ein Gespräch ist."],
  personen:["Personen","Bundestag, Bundesrat und Hessen mit Bild, Gremien, Interessen, Lebenslauf und Reden."],
  quellen:["Quellen und Ausbau","Woher die Daten kommen, was fertig ist und was folgt."]};
function navHtml(){ const a=(v,t)=>`<a href="#${v}" data-v="${v}"${v===VIEW?' aria-current="page"':""}>${esc(t)}</a>`;
  return `<div class="navg first">Arbeit</div>${a("stakeholder","Stakeholder")}${a("themen","Themen-Ranking")}<div class="navg">Daten</div>${a("personen","Personen")}${a("quellen","Quellen und Ausbau")}` }

const initialen=p=>((p.vorname||"?")[0]+(p.nachname||"?")[0]).toUpperCase();
/* Das Bild kommt immer aus den mitgelieferten Daten (daten/*.js), nicht aus der Datenbank: so bleibt es richtig, auch wenn dort noch ein älteres Format steht. */
let _bild=null; const bildVon=p=>{ if(!_bild){ _bild={}; for(const q of [...(window.MDB||[]),...(window.WEITERE||[])]) _bild[q.id]=q.bild } return _bild[p.id]||p.bild||"" };
const foto=(p,gross)=>{ const m=/^(fotos\/[\w-]+\.jpg)@(\d+),(\d+),(\d+),(\d+)$/.exec(bildVon(p)), c=gross?" l":"";
  if(!m) return `<div class="ph${c}">${esc(initialen(p))}</div>`;
  return `<div class="ph${c}" role="img" aria-label="${esc(p.name)}" style="background:url(${m[1]}) ${+m[4]>1?+m[2]*100/(+m[4]-1):0}% ${+m[5]>1?+m[3]*100/(+m[5]-1):0}%/${+m[4]*100}% ${+m[5]*100}%"></div>` };
const frChip=p=>p.ebene==="bundestag"?`<span class="fr">${esc(FR_KURZ[p.fraktion]||p.fraktion||"–")}</span>`:`<span class="fr">${p.ebene==="bundesrat"?"Bundesrat":"Hessen"}${p.partei?" "+esc(p.partei):""}</span>`;
const kfBar=(n,cls)=>`<div class="kf ${cls||""}"><div class="bar"><i style="width:${n}%"></i></div><b>${n}</b></div>`;
const unter=p=>p.ebene==="bundestag"?[p.fraktion,p.land,p.wahlkreis?"WK "+p.wahlkreis:"Liste",p.beruf].filter(Boolean).join(" · "):[p.land,p.rolle].filter(Boolean).join(" · ");
const IC={pos:"+",neg:"−",neu:"•"};
const tag=(ton,t)=>`<span class="tn ton-${ton}">${esc(t)}</span>`;
const stern=(t,p)=>`<button type="button" class="star${istStake(t,p.id)?" on":""}" data-star="${esc(p.id)}" data-st="${esc(t.id||"")}" aria-pressed="${istStake(t,p.id)}" aria-label="Als Stakeholder markieren" title="${istStake(t,p.id)?"Stakeholder, zum Entfernen klicken":"Als Stakeholder markieren"}">${I.star}</button>`;
const leer=(m,btn)=>`<div class="empty"><p>${m}</p>${btn?`<p><button type="button" class="btn pri" data-act="import"${canWrite?"":" disabled"}>Daten einlesen</button></p><div class="prog" id="prog" hidden><i></i></div><p class="small muted" id="prog-t"></p>`:""}</div>`;

/* ---------- Zeile in Ranglisten ---------- */
function rkRow(r,i,t,mitStern){ const {p,k}=r, c=r.c!==undefined?r.c:chance(p,t,k).punkte, w=warum(p,t), h=t.id&&p.haltung&&typeof p.haltung[t.id]==="number"?p.haltung[t.id]:null;
  return `<div class="rk" data-p="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(p.name)} öffnen"><div class="no">${i+1}</div>${foto(p)}
  <div><div class="nm">${esc(p.name)} ${frChip(p)}${h!==null&&h!==0?` ${tag(h>0?"pos":"neg",(HALTUNG.find(x=>x[0]===h)||[,""])[1])}`:""}</div><div class="sub">${esc(unter(p))}</div>
  <div class="gr">${k.gruende.filter(g=>g.art!=="regierung").slice(0,3).map(g=>`<span class="chip">${esc(g.text.slice(0,90))}</span>`).join("")}</div>
  <div class="fzl ton-${w.fazit.ton}">${esc(w.fazit.text)}</div></div>
  <div class="two"><div class="lb">Einfluss</div>${kfBar(k.punkte)}<div class="lb">Chance</div>${kfBar(c,"ch")}${mitStern?stern(t,p):""}</div></div>` }

/* ---------- Begründung ---------- */
function warumHtml(p,t){ const w=warum(p,t), zl=l=>l.map(z=>`<li class="ton-${z.ton}"><span class="ic">${IC[z.ton]}</span><div><b>${esc(z.titel)}</b>${z.pkt?` <span class="pk">${z.pkt>0?"+":""}${Math.round(z.pkt)}</span>`:""}<p>${esc(z.text)}</p></div></li>`).join("");
  return `<div class="why"><h3>Warum dieser Koeffizient?</h3><div class="fz ton-${w.fazit.ton}"><b>${w.fazit.ton==="pos"?"Gut":w.fazit.ton==="neg"?"Vorsicht":"Mittel"}:</b> ${esc(w.fazit.text)}</div>
  <div class="why2"><div><h4>Einfluss ${w.einfluss.punkte} von 100</h4><p class="small muted">Wie viel Hebel die Person auf das Thema hat.</p><ul>${zl(w.einfluss.zeilen)}</ul></div>
  <div><h4>Chance ${w.chance.punkte} von 100</h4><p class="small muted">Wie wahrscheinlich sie zu uns passt und mit uns spricht. Eine Schätzung.</p><ul>${zl(w.chance.zeilen)}</ul></div></div>
  <p class="small muted">Farben: blau = spricht dafür, orange = spricht dagegen oder Vorsicht, grau = neutral. Gewichte in <code>config.js</code>.</p></div>` }

/* ---------- Stakeholder ---------- */
function vStakeholder(){ if(!loaded) return `<p class="muted">Daten werden geladen …</p>`; if(!P.length) return leer("Die Datenbank ist leer. Mit einem Klick werden Bundestag (630 Abgeordnete mit Reden), Bundesrat und die Hessische Landesregierung eingelesen.",true);
  const all=themenAlle(), t=themaById(UI.thema)||all[0]; UI.thema=t.id; const alt=(window.REDEN&&P.some(p=>p.ebene==="bundestag"&&p.reden_n===undefined))||(window.WEITERE&&!P.some(p=>p.ebene!=="bundestag"));
  const mark=t.stakeholder.map(s=>{ const p=P.find(x=>x.id===s.id); if(!p) return null; const k=koeff(p,t), c=chance(p,t,k).punkte; return {p,k,c,kombi:kombi(k.punkte,c),s} }).filter(Boolean).sort((a,b)=>b.kombi-a.kombi);
  const vor=sortRanking(rankingX(t),"kombi").filter(x=>!istStake(t,x.p.id)).slice(0,8);
  return (alt?`<div class="hint warn" style="margin-bottom:12px">Die gespeicherten Daten sind älter als die Seite (es fehlen Reden, Bundesrat oder Hessen). Auf „Quellen und Ausbau“ einmal „Alle Daten neu einlesen“ wählen. Notizen, Haltungen und Stakeholder bleiben erhalten.</div>`:"")+`<div class="tg" role="group" aria-label="Themen">${all.map(x=>`<button type="button" class="chip" data-wahl="${esc(x.id)}" aria-pressed="${x.id===t.id}">${esc(x.name)}${x.stakeholder.length?` <b>${x.stakeholder.length}</b>`:""}</button>`).join("")}<button type="button" class="chip neu" data-thema-neu>+ Neues Thema</button></div>
  <details class="box tpanel" open><summary><b>${esc(t.name)}</b> <span class="muted small">Thema auf- und zuklappen: Stichworte, Ausschüsse, Zuständigkeit</span></summary>
    ${t.hinweis?`<p class="small" style="margin-top:8px"><b>Zuständigkeit:</b> ${esc(t.hinweis)}</p>`:""}
    <p class="small" style="margin:8px 0 4px"><b>Stichworte:</b> ${(t.stichworte||[]).map(s=>`<span class="chip">${esc(s)}</span>`).join(" ")||"–"}</p>
    <p class="small" style="margin:4px 0"><b>Fachausschüsse:</b> ${(t.ausschuss||[]).map(s=>`<span class="chip">${esc(s)}</span>`).join(" ")||"–"}</p>
    ${t.position?`<p class="small" style="margin:4px 0"><b>Unser Anliegen:</b> ${esc(t.position)}</p>`:""}
    <p class="row" style="margin-top:10px"><button type="button" class="btn sm" data-thema-edit="${esc(t.id)}">Thema bearbeiten</button><button type="button" class="btn sm" data-act="vorschlag">Automatisch Top 10 vorschlagen</button><a class="btn sm" href="#themen" data-thema="${esc(t.id)}">Zum Ranking</a></p></details>
  <div class="sect"><h2>Key Stakeholder</h2><span class="muted small">${mark.length} markiert, sortiert nach Einfluss und Chance zusammen</span></div>
  ${mark.length?mark.map((r,i)=>rkRow(r,i,t,true)+(r.s.auto?`<div class="auto small muted">automatisch vorgeschlagen am ${esc(r.s.seit||"")}</div>`:"")).join(""):`<div class="empty">Noch niemand markiert. Unten Vorschläge übernehmen, im Themen-Ranking oder im Profil den Stern setzen, oder „Automatisch Top 10 vorschlagen“ wählen.</div>`}
  <div class="sect"><h2>Vorschläge</h2><span class="muted small">beste Kombination aus Einfluss und Chance, noch nicht markiert</span></div>
  ${vor.length?vor.map((r,i)=>rkRow(r,i,t,true)).join(""):`<div class="empty">Keine weiteren Treffer zu diesem Thema.</div>`}` }

/* ---------- Themen-Ranking ---------- */
function vThemen(){ if(!P.length) return leer("Noch keine Daten.",true);
  const t=aktThema(), fl=p=>(!UI.fraktion||p.fraktion===UI.fraktion)&&(!UI.land||p.land===UI.land)&&(UI.ebene==="alle"||p.ebene===UI.ebene), rk=sortRanking(rankingX(t,fl),UI.sort);
  const laender=[...new Set(P.map(p=>p.land).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"de"));
  const top=rk.slice(0,S_DEF.top_n), anknuepf=rk.filter(r=>{ const h=t.id&&r.p.haltung&&typeof r.p.haltung[t.id]==="number"?r.p.haltung[t.id]:null; return h!==null&&h>=KOEFF.haltung_min });
  const hat=P.filter(p=>t.id&&p.haltung&&typeof p.haltung[t.id]==="number").length;
  return `<div class="filt"><label>Thema<select id="f-thema">${opts(themenAlle().map(x=>[x.id,x.name]),UI.frei.trim()?"":UI.thema)}</select></label>
    <label>oder eigenes Stichwort<input id="f-frei" type="search" value="${esc(UI.frei)}" placeholder="z. B. Sportwetten, Wasserstoff" style="min-width:220px"></label>
    <label>Ebene<select id="f-eb">${opts([["alle","alle"],...EBENEN_NAV],UI.ebene)}</select></label>
    <label>Fraktion<select id="f-fr">${opts([["","alle"],...FRAKTIONEN],UI.fraktion)}</select></label>
    <label>Land<select id="f-land">${opts([["","alle"],...laender],UI.land)}</select></label>
    <label>Sortieren nach<select id="f-sort">${opts([["einfluss","Einfluss"],["chance","Chance"],["kombi","Einfluss und Chance"]],UI.sort)}</select></label></div>
  ${t.hinweis?`<div class="box warn" style="margin:12px 0"><b>Zuständigkeit:</b> ${esc(t.hinweis)}</div>`:""}
  <div class="sect"><h2>Größte Stakeholder</h2><span class="muted small">${nf(rk.length)} Personen mit Treffer zu ${esc(t.name)}. Einfluss und Chance von 0 bis 100.</span></div>
  ${top.length?top.map((r,i)=>rkRow(r,i,t,!!t.id)).join(""):`<div class="empty">Keine Person passt zu diesem Thema und Filter.</div>`}
  ${rk.length>top.length?`<p class="small muted" style="margin-top:8px">Zeigt die besten ${top.length} von ${nf(rk.length)}. Mit Ebene, Fraktion oder Land eingrenzen.</p>`:""}
  <div class="sect"><h2>Mögliche Anknüpfungspunkte</h2><span class="muted small">Personen, die unserem Anliegen nahestehen (Haltung „eher dafür“ oder „klar dafür“)</span></div>
  ${anknuepf.length?anknuepf.map((r,i)=>rkRow(r,i,t,!!t.id)).join(""):`<div class="empty">${hat?"Niemand in diesem Ausschnitt ist als „eher dafür“ oder „klar dafür“ eingetragen.":"Noch leer. Die Haltung zum Thema trägst du im Profil ein (Seitenleiste). Die Reden dazu stehen im Reiter „Reden“."}</div>`}
  <details class="box" style="margin-top:22px"><summary><b>So wird gerechnet</b></summary>
  <p class="small" style="margin-top:8px"><b>Einfluss:</b> Rolle in passenden Ausschüssen (Vorsitz ${KOEFF.rolle.vorsitz}, Sprecher ${KOEFF.rolle.sprecher}, Obleute ${KOEFF.rolle.obmann}, Mitglied ${KOEFF.rolle.mitglied}, Stellvertreter ${KOEFF.rolle.stellv}), Stichworte in veröffentlichten Angaben (${KOEFF.nebentaetigkeit.je_treffer} je Treffer) und im Lebenslauf (${KOEFF.lebenslauf.je_treffer}), Amt (${KOEFF.amt.je_treffer}), Reden (${KOEFF.rede.je_rede} je Rede), Regierungsfraktion (${KOEFF.regierung.bonus}). Summe geteilt durch ${KOEFF.norm}, höchstens 100.</p>
  <p class="small"><b>Chance:</b> Start ${CHANCE.basis}, dazu Haltung (−30 bis +45), Reden zum Thema, Bezug zum Feld, Regierungsfraktion, Direktmandat. Alles Annahmen in <code>config.js</code>, keine Messung.</p></details>` }

/* ---------- Personenliste ---------- */
function vPersonen(){ if(!P.length) return leer("Noch keine Daten.",true);
  const eb=UI.ebene==="alle"?"bundestag":UI.ebene, q=fold(UI.q), laender=[...new Set(P.filter(p=>p.ebene===eb).map(p=>p.land).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"de"));
  const l=P.filter(p=>p.ebene===eb&&(!UI.fraktion||p.fraktion===UI.fraktion)&&(!UI.land||p.land===UI.land)&&(!q||fold([p.name,p.wahlkreis,p.beruf,p.land,p.rolle].join(" ")).includes(q))).sort((a,b)=>a.nachname.localeCompare(b.nachname,"de")||a.vorname.localeCompare(b.vorname,"de"));
  const sz=S_DEF.liste_seite, max=Math.max(0,Math.ceil(l.length/sz)-1), s=Math.min(UI.seite,max), teil=l.slice(s*sz,s*sz+sz);
  return `<div class="tg" role="group" aria-label="Ebene">${EBENEN_NAV.map(([id,n])=>`<button type="button" class="chip" data-ebene="${id}" aria-pressed="${id===eb}">${n} <b>${P.filter(p=>p.ebene===id).length}</b></button>`).join("")}</div>
  <div class="filt"><label>Suche<input id="f-q" type="search" value="${esc(UI.q)}" placeholder="Name, Wahlkreis, Beruf, Amt" style="min-width:240px"></label>
    ${eb==="bundestag"?`<label>Fraktion<select id="f-fr">${opts([["","alle"],...FRAKTIONEN],UI.fraktion)}</select></label>`:""}<label>Land<select id="f-land">${opts([["","alle"],...laender],UI.land)}</select></label></div>
  <p class="small muted">${nf(l.length)} Personen</p>
  ${teil.map(p=>`<div class="rk" style="grid-template-columns:44px minmax(0,1fr) 170px" data-p="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(p.name)} öffnen">${foto(p)}<div><div class="nm">${esc(p.name)} ${frChip(p)}</div><div class="sub">${esc(unter(p))}</div></div>
    <div class="small muted">${(p.gremien||[]).filter(g=>/ausschuss/i.test(g.name)).length} Ausschüsse · ${p.reden_n||0} Reden<br>${(p.interessen||[]).length?"Interessen veröffentlicht":"keine Angaben"}</div></div>`).join("")}
  ${max?`<p style="margin-top:14px" class="row"><button type="button" class="btn sm" data-seite="${s-1}"${s?"":" disabled"}>Zurück</button><span class="small muted">Seite ${s+1} von ${max+1}</span><button type="button" class="btn sm" data-seite="${s+1}"${s<max?"":" disabled"}>Weiter</button></p>`:""}` }

/* ---------- Quellen und Ausbau ---------- */
function vQuellen(){ const n=e=>P.filter(p=>p.ebene===e).length;
  return `<div class="box" style="margin-bottom:8px"><p style="margin:0 0 8px"><b>Daten in der Datenbank:</b> Bundestag ${n("bundestag")}, Bundesrat ${n("bundesrat")}, Hessen ${n("hessen")}.</p>
  <p class="row" style="margin:0"><button type="button" class="btn pri sm" data-act="import"${canWrite?"":" disabled"}>${P.length?"Alle Daten neu einlesen":"Daten einlesen"}</button><span class="small muted">Notizen, Mitarbeiter, Haltungen und Stakeholder bleiben erhalten.</span></p><div class="prog" id="prog" hidden><i></i></div><p class="small muted" id="prog-t" style="margin:6px 0 0"></p></div>
  <div class="sect"><h2>Ebenen</h2></div>
  <table class="table"><thead><tr><th>Ebene</th><th>Stand</th><th>Quelle</th></tr></thead><tbody>${EBENEN.map(e=>`<tr><td><b>${esc(e.name)}</b></td><td><span class="chip">${e.status}</span></td><td>${esc(e.quelle)}</td></tr>`).join("")}</tbody></table>
  <div class="sect"><h2>Was je Person kommt und woher</h2></div>
  <table class="table"><thead><tr><th>Feld</th><th>Stand</th><th>Quelle und Hinweis</th></tr></thead><tbody>
  <tr><td>Name, Fraktion, Land, Wahlkreis, Beruf</td><td><span class="chip">fertig</span></td><td>bundestag.de (XML), bundesrat.de, hessen.de</td></tr>
  <tr><td>Bild</td><td><span class="chip">fertig</span></td><td>Fotos der Quellseiten, verkleinert in Bildsammlungen mitgeliefert (Artefakte laden keine fremden Bilder). Urheber und Nutzungsbedingungen vor einer Weitergabe prüfen.</td></tr>
  <tr><td>Gremien und Rollen</td><td><span class="chip">fertig</span></td><td>Ausschüsse mit Vorsitz, Obleuten, Mitgliedern; Parlamentariergruppen; Bundesrat-Ausschüsse</td></tr>
  <tr><td>Interessen</td><td><span class="chip">Bundestag</span></td><td>„Veröffentlichungspflichtige Angaben“ nach Abgeordnetengesetz. Bundesrat und Hessen: nicht in dieser Form veröffentlicht.</td></tr>
  <tr><td>Lebenslauf</td><td><span class="chip">fertig</span></td><td>Selbstauskunft auf bundestag.de und bundesrat.de, als Zeitleiste. Hessen: Lebenslauf nur auf Einzelseiten, noch nicht gelesen.</td></tr>
  <tr><td>Reden</td><td><span class="chip">fertig</span></td><td>Plenarprotokolle der 21. Wahlperiode (offene Daten), Themenzuordnung nur über Stichworte. Keine Einstufung dafür oder dagegen.</td></tr>
  <tr><td>Haltung zum Thema</td><td><span class="chip">manuell</span></td><td>Wird im Profil eingetragen. Ein Lauf mit Sonnet und Haiku kann Reden lesen und Haltungen vorschlagen (siehe <code>prompts/reden-haltung.md</code>), jede Einstufung mit Fundstelle.</td></tr>
  <tr><td>E-Mail</td><td><span class="chip">Muster</span></td><td>Bundestag: einheitliches Muster, nicht bestätigt (${esc(MAIL_HINWEIS)}). Bundesrat und Hessen: keine persönliche Adresse veröffentlicht, deshalb leer.</td></tr>
  <tr><td>Mitarbeiter</td><td><span class="chip">nicht öffentlich</span></td><td>Geprüft: Weder die Bundestagsprofile noch die offenen Daten nennen Mitarbeiter. Eintragen nur mit öffentlicher Quelle (Webseite der Person, Büro, Pressemitteilung).</td></tr></tbody></table>
  <p class="small muted" style="margin-top:12px">Regeln: Nichts wird verschickt. Zu Personen nur Öffentliches und Berufliches. Nichts erfinden: Was nicht belegt ist, bleibt leer oder ist als Muster oder Schätzung gekennzeichnet.</p>` }

/* ---------- Profil ---------- */
const TABS=[["uebersicht","Überblick"],["gremien","Gremien"],["interessen","Interessen"],["lebenslauf","Lebenslauf"],["reden","Reden"],["kontakt","Kontakt"]];
function tabGremien(p){ const g=p.gremien||[]; const grp=[["Unterausschüsse",x=>/^Unterausschuss/.test(x.name)],["Ausschüsse",x=>/ausschuss/i.test(x.name)],["Parlamentariergruppen und Delegationen",x=>/Parlamentariergruppe|Delegation|Versammlung/.test(x.name)]]; const used=new Set();
  const sect=(t,l)=>l.length?`<h3>${t} <span class="muted small">${l.length}</span></h3><ul class="gl">${l.map(x=>`<li>${safeUrl(x.url)?`<a href="${esc(x.url)}" target="_blank" rel="noopener">${esc(x.name)}</a>`:esc(x.name)} <span class="chip ${/vorsitz|sprecher|obm/i.test(x.rolle)&&!/Stellv/.test(x.rolle)?"hi":""}">${esc(x.rolle)}</span></li>`).join("")}</ul>`:"";
  const teile={}; for(const [t,f] of grp){ const l=g.filter(x=>!used.has(x)&&f(x)); l.forEach(x=>used.add(x)); teile[t]=l }
  const h=sect("Ausschüsse",teile["Ausschüsse"])+sect("Unterausschüsse",teile["Unterausschüsse"])+sect("Parlamentariergruppen und Delegationen",teile["Parlamentariergruppen und Delegationen"])+sect("Weitere Gremien",g.filter(x=>!used.has(x)));
  return h||`<div class="empty">Keine Gremien veröffentlicht.</div>` }
function tabInteressen(p){ const org=organisationen(p);
  return (org.length?`<h3>Verbände, Unternehmen und Organisationen</h3><div class="gr" style="margin-bottom:6px">${org.map(o=>`<span class="chip">${esc(o)}</span>`).join("")}</div>`:"")+((p.interessen||[]).length?(p.interessen).map(i=>`<div class="box" style="margin-top:10px"><h4>${esc(i.abschnitt)}</h4><p class="small" style="margin:6px 0 0">${esc(i.text).replace(/\n/g,"<br>")}</p></div>`).join("")+`<p class="small muted" style="margin-top:8px">Quelle: veröffentlichungspflichtige Angaben auf bundestag.de, so wie die Person sie meldet.</p>`:`<div class="empty">${p.ebene==="bundestag"?"Keine Angaben veröffentlicht.":"Für diese Ebene werden keine Interessen in dieser Form veröffentlicht."}</div>`) }
function tabLebenslauf(p){ const e=lebenslauf(p.bio); if(!e.length) return `<div class="empty">Kein Lebenslauf veröffentlicht.${p.ebene==="hessen"?" Die Einzelseiten von hessen.de sind noch nicht eingelesen.":""}</div>`;
  const ersteZeit=e.findIndex(x=>x.von!==null), intro=ersteZeit<0?e:e.slice(0,ersteZeit), rest=ersteZeit<0?[]:e.slice(ersteZeit), zeit=rest.filter(x=>x.von!==null).sort((a,b)=>b.von-a.von), ohne=rest.filter(x=>x.von===null);
  return (intro.length?`<p class="small">${intro.map(x=>esc(x.text)).join(". ")}.</p>`:"")+(zeit.length?`<ol class="tl">${zeit.map(x=>`<li><span class="yr">${esc(x.label)}</span><div>${esc(x.text)}</div></li>`).join("")}</ol>`:"")+(ohne.length?`<h3>Weitere Angaben</h3><ul class="small" style="margin:0;padding-left:18px">${ohne.map(x=>`<li>${esc(x.text)}</li>`).join("")}</ul>`:"")+`<p class="small muted" style="margin-top:8px">Selbstauskunft laut Quellseite, hier nach Jahren geordnet (neueste zuerst).</p>` }
function tabReden(p,t){ const l=p.reden_liste||[], all=themenAlle(); if(p.ebene!=="bundestag") return `<div class="empty">Reden werden nur für den Bundestag ausgewertet (Plenarprotokolle).</div>`; if(!l.length) return `<div class="empty">Keine Plenarrede in der 21. Wahlperiode gefunden.</div>`;
  const th=Object.entries(p.reden||{}).sort((a,b)=>b[1]-a[1]);
  return `<p class="small"><b>${p.reden_n}</b> Reden in der 21. Wahlperiode. Themen nach Stichworten: ${th.map(([id,n])=>{ const x=all.find(y=>y.id===id); return x?`<span class="chip">${esc(x.name)} ${n}</span>`:"" }).join(" ")||"keine eindeutig zugeordnet"}</p>
  <p class="small muted">Gezeigt: bis zu 14 Reden, zuerst die mit Themenbezug. Die Zuordnung ist automatisch und kann danebenliegen. Eine Einstufung dafür oder dagegen gibt es hier nicht.</p>
  ${l.map(r=>`<div class="box rd${t.id&&r.themen.includes(t.id)?" an":""}"><div class="row" style="gap:6px"><span class="chip">${esc(r.datum)}</span><span class="chip">Sitzung ${r.sitzung}</span>${r.themen.map(id=>{ const x=all.find(y=>y.id===id); return x?`<span class="chip ${t.id===id?"hi":""}">${esc(x.name)}</span>`:"" }).join("")}<span class="small muted">${r.woerter} Wörter</span></div>
    <p class="small" style="margin:8px 0 4px"><b>${esc(r.top||"Tagesordnung")}</b></p><p class="small muted" style="margin:0">„${esc(r.auszug)} …“</p>${safeUrl(r.url)?`<p class="small" style="margin:6px 0 0"><a href="${esc(r.url)}" target="_blank" rel="noopener">Protokoll (PDF)</a></p>`:""}</div>`).join("")}` }
function tabKontakt(p){ const web=[safeUrl(p.profil)&&["Profil auf der Quellseite",p.profil],safeUrl(p.homepage)&&["Webseite",p.homepage],...(p.web||[]).filter(w=>safeUrl(w.url)).map(w=>[w.titel,w.url])].filter(Boolean);
  return `<h3>E-Mail</h3>${p.email?`<div class="row"><code class="mail">${esc(p.email)}</code>${tag("neu","Muster, nicht bestätigt")}<button type="button" class="btn sm" data-copy="${esc(p.email)}">Kopieren</button><a class="btn sm" href="mailto:${esc(p.email)}">Im Mailprogramm öffnen</a></div><p class="small muted">${esc(MAIL_HINWEIS)} Alle Adressen folgen demselben Muster.</p>`:`<p class="small muted">Für diese Ebene ist keine persönliche Adresse öffentlich. Anfragen laufen über die Quellseite oder das Büro.</p>`}
  <h3>Links</h3><p class="small">${web.map(([t,u])=>`<a href="${esc(u)}" target="_blank" rel="noopener">${esc(t)}</a>`).join(" · ")||"–"}</p>
  <h3>Mitarbeiter</h3><p class="small muted">Weder die Bundestagsprofile noch die offenen Daten nennen Mitarbeiter. Hier nur eintragen, was öffentlich belegt ist (Webseite, Büro, Pressemitteilung), mit Quelle.</p>
  <ul class="small" style="margin:0 0 6px;padding-left:18px">${(p.mitarbeiter||[]).map((m,i)=>`<li>${esc(m.name)}${m.funktion?" · "+esc(m.funktion):""}${m.quelle?` <span class="muted">· ${esc(m.quelle)}</span>`:""} <button type="button" class="btn sm" data-ma-del="${i}" aria-label="Entfernen">${I.x}</button></li>`).join("")||"<li class='muted'>noch keine eingetragen</li>"}</ul>
  <div class="row"><input id="ma-n" type="text" placeholder="Name" style="min-height:36px"><input id="ma-f" type="text" placeholder="Funktion" style="min-height:36px"><input id="ma-q" type="text" placeholder="Quelle (Link)" style="min-height:36px"><button type="button" class="btn sm" data-ma-add>Eintragen</button></div>
  <h3>Notiz</h3><textarea id="p-notiz" rows="3" class="ta" placeholder="Eigene Notizen zur Person">${esc(p.notiz||"")}</textarea><p style="margin-top:8px"><button type="button" class="btn pri sm" data-notiz-save>Notiz speichern</button></p>` }
function tabUebersicht(p,t){ const bio=(p.bio||"").replace(/\n+/g," "), kv=kurzvita(p);
  return `<h3>Kurzlebenslauf</h3><p class="lead">${esc(kv)||"–"}</p>${bio?`<p class="small">${esc(bio.slice(0,420))}${bio.length>420?" …":""}</p><p class="small"><button type="button" class="lnk" data-tab="lebenslauf">Ganzen Lebenslauf als Zeitleiste ansehen</button></p>`:""}${p.rolle?`<p class="small"><b>Amt:</b> ${esc(p.rolle)}</p>`:""}${warumHtml(p,t)}` }
function profilHtml(){ const p=P.find(x=>x.id===DLG.id); if(!p) return ""; const t=aktThema(), tab=TABS.some(x=>x[0]===UI.tab)?UI.tab:"uebersicht", k=koeff(p,t), c=chance(p,t,k), w=warum(p,t), br=briefing(p);
  const h=t.id&&p.haltung&&typeof p.haltung[t.id]==="number"?p.haltung[t.id]:"";
  const body={uebersicht:()=>tabUebersicht(p,t),gremien:()=>tabGremien(p),interessen:()=>tabInteressen(p),lebenslauf:()=>tabLebenslauf(p),reden:()=>tabReden(p,t),kontakt:()=>tabKontakt(p)}[tab]();
  return `<div class="pfh"><div class="pfh-in">${foto(p,true)}<div style="min-width:0"><h2 id="dlg-t">${esc(p.name)}</h2><p class="pfs">${frChip(p)} ${esc(unter(p))}</p><p class="pfs2">${esc(kurzvita(p))}</p>
    <div class="row" style="margin-top:8px;gap:8px">${t.id?`<button type="button" class="btn sm star-b${istStake(t,p.id)?" on":""}" data-star="${esc(p.id)}" data-st="${esc(t.id)}">${I.star} ${istStake(t,p.id)?"Stakeholder für "+esc(t.name):"Als Stakeholder markieren"}</button>`:""}${p.email?`<button type="button" class="btn sm" data-copy="${esc(p.email)}">${I.mail} Mail kopieren</button>`:""}</div></div></div><button type="button" class="x" data-close aria-label="Schließen">×</button></div>
  <div class="tabs" role="tablist">${TABS.map(([id,n])=>`<button type="button" role="tab" aria-selected="${id===tab}" data-tab="${id}">${n}</button>`).join("")}</div>
  <div class="dbody pf"><div class="pf-main">${body}</div>
  <aside class="pf-side"><div class="sb"><h4>Was beschäftigt die Person gerade?</h4>${br.length?`<dl class="bf">${br.map(x=>`<dt>${esc(x.k)}</dt><dd>${esc(x.t)}</dd>`).join("")}</dl>`:`<p class="small muted">Keine Angaben.</p>`}<p class="small muted" style="margin:6px 0 0">Automatisch aus öffentlichen Daten, keine Bewertung.</p></div>
  <div class="sb"><h4>${t.id?"Zu „"+esc(t.name)+"“":"Zum Stichwort"}</h4><div class="lb">Einfluss</div>${kfBar(k.punkte)}<div class="lb">Chance</div>${kfBar(c.punkte,"ch")}<div class="fz ton-${w.fazit.ton}" style="margin-top:8px">${esc(w.fazit.text)}</div>
    <p class="small" style="margin:8px 0 0"><button type="button" class="lnk" data-tab="uebersicht">Warum? Begründung ansehen</button></p>
    ${t.id?`<label class="small" style="display:block;margin-top:10px;font-weight:700">Haltung zu unserem Anliegen<select id="p-hal" class="sel"><option value="">nicht eingestuft</option>${HALTUNG.map(([v,n])=>`<option value="${v}"${String(h)===String(v)?" selected":""}>${esc(n)}</option>`).join("")}</select></label>`:""}</div>
  <div class="sb"><h4>Kontakt</h4>${p.email?`<p class="small" style="margin:0"><code class="mail">${esc(p.email)}</code><br>${tag("neu","Muster, nicht bestätigt")}</p>`:`<p class="small muted" style="margin:0">Keine persönliche Adresse öffentlich.</p>`}<p class="small" style="margin:8px 0 0">${safeUrl(p.profil)?`<a href="${esc(p.profil)}" target="_blank" rel="noopener">Profil auf der Quellseite</a>`:""}${safeUrl(p.homepage)?` · <a href="${esc(p.homepage)}" target="_blank" rel="noopener">Webseite</a>`:""}</p></div></aside></div>` }

/* ---------- Thema bearbeiten ---------- */
function themaDlgHtml(){ const neu=!DLG.id, t=neu?{name:"",stichworte:[],ausschuss:[],hinweis:"",position:"",ebene:"",stakeholder:[]}:themaById(DLG.id); const eigen=neu||t.eigen;
  return `<div class="dhead"><div style="min-width:0"><h2 id="dlg-t">${neu?"Neues Thema":"Thema bearbeiten"}</h2><p>Stichworte suchen in Angaben, Lebenslauf, Amt und Reden. Ausschüsse sind Namensteile.</p></div><button type="button" class="x" data-close aria-label="Schließen">×</button></div>
  <div class="dbody"><label class="f"><span>Name</span><input id="t-name" type="text" value="${esc(t.name)}" style="width:100%;min-height:38px"></label>
  <label class="f"><span>Stichworte, mit Komma getrennt</span><textarea id="t-st" rows="3" class="ta">${esc((t.stichworte||[]).join(", "))}</textarea></label>
  <label class="f"><span>Fachausschüsse als Namensteile, mit Komma getrennt (der erste ist der Kern)</span><input id="t-au" type="text" value="${esc((t.ausschuss||[]).join(", "))}" style="width:100%;min-height:38px" placeholder="z. B. Sport, Digitales, Wirtschaft"></label>
  <label class="f"><span>Unser Anliegen in einem Satz</span><input id="t-po" type="text" value="${esc(t.position||"")}" style="width:100%;min-height:38px"></label>
  <label class="f"><span>Zuständigkeit (Bund, Land, EU) und Hinweis</span><textarea id="t-hi" rows="2" class="ta">${esc(t.hinweis||"")}</textarea></label>
  <div class="row"><button type="button" class="btn pri" data-thema-save="${esc(DLG.id||"")}">Speichern</button>${!neu&&eigen?`<button type="button" class="btn" data-thema-del="${esc(DLG.id)}">Thema löschen</button>`:""}</div></div>` }
const dlgHtml=()=>!DLG?"":DLG.t==="thema"?themaDlgHtml():profilHtml();
function openDlg(o){ DLG=o; const d=$("#dlg"); d.classList.toggle("wide",o.t!=="thema"); $("#dlg-c").innerHTML=dlgHtml(); if(!d.open) d.showModal(); const sc=d.querySelector(".dbody"); if(sc) sc.scrollTop=0 }

/* ---------- Rendern ---------- */
function render(){ const v=TITEL[VIEW]?VIEW:"stakeholder"; VIEW=v;
  $("#nav").innerHTML=navHtml(); $("#v-title").textContent=TITEL[v][0]; $("#v-sub").textContent=TITEL[v][1]; $("#crumb").textContent=TITEL[v][0];
  const f={stakeholder:vStakeholder,themen:vThemen,personen:vPersonen,quellen:vQuellen}[v]; const keep=document.activeElement&&document.activeElement.id;
  $("#view").innerHTML=render.msg?`<p class="hint warn">${esc(render.msg)}</p>`:f();
  if(keep&&["f-frei","f-q"].includes(keep)){ const el=document.getElementById(keep); if(el){ el.focus(); el.setSelectionRange?.(el.value.length,el.value.length) } }
  if(DLG&&$("#dlg").open){ const sc=$("#dlg .dbody"), y=sc?sc.scrollTop:0, tx=document.activeElement&&["p-notiz","t-st","t-hi","t-name","t-au","t-po","ma-n","ma-f","ma-q"].includes(document.activeElement.id); if(!tx){ $("#dlg-c").innerHTML=dlgHtml(); const s2=$("#dlg .dbody"); if(s2) s2.scrollTop=y } } }
