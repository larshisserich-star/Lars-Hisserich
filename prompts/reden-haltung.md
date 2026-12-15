# Lobby-Radar: Reden lesen und Haltung vorschlagen (Entwurf, noch nicht als Aufgabe geplant)

Ziel: Für ein Thema (z. B. `gluecksspiel`) die Haltung von Personen zu unserem Anliegen vorschlagen, jede Einstufung mit Fundstelle.

Eingabe: Sammlung `themen/<id>` (Stichworte, `position` = unser Anliegen in einem Satz) und `personen/*` mit `reden_liste` (Auszüge der Plenarreden, Fundstelle `url`).
Ablauf:
1. Personen wählen: `reden[<themaId>] >= 1` oder Treffer im Ranking.
2. Pro Person die Auszüge lesen (Haiku, günstig). Frage: Steht die Person unserem Anliegen nahe? Antwort −2 (klar dagegen) bis +2 (klar dafür), 0 = neutral oder nicht erkennbar, dazu ein Satz Begründung und die Fundstelle (Sitzung, Datum, Link).
3. Unsichere oder widersprüchliche Fälle prüft Sonnet. Nichts erfinden: ohne belegte Aussage bleibt die Haltung leer.
4. Schreiben: `personen/<id>.haltung.<themaId>` und Protokoll mit Begründung. Bestehende manuelle Haltungen nie überschreiben.
Grenzen: Auszüge zeigen nur 330 Zeichen je Rede. Für eine belastbare Einstufung die ganze Rede aus dem Plenarprotokoll (`dserver.bundestag.de/btp/21/21NNN.xml`) lesen. Nur Öffentliches und Berufliches. Nichts verschicken.
