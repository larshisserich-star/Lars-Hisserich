# Netzwerk-Radar

Vereinfachte Fassung des Lead-Radars. Gleiche Datenbank, gleiche Regeln, gleiche Simulation. Nur die Oberfläche ist kleiner.
Menü (Echt): Heute, Funnel, Aufgaben, Projekte, Netzwerk, Einstellungen. Die Sprache (Deutsch / English) stellst du in den Einstellungen ein. Sie wird im Browser unter `nr-lang` gemerkt.
Im Simulationsmodus steht im Menü zusätzlich: Automatik heute, Wochenbericht, Grenzen.

## Dateikarte
| Datei | Inhalt |
|---|---|
| `config.js` | Alle Stellschrauben (Kopie von `lead-radar/config.js`) |
| `core.js` | Logik, Zustand, Punktzahl, Signale, Vorlagen, Speichern, Lernen |
| `views.js` | Seiten Heute, Funnel, Aufgaben, Projekte, Netzwerk, Einstellungen, Dialoge, `render()` |
| `heute.js` | Karte „Als Nächstes“ (Entwürfe freigeben) und Quoten |
| `firma.js` | Firmenseite mit Zeitstrahl (`#firma-<id>`); hier sind auch die Entwürfe zu erreichen |
| `labor.js` | Nur Simulation: Menü, Wochenbericht, Grenzen |
| `notif.js` | Glocke |
| `suche.js` | Suche mit Strg+K |
| `events.js` | Klicks, Eingaben, Laden, Start |
| `index.html` | Gerüst und Grundstil (Design wie lead-radar) |
| `ios.css`, `sim.css`, `firma.css`, `heute.css`, `labor.css`, `suche.css` | Stile |
| `tests/smoke.js`, `tests/seed.js` | Ein Rauchtest mit Schein-Datenbank: `node netzwerk-radar/tests/smoke.js` |

Entwürfe gibt es nur auf der Firmenseite und im Personenprofil (kein Postausgang). Nichts wird je automatisch verschickt.

## Veröffentlichen
Artifact-Tool: `file_path` = `netzwerk-radar/index.html`, `url` = die Live-URL dieser neuen Seite (nicht die des Lead-Radars). Fähigkeiten nicht angeben, sie bleiben erhalten. Beim ersten Mal braucht die Seite `db`, `user` und `sample`.
`files`:
```
{"config.js":"netzwerk-radar/config.js","core.js":"netzwerk-radar/core.js","views.js":"netzwerk-radar/views.js",
 "heute.js":"netzwerk-radar/heute.js","firma.js":"netzwerk-radar/firma.js","labor.js":"netzwerk-radar/labor.js",
 "notif.js":"netzwerk-radar/notif.js","suche.js":"netzwerk-radar/suche.js","events.js":"netzwerk-radar/events.js",
 "ios.css":"netzwerk-radar/ios.css","sim.css":"netzwerk-radar/sim.css","firma.css":"netzwerk-radar/firma.css",
 "heute.css":"netzwerk-radar/heute.css","labor.css":"netzwerk-radar/labor.css","suche.css":"netzwerk-radar/suche.css"}
```
Die Automatik (`prompts/*.md`, geplante Aufgaben) schreibt in dieselbe Datenbank wie das Lead-Radar. Läuft das Netzwerk-Radar als eigenes Artefakt, braucht es eine eigene Datenbank oder dasselbe Artefakt-Ziel für `ArtifactData`.
