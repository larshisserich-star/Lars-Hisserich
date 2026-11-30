# Machbarkeits-Test: offene Innovations-Signale je Firma

Stand 30.11.2026. Getestet mit Sanner, Baumüller, JUMO, Knoll, Grünbeck. Nichts in Dateien oder Datenbank der Lead-Radar-Seite geschrieben.

**Kurzfassung:** EU-Projekte und Forschung (CORDIS, OpenAlex) liefern bei diesen fünf Firmen kaum etwas. **Patente konnte ich nicht prüfen**, weil dafür ein Google-Zugang nötig ist (Anleitung unten, Skript liegt bei). Als alleiniges Signal taugt das, was ich messen konnte, nicht.

## A) Tabelle

| Firma (gewählte Einheit) | Patentfamilien gesamt | Trend 3 gegen 3 Jahre | EU-Projekte | Publikationen (OpenAlex, 2016–2025) | Stärke | Quelle |
|---|---|---|---|---|---|---|
| Sanner (Sanner GmbH, Bensheim) | nicht geprüft | nicht geprüft | 0 (keine Treffer) | 0 (keine Treffer) | – | CORDIS, OpenAlex |
| Baumüller (Baumüller Nürnberg GmbH; in CORDIS „Baumüller Anlagen-Systemtechnik GmbH & Co KG“) | nicht geprüft | nicht geprüft | 1 | 1 (7 insgesamt seit 2008) | stark für die Projekte, mittel für Publikationen | CORDIS, OpenAlex |
| JUMO (JUMO GmbH & Co. KG, Fulda) | nicht geprüft | nicht geprüft | 0 (keine Treffer) | 22 | mittel | CORDIS, OpenAlex |
| Knoll (Knoll Maschinenbau GmbH, Bad Saulgau) | nicht geprüft | nicht geprüft | 0 (keine Treffer) | 0 (keine Treffer) | – | CORDIS, OpenAlex |
| Grünbeck (Grünbeck Wasseraufbereitung GmbH, Höchstädt) | nicht geprüft | nicht geprüft | 0 (keine Treffer) | 0 in 2016–2025 (1 aus 1987, 1 von 2014 unter anderer Schreibweise) | schwach | CORDIS, OpenAlex |

Hinweis zu Knoll: Die einzigen Treffer waren das „Hans-Knöll-Institut“ in Jena (ein Forschungsinstitut) und „Walter Knoll“ (Möbel, 0 Veröffentlichungen). Beides sind nicht die gesuchte Firma und zählen nicht.

## B) Details

**Baumüller**
- EU-Projekt „RESHIP“ (Wasserstoffantriebe für Schiffe, Horizon Europe), Laufzeit 01.09.2022 bis 30.04.2026, Rolle Partner, Förderung für Baumüller 225.000 € (Gesamtprojekt rund 3,76 Mio. €). Stärke: stark.
- Veröffentlichung 2025: „Detection of localized bearing faults in PMSMs by means of envelope analysis and wavelet packet decomposition“ (Mechatronics). Davor nur Arbeiten von 2008 bis 2012. Stärke: mittel.

**JUMO**
- 22 Treffer in 2016–2025, letzte 3 Jahre (2023–2025): 7, die 3 Jahre davor (2020–2022): 11. Das wäre ein Rückgang von etwa 36 %, bei so kleinen Zahlen aber ohne Aussagekraft.
- Fast alle Treffer sind Artikel in der Fachzeitschrift „CITplus“ (z. B. „Sichere Prozesse im Prüflabor“, 2023), also Produkt- und Anwendungsbeiträge, keine Forschung. Eine echte Konferenzarbeit: „Enhancing the Robustness of Model-Predictive Control using G…“ (2024). Stärke: mittel.

**Grünbeck**
- Zwei alte Treffer: Modul-Veröffentlichung 1987 und eine Arbeit zu Ultrafiltration in einem Kernkraftwerk (2014, andere Schreibweise „Gruenbeck“). Nichts im Testzeitraum.

**Sanner, Knoll:** keine Treffer in beiden Quellen.

## C) Urteil

**Nur bei Technik-Firmen, und selbst dort nicht allein.** Aus den Zahlen: Von 5 Firmen hat 1 ein EU-Projekt (20 %), 2 haben überhaupt Veröffentlichungen im Testzeitraum, bei einer davon sind es Fachzeitschriften-Beiträge. Für „ändert sich die Innovationsaktivität gerade?“ reichen so kleine Zahlen nicht. Ob Patente das ändern, weiß ich nicht, denn sie sind der eigentlich vielversprechende Teil und wurden nicht geprüft. Meine Vermutung (nicht belegt): Patente liefern bei Technik-Mittelstand mehr Treffer, bei Sanner (Kunststoffverpackungen) und Grünbeck (Wasseraufbereitung) vermutlich auch.

## D) Aufwand und Kosten für ca. 200 Firmen

Alle Angaben sind Schätzungen, außer wo „getestet“ steht.
- **CORDIS (EU-Projekte), am einfachsten:** Die Dateien aller Projekte und Organisationen sind frei herunterladbar (Horizon Europe rund 38 MB, Horizon 2020 rund 55 MB, **getestet**). Einmal laden, dann am eigenen Rechner nach Firmennamen suchen. Kosten 0 €, Aufwand pro Woche wenige Minuten. Die Datei ändert sich nur gelegentlich, wöchentlich genügt. Firmen heißen dort oft anders (Schreibweise ohne Umlaute, andere Rechtsform), siehe Baumüller.
- **OpenAlex (Forschung):** Kostenlos, ohne Anmeldung **getestet**. Für 200 Firmen etwa 2 bis 4 Abfragen je Firma, also unter 1.000 Abfragen, in wenigen Minuten. Ob dauerhaft kein Schlüssel nötig ist, habe ich nicht geprüft. Das Problem ist die Zuordnung: Ich habe die Suche über den Text der Anschrift gemacht, weil die Firmen als Institution nicht angelegt waren (Sanner, JUMO, Baumüller: 0 Institutionen).
- **Patente (Google Patents über BigQuery):** Kein Geld bei kleinem Umfang, aber ein Google-Konto mit eingerichtetem Cloud-Projekt. Google gewährt nach eigener Angabe monatlich 1 TB Abfragen kostenlos. Ob eine Abfrage für 200 Firmen darunter bleibt, habe ich nicht gemessen. Rechne mit einer Einrichtung von etwa einer Stunde und danach mit einer Wochenabfrage. Alternative ohne Google: die Suche der Patentämter (DPMA, EPO). Die Programmschnittstelle des EPO braucht eine Registrierung, die Webseiten wollte ich nicht automatisch abfragen, weil die Nutzungsbedingungen das möglicherweise untersagen.
- **Größter Aufwand bei allen drei:** Die richtige Firma zu finden (Namensvarianten, Tochterfirmen). Das ist Handarbeit für die erste Liste, danach pflegbar.

## Was du einrichten musst (nur für Patente)
1. Google-Konto, dann in der „Google Cloud Console“ ein neues Projekt anlegen (Abrechnung muss für die kostenlose Nutzung nicht aktiv sein, aber die BigQuery-Seite verlangt manchmal eine Zahlungsart zur Bestätigung. Das ist nicht von mir geprüft).
2. Auf dem PC: Python 3 installieren, dann in der Eingabeaufforderung `pip install google-cloud-bigquery` und `gcloud auth application-default login`. Das zweite braucht das Google-Cloud-Werkzeug, das du installieren müsstest. Wenn das auf deinem PC gesperrt ist, kann die Abfrage auch direkt in der BigQuery-Weboberfläche laufen: den SQL-Text aus `patente_bigquery.py` hineinkopieren.
3. Das Skript `docs/innovationssignale/patente_bigquery.py` starten. Es liest nur und schreibt `patente_je_jahr.csv`.

Alternativ schicke mir die Ergebnistabelle, dann rechne ich Trend und Bericht fertig.

## E) Was ich nicht prüfen konnte
- Alle Patentzahlen und der Patent-Trend (kein Google-Zugang; kein Scraping).
- Ob weitere Rechtseinheiten der Firmen (Tochterfirmen, andere Schreibweisen) in CORDIS stehen. Gesucht habe ich nach: Sanner, Baumüller/Baumueller, JUMO, Knoll, Grünbeck/Gruenbeck/Grunbeck im Namen.
- Ob Veröffentlichungen unter anderen Anschriften der Firmen stehen. Suche war nur über Text der Anschrift („Baumüller Nürnberg“, „JUMO Fulda“, „Grünbeck Wasseraufbereitung“, „Sanner GmbH“, „Knoll Maschinenbau“), also können Treffer fehlen.
- Der Vergleich mit dem Markt-Radar von hy (die Seite habe ich nicht gelesen).
- Ob die Quellen dauerhaft ohne Schlüssel erreichbar bleiben.
