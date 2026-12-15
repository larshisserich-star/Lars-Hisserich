/* ============================================================
   config.js – ALLE Stellschrauben des Lobby-Radars an einem Ort.
   Themen, Stichworte, Gewichte des Koeffizienten, Ebenen, Standardwerte.
   Wer etwas an Regeln ändern will, ändert es HIER. Kein anderer Code muss dafür gelesen werden.
   ============================================================ */

/* ---------- Ebenen (wo Personen herkommen) ---------- */
/* status: "fertig" = Daten sind drin, "geplant" = noch nicht importiert (siehe README → Ausbau) */
const EBENEN=[
  {id:"bundestag",  name:"Bundestag",         status:"fertig",  quelle:"bundestag.de (XML-Schnittstelle), 630 aktive Abgeordnete, Reden aus den Plenarprotokollen"},
  {id:"bundesrat",  name:"Bundesrat",         status:"fertig",  quelle:"bundesrat.de, Mitglieder je Land mit Ausschüssen und Lebenslauf"},
  {id:"hessen",     name:"Hessen",            status:"fertig",  quelle:"hessen.de, Ministerpräsident, Minister und Staatssekretäre der Landesregierung"},
  {id:"ministerium",name:"Bundesministerien", status:"geplant", quelle:"Organigramme der Bundesministerien (Leitung, Abteilungen, Referate)"},
  {id:"land",       name:"Weitere Länder",    status:"geplant", quelle:"Landtage und Landesregierungen, wichtig für Länder-Themen wie Glücksspiel"}
];
const EBENEN_NAV=[["bundestag","Bundestag"],["bundesrat","Bundesrat"],["hessen","Hessen"]];

/* ---------- Koeffizient (0–100) ---------- */
/* Rohpunkte je Person und Thema, dann geteilt durch KOEFF.norm und auf 100 gedeckelt.
   Jede Zahl ist eine Annahme und kann hier geändert werden. */
const KOEFF={
  norm:55,                                   /* Rohpunkte, ab denen 100 erreicht sind */
  /* Rolle in einem passenden Ausschuss (höchste Rolle zählt voll, weitere Ausschüsse zählen zu `weitere_anteil`) */
  rolle:{vorsitz:30,sprecher:24,obmann:22,mitglied:16,stellv:6},
  weitere_anteil:.3,
  rand_ausschuss:.5,                         /* nur der ERSTE Ausschuss eines Themas zählt voll (Kern), die weiteren (Rand) mit diesem Faktor */
  nebentaetigkeit:{je_treffer:20,max:40},    /* Stichwort in veröffentlichungspflichtigen Angaben (Funktionen, Verbände, Unternehmen) */
  lebenslauf:{je_treffer:6,max:12},          /* Stichwort in Lebenslauf oder Beruf */
  rede:{je_rede:3,max:18},                   /* Reden zum Thema (kommt mit dem Reden-Lauf, siehe README) */
  regierung:{fraktionen:["CDU/CSU","SPD"],bonus:8},   /* Regierungsfraktionen der 21. Wahlperiode: kürzerer Weg ins Gesetz */
  amt:{je_treffer:18,max:36},                /* Amt oder Ressort nennt ein Stichwort (Bundesrat, Hessen: Ministerium zuständig) */
  haltung_min:1                              /* ab dieser Haltung (−2 bis +2) gilt eine Person als Anknüpfungspunkt */
};
/* Chance (0–100): Wie wahrscheinlich passt die Person zu uns und spricht mit uns? Eine SCHÄTZUNG aus öffentlichen Zeichen, keine Messung.
   haltung gilt immer als Nähe zu unserem Anliegen: +2 klar dafür … −2 klar dagegen (siehe HALTUNG). */
const CHANCE={basis:25,haltung:{"2":45,"1":30,"0":5,"-1":-15,"-2":-30},hat_geredet:10,hat_oft_geredet:{ab:3,punkte:15},bezug:10,regierung:8,direkt:5};
const HALTUNG=[[-2,"klar dagegen"],[-1,"eher dagegen"],[0,"neutral"],[1,"eher dafür"],[2,"klar dafür"]];   /* aus Sicht unseres Anliegens */

/* ---------- Themen (Lobbygruppen) ---------- */
/* ausschuss: Wörter im Namen eines Ausschusses (der erste ist der Kernausschuss); stichworte: Wörter in Nebentätigkeiten, Lebenslauf, Beruf, später Reden.
   ebene: wer das Thema gesetzlich regelt (Bund, Land, EU), steht als Hinweis über dem Ranking. */
const THEMEN=[
  {id:"gluecksspiel",name:"Glücksspiel und Wetten",gruppe:"Wirtschaft",ebene:"Land",
   hinweis:"Das Glücksspielrecht ist überwiegend Ländersache (Glücksspielstaatsvertrag). Im Bundestag zählen vor allem Steuern, Jugend- und Verbraucherschutz, Sport und Digitales. Für den Kern des Themas gehören später Landesparlamente, Länder-Ministerien und der Bundesrat dazu.",
   ausschuss:["Sport","Recht und Verbraucherschutz","Digitales","Wirtschaft"],
   amt:["Inner"],   /* Länder-Ressort: Glücksspielaufsicht liegt meist beim Innenministerium (Annahme, prüfen) */
   stichworte:["glücksspiel","gluecksspiel","spielbank","spielsucht","lotterie","sportwett","wettanbieter","casino","spielhalle","automatenwirtschaft","glücksspielbehörde"]},
  {id:"energie",name:"Energie und Klima",gruppe:"Wirtschaft",ebene:"Bund",
   ausschuss:["Wirtschaft und Energie","Umwelt, Klimaschutz"],
   stichworte:["energie","klima","strom","wasserstoff","erneuerbar","windkraft","solar","netzbetreiber","stadtwerke","atom","kernenergie","kohle","gas"]},
  {id:"gesundheit",name:"Gesundheit und Pharma",gruppe:"Gesundheit",ebene:"Bund",
   ausschuss:["Gesundheit"],
   stichworte:["gesundheit","pharma","arzneimittel","krankenhaus","krankenkasse","ärzte","apothek","pflege","medizin","klinik","kassenärztlich"]},
  {id:"digital",name:"Digitales und KI",gruppe:"Wirtschaft",ebene:"Bund",
   ausschuss:["Digitales","Forschung, Technologie"],
   stichworte:["digital","künstliche intelligenz","software","internet","cyber","datenschutz","plattform","telekommunikation","it-sicherheit","cloud","bitkom"]},
  {id:"verkehr",name:"Verkehr und Automobil",gruppe:"Wirtschaft",ebene:"Bund",
   ausschuss:["Verkehr","Wirtschaft und Energie"],
   stichworte:["verkehr","automobil","auto","bahn","luftfahrt","logistik","spedition","mobilität","adac","hafen","flughafen"]},
  {id:"finanzen",name:"Finanzen und Steuern",gruppe:"Wirtschaft",ebene:"Bund",
   ausschuss:["Finanzen","Haushalt"],
   stichworte:["bank","sparkasse","versicherung","steuer","kapitalmarkt","finanz","vermögensverwalt","wirtschaftsprüf","steuerberat","fonds"]},
  {id:"landwirtschaft",name:"Landwirtschaft und Ernährung",gruppe:"Wirtschaft",ebene:"Bund",
   ausschuss:["Landwirtschaft"],
   stichworte:["landwirt","bauernverband","agrar","ernährung","lebensmittel","tierhaltung","forst","jagd","fischerei","weinbau"]},
  {id:"verteidigung",name:"Verteidigung und Rüstung",gruppe:"Sicherheit",ebene:"Bund",
   ausschuss:["Verteidigung","Auswärtiges","Rüstung"],
   stichworte:["bundeswehr","rüstung","verteidigung","reservist","sicherheitspolitik","luftwaffe","marine","wehrtechnik","militär","soldat"]},
  {id:"wohnen",name:"Wohnen und Bauen",gruppe:"Wirtschaft",ebene:"Bund",
   ausschuss:["Wohnen, Stadtentwicklung"],
   stichworte:["wohnen","immobilie","mieter","vermieter","baugewerbe","wohnungs","architekt","bauträger","haus und grund","stadtentwicklung"]},
  {id:"arbeit",name:"Arbeit und Soziales",gruppe:"Soziales",ebene:"Bund",
   ausschuss:["Arbeit und Soziales"],
   stichworte:["gewerkschaft","arbeitgeber","tarif","rente","sozialversicherung","arbeitsmarkt","betriebsrat","ver.di","dgb","handwerk"]},
  {id:"bildung",name:"Bildung und Forschung",gruppe:"Gesellschaft",ebene:"Bund",
   ausschuss:["Bildung, Familie","Forschung, Technologie"],
   stichworte:["hochschule","universität","schule","forschung","wissenschaft","stiftung","bildung","studierend","lehrer","professor"]},
  {id:"medien",name:"Medien und Kultur",gruppe:"Gesellschaft",ebene:"Land",
   hinweis:"Medienrecht liegt überwiegend bei den Ländern (Medienstaatsvertrag). Im Bundestag: Kultur und Medien, Digitales.",
   ausschuss:["Kultur und Medien","Digitales"],
   stichworte:["medien","rundfunk","verlag","presse","film","journalist","kultur","streaming","urheber"]},
  {id:"verbraucher",name:"Handel und Verbraucher",gruppe:"Wirtschaft",ebene:"Bund",
   ausschuss:["Recht und Verbraucherschutz","Wirtschaft"],
   stichworte:["verbraucher","einzelhandel","handelsverband","onlinehandel","händler","mittelstand","bvmw","wettbewerb","kartell"]}
];

/* ---------- Fraktionen ---------- */
const FRAKTIONEN=["CDU/CSU","AfD","SPD","Bündnis 90/Die Grünen","Die Linke","fraktionslos"];
const FR_KURZ={"CDU/CSU":"CDU/CSU","AfD":"AfD","SPD":"SPD","Bündnis 90/Die Grünen":"Grüne","Die Linke":"Linke","fraktionslos":"o. Fr."};

/* ---------- Bildsammlungen (fotos/atlas-N.jpg): Spalten und Zeilen je Sammlung, gesetzt von tools/import-mdb.js ---------- */
const ATLAS_C=7, ATLAS_R=15;

/* ---------- Standardwerte der Seite ---------- */
const S_DEF={top_n:15,liste_seite:60};

/* ---------- Regeln, die immer gelten ---------- */
/* E-Mail: Der Bundestag veröffentlicht keine direkte Adresse je Abgeordneten. Die Adresse im Muster vorname.nachname@bundestag.de
   ist deshalb immer als „Muster, nicht bestätigt“ gekennzeichnet. Nie echte Mails versenden. Zu Personen nur Öffentliches und Berufliches. */
const MAIL_HINWEIS="Muster, nicht bestätigt. Der Bundestag veröffentlicht keine direkte Adresse. Vor dem Gebrauch prüfen.";
