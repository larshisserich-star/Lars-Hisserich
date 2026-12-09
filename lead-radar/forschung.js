/* forschung.js – Forschung als Faktor (keine eigene Seite): Zeile im Dashboard und Chip je Firma.
   Daten: Dokument forschung/branchen (OpenAlex + CORDIS, Stand im Dokument). Nur Anzeige, ändert keine Punktzahl. */
let FS=null, FSL=false;
function forschungLaden(){ if(FSL||typeof db==="undefined"||typeof loaded==="undefined"||!loaded) return; FSL=true;
  db.doc("forschung/branchen").get().then(s=>{ if(s.exists){ FS=s.data(); render() } }).catch(()=>{}) }
/* Einordnung: beide Trends (Forschungsanteil, EU-Förderanteil, 2023–2025 gegen 2020–2022) über/unter ±5 % */
function fsSignal(b){ const x=FS&&FS.branchen&&FS.branchen[b]; if(!x) return null; const p=v=>v==null?0:v>5?1:v<-5?-1:0, s=p(x.trend_anteil_pct)+p(x.eu_trend_anteil_pct);
  return s>=1?{sym:"▲",word:L("wächst","growing"),tip:L("Mehr Forschung und Förderung","More research and funding")}:s<=-1?{sym:"▼",word:L("schrumpft","shrinking"),tip:L("Weniger Forschung und Förderung","Less research and funding")}:{sym:"●",word:L("gemischt","mixed"),tip:L("Forschung und Förderung gehen auseinander oder bleiben gleich","Research and funding diverge or stay flat")} }
function forschungChip(f){ const s=fsSignal(f&&f.branche); return s?`<span class="chip fs-chip" title="${esc(s.tip)}">${L("Branche Forschung","Industry research")} ${s.sym} ${esc(s.word)}</span>`:"" }
function forschungStreifen(){ if(!FS||!FS.branchen) return "";
  const rows=BRANCHEN.filter(b=>FS.branchen[b]).map(b=>{ const s=fsSignal(b); return `<li class="fs-i"><b>${esc(lbl(b))}</b><span>${s.sym} ${esc(s.word)}</span></li>` }).join("");
  return `<section class="fs-strip" aria-label="${L("Forschung je Branche","Research by industry")}"><div class="fs-h"><b>${L("Forschung als Zukunftssignal","Research as a future signal")}</b><span class="small muted">${L("Stellvertreter aus OpenAlex und EU-Projekten, Stand ","Proxy from OpenAlex and EU projects, as of ")}${esc(fmtD(FS.stand||""))} · ${L("ändert keine Punktzahl","does not change any score")}</span></div><ul class="fs-l">${rows}</ul></section>` }
