# Schreibhilfe: Teil 2 Datenaufbereitung und Teil 3 Modellauswahl

Stand 21.12.2026. Grundlage ist nur das GitHub-Repo `larshisserich-star/Lars-Hisserich` (Lead-Radar der Professur für Vertriebsmanagement, JLU Gießen).
Jede Aussage unten hat eine Fundstelle im Repo. Zahlen bitte vor der Abgabe noch einmal in der Datei prüfen, weil sich `config.js` ändern kann.

So nutzt ihr die Hilfe:
- **Gliederung** übernehmen oder kürzen.
- **Kernaussagen** sind die Punkte, die im Text stehen müssen.
- **Mustersätze** sind Vorschläge. Bitte in eigene Worte fassen.
- **Belege** nennen die Datei, in der ihr nachlesen und zitieren könnt.
- **Ehrlich sagen** nennt Grenzen, die ein Gutachter sonst selbst findet.

Hinweis zur Quellenangabe des Repos (Beispiel, an euren Zitierstil anpassen):
> Team 3 (2026): JLU Lead-Radar. GitHub-Repository larshisserich-star/Lars-Hisserich, Datei `lead-radar/config.js`, Stand 21.12.2026.

---

## Teil 2: Datenaufbereitung

**Ziel des Kapitels (1–2 Sätze für den Anfang):**
> In diesem Kapitel zeigen wir, woher die Daten über Firmen und Ansprechpersonen kommen, wie wir sie prüfen und in eine einheitliche Form bringen. Ziel ist ein Datensatz, den das Bewertungsmodell in Teil 3 ohne Handarbeit nutzen kann.

### 2.1 Datenquellen

**Kernaussagen**
- Die Daten entstehen durch einen automatischen Suchlauf an jedem Werktag um 7:13 Uhr.
- Quellen sind öffentliche Webseiten: Firmenlisten von IHK und Wirtschaftsförderung, Cluster- und Branchenverzeichnisse, Firmenwebseiten, Stellenanzeigen, Messeaussteller.
- LinkedIn nur öffentlich, nie hinter dem Login.
- Zusätzlich gibt es Forschungsdaten je Branche aus OpenAlex (Publikationen) und CORDIS (EU-Projekte).
- Ein Test mit Patentdaten (Google Patents über BigQuery) ist vorbereitet, aber nicht durchgeführt.

**Mustersätze**
> Die Firmendaten stammen aus öffentlich zugänglichen Quellen. Ein automatischer Suchlauf prüft jeden Werktag einen Kreis in Hessen und beginnt mit den Firmenlisten der Wirtschaftsförderung und der IHK. Diese Listen erwiesen sich als ergiebiger als einzelne Suchbegriffe: Am 30.11.2026 brachte eine solche Liste für Kassel sechs neue Firmen, einzelne Suchbegriffe dagegen fast keine.

> Je Erweiterungslauf sind mindestens acht Suchanfragen und mindestens zehn geprüfte Kandidaten vorgeschrieben. Damit ist der Suchaufwand festgelegt und nachvollziehbar.

**Belege**
- `prompts/suchlauf.md` → Schritt 3 (Quellen, Suchaufwand, Beispiel Kassel)
- `docs/ARCHITEKTUR.md` → „Automatik“ (Zeiten, Modelle)
- `docs/innovationssignale/BERICHT.md` (OpenAlex, CORDIS, Patente)

### 2.2 Auswahl der Firmen (Ein- und Ausschluss)

**Kernaussagen**
- Drei Einschlusskriterien: Die Firma verkauft an Firmenkunden (B2B), hat Sitz oder großen Standort in Hessen und hat mindestens eine selbst gelesene Quelle.
- Dubletten werden über den Namen ohne Rechtsform (GmbH, AG, SE) erkannt.
- Die Suche ist räumlich gesteuert: 5 Regionen, darin feste Kreise. Der Lauf nimmt die Region mit dem größten Abstand zum Ziel (25 Firmen je Region) und darin den Kreis, der am längsten nicht geprüft wurde.
- Ein Kreis gilt als „vollständig“ ab 5 Firmen, als „teilweise“ ab 1 Firma.
- Firmen, die abgelehnt haben, schon Partner sind oder als „nicht interessant“ markiert sind, werden nie neu vorgeschlagen.

**Mustersätze**
> Wir nehmen nur Firmen auf, die drei Bedingungen erfüllen: B2B-Geschäft, Sitz oder großer Standort in Hessen und mindestens eine geprüfte Quelle. Firmen ohne geprüfte Quelle bleiben sichtbar, werden aber als „keine geprüfte Quelle“ markiert und nicht weiter bearbeitet.

> Damit keine Region übersehen wird, rotiert die Suche über die Kreise. Eine Region „ruht“ erst, wenn alle Kreise in den letzten 30 Tagen geprüft wurden und die letzten drei Läufe dort je weniger als zwei neue Firmen brachten.

**Belege**
- `prompts/suchlauf.md` → Schritt 3 (Ausschlussregeln, Rotation, Ruhe-Regel)
- `lead-radar/config.js` → `REGIONEN`, `ABDECKUNG` (Kreise, Orte, Schwellen `voll: 5`, `teil: 1`), `A_DEF.region_ziel: 25`
- `lead-radar/core.js` → `compute()` (Markierungen „kein Firmenkundengeschäft“, „außerhalb von Hessen“, „keine geprüfte Quelle“)

**Abbildungsidee:** Karte oder Tabelle „Abdeckung je Kreis“ (die Seite hat dafür eine eigene Ansicht, `lead-radar/abdeckung.js`).

### 2.3 Einheitliche Form (Datenmodell und Normalisierung)

**Kernaussagen**
- Alle Daten liegen in einer Datenbank mit festen Sammlungen: `firmen`, `nachrichten`, `aufgaben`, `dossier`, `protokoll`, `lernen`, `training` und weitere.
- Freie Angaben werden auf feste Wertelisten gebracht:
  - Region: genau einer von 5 Namen (Mittelhessen, Rhein-Main, Südhessen, Nordhessen, Osthessen).
  - Branche: genau eine von 7 Klassen (Maschinenbau, Automotive, Industrie und Fertigung, Pharma/Chemie/Medizintechnik, IT und Software, B2B-Dienstleistung, Sonstige).
  - Bereich der Person: HR, Vertrieb oder Geschäftsführung.
  - Größe: aus der Zahl der Beschäftigten abgeleitet: unter 250 = klein, unter 1.000 = mittel, sonst groß.
  - Orte werden über eine Tabelle einem Kreis zugeordnet (rund 240 Orte).
  - Personen bekommen einen festen Schlüssel: Name klein, Umlaute als Grundbuchstaben, andere Zeichen als „-“.
- Mitarbeiterzahl und Umsatz werden nur mit Beleg eingetragen.

**Mustersätze**
> Damit das Modell Firmen vergleichen kann, bringen wir alle Angaben in eine feste Form. Branche und Region sind keine Freitexte, sondern stammen aus festen Listen mit sieben Branchen und fünf Regionen. Die Firmengröße leiten wir aus der Zahl der Beschäftigten ab und teilen sie in drei Klassen.

> Jede Person erhält einen eindeutigen Schlüssel aus ihrem Namen. So erkennt das System, ob eine Person schon angeschrieben wurde, auch wenn der Name an verschiedenen Stellen leicht anders geschrieben ist.

**Belege**
- `docs/ARCHITEKTUR.md` → „Datenmodell“ (alle Felder je Sammlung)
- `lead-radar/config.js` → `REGIONEN`, `BRANCHEN`, `BEREICHE`, `ABDECKUNG.orte`
- `lead-radar/core.js` → `groesseVon` (Größenklassen)
- `prompts/suchlauf.md` → Schritt 6 (Regel für den Personenschlüssel)

**Tabellenidee:** Auszug aus dem Datenmodell `firmen` mit 8–10 wichtigen Feldern (name, region, branche, mitarbeiter, noten, quellen, ansprechpartner, stellen, status).

### 2.4 Datenqualität und Prüfung

**Kernaussagen**
- Jede Angabe braucht eine Quelle mit Link. Nur selbst geöffnete Quellen gelten als geprüft (`verified: true`).
- Jede Quelle hat eine Stärke: stark, mittel oder schwach.
- Importierte Firmen ohne geprüfte Quelle stehen auf „wartet auf Prüfung“, bis der Suchlauf sie bestätigt.
- An Aktualisierungstagen (Di, Do) frischt der Lauf die drei am längsten nicht gepflegten Firmen auf und öffnet ungeprüfte Quellen.
- Jede Auswahl-Entscheidung steht mit Begründung im Entscheidungsprotokoll, auch Ablehnungen („Firma X verworfen: kein B2B“).
- Änderungen von Menschen werden nie überschrieben, nur ergänzt. Jedes Schreiben prüft die Version (`if_version`), damit sich zwei Schreibvorgänge nicht überschreiben.

**Mustersätze**
> Für die Datenqualität gilt eine einfache Regel: Nichts wird ohne gelesene Quelle gespeichert. Jede Quelle ist mit Link und einer Einschätzung ihrer Stärke abgelegt.

> Jede Entscheidung des Suchlaufs wird mit Begründung protokolliert. So lässt sich später nachvollziehen, warum eine Firma aufgenommen oder verworfen wurde.

**Belege**
- `prompts/suchlauf.md` → „Harte Regeln“, „Protokoll“, Schritt 4
- `docs/ARCHITEKTUR.md` → `protokoll/<id>`, `quellen[…]`

**Gutes Praxisbeispiel für Datenprobleme** (aus `docs/innovationssignale/BERICHT.md`):
- Der größte Aufwand ist, die richtige Firma zu finden. Beispiel Baumüller: In CORDIS heißt die Firma „Baumüller Anlagen-Systemtechnik GmbH & Co KG“.
- Falsche Treffer: Die Suche nach „Knoll“ fand nur das Hans-Knöll-Institut und den Möbelhersteller Walter Knoll, nicht die gesuchte Firma.
- Ergebnis bei 5 Testfirmen: 1 EU-Projekt (20 %), 2 Firmen mit Veröffentlichungen. Zu wenig, um es als alleiniges Signal zu nutzen.

> Mustersatz: Ein Test mit fünf Firmen zeigte, dass die Zuordnung von Datensätzen zur richtigen Firma der aufwendigste Schritt ist. Namensvarianten und gleichnamige Einrichtungen führten zu fehlenden und zu falschen Treffern. Wir haben Forschungsdaten deshalb nicht als Signal je Firma übernommen, sondern nur je Branche.

### 2.5 Trennung von echten und simulierten Daten

**Kernaussagen**
- Es gibt eine Datenbank. Echt und Simulation werden über das Feld `sim` getrennt.
- Die Simulation verändert echte Felder nie. Sie schreibt nur in eine eigene Ebene (`firmen.sim`) und in Dokumente mit `sim: true`.
- Simulierte Adressen enden auf `.test`. Diese Endung ist reserviert, darüber kann keine Mail versendet werden.
- Alles Generierte ist sichtbar markiert: „generiert – nicht von der echten Person“.
- Zusätzlich gibt es Trainingsdaten mit generierten Firmen (25 je Lauf, Standardwert).

**Mustersatz**
> Echte und simulierte Daten liegen in derselben Datenbank, sind aber durch ein Kennzeichen streng getrennt. Im Echt-Modus sieht man keine simulierten Daten, und die Simulation verändert nie echte Felder.

**Belege**
- `docs/ARCHITEKTUR.md` → „Trennung Echt und Simulation“
- `lead-radar/config.js` → `SIM.domain`, `SIM.marke`, `A_DEF.sim_training_pro_lauf`

### 2.6 Datenschutz und Ethik (kurz, aber nicht weglassen)

- Zu Personen nur Berufliches und Öffentliches.
- Keine persönlichen E-Mail-Adressen speichern, nur ein Firmenmuster mit Quelle (z. B. vorname.nachname@firma.de).
- Kein automatischer Versand. Echte Mails schickt nur ein Mensch.
- Wer absagt, wird nie wieder angeschrieben (Sperrliste).

Belege: `CLAUDE.md`, `prompts/suchlauf.md` → „Harte Regeln“, `docs/ARCHITEKTUR.md` → „Regeln, die immer gelten“.

### Ehrlich sagen (Grenzen von Teil 2)
- Die Daten sind eine Auswahl öffentlicher Quellen, keine Vollerhebung aller Firmen in Hessen.
- Die Noten je Kriterium vergibt ein Sprachmodell nach festen Regeln. Das ist eine Einschätzung, keine Messung.
- Patentdaten wurden nicht geprüft (kein Zugang).
- Forschungsdaten (OpenAlex, CORDIS) ergaben bei Mittelständlern kaum Treffer.

---

## Teil 3: Modellauswahl

**Ziel des Kapitels (1–2 Sätze für den Anfang):**
> In diesem Kapitel begründen wir, welche Modelle das Lead-Radar nutzt: ein Bewertungsmodell, das Firmen in eine Rangfolge bringt, ein Lernmodell, das diese Rangfolge aus Antworten verbessert, ein Simulationsmodell zum Testen und die Wahl der KI-Sprachmodelle für Recherche und Texte.

Tipp: Ein Satz am Anfang, dass „Modell“ hier vier Dinge meint, hilft dem Leser sehr.

### 3.1 Bewertungsmodell (Scoring)

**Kernaussagen**
- Gewichtete Summe aus fünf Kriterien, je Note 0 bis 5:

| Kriterium | Gewicht | Was 5 Punkte bedeutet |
|---|---|---|
| Passung zur Professur (fit) | 0,35 | klarer Bezug zu Vertrieb, als Fallbeispiel geeignet |
| Nähe zu Mittelhessen (region) | 0,25 | Sitz in Mittelhessen |
| Größe (size) | 0,15 | ab 1.000 Beschäftigte (1 = unter 20) |
| Qualität der Belege (evidence) | 0,15 | zwei unabhängige gelesene Quellen |
| Zeitpunkt (timing) | 0,10 | Ausbau, neuer Bereich, Vertrieb oder HR stellt ein |

- Formel: Punktzahl = 0,35·fit + 0,25·region + 0,15·size + 0,15·evidence + 0,10·timing (Ergebnis 0 bis 5).
- Schwellen: ab 3,5 Longlist, ab 4,0 Vorschlag für die Shortlist (nur mit einer Person in HR oder Vertrieb).
- Die Gewichte sind fest und stehen an einer Stelle (`config.js`).

**Rechenbeispiel (zum Einsetzen):**
fit 4, region 5, size 3, evidence 4, timing 2 → 0,35·4 + 0,25·5 + 0,15·3 + 0,15·4 + 0,10·2 = 1,40 + 1,25 + 0,45 + 0,60 + 0,20 = **3,90** → Longlist, knapp unter der Shortlist-Schwelle.

**Begründung der Modellwahl (Argumente, die ihr nutzen könnt)**
- Zu Beginn gibt es keine Antworten von Firmen. Ein Modell, das aus Daten lernt (z. B. eine Regression), hätte nichts zum Lernen. Ein Punktemodell mit Expertengewichten funktioniert ab dem ersten Tag.
- Das Modell ist durchschaubar: Jede Punktzahl lässt sich in fünf Noten zerlegen und begründen. Das ist wichtig, weil Menschen die Auswahl prüfen und freigeben.
- Die Gewichte spiegeln das Ziel der Professur: Passung und Nähe zu Gießen zählen am meisten.
- Bitte prüfen: Ob ihr andere Modelle tatsächlich verglichen habt, steht nicht im Repo. Schreibt die Abwägung nur so, wie ihr sie wirklich gemacht habt.

**Mustersatz**
> Wir haben uns für ein gewichtetes Punktemodell entschieden. Zu Projektbeginn lagen keine Rückmeldungen von Firmen vor, mit denen ein datengetriebenes Modell hätte trainiert werden können. Das Punktemodell ist dagegen sofort einsetzbar und für jede Firma nachvollziehbar, weil sich die Punktzahl in fünf begründete Einzelnoten zerlegen lässt.

**Belege**
- `lead-radar/config.js` → `GEW`, `KRIT`, `A_DEF.longlist_min`, `A_DEF.shortlist_schwelle`
- `lead-radar/core.js` → `compute()` (Berechnung `_score`)
- `prompts/suchlauf.md` → Schritt 3 (Definition der Noten), Schritt 5 (Shortlist)
- `docs/ARCHITEKTUR.md` → „Lernen“ (Gewichte von Tobias Weiß)

### 3.2 Lernmodell (Lernzuschlag)

**Kernaussagen**
- Das Punktemodell bleibt die Grundlage. Dazu kommt ein Lernzuschlag von höchstens ±0,5 Punkten.
- Erfolg eines Kontakts: Termin oder Interesse = 1, Rückfrage = 0,5, „später“ = 0,2, sonst 0. Keine Antwort nach 7 Tagen zählt als 0.
- Gelernt wird je Merkmal: Branche, Region, Größe, Bereich der Person, Art des Aufhängers, Angebot.
- Geglättete Quote: (Erfolge + k · Basisquote) / (Kontakte + k), mit k = 20. Bei wenig Daten bleibt die Quote nahe am Durchschnitt.
- Relative Abweichung von der Basisquote × Faktor 0,6 = Beitrag. Die Beiträge der Merkmale einer Firma werden addiert und auf ±0,5 begrenzt.
- Eine echte Antwort zählt wie 5 simulierte.
- Merkmalswerte mit weniger als 5 Kontakten werden nur grau angezeigt.
- Die Seite zeigt beides: „4,60 (+0,12 gelernt)“, mit den drei stärksten Gründen.

**Rechenbeispiel:**
Basisquote 20 %. Ein Merkmal (z. B. Branche Maschinenbau) hat 40 Kontakte mit 12 Erfolgspunkten (roh 30 %).
Geglättet: (12 + 20 · 0,20) / (40 + 20) = 16 / 60 = 26,7 %.
Abweichung: (26,7 − 20) / 20 = +33 %. Beitrag: 0,33 · 0,6 = **+0,20 Punkte**.
Ohne Glättung wäre der Beitrag 0,5 · 0,6 = +0,30. Die Glättung dämpft also den Effekt kleiner Stichproben.

**Begründung der Modellwahl**
- Die Glättung schützt vor Zufallstreffern bei wenigen Kontakten (Idee wie bei einer Schrumpfung zum Mittelwert).
- Die Begrenzung auf ±0,5 sorgt dafür, dass das Lernen die Expertengewichte ergänzt, aber nicht ersetzt.
- Das Modell ist einfach genug, um es auf der Seite zu erklären („Branche Maschinenbau: 31 % Erfolg statt 22 %, n = 140“).

**A/B-Tests**
- Ein Experiment vergleicht zwei Varianten einer Mail (z. B. Einstieg über eine Stelle oder über einen Ausbau, kurz oder lang).
- Entschieden wird erst ab 30 Kontakten je Variante und mindestens 8 Prozentpunkten Unterschied.

**Mustersatz**
> Das Lernmodell verändert die Rangfolge nur vorsichtig. Es vergleicht die Erfolgsquote je Merkmal mit dem Durchschnitt und glättet sie, damit wenige Kontakte wenig bewirken. Der Zuschlag ist auf einen halben Punkt begrenzt, sodass die fachlich begründeten Gewichte die Grundlage bleiben.

**Belege**
- `lead-radar/config.js` → `LERNEN` (erfolg, gewicht_echt, glaettung, faktor, max_zuschlag, merkmale, min_n)
- `lead-radar/core.js` → `lernDaten()`, `lernStats()`, `lernZuschlag()`
- `docs/ARCHITEKTUR.md` → „Lernen“
- `prompts/simulation.md` → Schritt 8 und Skript L (Experimente, Schwelle 30)
- `docs/PLAN-simulation.md` → B2 Schritt 7 (8 Prozentpunkte)

### 3.3 Simulationsmodell

**Kernaussagen**
- Weil es anfangs kaum echte Antworten gibt, testet eine Simulation den ganzen Ablauf. Dreimal je Werktag (10:43, 13:43, 16:43).
- Fünf Personas mit festen Anteilen und Antwortwahrscheinlichkeiten:

| Persona | Anteil | keine Antwort | Termin |
|---|---|---|---|
| vielbeschäftigt | 35 % | 75 % | 1 % |
| offen | 20 % | 35 % | 10 % |
| skeptisch | 20 % | 50 % | 2 % |
| nicht zuständig | 15 % | 55 % | 0 % |
| später | 10 % | 30 % | 2 % |

- Annahmen verschieben die Chancen auf positive Antworten: Mailqualität ab 8 Punkten × 1,4, unter 6 × 0,6, Angebot passt zum Bereich × 1,3, konkreter Aufhänger × 1,3, Mittelhessen × 1,15.
- Saison: z. B. zwischen den Jahren Faktor 0,5, Quartalsende 0,8, Semesterstart 1,1.
- Wichtige Designentscheidung: Den Zufall zieht ein Python-Skript, nicht das Sprachmodell. Das Sprachmodell schreibt nur den Text der Antwort.

**Mustersatz**
> Die Ergebnisse der Simulation würfelt ein Skript nach festen Wahrscheinlichkeiten. Das Sprachmodell formuliert nur den Antworttext. So bleibt die Verteilung der Ergebnisse kontrolliert und hängt nicht davon ab, wie ein Sprachmodell eine Mail „gefällt“.

**Ehrlich sagen**
> Was das System aus der Simulation lernt, kann nur so gut sein wie diese Annahmen. Die Anteile und Faktoren sind gesetzt, nicht gemessen. Echte Antworten zählen deshalb fünffach und korrigieren die Annahmen mit der Zeit.
(Dieser Satz steht fast wörtlich als Kommentar in `config.js` → `SIM`.)

**Belege**
- `lead-radar/config.js` → `SIM` (personas, annahmen, saison, adresse, kritiker_min)
- `prompts/simulation.md` → „Zufall“, Skript W, Schritte 1–9
- `docs/PLAN-simulation.md`

### 3.4 Auswahl der KI-Sprachmodelle

**Kernaussagen**
- Drei Stufen nach Aufgabe:

| Aufgabe | Modell | Einstellung | Warum |
|---|---|---|---|
| Recherche, Bewertung, Auswahl („denken“) | Claude Sonnet | hoher Aufwand | braucht Urteil und genaue Quellenarbeit |
| Mailentwürfe, Berichte („schreiben“) | Claude Sonnet | mittlerer Aufwand | gute Sprache, Kosten im Rahmen |
| Massenaufgaben: simulierte Antworten, Kritiker, Bewertung von Trainingsfällen („schnell“) | Claude Haiku | geringer Aufwand | viele Aufrufe, günstig und schnell |
| Planen und Prüfen der Bauschritte | Claude Opus | – | stärkstes Modell für Entwurf und Kontrolle |

- Aufgabenteilung im Suchlauf: Sonnet sucht und entscheidet selbst. Texte für Menschen schreibt ein eigener Sonnet-Subagent, der nur Fakten, Plan und Regeln bekommt.
- Zweistufige Qualitätskontrolle der Mails in der Simulation:
  1. Qualitätsprüfung nach fünf Kriterien (Sinn, Logik, Bezug, Länge, Ton), 0–10 Punkte. Unter 7: einmal neu schreiben.
  2. Kritiker (Haiku) liest als „strenger Leser mit vollem Postfach“, gibt Punkte und Spamrisiko. Unter 6: einmal neu schreiben. Der Kritiker ändert den Text nie selbst.

**Begründung der Modellwahl**
- Kosten und Qualität abwägen: Das teure Modell nur dort, wo Urteil nötig ist. Haiku für viele gleichartige Aufgaben.
- Trennung von Recherche und Schreiben: Der schreibende Subagent kennt nur geprüfte Fakten. Das senkt das Risiko erfundener Angaben.
- Eine eigene Kritiker-Rolle prüft den Text von außen, statt dass der Autor sich selbst bewertet.
- Alle Modelleinstellungen stehen an einer Stelle und lassen sich ohne Codeänderung tauschen.

**Mustersatz**
> Wir setzen Sprachmodelle nach Aufgabe ein. Für Recherche und Texte, die Menschen lesen, nutzen wir Claude Sonnet. Für Massenaufgaben wie simulierte Antworten oder die Bewertung vieler Entwürfe nutzen wir das kleinere und günstigere Modell Claude Haiku. Recherche und Schreiben sind getrennt: Das schreibende Modell erhält nur geprüfte Fakten und kann so weniger erfinden.

**Belege**
- `lead-radar/config.js` → `MODELL` (denken, schreiben, schnell)
- `CLAUDE.md` → „Arbeitsweise“ (Opus plant und prüft, Sonnet baut, Haiku für Massenaufgaben)
- `prompts/suchlauf.md` → „Modelle“
- `prompts/simulation.md` → Schritt 3 (Qualitätsprüfung) und 3c (Kritiker)
- `docs/ARCHITEKTUR.md` → „Automatik“

### Ehrlich sagen (Grenzen von Teil 3)
- Die Gewichte des Punktemodells sind gesetzt, nicht statistisch geschätzt.
- Die Noten selbst vergibt ein Sprachmodell. Gleiche Firma, anderer Lauf, kann leicht andere Noten ergeben.
- Lernergebnisse beruhen bisher vor allem auf simulierten Antworten.
- Die Wahl der Sprachmodelle ist nach Kosten und Aufgabe begründet, nicht in einem eigenen Vergleichstest gemessen (falls ihr doch getestet habt: Ergebnisse hier einsetzen).

---

## Checkliste vor der Abgabe
- [ ] Zahlen aus `config.js` mit dem aktuellen Stand abgeglichen (Gewichte, Schwellen, `LERNEN`, `SIM`, `MODELL`).
- [ ] Mindestens ein Rechenbeispiel je Modell (Punktzahl, Lernzuschlag).
- [ ] Jede Modellwahl hat einen Grund und eine Grenze.
- [ ] Echt und Simulation sind im Text klar getrennt.
- [ ] Professur immer „Professur für Vertriebsmanagement“.
- [ ] Repo als Quelle mit Datum angegeben.

## Offene Fragen an das Team
- Welche Gliederung gibt die Aufgabenstellung genau vor? (Diese Hilfe nimmt an: Teil 2 = Daten, Teil 3 = Modelle.)
- Wurden andere Bewertungsmodelle (z. B. Regression, reine Rangfolge nach Hand) wirklich verglichen? Wenn ja, in 3.1 ergänzen.
- Gibt es inzwischen echte Antworten? Dann in 3.2 Zahlen aus dem Dashboard nennen.
