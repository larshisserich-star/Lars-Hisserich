# JLU Lead-Radar – Bauanleitung (zuerst lesen, dann nur die nötige Datei öffnen)

Live-Seite: https://claude.ai/artifact/8nZRrYfpZVmSMahFEVcVxE (claude.ai-Artefakt mit Datenbank `db`, Fähigkeiten `db`, `user`, `sample`).
Professur in allen Texten: **„Professur für Vertriebsmanagement“** (EN „Chair of Sales Management“), JLU Gießen, Prof. Dr. Alexander Haas.

## Dateien (lead-radar/)
| Datei | Inhalt | Öffnen, wenn … |
|---|---|---|
| `config.js` | **Alle Stellschrauben**: Gewichte, Kriterien, Regionen, Branchen, Angebote, Modelle, Standardwerte der Automatik, Simulation, Lernen | Regeln, Modelle, Texte der Angebote, Grenzwerte ändern |
| `index.html` | CSS (Design 1:1 nach etronixx-Muster, JLU-Blau) und Grundgerüst | Aussehen ändern |
| `mail.css` | Postausgang im Mailprogramm-Stil (3 Spalten, Lesebereich, Verlauf) | Aussehen des Postausgangs ändern |
| `ios.css` | Einstellungen im iOS-Stil (Inset-Listen, Schalter, Stepper) | Aussehen der Einstellungen ändern |
| `sim.css` | Simulationsmodus: Statuszeilen im Postausgang, Karten „Was die Automatik gerade erledigt“ (Heute) | Aussehen der Simulationsansicht ändern |
| `dash.css` | Dashboard: Zeitleiste, Lernstand-Karten, Experimente | Aussehen des Dashboards ändern (Diese Woche, Gelernt mit laufenden Tests, Wo wir suchen) |
| `core.js` | Hilfsfunktionen, Zustand, Punktzahl, Signale, Wochenrunde, Vorlagen für Entwürfe, Speichern, KI-Aufrufe, Lernen | Logik ändern |
| `baukasten.js` + `baukasten.css` | Seite „So entstehen Mails“ (reine Veranschaulichung, schreibt nichts in die Datenbank): erster Schritt „Person und Warum“ mit Koeffizient 0–100 (`bkKoeff`, Gewichte und Tempo und Phrasenbibliothek in `config.js` → `BAUKASTEN`), danach `bausteine(f,p,opt)` mit Varianten je Baustein (zerlegt `vorlage0`; ohne Änderung gleich `vorlage(f,p).text`), `bkAssemble`, Assistent mit Fortschrittsring, große Mailfenster-Vorschau mit Schreib-Effekt, Prüfliste live, Knöpfe „Kopieren“ und „In Outlook öffnen“ (mailto), „Automatisch durchspielen“ (Person mit höchstem Koeffizienten ohne Erstkontakt, Pause, Tempo langsam/normal), KI-Umformulierung | Baukasten ändern |
| `notif.js` | Benachrichtigungen (Glocke): neue Antworten, fällige Folgemails, Signale; „gelesen“ nur im Browser | Glocke ändern |
| `radar.js` | Dashboard-Radar (interaktive Grafik, Filter, Rundgang) | Radar ändern |
| `forschung.js` + `forschung.css` | Seite „Forschung“: Forschungs-Radar und Branchenkarten aus Dokument `forschung/branchen` (nur lesen) | Seite Forschung ändern |
| `views.js` | Alle Ansichten und Dialoge, `render()` | Inhalt einer Seite ändern |
| `events.js` | Klicks, Eingaben, Laden, Start | neue Knöpfe / Aktionen |
| `tests/smoke.js` + `tests/seed.js` | Rauchtest mit Schein-Datenbank: `node lead-radar/tests/smoke.js --shots` | nach jeder Änderung |

Alle Skripte sind klassische `<script>`-Dateien im selben globalen Bereich (keine Module).
Sprache: alle Texte über `L("deutsch","english")`; Werte aus der Datenbank sind deutsch gespeichert, `lbl()` übersetzt.

## Outlook / Microsoft 365 (optional, nur Öffnen)
`config.js` → `OUTLOOK` (Startadresse, erlaubte Microsoft-Hosts, Fenstergröße); `core.js` → `olOk/olOwn/olLink` (eigener Link je Person, nur im Browser unter `lr-outlook`); Knopf „Outlook-Fenster“ im Postausgang (nur Echt) und Gruppe „Outlook (Microsoft 365)“ in den Einstellungen (`data-act="ol-save|ol-open"` in events.js). Einbetten per iframe geht nicht (Microsoft sperrt es), darum kleines Fenster. Der Radar liest und sendet nichts. Echte Anbindung später: Azure-App-Registrierung (SPA), MSAL.js, Microsoft Graph (`Mail.ReadWrite` für Entwürfe, `Mail.Read`), Anmeldung je Person; IT-Freigabe der Universität nötig.

## Aufbau der Erstmail
Anrede, Einstieg, wer wir sind (ein Satz), Brücke zum Bedarf, Angebote (höchstens zwei), Bitte, Absage-Satz, Gruß; gleich in `vorlage0` (core.js) und `bausteine` (baukasten.js). Begründung: „Wer wir sind“ steht gleich nach dem Einstieg, weil der Leser sofort wissen soll, wer schreibt, und Brücke und Angebote dann nicht als Werbung eines Unbekannten liest. Der Einstieg bleibt vorn, weil der konkrete Anlass der Firma Aufmerksamkeit schafft; der Absender ist nur ein Satz, damit der Vorteil früh kommt. Länge: ausführlich unter 170, kurz unter 120 Wörter.

## Veröffentlichen
Artifact-Tool: `file_path` = `lead-radar/index.html`, `url` = Live-URL, `files` = `{"config.js": "lead-radar/config.js", "core.js": …, "radar.js": …, "notif.js": …, "views.js": …, "events.js": …, "forschung.js": "lead-radar/forschung.js", "baukasten.js": …, "mail.css": "lead-radar/mail.css", "baukasten.js": "lead-radar/baukasten.js", "baukasten.css": "lead-radar/baukasten.css", "ios.css": "lead-radar/ios.css", "dash.css": "lead-radar/dash.css", "sim.css": "lead-radar/sim.css", "forschung.css": "lead-radar/forschung.css", "baukasten.css": …}`. Fähigkeiten nicht angeben (bleiben erhalten).

## Automatik (geplante Aufgaben in Claude, Umgebung „Default“, freies Internet)
| Aufgabe | ID | Zeit | Modell | Anweisung im Repo |
|---|---|---|---|---|
| Suchlauf | `trig_01EhoKHAKdEoY9LWPXJ19k8U` | werktags 7:13 | Sonnet | `prompts/suchlauf.md` |
| Simulationslauf | `trig_013xBndhh3Hojd3SJ8NU4Dt3` | werktags 10:43, 13:43, 16:43 | Sonnet, Haiku für Personas | `prompts/simulation.md` |
Die Läufe lesen/schreiben die Datenbank mit dem Tool `ArtifactData`. Nach Änderung einer Anweisung: Datei im Repo ändern **und** `update_trigger` mit demselben Text.

## Datenmodell (Sammlungen der Artefakt-Datenbank)
- `firmen/<id>`: name, ort, region, branche, mitarbeiter, umsatz, website, status (`ziel|shortlist|kontakt|wv|nein|abgelehnt|partner`), stufe (`Angesprochen|Im Gespräch|Angebot besprochen|Zusage|Geparkt`), b2b, in_hessen, fit_signal(_en), noten{fit,region,size,evidence,timing}, begruendung(_en), quellen[{claim,url,verified,staerke}], ansprechpartner[{name,funktion,bereich(HR|Vertrieb|Geschäftsführung),quelle,linkedin,staerke}], stellen[{titel,bereich,datum,quelle}], kontakte{<person_key>:{status,kanal,datum,wer}}, updates[{id,datum,wer,kanal,text}], wiedervorlage, email_muster, runde_kw, importiert, angelegt, stand.
  - **`sim`** (nur Simulation, überlagert die echten Felder im Simulationsmodus): {status, stufe, kontakte, wiedervorlage, sperre, updates[], termine[{datum,art,notiz}], projekte[]}. Echte Felder werden von der Simulation **nie** verändert.
- `nachrichten/<id>`: firma_id, firma, person, person_key, bereich, kanal(`mail|req|msg`), sprache, betreff, text, status(`entwurf|freigegeben|versendet|antwort|verworfen|eingang`), typ(`erst|nachfass|antwort|wiedervorlage|weiterleitung`), nachfass_nr(1|2), neu (ein Satz: was ist neu), ausloeser (id der Nachricht, auf die reagiert wird), verweist_auf (eingehend, Name), quelle(`vorlage|suchlauf|ki|hand|simulation`), grund, erstellt_am, versendet_am, antwort_am, folge_von.
  - Simulation zusätzlich: **sim:true**, richtung(`aus|ein`), thread_id, an_adresse (`vorname.nachname@firma.test`, nie echt), variante(`A|B`), experiment_id, merkmale{aufhaenger_typ(`stelle|ausbau|kooperation|groesse|produkt|sonstiges`), angebote[], laenge_woerter}, qualitaet{punkte 0–10, kriterien{sinn,logik,bezug,laenge,ton,neu (nur Folgemails, 0–2)}}, warum (Begründung der Auswahl).
  - Prüfung vor Versand (nur Simulation): `pruefung{adresse(`ok|unsicher|ungueltig`), sperrliste(`frei|gesperrt`), kritiker{punkte 0–10, anmerkung, spamrisiko_pct, neu_geschrieben}}`. Protokoll-Art `pruefung`.
  - Eingehende simulierte Antworten: richtung `ein`, status `eingang`, **generiert:true**, ergebnis(`absage|spaeter|rueckfrage|interesse|termin|falsche_person|abwesend|unzustellbar`; die beiden letzten sind kurze Systemmails, `rueckkehr_am` bei abwesend), persona{typ,beschreibung}.
- `aufgaben/<id>`: titel, owner, faellig, erledigt, erledigt_am, firma_id, automatisch, **sim** (Aufgaben aus der Simulation).
- `dossier/<firma_id>`: Tiefenrecherche (lage, aufhaenger, personen[{name,funktion,chance,chance_grund,themen[],gespraech[]}], stand, …).
- `auftraege/<firma_id>`: Warteschlange Tiefenrecherche {angefordert, von, herkunft(`shortlist|klick|signal`), erledigt}.
- `lauf/<datum>`: Bericht je Suchlauf {schwerpunkt, region_fokus, kurz, zahlen, eintraege[] (= Signale)}.
- `protokoll/<id>`: **Entscheidungsprotokoll** {zeit, datum, lauf(`suchlauf|simulation|seite`), art(`auswahl|versand|antwort|aktion|recherche|wiedervorlage|lernen|training|pruefung|kapazitaet|grenzen`), firma_id, firma, person, text (was), warum (Begründung), sim}.
- `training/<id>`: kompakte Trainingskontakte der Massen-Simulation mit **generierten Firmen** {sim:true, datum, branche, region, groesse(`klein|mittel|gross`), bereich, variante, experiment_id, merkmale, qualitaet{punkte}, ergebnis(`keine|absage|spaeter|rueckfrage|interesse|termin`)}.
- `lernen/stand`: {aktualisiert, regeln[{text,belege,seit}], hinweise_entwurf (Text für die nächsten Entwürfe), experimente[{id,frage,A,B,n_A,pos_A,n_B,pos_B,status(läuft|entschieden),ergebnis}], wochenbericht}.
- `einstellungen/sperrliste` (nur Simulation): {aktualisiert, eintraege[{firma_id, firma, person_key, person, grund, seit}]}. Gesperrte Personen werden nie angeschrieben; jede simulierte Absage trägt automatisch ein.
- `lernen/grenzen` (nur Simulation, Freitag im letzten Lauf, Grenzen-Test): {aktualisiert, stufen[{id 0–3, name, beschreibung, ergebnis{kontakte_woche, antwortquote_pct, beschwerden_pct, spamrisiko_pct, aufwand_min_woche}, urteil(`erlaubt|nur mit Prüfung|nicht erlaubt`), urteil_grund}], grenzen[{regel, grund, hart}], kapazitaet{teams, zusagen, laufende_gespraeche, auslastung_pct, drossel(`nein|ja`), hinweis}, saison{woche, faktor, text}, empfehlung, annahmen}. Alle Werte sind Annahmen der Simulation, nur Antwortquote und Kontaktzahlen kommen aus den Daten.
- `lernen/wochenbericht` (nur Simulation, Freitag): {kw, erstellt_am, kurz, zahlen{kontakte, antworten, termine, zusagen, absagen, rueckfragen, abwesend, unzustellbar}, mail_entwurf{betreff, text}}. Entwurf an Prof. Dr. Alexander Haas, wird nie versendet.
- Simulationsparameter der Erweiterung: `config.js` → `SIM` (adresse, kritiker_min, neue_ergebnisse, abwesend_tage, saison, kapazitaet, grenzen_test). Ablauf: `prompts/simulation.md` Schritte 1–9 (Saison in 1, Kapazität in 2, Prüfung vor Versand in 3a–3c, abwesend/unzustellbar in 4–5, Grenzen-Test und Wochenbericht in 9).
- `lernen/wissen` {quelle, stand, fakten[{thema,text,url}], offene_fragen[{thema,frage,anzahl}]}: Fakten der Professurseite für Antworten auf Rückfragen (nur der Lauf schreibt).
- `ansprechpartner[]`: optional `verwiesen_von`, `quelle:"generiert"` (Simulation). Protokoll-Art `folgemail`.
- Folgemails: `geplant()` in core.js (Regeln in `docs/PLAN-feedback-zyklus.md`, Werte in `config.js` → `FOLGE`); fällige erscheinen über `outbox()` als virtuelle Entwürfe.
- `forschung/branchen`: {quelle_publikationen, quelle_projekte, stand, branchen{<Branche>:{suche, pub_je_jahr, anteil_pro_tausend, trend_menge_pct, trend_anteil_pct, letzte3, davor3, eu_projekte_je_jahr, eu_mio_eur_je_jahr, eu_trend_anteil_pct, eu_letzte3, eu_davor3}}} (OpenAlex, CORDIS; Seite liest nur).
- `einstellungen/team` {namen[]}, `einstellungen/automatik` (Standardwerte in `config.js` → `A_DEF`).

## Lernen (in core.js, Formel-Parameter in config.js → LERNEN)
Erfolg eines Kontakts laut `config.js` → `LERNEN.erfolg` (termin/interesse 1, rueckfrage 0,5, spaeter 0,2, sonst 0; keine Antwort nach `nachfassen_tage` = 0). Gewicht: echt × `LERNEN.gewicht_echt`, simuliert × 1.
Je Merkmal (branche, region, groesse, bereich, aufhaenger_typ, angebot) geglättete Quote `(pos + k·basis)/(n + k)`, k = `LERNEN.glaettung`. Lernzuschlag einer Firma = Summe der relativen Abweichungen ihrer Merkmale × `LERNEN.faktor`, begrenzt auf ±`LERNEN.max_zuschlag`. Grundpunktzahl (Gewichte Tobias Weiß) bleibt sichtbar; Rangliste = Grundpunktzahl + Lernzuschlag, wenn `lernen_in_rangliste`.

## Regeln, die immer gelten
Nichts verschicken (echte Mails nur von Menschen). Simulation nur in DB, Adressen `.test`, alles Generierte sichtbar markiert („generiert, nicht von der echten Person“). Nichts erfinden bei echten Daten, Quellen gelesen. Zu Personen nur Berufliches. Absage = nie wieder anschreiben.

## Trennung Echt und Simulation
Es gibt eine Datenbank; getrennt wird nur über das Feld `sim` und den Schalter `MODE`. Im Echt-Modus zeigt die Seite ausschließlich echte Felder, Nachrichten und Aufgaben ohne `sim`, Protokolleinträge mit `sim:false` (auch Suchläufe), und `lernen/stand`, `training/*` sowie simulierte Zeilen bleiben unsichtbar (`protM()`, `lsM()` in core.js). Lernen (`lernDaten`) nutzt im Echt-Modus nur echte Antworten; ohne sie ist der Lernzuschlag 0 und das Dashboard zeigt „Noch nichts gelernt“. Der Cache von `lernStats` und die „gelesen“-Liste der Glocke sind je Modus getrennt, `render()` rechnet beim Umschalten alles neu.
