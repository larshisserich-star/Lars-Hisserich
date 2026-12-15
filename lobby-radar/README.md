# Lobby-Radar

> Stand 2. Ausbau: Stakeholder-Startseite (Themen anlegen, markieren, automatisch vorschlagen), Chance neben Einfluss mit farbiger Begründung, Reiter-Profil mit Zeitleiste und Reden, Bundesrat (172) und Hessische Landesregierung (23). Mitarbeiter stehen NICHT auf den Bundestagsseiten (geprüft). Neue Skripte: `tools/hole-reden.sh`, `import-reden.js`, `import-laender.js`, `bilder.js`; Prompt-Entwurf `prompts/reden-haltung.md`. Fotos jetzt `fotos/bt-N.jpg`, `br-N.jpg`, `he-N.jpg`; Feld `bild` = `datei@Spalte,Zeile,Spalten,Zeilen`. Neue Sammlung `themen/<id>` {name, stichworte, ausschuss, position, hinweis, eigen, stakeholder[{id,notiz,auto,seit}]}. Personen haben zusätzlich rolle, reden_n, reden_liste. Veröffentlichen: zusätzlich `daten/reden.js`, `daten/weitere.js`, `fotos/bt-0…5`, `br-0…1`, `he-0`.

Gleicher Aufbau und gleiches Design wie Lead-Radar und Netzwerk-Radar, aber für eine **Lobbyagentur**: Politikerinnen und Politiker nach Thema in einem Koeffizienten-Ranking. Die Datenbank startet **leer**. Der Knopf „Bundestag einlesen“ auf der Seite „Überblick“ füllt sie.

## Dateikarte
| Datei | Inhalt | Öffnen, wenn … |
|---|---|---|
| `config.js` | **Alle Stellschrauben**: Themen (Ausschüsse, Stichworte), Gewichte des Koeffizienten (`KOEFF`), Ebenen, Fraktionen | Ranking oder Themen ändern |
| `core.js` | Zustand, Speichern, Texttreffer, `koeff()`, `ranking()`, Import | Rechnung ändern |
| `views.js` | Seiten Überblick, Themen-Ranking, Personen, Quellen und Ausbau; Profil-Dialog | Seiten ändern |
| `events.js` | Klicks, Filter, Laden, Start | neue Knöpfe |
| `index.html` | Grundstil (wie Netzwerk-Radar) und Gerüst | Aussehen ändern |
| `daten/bundestag.js` | 630 aktive Abgeordnete (erzeugt, nicht von Hand ändern) | nie |
| `fotos/atlas-0…5.jpg` | Fotos als 6 Bildsammlungen (7×15 Köpfe je 120×160), erzeugt von `import-mdb.js`. Das Feld `bild` einer Person heißt `fotos/atlas-N.jpg@Spalte,Zeile`. Artefakte laden keine fremden Bilder | nie |
| `tools/hole-bundestag.sh`, `tools/import-mdb.js` | Daten holen und umwandeln | Daten auffrischen |
| `tests/smoke.js` | Rauchtest mit leerer Schein-Datenbank: `node lobby-radar/tests/smoke.js --shots` | nach jeder Änderung |

## Datenmodell
`personen/<id>` (id `bt-<Bundestags-ID>`): ebene (`bundestag|bundesrat|ministerium|land`), name, vorname, nachname, titel, fraktion, partei, land, wahlkreis, gewaehlt, geboren, beruf, bild (`fotos/atlas-N.jpg@Spalte,Zeile`), bild_quelle, profil, homepage, web[], gremien[{name,rolle,url}], bio, interessen[{abschnitt,text}], email, **email_art** (`muster` = nicht bestätigt), mitarbeiter[{name,funktion,quelle}], notiz, **haltung**{<themaId>: −2…+2}, **reden**{<themaId>: Anzahl}, stand.
Neu einlesen überschreibt die Bundestagsfelder, lässt aber notiz, mitarbeiter, haltung und reden stehen.

## Koeffizient (0–100)
Punkte: Rolle im passenden Ausschuss (Kernausschuss voll, Randausschüsse × `rand_ausschuss`), Stichwort in veröffentlichten Angaben, im Lebenslauf, Reden, Bonus Regierungsfraktion. Summe geteilt durch `KOEFF.norm`. Alles Annahmen, in `config.js` änderbar. „Anknüpfungspunkte“ sind Personen mit `haltung ≥ KOEFF.haltung_min`.

## Daten auffrischen
```bash
bash lobby-radar/tools/hole-bundestag.sh /tmp/roh      # lädt XML und Fotos von bundestag.de
node lobby-radar/tools/import-mdb.js /tmp/roh          # schreibt daten/bundestag.js und fotos/atlas-*.jpg (braucht ImageMagick montage)
```

## Ausbau (noch nicht gebaut)
1. **Reden und Haltung**: Plenarprotokolle und DIP-Schnittstelle des Bundestags lesen, Reden Themen zuordnen (`reden`), Haltung −2…+2 mit Fundstelle eintragen (`haltung`). Ein Lauf wie `prompts/suchlauf.md`, Sonnet für Einstufung, Haiku für Masse.
2. **Bundesrat**: Mitglieder und Ausschüsse von bundesrat.de, `ebene:"bundesrat"`.
3. **Ministerien**: Organigramme, Leitung bis Referatsleitung, E-Mail-Muster je Haus prüfen und mit `email_art` kennzeichnen.
4. **Landesparlamente**: nötig für Länder-Themen wie Glücksspiel.
5. **Lobbyregister** des Bundestags (Interessenvertreter und ihre Ziele) als eigene Gruppen je Thema.

## Regeln
Nichts verschicken. Zu Personen nur Öffentliches und Berufliches. Nichts erfinden: Fehlendes bleibt leer, die E-Mail ist ein Muster. Mitarbeiter nur mit öffentlicher Quelle.

## Veröffentlichen
Artifact-Tool `publish_files` mit `index.html`, `config.js`, `core.js`, `views.js`, `events.js`, `daten/bundestag.js` und allen `fotos/*.jpg`. Fähigkeit `db` (Sammlung `personen`). Die Live-URL hier eintragen: https://claude.ai/artifact/ULWRJQeU1q6dQJCECqw821 (privat, Fähigkeiten `db` und `user`; Seite startet mit leerer Datenbank).
