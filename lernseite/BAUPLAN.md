# Lernseite „Data to Decisions“ – Bauplan

Dateien: `content.js` (Inhalte, `window.C`), `figures.js` (`window.F`, Bilder), `app.js` (Logik), `styles.css`, `index.html`. Kein Build, kein Framework, einfache Skripte. Reihenfolge: content, figures, app (alle am Ende von body).

## Gestaltung
Leitidee: Textmarker auf Papier. Das Linienknäuel der Vorlesungsfolien entwirrt sich zu einer klaren Prognoselinie, die in einem Punkt (Entscheidung) endet.
Farben (CSS-Variablen in styles.css, `light-dark()`):
--bg #ffffff / #181713 · --ink #16150f / #f4f1e4 · --mark #ffe04a / #f0cb2b (Textmarker, Flächen; darauf immer Text --onmark #16150f) · --soft #f5f4ee / #24221c (ruhige Fläche) · --line #d9d6c8 / #3d3a30 · --mute #5f5c4f / #b0ab98 · --red #d42f3f / #ff7a80 (nur Fallen und falsche Antworten) · --ok #1d6fd1 / #7db4ff (richtig) 
Schrift: Titel „Familjen Grotesk“ 700, Text „Atkinson Hyperlegible“ 400/700 (Google Fonts, Fallback system-ui). Text 17px, nie unter 13px. Überschriften 32–52px, Satzschreibung.
Verboten: Emojis, Verläufe, Akzentbalken links an Karten, GROSSBUCHSTABEN-Labels mit Sperrung, 01/02/03-Nummern, Schattenkarten-Raster, Theme-Schalter, Monospace.

## Schnittstelle Bilder
`window.F[id] = function(el){…}` zeichnet in das leere Element `el` (Klasse `fig`). Farben nur über CSS-Variablen. Zusätzliches CSS für Bilder: Datei `figures.css`, alle Klassen beginnen mit `f-`.

## Veröffentlichen
Privates claude.ai-Artefakt: https://claude.ai/artifact/EvJBqqNHopZz4Yhas2KTUz (Fähigkeiten `db`, `user`, `sample`). Alle Dateien außer BAUPLAN.md hochladen, gleiche Adresse behalten.
Neues Kapitel: nur `content.js` ergänzen, dazu bei Bedarf Bilder in `figures.js` und Knotenpositionen in `app.js`. Bestehende IDs nie ändern.
