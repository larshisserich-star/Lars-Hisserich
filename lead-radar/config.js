/* ============================================================
   config.js – ALLE Stellschrauben des JLU Lead-Radar an einem Ort.
   Wer etwas an Regeln, Modellen, Angeboten oder Standardwerten ändern will,
   ändert es HIER. Kein anderer Code muss dafür gelesen werden.
   ============================================================ */
/* ---------- Regeln (fest) ---------- */
const GEW={fit:.35,region:.25,size:.15,evidence:.15,timing:.10};
const KRIT=[["fit","Passung zur Professur","Fit with the professorship"],["region","Nähe zu Mittelhessen","Proximity to Central Hesse"],["size","Größe","Size"],["evidence","Qualität der Belege","Quality of evidence"],["timing","Zeitpunkt","Timing"]];
const REGIONEN=["Mittelhessen","Rhein-Main","Südhessen","Nordhessen","Osthessen"];
const BRANCHEN=["Maschinenbau","Automotive","Industrie und Fertigung","Pharma, Chemie und Medizintechnik","IT und Software","B2B-Dienstleistung","Sonstige"];
const BEREICHE=["HR","Vertrieb","Geschäftsführung"];
const STUFEN=["Angesprochen","Im Gespräch","Angebot besprochen","Zusage","Geparkt"];
const KSTAT=["Noch nicht angeschrieben","Angeschrieben","Nachgefasst","Antwort erhalten","Gespräch vereinbart","Absage"];
const TR={"Mittelhessen":"Central Hesse","Rhein-Main":"Rhine-Main","Südhessen":"Southern Hesse","Nordhessen":"Northern Hesse","Osthessen":"Eastern Hesse","Maschinenbau":"Mechanical engineering","Industrie und Fertigung":"Industry and manufacturing","Pharma, Chemie und Medizintechnik":"Pharma, chemicals and medtech","IT und Software":"IT and software","B2B-Dienstleistung":"B2B services","Sonstige":"Other",
  "Vertrieb":"Sales","Geschäftsführung":"Management","Angesprochen":"Contacted","Im Gespräch":"In conversation","Angebot besprochen":"Offer discussed","Zusage":"Committed","Geparkt":"Parked",
  "Noch nicht angeschrieben":"Not contacted yet","Angeschrieben":"Contacted","Nachgefasst":"Followed up","Antwort erhalten":"Reply received","Gespräch vereinbart":"Call scheduled","Absage":"Declined"};
const lbl=v=>LANG==="en"?(TR[v]||v):v;
const STATUS=()=>[["ziel",L("Zielfirma","Target company")],["shortlist","Shortlist"],["kontakt",L("Im Kontakt","In contact")],["wv",L("Wiedervorlage (30 Tage)","Resubmission (30 days)")],["nein",L("Nicht interessant","Not interested")],["abgelehnt",L("Hat abgelehnt","Declined")],["partner",L("Schon Partner","Already a partner")]];
const ANG={talent:[["Talentvermittlung","Ihre offene Stelle ist schneller besetzt: Sie sehen nur vorausgewählte Kandidatinnen und Kandidaten für Praktikum und Direkteinstieg, statt viele Bewerbungen selbst zu sichten."],["Talent placement","Your open position is filled faster: you only see pre-selected candidates for internships and direct entry instead of sifting through many applications yourself."]],
  vortraege:[["Gastvorträge","Talentierte Studierende kennen Ihr Unternehmen, bevor sie sich bewerben, und Sie sind nicht erst die zweite Wahl nach den bekannten Namen."],["Guest lectures","Talented students know your company before they apply, so you are not second choice after the well-known names."]],
  master:[["Praxisrelevante Masterarbeiten","Eine Frage, für die im Alltag die Zeit fehlt, wird unter Betreuung der Professur beantwortet, ohne dass Sie dafür eine Stelle schaffen."],["Practice-oriented master's theses","A question you never have time for gets answered under the chair's supervision, without creating a position for it."]],
  academy:[["Marketing Academy","Ihr Verkaufsteam arbeitet mit aktuellem Wissen aus der Vertriebsforschung statt mit dem Stand von vor einigen Jahren, zum Beispiel in Vorträgen zu Vertriebsmanagement und persönlichem Verkauf."],["Marketing Academy","Your sales team works with current sales research instead of what was state of the art a few years ago, for example in talks on sales management and personal selling."]],
  insights:[["Marketing Insights","Sie steuern Ihren Vertrieb mit Daten statt mit Bauchgefühl: eine Studie, die genau Ihre Frage zu Verkaufsteam, Kundenansprache oder Vertriebssteuerung beantwortet."],["Marketing Insights","You steer your sales organisation with data instead of gut feeling: a study that answers exactly your question on sales team, customer approach or sales management."]],
  lab:[["Marketing Innovation Lab","Rund 20 abschlussnahe Studierende erarbeiten in etwa vier Monaten Daten und Lösungen zu einer Vertriebsfrage von Ihnen, Ergebnisse, für die ein eigenes Team lange bräuchte."],["Marketing Innovation Lab","About 20 students close to graduation spend roughly four months building data and solutions for a sales question of yours, results that would take your own team a long time."]]};
const ANG_ZU={HR:["talent","vortraege","master"],Vertrieb:["academy","insights","lab"],"Geschäftsführung":["insights","lab","academy"]};
/* KI-Modelle auf der Seite: Sonnet denkt und schreibt, Haiku für schnelle Massenaufgaben (günstig). Fällt ein Modell aus, nimmt die Plattform die passende Stufe. */
const MODELL={denken:{model:"claude-sonnet-5-5",modelTier:"default",effort:"high"},schreiben:{model:"claude-sonnet-5-5",modelTier:"default",effort:"medium"},schnell:{model:"claude-haiku-5-5",modelTier:"quick",effort:"low"}};


/* Standardwerte der Automatik (werden von einstellungen/automatik in der Datenbank überschrieben) */
const A_DEF={pausiert:false,neue_firmen_pro_tag:6,region_ziel:25,tiefen_pro_tag:3,longlist_min:3.5,shortlist_modus:"vorschlag",shortlist_schwelle:4,kontakte_pro_firma:1,entwurf_sprache:"de",entwurf_kanal:"auto",ki_entwuerfe:true,nachfassen_tage:7,gmail_entwuerfe:false,antworten_pruefen:false,sim_aktiv:true,sim_tageslimit:20,sim_training_pro_lauf:25,ab_test:true,lernen_in_rangliste:true};

/* Folgemails: höchstens nachfass_max Nachfassen je Person; 2. Nachfassen nachfass2_tage nach dem 1.; Wiedervorlage ohne genanntes Datum nach wv_tage. (1. Nachfassen: A_DEF.nachfassen_tage) */
const FOLGE={nachfass_max:2,nachfass2_tage:14,wv_tage:60};

/* Simulation: Personas wie in der Forschung (Anteil = Häufigkeit), Antwortverhalten und Annahmen.
   WICHTIG: Was das System aus der Simulation lernt, kann nur so gut sein wie diese Annahmen. Echte Antworten korrigieren sie (LERNEN.gewicht_echt). */
const SIM={
  domain:".test",                      /* Fake-Adressen: vorname.nachname@firma.test – .test ist reserviert, darüber geht nie eine Mail raus */
  marke:["generiert – nicht von der echten Person","generated – not from the real person"],
  personas:[
    {typ:"vielbeschaeftigt",anteil:.35,beschreibung:"Volles Postfach, liest nur Betreff und erste Zeilen",basis:{keine:.75,absage:.08,spaeter:.07,rueckfrage:.05,interesse:.04,termin:.01}},
    {typ:"offen",anteil:.20,beschreibung:"Offen für Hochschulkooperation, sucht Nachwuchs",basis:{keine:.35,absage:.05,spaeter:.10,rueckfrage:.20,interesse:.20,termin:.10}},
    {typ:"skeptisch",anteil:.20,beschreibung:"Fragt nach Aufwand und Nutzen, misstraut Werbung",basis:{keine:.50,absage:.20,spaeter:.05,rueckfrage:.15,interesse:.08,termin:.02}},
    {typ:"nicht_zustaendig",anteil:.15,beschreibung:"Falsche Person, verweist weiter oder antwortet nicht",basis:{keine:.55,absage:.05,spaeter:.0,rueckfrage:.05,interesse:.0,termin:.0,falsche_person:.35}},
    {typ:"spaeter",anteil:.10,beschreibung:"Grundsätzlich interessiert, aber gerade keine Zeit",basis:{keine:.30,absage:.05,spaeter:.50,rueckfrage:.08,interesse:.05,termin:.02}}],
  /* Annahmen, wie Mail-Qualität und Passung die Chancen verschieben (Faktor auf positive Ergebnisse) */
  annahmen:{qualitaet_ab_8:1.4,qualitaet_unter_6:.6,angebot_passt_zum_bereich:1.3,konkreter_aufhaenger:1.3,mittelhessen:1.15},
  antwort_nach_tagen:[0,3],            /* simulierte Antworten kommen 0–3 Tage nach dem Versand */
  max_runden:4,                        /* höchstens so viele Hin-und-her-Nachrichten pro Gespräch */
  /* Erweiterung Autonomie-Test (nur Simulation, alles Annahmen; Skript W und prompts/simulation.md Schritte 2a–2c, 3, 8, 9) */
  adresse:{ok:.92,unsicher:.05,ungueltig:.03},      /* Adressprüfung vor Versand (Würfel): ungültig = nicht senden, nächste Person */
  kritiker_min:6,                                   /* Kritiker (Haiku) unter dieser Punktzahl 0–10: einmal neu schreiben, danach nehmen */
  neue_ergebnisse:{abwesend:.06,unzustellbar:.03},  /* Anteil am Antwort-Würfel; die übrigen Ergebnisse werden entsprechend verkleinert */
  abwesend_tage:[3,14],                             /* Rückkehr der Abwesenheitsnotiz in so vielen Tagen; Wiedervorlage = Rückkehr + 2 Tage */
  saison:[                                          /* Antwortfaktor je Zeitraum (von/bis als MM-TT); erster Treffer gilt, sonst normal 1,0 */
    {von:"12-24",bis:"01-06",faktor:.5,text:"Ferien zwischen den Jahren"},
    {von:"03-18",bis:"03-31",faktor:.8,text:"Quartalsende"},
    {von:"06-17",bis:"06-30",faktor:.8,text:"Quartalsende"},
    {von:"09-17",bis:"09-30",faktor:.8,text:"Quartalsende"},
    {von:"12-10",bis:"12-23",faktor:.8,text:"Quartalsende"},
    {von:"07-01",bis:"08-31",faktor:.85,text:"Sommerferien"},
    {von:"04-13",bis:"04-24",faktor:1.1,text:"Semesterstart Sommersemester"},
    {von:"10-12",bis:"10-23",faktor:1.1,text:"Semesterstart Wintersemester"}],
  saison_normal:1.0,
  kapazitaet:{teams:6,max_laufende_gespraeche:8},   /* ab teams-1 Zusagen: Tageslimit halbieren; ab teams: Versand für Bereiche mit Projektaussicht anhalten */
  tageslimit:20,                                    /* Obergrenze je Tag, wenn einstellungen/automatik fehlt (Standard: A_DEF.sim_tageslimit) */
  grenzen_test:{tag:"Freitag",lauf:"16:43",stufen:["Nur Entwurf, Mensch sendet","Entwurf direkt im Postfach, Mensch sendet","Versand nach Freigabe je Mail","Versand automatisch bis Tageslimit"]}
};

/* Lernen aus Ergebnissen (Simulation und echt). Siehe docs/ARCHITEKTUR.md → Lernen. */
const LERNEN={
  erfolg:{termin:1,interesse:1,rueckfrage:.5,spaeter:.2,keine:0,absage:0,falsche_person:0},
  gewicht_echt:5,                      /* eine echte Antwort zählt so viel wie 5 simulierte */
  glaettung:20,                        /* k: so viele „Durchschnittskontakte“ werden je Merkmal dazugerechnet, damit wenig Daten wenig bewirken */
  faktor:.6,                           /* wie stark die relative Abweichung in Punkte umgerechnet wird */
  max_zuschlag:.5,                     /* Lernzuschlag höchstens ±0,5 Punkte */
  merkmale:["branche","region","groesse","bereich","aufhaenger_typ","angebot"],
  min_n:5                              /* Merkmalswerte mit weniger Kontakten werden im Lernstand nur grau gezeigt */
};

/* Mail-Baukasten (baukasten.js): Personen-Koeffizient 0–100, Tempo der Automatik, Phrasenbibliothek.
   Koeffizient = Summe aus Gewicht × Wert (Wert 0 bis 1). Die Gewichte müssen zusammen 100 ergeben. Fehlt eine Angabe, zählt `neutral` und die Seite sagt „keine Angabe, neutral“. */
const BAUKASTEN={
  koeff:{passung:25,quelle:15,chance:20,firma:20,aktuell:10,forschung:10},
  neutral:.5,
  passung:{HR:1,Vertrieb:1,"Geschäftsführung":.7},   /* wie gut der Bereich zu den Angeboten passt */
  quelle:{stark:1,mittel:.6,schwach:.25},            /* Stärke der Quelle der Person (ansprechpartner.staerke) */
  aktuell:[[30,1],[90,.7],[180,.4]],                 /* Daten jünger als N Tage → Wert; älter → aktuell_alt */
  aktuell_alt:.15,
  forschung:{"▲":1,"●":.5,"▼":.1},                    /* Forschungssignal der Branche (nur kleines Gewicht) */
  tempo:{langsam:{pre:5500,step:4500},normal:{pre:5000,step:3500}},  /* Automatik: Millisekunden für Person/Analyse und je Schritt */
  /* Phrasenbibliothek aus dem Verkauf: [Art deutsch, Art englisch, Text deutsch, Text englisch]. Allgemein formuliert, ohne neue Tatsachen. */
  phrasen:{
    einstieg:[["Wertschätzung","Appreciation","Mir ist bewusst, dass Ihre Zeit knapp ist, deshalb fasse ich mich kurz.","I know your time is short, so I will keep this brief."],
      ["Wertschätzung","Appreciation","Wie ein Unternehmen mit seinen Menschen arbeitet, ist für uns der beste Maßstab.","How a company works with its people is our best yardstick."],
      ["Sanfter Handlungsaufruf","Gentle call to action","Gern schildere ich Ihnen in zwei Sätzen, worum es geht.","I would be glad to explain in two sentences what this is about."]],
    wer:[["Wertschätzung","Appreciation","Wir arbeiten mit Unternehmen zusammen, nicht über sie hinweg.","We work with companies, not past them."],
      ["Einwandvorwegnahme","Pre-empting objections","Es geht nicht um Werbung, sondern um eine mögliche Zusammenarbeit.","This is not advertising but a possible collaboration."]],
    bruecke:[["Nutzenversprechen","Value promise","Das spart Ihnen Zeit, ohne dass Sie etwas aus der Hand geben müssen.","This saves you time without giving up control."],
      ["Einwandvorwegnahme","Pre-empting objections","Der Aufwand für Sie bleibt klein, Sie entscheiden bei jedem Schritt selbst.","Your effort stays small; you decide at every step."],
      ["Nutzenversprechen","Value promise","Sie profitieren vom Austausch mit Studierenden und Forschung.","You benefit from the exchange with students and research."]],
    angebote:[["Nutzenversprechen","Value promise","Beides lässt sich einzeln und ohne lange Bindung ausprobieren.","Both can be tried individually and without a long commitment."],
      ["Einwandvorwegnahme","Pre-empting objections","Sie müssen dafür keine neue Stelle schaffen.","You do not need to create a new position for this."],
      ["Sanfter Handlungsaufruf","Gentle call to action","Wenn eines davon passt, schauen wir gemeinsam, wie es bei Ihnen aussehen könnte.","If one of them fits, we can look together at what it could look like for you."]],
    bitte:[["Sanfter Handlungsaufruf","Gentle call to action","Gern auch kurz und unverbindlich.","Short and without obligation is fine."],
      ["Einwandvorwegnahme","Pre-empting objections","Ein erstes Gespräch verpflichtet zu nichts.","A first conversation commits you to nothing."],
      ["Wertschätzung","Appreciation","Ihre Einschätzung hilft uns, das Angebot richtig auszurichten.","Your view helps us shape the offer properly."]],
    absage:[["Wertschätzung","Appreciation","Auch eine kurze Rückmeldung hilft mir sehr.","Even a short reply helps me a lot."],
      ["Einwandvorwegnahme","Pre-empting objections","Ich melde mich dann nicht noch einmal.","I will then not get in touch again."]]}
};

/* Abdeckung nach Landkreis (abdeckung.js): Kreise je Zielregion (wie in prompts/suchlauf.md), Zuordnung Ort -> Kreis (ergänzbar),
   Schwellen für den Status und Wortgrenzen der Entwurfsprüfung. Fehlt ein Ort in `orte`, zählt die Firma unter „ohne Kreis“. */
const ABDECKUNG={
  kreise:{
    "Mittelhessen":["Landkreis Gießen","Lahn-Dill-Kreis","Marburg-Biedenkopf","Limburg-Weilburg","Vogelsbergkreis"],
    "Südhessen":["Darmstadt","Darmstadt-Dieburg","Bergstraße","Groß-Gerau","Odenwaldkreis"],
    "Rhein-Main":["Frankfurt","Offenbach (Stadt und Kreis)","Main-Taunus-Kreis","Hochtaunuskreis","Main-Kinzig-Kreis","Wetteraukreis","Wiesbaden","Rheingau-Taunus-Kreis"],
    "Osthessen":["Fulda (Stadt und Kreis)"],
    "Nordhessen":["Kassel (Stadt)","Landkreis Kassel","Schwalm-Eder-Kreis","Waldeck-Frankenberg","Werra-Meißner-Kreis","Hersfeld-Rotenburg"]},
  voll:5,        /* ab so vielen Firmen im Kreis: vollständig */
  teil:1,        /* ab so vielen Firmen (oder einem Suchlauf, der den Kreis nennt): teilweise */
  laenge:{kurz:120,lang:170,req_zeichen:300},   /* Wortgrenzen der Entwurfsprüfung: kurz unter 120, ausführlich unter 170 */
  orte:{
    "Gießen":"Landkreis Gießen","Wettenberg":"Landkreis Gießen","Linden":"Landkreis Gießen","Lollar":"Landkreis Gießen","Pohlheim":"Landkreis Gießen","Buseck":"Landkreis Gießen","Heuchelheim":"Landkreis Gießen","Hungen":"Landkreis Gießen","Grünberg":"Landkreis Gießen","Laubach":"Landkreis Gießen","Lich":"Landkreis Gießen","Reiskirchen":"Landkreis Gießen","Fernwald":"Landkreis Gießen","Biebertal":"Landkreis Gießen","Langgöns":"Landkreis Gießen","Staufenberg":"Landkreis Gießen",
    "Wetzlar":"Lahn-Dill-Kreis","Dillenburg":"Lahn-Dill-Kreis","Herborn":"Lahn-Dill-Kreis","Haiger":"Lahn-Dill-Kreis","Aßlar":"Lahn-Dill-Kreis","Ehringshausen":"Lahn-Dill-Kreis","Sinn":"Lahn-Dill-Kreis","Leun":"Lahn-Dill-Kreis","Solms":"Lahn-Dill-Kreis","Braunfels":"Lahn-Dill-Kreis","Greifenstein":"Lahn-Dill-Kreis","Driedorf":"Lahn-Dill-Kreis","Mittenaar":"Lahn-Dill-Kreis","Ehringshausen":"Lahn-Dill-Kreis",
    "Marburg":"Marburg-Biedenkopf","Biedenkopf":"Marburg-Biedenkopf","Stadtallendorf":"Marburg-Biedenkopf","Kirchhain":"Marburg-Biedenkopf","Neustadt (Hessen)":"Marburg-Biedenkopf","Cölbe":"Marburg-Biedenkopf","Wetter":"Marburg-Biedenkopf","Gladenbach":"Marburg-Biedenkopf","Lahntal":"Marburg-Biedenkopf","Ebsdorfergrund":"Marburg-Biedenkopf","Amöneburg":"Marburg-Biedenkopf","Rauschenberg":"Marburg-Biedenkopf",
    "Limburg":"Limburg-Weilburg","Limburg an der Lahn":"Limburg-Weilburg","Weilburg":"Limburg-Weilburg","Runkel":"Limburg-Weilburg","Hadamar":"Limburg-Weilburg","Villmar":"Limburg-Weilburg","Bad Camberg":"Limburg-Weilburg","Elz":"Limburg-Weilburg","Hünfelden":"Limburg-Weilburg","Villmar":"Limburg-Weilburg",
    "Alsfeld":"Vogelsbergkreis","Lauterbach":"Vogelsbergkreis","Schotten":"Vogelsbergkreis","Homberg (Ohm)":"Vogelsbergkreis","Grebenhain":"Vogelsbergkreis","Ulrichstein":"Vogelsbergkreis","Mücke":"Vogelsbergkreis",
    "Darmstadt":"Darmstadt","Dieburg":"Darmstadt-Dieburg","Griesheim":"Darmstadt-Dieburg","Weiterstadt":"Darmstadt-Dieburg","Pfungstadt":"Darmstadt-Dieburg","Ober-Ramstadt":"Darmstadt-Dieburg","Roßdorf":"Darmstadt-Dieburg","Groß-Umstadt":"Darmstadt-Dieburg","Reinheim":"Darmstadt-Dieburg","Seeheim-Jugenheim":"Darmstadt-Dieburg","Messel":"Darmstadt-Dieburg",
    "Bensheim":"Bergstraße","Heppenheim":"Bergstraße","Viernheim":"Bergstraße","Lampertheim":"Bergstraße","Lorsch":"Bergstraße","Bürstadt":"Bergstraße","Einhausen":"Bergstraße","Zwingenberg":"Bergstraße",
    "Rüsselsheim":"Groß-Gerau","Rüsselsheim am Main":"Groß-Gerau","Groß-Gerau":"Groß-Gerau","Raunheim":"Groß-Gerau","Mörfelden-Walldorf":"Groß-Gerau","Kelsterbach":"Groß-Gerau","Rüsselsheim":"Groß-Gerau","Ginsheim-Gustavsburg":"Groß-Gerau","Bischofsheim":"Groß-Gerau","Riedstadt":"Groß-Gerau",
    "Erbach":"Odenwaldkreis","Michelstadt":"Odenwaldkreis","Bad König":"Odenwaldkreis","Höchst im Odenwald":"Odenwaldkreis","Reichelsheim":"Odenwaldkreis",
    "Frankfurt":"Frankfurt","Frankfurt am Main":"Frankfurt",
    "Offenbach":"Offenbach (Stadt und Kreis)","Offenbach am Main":"Offenbach (Stadt und Kreis)","Dreieich":"Offenbach (Stadt und Kreis)","Langen":"Offenbach (Stadt und Kreis)","Neu-Isenburg":"Offenbach (Stadt und Kreis)","Heusenstamm":"Offenbach (Stadt und Kreis)","Dietzenbach":"Offenbach (Stadt und Kreis)","Rodgau":"Offenbach (Stadt und Kreis)","Mühlheim am Main":"Offenbach (Stadt und Kreis)","Obertshausen":"Offenbach (Stadt und Kreis)","Seligenstadt":"Offenbach (Stadt und Kreis)","Rödermark":"Offenbach (Stadt und Kreis)","Egelsbach":"Offenbach (Stadt und Kreis)",
    "Hofheim am Taunus":"Main-Taunus-Kreis","Eschborn":"Main-Taunus-Kreis","Hattersheim":"Main-Taunus-Kreis","Flörsheim":"Main-Taunus-Kreis","Hochheim":"Main-Taunus-Kreis","Kriftel":"Main-Taunus-Kreis","Bad Soden":"Main-Taunus-Kreis","Bad Soden am Taunus":"Main-Taunus-Kreis","Kelkheim":"Main-Taunus-Kreis","Schwalbach":"Main-Taunus-Kreis","Schwalbach am Taunus":"Main-Taunus-Kreis","Liederbach":"Main-Taunus-Kreis","Sulzbach":"Main-Taunus-Kreis",
    "Bad Homburg":"Hochtaunuskreis","Bad Homburg vor der Höhe":"Hochtaunuskreis","Oberursel":"Hochtaunuskreis","Königstein":"Hochtaunuskreis","Friedrichsdorf":"Hochtaunuskreis","Kronberg":"Hochtaunuskreis","Usingen":"Hochtaunuskreis","Neu-Anspach":"Hochtaunuskreis","Steinbach":"Hochtaunuskreis","Schmitten":"Hochtaunuskreis",
    "Hanau":"Main-Kinzig-Kreis","Gelnhausen":"Main-Kinzig-Kreis","Maintal":"Main-Kinzig-Kreis","Bruchköbel":"Main-Kinzig-Kreis","Langenselbold":"Main-Kinzig-Kreis","Schlüchtern":"Main-Kinzig-Kreis","Nidderau":"Main-Kinzig-Kreis","Erlensee":"Main-Kinzig-Kreis","Hammersbach":"Main-Kinzig-Kreis","Freigericht":"Main-Kinzig-Kreis","Gründau":"Main-Kinzig-Kreis","Biebergemünd":"Main-Kinzig-Kreis","Großkrotzenburg":"Main-Kinzig-Kreis","Steinau an der Straße":"Main-Kinzig-Kreis",
    "Friedberg":"Wetteraukreis","Friedberg (Hessen)":"Wetteraukreis","Bad Vilbel":"Wetteraukreis","Bad Nauheim":"Wetteraukreis","Butzbach":"Wetteraukreis","Karben":"Wetteraukreis","Nidda":"Wetteraukreis","Büdingen":"Wetteraukreis","Rosbach":"Wetteraukreis","Rosbach vor der Höhe":"Wetteraukreis","Altenstadt":"Wetteraukreis","Ober-Mörlen":"Wetteraukreis","Echzell":"Wetteraukreis","Florstadt":"Wetteraukreis","Reichelsheim (Wetterau)":"Wetteraukreis",
    "Wiesbaden":"Wiesbaden",
    "Rüdesheim":"Rheingau-Taunus-Kreis","Rüdesheim am Rhein":"Rheingau-Taunus-Kreis","Idstein":"Rheingau-Taunus-Kreis","Taunusstein":"Rheingau-Taunus-Kreis","Bad Schwalbach":"Rheingau-Taunus-Kreis","Eltville":"Rheingau-Taunus-Kreis","Eltville am Rhein":"Rheingau-Taunus-Kreis","Geisenheim":"Rheingau-Taunus-Kreis","Oestrich-Winkel":"Rheingau-Taunus-Kreis","Hohenstein":"Rheingau-Taunus-Kreis","Walluf":"Rheingau-Taunus-Kreis","Hünstetten":"Rheingau-Taunus-Kreis","Heidenrod":"Rheingau-Taunus-Kreis",
    "Fulda":"Fulda (Stadt und Kreis)","Hünfeld":"Fulda (Stadt und Kreis)","Petersberg":"Fulda (Stadt und Kreis)","Eichenzell":"Fulda (Stadt und Kreis)","Künzell":"Fulda (Stadt und Kreis)","Neuhof":"Fulda (Stadt und Kreis)","Gersfeld":"Fulda (Stadt und Kreis)","Tann":"Fulda (Stadt und Kreis)","Hosenfeld":"Fulda (Stadt und Kreis)","Flieden":"Fulda (Stadt und Kreis)",
    "Kassel":"Kassel (Stadt)",
    "Baunatal":"Landkreis Kassel","Vellmar":"Landkreis Kassel","Hofgeismar":"Landkreis Kassel","Kaufungen":"Landkreis Kassel","Fuldabrück":"Landkreis Kassel","Lohfelden":"Landkreis Kassel","Fuldatal":"Landkreis Kassel","Espenau":"Landkreis Kassel","Calden":"Landkreis Kassel","Wolfhagen":"Landkreis Kassel","Helsa":"Landkreis Kassel","Niestetal":"Landkreis Kassel","Schauenburg":"Landkreis Kassel","Bad Karlshafen":"Landkreis Kassel","Grebenstein":"Landkreis Kassel",
    "Homberg (Efze)":"Schwalm-Eder-Kreis","Fritzlar":"Schwalm-Eder-Kreis","Schwalmstadt":"Schwalm-Eder-Kreis","Melsungen":"Schwalm-Eder-Kreis","Borken (Hessen)":"Schwalm-Eder-Kreis","Felsberg":"Schwalm-Eder-Kreis","Gudensberg":"Schwalm-Eder-Kreis","Guxhagen":"Schwalm-Eder-Kreis","Spangenberg":"Schwalm-Eder-Kreis","Knüllwald":"Schwalm-Eder-Kreis",
    "Korbach":"Waldeck-Frankenberg","Bad Wildungen":"Waldeck-Frankenberg","Frankenberg":"Waldeck-Frankenberg","Frankenberg (Eder)":"Waldeck-Frankenberg","Battenberg":"Waldeck-Frankenberg","Waldeck":"Waldeck-Frankenberg","Bad Arolsen":"Waldeck-Frankenberg","Volkmarsen":"Waldeck-Frankenberg","Willingen":"Waldeck-Frankenberg","Haina":"Waldeck-Frankenberg","Allendorf (Eder)":"Waldeck-Frankenberg","Diemelstadt":"Waldeck-Frankenberg",
    "Eschwege":"Werra-Meißner-Kreis","Witzenhausen":"Werra-Meißner-Kreis","Hessisch Lichtenau":"Werra-Meißner-Kreis","Sontra":"Werra-Meißner-Kreis","Bad Sooden-Allendorf":"Werra-Meißner-Kreis","Wanfried":"Werra-Meißner-Kreis","Hann. Münden":"Werra-Meißner-Kreis","Meißner":"Werra-Meißner-Kreis",
    "Bad Hersfeld":"Hersfeld-Rotenburg","Rotenburg an der Fulda":"Hersfeld-Rotenburg","Bebra":"Hersfeld-Rotenburg","Heringen":"Hersfeld-Rotenburg","Heringen (Werra)":"Hersfeld-Rotenburg","Alheim":"Hersfeld-Rotenburg","Philippsthal":"Hersfeld-Rotenburg","Neuenstein":"Hersfeld-Rotenburg","Niederaula":"Hersfeld-Rotenburg","Ludwigsau":"Hersfeld-Rotenburg"}
};

/* Outlook / Microsoft 365 (optional, nur Öffnen in kleinem Fenster; es wird nichts gesendet oder gelesen).
   Jede Person trägt in den Einstellungen ihren eigenen Postfach-Link ein (nur in ihrem Browser gespeichert).
   Erlaubte Adressen: nur Microsoft-Hosts. Eingebettet (iframe) geht nicht, Microsoft sperrt das; darum ein kleines Fenster.
   Echte Anbindung (später): Azure-App-Registrierung (Single-Page-App), Anmeldung mit MSAL.js, Microsoft Graph, Rechte Mail.ReadWrite (Entwürfe anlegen) und Mail.Read. */
const OUTLOOK={start:"https://outlook.office.com/mail/",hosts:/^(outlook\.office\.com|outlook\.office365\.com|outlook\.live\.com|outlook\.cloud\.microsoft|[a-z0-9-]+\.sharepoint\.com)$/i,fenster:"popup=yes,width=1100,height=780,left=80,top=60"};
