/* forschung.js – Seite „Forschung“: Zukunftssignal je Branche aus offenen Daten (OpenAlex, CORDIS).
   Daten: Dokument forschung/branchen der Artefakt-Datenbank (wird nur gelesen, nie von der Seite geschrieben). */
const FO={doc:undefined,started:false}; /* doc: undefined = lädt, null = fehlt, Objekt = da */
const FO_SCHWELLE=5; /* ±5 % gilt als „stabil“ */
const foDir=v=>typeof v!=="number"||!isFinite(v)?0:v>FO_SCHWELLE?1:v<-FO_SCHWELLE?-1:0;
const foArrow=d=>d>0?"▲":d<0?"▼":"●";
const foWord=d=>d>0?L("wächst","growing"):d<0?L("schrumpft","shrinking"):L("stabil","stable");
const foPct=v=>typeof v!=="number"||!isFinite(v)?"–":(v>0?"+":v<0?"−":"")+(LANG==="en"?Math.abs(v).toFixed(1):Math.abs(v).toFixed(1).replace(".",","))+" %";
const foNum=v=>typeof v!=="number"||!isFinite(v)?"–":nf(Math.round(v*10)/10);
/* Einordnung regelbasiert aus beiden Trends: [Satz, Stärke] */
function foRule(a,e){
  if(a>0&&e>0) return [L("Mehr Forschung und mehr Förderung: Zukunftssignal stark","More research and more funding: strong future signal"),"hoch"];
  if(a>0&&e===0) return [L("Mehr Forschung, Förderung gleichbleibend: Zukunftssignal gut","More research, funding steady: good future signal"),"hoch"];
  if(a>0&&e<0) return [L("Mehr Forschung, aber weniger Förderung: Signal gemischt","More research but less funding: mixed signal"),"mittel"];
  if(a===0&&e>0) return [L("Forschung gleichbleibend, mehr Förderung: Signal solide","Research steady, more funding: solid signal"),"mittel"];
  if(a===0&&e===0) return [L("Forschung und Förderung gleichbleibend: Signal neutral","Research and funding steady: neutral signal"),"mittel"];
  if(a===0&&e<0) return [L("Forschung gleichbleibend, weniger Förderung: Signal schwach","Research steady, less funding: weak signal"),"niedrig"];
  if(a<0&&e>0) return [L("Weniger Forschung, aber mehr Förderung: Signal gemischt","Less research but more funding: mixed signal"),"mittel"];
  if(a<0&&e===0) return [L("Weniger Forschung, Förderung gleichbleibend: Signal schwach","Less research, funding steady: weak signal"),"niedrig"];
  return [L("Weniger Forschung und weniger Förderung: Zukunftssignal schwach","Less research and less funding: weak future signal"),"niedrig"] }
const foLevel=s=>({hoch:L("Signal stark","Signal strong"),mittel:L("Signal gemischt","Signal mixed"),niedrig:L("Signal schwach","Signal weak")}[s]);
const foChip=(a,e)=>{ const [t,s]=foRule(a,e); return `<span class="chip fo-lv fo-${s}">${s==="hoch"?I.check:s==="niedrig"?I.x:I.dot}${esc(foLevel(s))}</span>` };

async function forschungInit(){
  if(FO.started||!db) return; FO.started=true;
  try{ const d=await db.doc("forschung/branchen").get(); FO.doc=d&&d.exists?(d.data()||null):null }catch(e){ FO.doc=null }
  if(VIEW==="forschung") render() }

function foSeries(o,key){ return Object.keys(o&&o[key]||{}).map(Number).filter(isFinite).sort((a,b)=>a-b).map(y=>[y,o[key][y]]) }

/* Verlauf: Linie = Artikelanteil pro 1000, Balken = EU-Projekte je Jahr */
function foSpark(b,name){
  const pub=foSeries(b,"anteil_pro_tausend"), eu=foSeries(b,"eu_projekte_je_jahr");
  const years=[...new Set([...pub,...eu].map(x=>x[0]))].sort((a,b)=>a-b); if(!years.length) return `<p class="empty">${L("Kein Verlauf vorhanden.","No history available.")}</p>`;
  const W=320,H=130,pl=8,pr=8,pt=12,pb=22, iw=W-pl-pr, ih=H-pt-pb, n=years.length, step=iw/n, X=i=>pl+step*(i+.5);
  const maxE=Math.max(1,...eu.map(x=>x[1])), maxP=Math.max(0.001,...pub.map(x=>x[1])), minP=Math.min(...pub.map(x=>x[1]),maxP);
  const bars=eu.map(([y,v])=>{ const i=years.indexOf(y), h=v/maxE*ih*.7; return `<rect class="fo-bar" x="${(X(i)-step*.3).toFixed(1)}" y="${(pt+ih-h).toFixed(1)}" width="${(step*.6).toFixed(1)}" height="${h.toFixed(1)}" rx="2"/>` }).join("");
  const pts=pub.map(([y,v])=>[X(years.indexOf(y)),pt+ih-((v-minP*.9)/((maxP-minP*.9)||1))*ih*.92]);
  const line=pts.length?`<polyline class="fo-line" points="${pts.map(p=>p[0].toFixed(1)+","+p[1].toFixed(1)).join(" ")}"/>`+pts.map(p=>`<circle class="fo-pt" cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="2.6"/>`).join(""):"";
  const lab=years.map((y,i)=>(i===0||i===n-1||y%2===0&&n<=10&&false)?`<text class="fo-ax" x="${X(i).toFixed(1)}" y="${H-6}" text-anchor="middle">${y}</text>`:"").join("");
  const desc=L(`Verlauf ${years[0]} bis ${years[n-1]}: Linie Artikelanteil pro 1000 Artikel, Balken EU-Projekte je Jahr`,`Trend ${years[0]} to ${years[n-1]}: line = articles per 1000, bars = EU projects per year`);
  return `<svg class="fo-svg" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(lbl(name)+": "+desc)}"><line class="fo-base" x1="${pl}" x2="${W-pr}" y1="${pt+ih}" y2="${pt+ih}"/>${bars}${line}${lab}</svg>
  <div class="fo-leg"><span><i class="fo-k fo-kl"></i>${L("Artikel je 1000 (Linie)","Articles per 1000 (line)")}</span><span><i class="fo-k fo-kb"></i>${L("EU-Projekte (Balken)","EU projects (bars)")}</span></div>` }

/* Radar: x = Forschungsanteil, y = EU-Förderanteil (Wurzel-ähnliche Skala, damit IT nicht alles quetscht) */
function foRadar(rows){
  const W=640,H=400,pl=56,pr=24,pt=22,pb=46, iw=W-pl-pr, ih=H-pt-pb;
  const sx=v=>{ const t=Math.sign(v)*Math.log1p(Math.abs(v)/12); return t }, xs=rows.map(r=>sx(r.a)), ys=rows.map(r=>r.e);
  let x0=Math.min(-sx(20),...xs), x1=Math.max(sx(60),...xs), y0=Math.min(-25,...ys), y1=Math.max(25,...ys);
  x0-=.1; x1+=.15; y0-=5; y1+=5;
  const X=v=>pl+(sx(v)-x0)/(x1-x0)*iw, Y=v=>pt+(1-(v-y0)/(y1-y0))*ih, Xz=X(0), Yz=Y(0);
  const ticksX=[-20,0,25,50,100,200].filter(v=>sx(v)>=x0&&sx(v)<=x1), ticksY=[-20,0,20,40].filter(v=>v>=y0&&v<=y1);
  const grid=ticksX.map(v=>`<line class="fo-g" x1="${X(v).toFixed(1)}" x2="${X(v).toFixed(1)}" y1="${pt}" y2="${pt+ih}"/><text class="fo-lb" x="${X(v).toFixed(1)}" y="${H-26}" text-anchor="middle">${v>0?"+":v<0?"−":""}${Math.abs(v)} %</text>`).join("")
   +ticksY.map(v=>`<line class="fo-g" x1="${pl}" x2="${W-pr}" y1="${Y(v).toFixed(1)}" y2="${Y(v).toFixed(1)}"/><text class="fo-lb" x="${pl-8}" y="${(Y(v)+4).toFixed(1)}" text-anchor="end">${v>0?"+":v<0?"−":""}${Math.abs(v)} %</text>`).join("");
  const stable=`<rect class="fo-stable" x="${(X(-FO_SCHWELLE)).toFixed(1)}" y="${pt}" width="${(X(FO_SCHWELLE)-X(-FO_SCHWELLE)).toFixed(1)}" height="${ih}"/><rect class="fo-stable" x="${pl}" y="${Y(FO_SCHWELLE).toFixed(1)}" width="${iw}" height="${(Y(-FO_SCHWELLE)-Y(FO_SCHWELLE)).toFixed(1)}"/>`;
  const axes=`<line class="fo-ax0" x1="${Xz.toFixed(1)}" x2="${Xz.toFixed(1)}" y1="${pt}" y2="${pt+ih}"/><line class="fo-ax0" x1="${pl}" x2="${W-pr}" y1="${Yz.toFixed(1)}" y2="${Yz.toFixed(1)}"/>`;
  const q=`<text class="fo-q" x="${W-pr-6}" y="${pt+16}" text-anchor="end">${L("mehr Forschung, mehr Förderung","more research, more funding")}</text><text class="fo-q" x="${pl+6}" y="${pt+ih-8}">${L("weniger, weniger","less, less")}</text>`;
  const dots=rows.map((r,i)=>{ const cx=X(r.a), cy=Y(r.e), d=foDir(r.a), s=foRule(foDir(r.a),foDir(r.e))[1], k=11;
    const sh=s==="hoch"?`<circle r="${k}" class="fo-d fo-d-hoch"/>`:s==="niedrig"?`<rect x="${-k}" y="${-k}" width="${2*k}" height="${2*k}" rx="3" class="fo-d fo-d-niedrig"/>`:`<path d="M0 ${-k-2}L${k+2} 0L0 ${k+2}L${-k-2} 0Z" class="fo-d fo-d-mittel"/>`;
    return `<g transform="translate(${cx.toFixed(1)} ${cy.toFixed(1)})"><title>${esc(lbl(r.name)+": "+foPct(r.a)+" / "+foPct(r.e))}</title>${sh}<text class="fo-n" text-anchor="middle" dy="4">${i+1}</text></g>` }).join("");
  return `<svg class="fo-radar" viewBox="0 0 ${W} ${H}" role="img" aria-label="${esc(L("Forschungs-Radar: Entwicklung des Forschungsanteils (waagerecht) gegen Entwicklung des EU-Förderanteils (senkrecht), sechs Branchen","Research radar: change in research share (horizontal) versus change in EU funding share (vertical), six industries"))}">${stable}${grid}${axes}${q}${dots}
   <text class="fo-ttl" x="${(pl+iw/2).toFixed(1)}" y="${H-6}" text-anchor="middle">${L("Entwicklung Forschungsanteil (Artikel je 1000)","Change in research share (articles per 1000)")}</text>
   <text class="fo-ttl" transform="translate(13 ${(pt+ih/2).toFixed(1)}) rotate(-90)" text-anchor="middle">${L("Entwicklung EU-Förderanteil","Change in EU funding share")}</text></svg>` }

function vForschung(){
  const d=FO.doc;
  const head=`<section class="fo"><div class="tafel fo-head"><div class="thead"><p>${L("Hier steht, wie viel wissenschaftliche Forschung und EU-Förderung es zu jeder Branche gibt und ob der Anteil steigt. Das ist nur ein Stellvertreter-Signal für die Zukunftsfähigkeit einer Branche, kein Urteil über einzelne Firmen.","This shows how much scientific research and EU funding each industry gets and whether its share is rising. It is only a proxy signal for an industry's future viability, not a verdict on single companies.")}</p></div></div>`;
  if(d===undefined) return head+`<p class="empty fo-load">${L("Daten werden geladen …","Loading data …")}</p></section>`;
  const br=d&&d.branchen&&typeof d.branchen==="object"?d.branchen:null, names=br?Object.keys(br):[];
  if(!names.length) return head+`<div class="tafel"><div class="tbody"><p><b>${L("Noch keine Forschungsdaten da.","No research data yet.")}</b></p><p class="muted">${L("Sobald die Auswertung von OpenAlex und CORDIS in der Datenbank liegt (Dokument forschung/branchen), erscheint sie hier.","As soon as the OpenAlex and CORDIS evaluation is stored in the database (document forschung/branchen), it appears here.")}</p></div></div></section>`;
  const order=BRANCHEN.filter(n=>names.includes(n)).concat(names.filter(n=>!BRANCHEN.includes(n)));
  const rows=order.map(n=>{ const b=br[n]||{}; return {name:n,b,a:+b.trend_anteil_pct||0,e:+b.eu_trend_anteil_pct||0,da:foDir(+b.trend_anteil_pct||0),de:foDir(+b.eu_trend_anteil_pct||0)} });
  const stand=d.stand?`<span class="chip">${I.clock}${L("Stand","As of")} ${esc(fmtD(d.stand))}</span>`:"";
  const radar=`<div class="rd fo-rd"><div class="thead"><h2>${L("Forschungs-Radar","Research radar")}</h2><p>${L("Waagerecht: Forschungsanteil 2023–2025 gegen 2020–2022. Senkrecht: EU-Förderanteil im selben Vergleich. Je weiter oben rechts, desto stärker das Zukunftssignal.","Horizontal: research share 2023–2025 versus 2020–2022. Vertical: EU funding share, same comparison. The further up and right, the stronger the future signal.")} ${stand}</p></div>
    <div class="fo-rdbody"><div class="fo-svgw">${foRadar(rows)}</div>
    <ol class="fo-list">${rows.map((r,i)=>{ const [t,s]=foRule(r.da,r.de); return `<li><span class="fo-no">${i+1}</span><div><b>${esc(lbl(r.name))}</b> ${foChip(r.da,r.de)}
      <div class="fo-tr"><span>${L("Forschung","Research")} ${foArrow(r.da)} ${foWord(r.da)} (${foPct(r.a)})</span><span>${L("EU-Förderung","EU funding")} ${foArrow(r.de)} ${foWord(r.de)} (${foPct(r.e)})</span></div>
      <div class="small">${esc(t)}</div></div></li>` }).join("")}</ol></div>
    <p class="fo-keys">${L("Symbole: ● Kreis = Signal stark, ◆ Raute = gemischt oder neutral, ■ Quadrat = schwach. ▲ steigt, ▼ sinkt, ● stabil (innerhalb ±5 %). Grau hinterlegt: stabiler Bereich.","Symbols: ● circle = strong signal, ◆ diamond = mixed or neutral, ■ square = weak. ▲ rising, ▼ falling, ● stable (within ±5%). Shaded: stable zone.")}</p></div>`;
  const cards=rows.map(r=>{ const b=r.b, nF=F.filter(f=>!f._out&&f.branche===r.name).length, [t]=foRule(r.da,r.de);
    return `<article class="tafel fo-card"><div class="thead"><h3>${esc(lbl(r.name))}</h3><p>${esc(t)}</p></div><div class="tbody">
      ${foSpark(b,r.name)}
      <dl class="fo-nums"><div><dt>${L("Artikel 2023–2025","Articles 2023–2025")}</dt><dd>${foNum(b.letzte3)} <small>${L("davor","before")} ${foNum(b.davor3)}</small> <b>${foArrow(foDir(+b.trend_menge_pct))} ${foPct(b.trend_menge_pct)}</b></dd></div>
      <div><dt>${L("Anteil an allen Artikeln","Share of all articles")}</dt><dd><b>${foArrow(r.da)} ${foPct(b.trend_anteil_pct)}</b> <small>${foWord(r.da)}</small></dd></div>
      <div><dt>${L("EU-Projekte 2023–2025","EU projects 2023–2025")}</dt><dd>${foNum(b.eu_letzte3)} <small>${L("davor","before")} ${foNum(b.eu_davor3)}</small> <b>${foArrow(r.de)} ${foPct(b.eu_trend_anteil_pct)}</b></dd></div></dl>
      <details class="fo-suche"><summary>${L("Suchbegriffe (Transparenz)","Search terms (transparency)")}</summary><code>${esc(b.suche||"–")}</code></details>
      <a class="btn fo-fl" href="#zielfirmen">${L("Firmen dieser Branche","Companies in this industry")} <span class="chip">${nF}</span></a></div></article>` }).join("");
  const hint=`<div class="tafel fo-hint"><div class="tbody"><b>${L("Wie das in die Punktzahl eingehen könnte","How this could enter the score")}</b><p class="small muted">${L("Nur ein Gedanke: Ein Zuschlag auf „Timing“ für Firmen in Branchen mit starkem Signal. Heute ändert diese Seite keine Punktzahl.","Just an idea: a bonus on “timing” for companies in industries with a strong signal. Today this page changes no score.")}</p></div></div>`;
  const nicht=`<div class="tafel fo-not"><div class="thead"><h2>${I.q} ${L("Was diese Zahlen nicht zeigen","What these numbers do not show")}</h2></div><div class="tbody"><ul>
    <li>${L("Suchbegriffe sind nur ein Stellvertreter. Sie fassen eine Branche nie ganz.","Search terms are only a proxy. They never capture an industry completely.")}</li>
    <li>${L("Die Zahlen von OpenAlex für das letzte Jahr können durch verspätete Erfassung unvollständig sein.","OpenAlex figures for the latest year can be incomplete because of delayed indexing.")}</li>
    <li>${L("KI-Begriffe wachsen überall stark. Das hebt Branchen, die viel über KI forschen.","AI terms are growing strongly everywhere. This lifts industries that research a lot on AI.")}</li>
    <li>${L("EU-Projekte zeigen nur geförderte Forschung, keine Forschung der Firmen selbst.","EU projects show only funded research, not research done by companies themselves.")}</li>
    <li>${L("Patentdaten sind nicht enthalten.","Patent data are not included.")}</li>
    <li>${L("Eine Branche ist nicht eine Firma: Bei Mittelstandsfirmen sind die Firmendaten zu dünn, deshalb gilt das Signal nur für die Branche.","An industry is not a company: for mid-sized firms company data are too thin, so the signal holds for the industry only.")}</li></ul>
    <p class="small muted">${L("Quellen","Sources")}: ${esc(d.quelle_publikationen||"OpenAlex")}; ${esc(d.quelle_projekte||"CORDIS")}.</p></div></div>`;
  return head+radar+`<div class="fo-grid">${cards}</div>`+nicht+hint+`</section>` }
