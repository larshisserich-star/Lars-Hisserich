/* views.js – Seiten: Überblick, Themen-Ranking, Personen, Quellen; Profil-Dialog; render(). */
const TITEL={
  start:["Überblick","Wer sitzt wo, und wie viele Daten sind schon drin."],
  themen:["Themen-Ranking","Wer zu einem Thema am meisten bewegen kann, nach Koeffizient."],
  personen:["Personen","Alle Abgeordneten mit Bild, Gremien, Interessen und Lebenslauf an einem Ort."],
  quellen:["Quellen und Ausbau","Woher die Daten kommen, was fertig ist und was als Nächstes folgt."]};
function navHtml(){ const a=(v,t)=>`<a href="#${v}" data-v="${v}"${v===VIEW?' aria-current="page"':""}>${esc(t)}</a>`;
  return `<div class="navg first">Überblick</div>${a("start","Überblick")}<div class="navg">Ranking</div>${a("themen","Themen-Ranking")}
  <div class="navg">Daten</div>${a("personen","Personen")}${a("quellen","Quellen und Ausbau")}` }

const initialen=p=>((p.vorname||"?")[0]+(p.nachname||"?")[0]).toUpperCase();
const foto=(p,gross)=>{ const m=/^(fotos\/atlas-\d+\.jpg)@(\d+),(\d+)$/.exec(p.bild||""), c=gross?" l":"";
  if(!m) return `<div class="ph${c}">${esc(initialen(p))}</div>`;
  return `<div class="ph${c}" role="img" aria-label="${esc(p.name)}" style="background:url(${m[1]}) ${+m[2]*100/(ATLAS_C-1)}% ${+m[3]*100/(ATLAS_R-1)}%/${ATLAS_C*100}% ${ATLAS_R*100}%"></div>` };
const frChip=p=>`<span class="fr">${esc(FR_KURZ[p.fraktion]||p.fraktion||"–")}</span>`;
const kfBar=n=>`<div class="kf"><div class="bar"><i style="width:${n}%"></i></div><b>${n}</b></div>`;
const unter=p=>[p.fraktion,p.land,p.wahlkreis?"WK "+p.wahlkreis:"Liste",p.beruf].filter(Boolean).join(" · ");

/* ---------- Überblick ---------- */
function vStart(){ const n=P.length, bt=P.filter(p=>p.ebene==="bundestag");
  if(!loaded) return `<p class="muted">Daten werden geladen …</p>`;
  const kopf=!n?`<div class="empty"><h2>Die Datenbank ist leer</h2><p>Mit einem Klick werden alle ${nf((window.MDB||[]).length)} aktiven Bundestagsabgeordneten eingelesen: Name, Fraktion, Wahlkreis, Bild, Gremien, veröffentlichungspflichtige Angaben und Lebenslauf. Quelle: bundestag.de.</p>
    <p><button type="button" class="btn pri" data-act="import"${canWrite?"":" disabled"}>Bundestag einlesen</button></p><div class="prog" id="prog" hidden><i></i></div><p class="small muted" id="prog-t"></p></div>`:"";
  const fr=FRAKTIONEN.map(f=>[f,bt.filter(p=>p.fraktion===f).length]).filter(x=>x[1]);
  const mx=Math.max(1,...fr.map(x=>x[1]));
  const mitBild=bt.filter(p=>p.bild).length, mitAng=bt.filter(p=>(p.interessen||[]).length).length, mitHal=P.filter(p=>Object.keys(p.haltung||{}).length).length, mitRede=P.filter(p=>Object.keys(p.reden||{}).length).length;
  return kopf+(n?`<div class="grid g3">
    <div class="kpi"><div class="n">${nf(bt.length)}</div><div class="l">Abgeordnete im Bundestag</div></div>
    <div class="kpi"><div class="n">${nf(mitBild)}</div><div class="l">mit Bild</div></div>
    <div class="kpi"><div class="n">${nf(mitAng)}</div><div class="l">mit veröffentlichten Interessen</div></div>
    <div class="kpi"><div class="n">${nf(mitRede)}</div><div class="l">mit ausgewerteten Reden</div></div>
    <div class="kpi"><div class="n">${nf(mitHal)}</div><div class="l">mit Haltung zu einem Thema</div></div>
    <div class="kpi"><div class="n">${THEMEN.length}</div><div class="l">Themen mit Koeffizient</div></div></div>
  <div class="sect"><h2>Sitzverteilung</h2><span class="muted small">nach Fraktion</span></div>
  <div class="box">${fr.map(([f,c])=>`<div style="display:grid;grid-template-columns:120px 1fr 40px;gap:10px;align-items:center;padding:4px 0"><span>${esc(f)}</span><div class="bar"><i style="width:${Math.round(100*c/mx)}%"></i></div><b>${c}</b></div>`).join("")}</div>
  <div class="sect"><h2>Thema suchen</h2><span class="muted small">zum Beispiel Glücksspiel</span></div>
  <div class="tg">${THEMEN.map(t=>`<a class="chip" href="#themen" data-thema="${t.id}">${esc(t.name)}</a>`).join("")}</div>
  <p style="margin-top:18px"><button type="button" class="btn sm" data-act="import"${canWrite?"":" disabled"}>Bundestagsdaten neu einlesen</button> <span class="small muted">Notizen, Mitarbeiter und Haltungen bleiben erhalten.</span></p>
  <div class="prog" id="prog" hidden><i></i></div><p class="small muted" id="prog-t"></p>`:"") }

/* ---------- Themen-Ranking ---------- */
function rkRow(r,i,t){ const {p,k}=r, h=haltung(p,t);
  return `<div class="rk" data-p="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(p.name)} öffnen"><div class="no">${i+1}</div>${foto(p)}
  <div><div class="nm">${esc(p.name)} ${frChip(p)}${h!==null&&h!==0?` <span class="chip">${esc((HALTUNG.find(x=>x[0]===h)||[,""])[1])}</span>`:""}</div><div class="sub">${esc(unter(p))}</div>
  <div class="gr">${k.gruende.filter(g=>g.art!=="regierung").slice(0,4).map(g=>`<span class="chip">${esc(g.text)}</span>`).join("")}</div></div>${kfBar(k.punkte)}</div>` }
function vThemen(){ if(!P.length) return `<div class="empty">Noch keine Daten. Auf „Überblick“ den Bundestag einlesen.</div>`;
  const t=aktThema(), fl=p=>(!UI.fraktion||p.fraktion===UI.fraktion)&&(!UI.land||p.land===UI.land)&&p.ebene===UI.ebene, rk=ranking(t,fl);
  const laender=[...new Set(P.map(p=>p.land).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"de"));
  const top=rk.slice(0,S_DEF.top_n), anknuepf=rk.filter(r=>{ const h=haltung(r.p,t); return h!==null&&h>=KOEFF.haltung_min });
  const hat=rk.filter(r=>haltung(r.p,t)!==null).length;
  return `<div class="filt"><label>Thema<select id="f-thema">${opts(THEMEN.map(x=>[x.id,x.name]),UI.frei.trim()?"":UI.thema)}</select></label>
    <label>oder eigenes Stichwort<input id="f-frei" type="search" value="${esc(UI.frei)}" placeholder="z. B. Sportwetten, Wasserstoff" style="min-width:230px"></label>
    <label>Fraktion<select id="f-fr">${opts([["","alle"],...FRAKTIONEN],UI.fraktion)}</select></label>
    <label>Land<select id="f-land">${opts([["","alle"],...laender],UI.land)}</select></label></div>
  ${t.hinweis?`<div class="box warn" style="margin:12px 0"><b>Zuständigkeit:</b> ${esc(t.hinweis)}</div>`:""}
  <div class="sect"><h2>Größte Stakeholder</h2><span class="muted small">${nf(rk.length)} Personen mit Treffer zu ${esc(t.name)}. Koeffizient 0 bis 100.</span></div>
  ${top.length?top.map((r,i)=>rkRow(r,i,t)).join(""):`<div class="empty">Keine Person passt zu diesem Thema und Filter.</div>`}
  ${rk.length>top.length?`<p class="small muted" style="margin-top:8px">Zeigt die besten ${top.length} von ${nf(rk.length)}. Mit Fraktion oder Land eingrenzen.</p>`:""}
  <div class="sect"><h2>Mögliche Anknüpfungspunkte</h2><span class="muted small">Personen, die sich positiv zum Thema geäußert haben</span></div>
  ${anknuepf.length?anknuepf.map((r,i)=>rkRow(r,i,t)).join(""):`<div class="empty">${hat?"Niemand in diesem Ausschnitt ist als „eher dafür“ oder „klar dafür“ eingetragen.":"Noch leer. Reden und Aussagen sind noch nicht ausgewertet. Sobald der Reden-Lauf (siehe „Quellen und Ausbau“) Haltungen einträgt, erscheinen sie hier."}</div>`}
  <details class="box" style="margin-top:22px"><summary><b>So wird der Koeffizient gerechnet</b></summary>
  <p class="small" style="margin-top:8px">Punkte für Rolle in passenden Ausschüssen (Vorsitz ${KOEFF.rolle.vorsitz}, Sprecher ${KOEFF.rolle.sprecher}, Obleute ${KOEFF.rolle.obmann}, Mitglied ${KOEFF.rolle.mitglied}, Stellvertreter ${KOEFF.rolle.stellv}), für Stichworte in veröffentlichten Angaben (${KOEFF.nebentaetigkeit.je_treffer} je Treffer) und im Lebenslauf (${KOEFF.lebenslauf.je_treffer}), für Reden (${KOEFF.rede.je_rede} je Rede) und ${KOEFF.regierung.bonus} für Regierungsfraktionen. Summe geteilt durch ${KOEFF.norm}, höchstens 100. Alle Zahlen stehen in <code>config.js</code>. Es sind Annahmen, keine Messung.</p></details>` }

/* ---------- Personenliste ---------- */
function vPersonen(){ if(!P.length) return `<div class="empty">Noch keine Daten. Auf „Überblick“ den Bundestag einlesen.</div>`;
  const q=fold(UI.q), laender=[...new Set(P.map(p=>p.land).filter(Boolean))].sort((a,b)=>a.localeCompare(b,"de"));
  const l=P.filter(p=>p.ebene===UI.ebene&&(!UI.fraktion||p.fraktion===UI.fraktion)&&(!UI.land||p.land===UI.land)&&(!q||fold([p.name,p.wahlkreis,p.beruf,p.land].join(" ")).includes(q))).sort((a,b)=>a.nachname.localeCompare(b.nachname,"de")||a.vorname.localeCompare(b.vorname,"de"));
  const sz=S_DEF.liste_seite, max=Math.max(0,Math.ceil(l.length/sz)-1), s=Math.min(UI.seite,max), teil=l.slice(s*sz,s*sz+sz);
  return `<div class="filt"><label>Suche<input id="f-q" type="search" value="${esc(UI.q)}" placeholder="Name, Wahlkreis, Beruf" style="min-width:240px"></label>
    <label>Fraktion<select id="f-fr">${opts([["","alle"],...FRAKTIONEN],UI.fraktion)}</select></label><label>Land<select id="f-land">${opts([["","alle"],...laender],UI.land)}</select></label></div>
  <p class="small muted">${nf(l.length)} Personen</p>
  ${teil.map(p=>`<div class="rk" style="grid-template-columns:44px minmax(0,1fr) 150px" data-p="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(p.name)} öffnen">${foto(p)}<div><div class="nm">${esc(p.name)} ${frChip(p)}</div><div class="sub">${esc(unter(p))}</div></div>
    <div class="small muted">${(p.gremien||[]).filter(g=>/ausschuss/i.test(g.name)).length} Ausschüsse<br>${(p.interessen||[]).length?"Interessen veröffentlicht":"keine Angaben"}</div></div>`).join("")}
  ${max?`<p style="margin-top:14px" class="row"><button type="button" class="btn sm" data-seite="${s-1}"${s?"":" disabled"}>Zurück</button><span class="small muted">Seite ${s+1} von ${max+1}</span><button type="button" class="btn sm" data-seite="${s+1}"${s<max?"":" disabled"}>Weiter</button></p>`:""}` }

/* ---------- Quellen und Ausbau ---------- */
function vQuellen(){ const st={fertig:"fertig",geplant:"geplant"};
  return `<div class="sect" style="margin-top:0"><h2>Ebenen</h2></div>
  <table class="table"><thead><tr><th>Ebene</th><th>Stand</th><th>Quelle</th></tr></thead><tbody>${EBENEN.map(e=>`<tr><td><b>${esc(e.name)}</b></td><td><span class="chip">${st[e.status]}</span></td><td>${esc(e.quelle)}</td></tr>`).join("")}</tbody></table>
  <div class="sect"><h2>Was je Person kommt und woher</h2></div>
  <table class="table"><thead><tr><th>Feld</th><th>Stand</th><th>Quelle und Hinweis</th></tr></thead><tbody>
  <tr><td>Name, Fraktion, Land, Wahlkreis, Beruf</td><td><span class="chip">fertig</span></td><td>bundestag.de, XML-Schnittstelle (offene Daten)</td></tr>
  <tr><td>Bild</td><td><span class="chip">fertig</span></td><td>Foto von bundestag.de, verkleinert in sechs Bildsammlungen mitgeliefert (Artefakte laden keine fremden Bilder). Urheber und Nutzungsbedingungen des Bundestags vor einer Weitergabe prüfen.</td></tr>
  <tr><td>Gremien und Rollen</td><td><span class="chip">fertig</span></td><td>Ausschüsse mit Vorsitz, Obleuten, Mitgliedern; Parlamentariergruppen</td></tr>
  <tr><td>Interessen (Nebentätigkeiten, Verbände)</td><td><span class="chip">fertig</span></td><td>„Veröffentlichungspflichtige Angaben“ nach Abgeordnetengesetz, so wie die Person sie meldet</td></tr>
  <tr><td>Lebenslauf</td><td><span class="chip">fertig</span></td><td>Selbstauskunft der Abgeordneten auf bundestag.de</td></tr>
  <tr><td>E-Mail</td><td><span class="chip">Muster</span></td><td>${esc(MAIL_HINWEIS)}</td></tr>
  <tr><td>Mitarbeiter</td><td><span class="chip">manuell</span></td><td>Der Bundestag veröffentlicht keine Mitarbeiterlisten je Abgeordneten. Nur eintragen, was öffentlich auf Webseiten oder Büroseiten steht.</td></tr>
  <tr><td>Reden und Aussagen zum Thema</td><td><span class="chip">geplant</span></td><td>Plenarprotokolle (offene Daten) und DIP-Schnittstelle des Bundestags; Zuordnung zu Themen und Haltung (−2 bis +2) durch einen Lauf, jede Einstufung mit Fundstelle</td></tr>
  <tr><td>Bundesrat und Ministerien</td><td><span class="chip">geplant</span></td><td>Mitgliederlisten des Bundesrats, Organigramme der Ministerien; E-Mail-Muster je Haus sind dort einheitlich und lassen sich prüfen</td></tr></tbody></table>
  <p class="small muted" style="margin-top:12px">Regeln: Nichts wird verschickt. Zu Personen nur Öffentliches und Berufliches. Nichts erfinden: Was nicht belegt ist, bleibt leer oder ist als Muster gekennzeichnet. Ausbau-Anleitung in <code>lobby-radar/README.md</code>.</p>` }

/* ---------- Profil ---------- */
function profilHtml(){ const p=P.find(x=>x.id===DLG.id); if(!p) return "";
  const ausschuss=(p.gremien||[]).filter(g=>/ausschuss/i.test(g.name)), sonst=(p.gremien||[]).filter(g=>!/ausschuss/i.test(g.name));
  const li=g=>`<li>${safeUrl(g.url)?`<a href="${esc(g.url)}" target="_blank" rel="noopener">${esc(g.name)}</a>`:esc(g.name)} <span class="muted">· ${esc(g.rolle)}</span></li>`;
  const t=aktThema(), k=koeff(p,t);
  return `<div class="dhead"><div style="min-width:0"><h2 id="dlg-t">${esc(p.name)}</h2><p>${esc(unter(p))}</p></div><button type="button" class="x" data-close aria-label="Schließen">×</button></div>
  <div class="dbody"><div class="pdl"><div>${foto(p,true)}</div><div>
    <dl class="dl"><dt>Fraktion</dt><dd>${esc(p.fraktion)}</dd><dt>Partei</dt><dd>${esc(p.partei||"–")}</dd><dt>Mandat</dt><dd>${esc(p.gewaehlt||"–")}${p.wahlkreis?", Wahlkreis "+esc(p.wahlkreis):""}, ${esc(p.land||"")}</dd>
    <dt>Geboren</dt><dd>${esc(p.geboren||"–")}</dd><dt>Beruf</dt><dd>${esc(p.beruf||"–")}</dd>
    <dt>E-Mail</dt><dd>${p.email?`<a href="mailto:${esc(p.email)}">${esc(p.email)}</a> <span class="chip">${p.email_art==="muster"?"Muster, nicht bestätigt":"bestätigt"}</span>`:"–"}</dd>
    <dt>Links</dt><dd>${[safeUrl(p.profil)&&`<a href="${esc(p.profil)}" target="_blank" rel="noopener">Bundestag-Profil</a>`,safeUrl(p.homepage)&&`<a href="${esc(p.homepage)}" target="_blank" rel="noopener">Webseite</a>`,...(p.web||[]).filter(w=>safeUrl(w.url)).map(w=>`<a href="${esc(w.url)}" target="_blank" rel="noopener">${esc(w.titel)}</a>`)].filter(Boolean).join(" · ")||"–"}</dd></dl>
    ${t?`<h3>Koeffizient zu „${esc(t.name)}“</h3>${kfBar(k.punkte)}<div class="gr">${k.gruende.map(g=>`<span class="chip">${esc(g.text)} · ${Math.round(g.pkt)} Pkt</span>`).join("")||'<span class="muted small">Kein Treffer.</span>'}</div>`:""}
    <h3>Gremien</h3><ul class="small" style="margin:0;padding-left:18px">${ausschuss.map(li).join("")||"<li class='muted'>keine Ausschüsse</li>"}</ul>
    ${sonst.length?`<details style="margin-top:6px"><summary class="small muted">${sonst.length} weitere Gremien und Parlamentariergruppen</summary><ul class="small" style="margin:6px 0 0;padding-left:18px">${sonst.map(li).join("")}</ul></details>`:""}
    <h3>Interessen (veröffentlichungspflichtige Angaben)</h3>
    ${(p.interessen||[]).length?(p.interessen).map(i=>`<p class="small" style="margin:0 0 6px"><b>${esc(i.abschnitt)}</b><br>${esc(i.text).replace(/\n/g,"<br>")}</p>`).join(""):`<p class="small muted">Keine Angaben veröffentlicht.</p>`}
    <h3>Lebenslauf</h3><div class="tx">${esc(p.bio||"Kein Lebenslauf veröffentlicht.")}</div>
    <h3>Mitarbeiter (öffentlich bekannt)</h3>
    <ul class="small" style="margin:0 0 6px;padding-left:18px">${(p.mitarbeiter||[]).map((m,i)=>`<li>${esc(m.name)}${m.funktion?" · "+esc(m.funktion):""}${m.quelle?` <span class="muted">· ${esc(m.quelle)}</span>`:""} <button type="button" class="btn sm" data-ma-del="${i}" aria-label="Entfernen">${I.x}</button></li>`).join("")||"<li class='muted'>noch keine eingetragen</li>"}</ul>
    <div class="row"><input id="ma-n" type="text" placeholder="Name" style="min-height:36px"><input id="ma-f" type="text" placeholder="Funktion" style="min-height:36px"><input id="ma-q" type="text" placeholder="Quelle (Link)" style="min-height:36px"><button type="button" class="btn sm" data-ma-add>Eintragen</button></div>
    <h3>Notiz</h3><textarea id="p-notiz" rows="3" style="width:100%;border:1px solid var(--line);border-radius:var(--r-m);padding:8px 10px;background:var(--card)" placeholder="Eigene Notizen zur Person">${esc(p.notiz||"")}</textarea>
    <p style="margin-top:8px"><button type="button" class="btn pri sm" data-notiz-save>Notiz speichern</button></p>
  </div></div></div>` }
function openDlg(o){ DLG=o; $("#dlg-c").innerHTML=profilHtml(); const d=$("#dlg"); if(!d.open) d.showModal(); const sc=d.querySelector(".dbody"); if(sc) sc.scrollTop=0 }

/* ---------- Rendern ---------- */
function render(){ const v=TITEL[VIEW]?VIEW:"start"; VIEW=v;
  $("#nav").innerHTML=navHtml(); $("#v-title").textContent=TITEL[v][0]; $("#v-sub").textContent=TITEL[v][1]; $("#crumb").textContent=TITEL[v][0];
  const f={start:vStart,themen:vThemen,personen:vPersonen,quellen:vQuellen}[v]; const keep=document.activeElement&&document.activeElement.id;
  $("#view").innerHTML=render.msg?`<p class="hint warn">${esc(render.msg)}</p>`:f();
  if(keep&&["f-frei","f-q"].includes(keep)){ const el=document.getElementById(keep); if(el){ el.focus(); el.setSelectionRange?.(el.value.length,el.value.length) } }
  if(DLG&&$("#dlg").open) $("#dlg-c").innerHTML=profilHtml() }
