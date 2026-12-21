# Himmelsfront Land – Bauplan

Neuer Reiter **Land** im Hangar von Himmelsfront: Panzer auf derselben Karte, gleiche Grafik, gleiche Oberfläche.
Das Original `himmelsfront/index.html` (Branch `claude/elegant-bardeen-tqd0qg`) wird **nicht verändert**. Der Einbau
passiert erst nach dem Go des Nutzers über `einbau.js`. Dort arbeitet parallel eine andere Session.

## Dateien

| Datei | Inhalt | Wer |
|---|---|---|
| `panzerdaten.js` | `TANKS` (Fahr-/Waffenwerte) und `ARMOR` (Platten, Module). Reine Daten, kein THREE | A |
| `modelle.js` | `buildTank(type)`: 3D-Modelle | A |
| `panzerung.js` | Durchschlag, Winkel, Abnutzung. Reine Rechnung, kein THREE, in Node testbar | B |
| `spiel.js` | Fahren, Zielen, Zielfernrohr, KI, Anzeige, Touch, Ton. Definiert `LAND` | B |
| `land.css`, `land-menue.html`, `land-hud.html` | Oberfläche | B |
| `einbau.js` | `node einbau.js <original.html> <ziel.html>` fügt alles ein, prüft jeden Einhängepunkt | B |
| `tests/` | Rechentest (Node) und Browsertest (Playwright, Handy quer) | A/B |

Die vier JS-Dateien werden in dieser Reihenfolge verkettet und **innerhalb von GAME()** in
`const LAND=(()=>{ 'use strict'; … return LANDAPI; })();` eingepackt. Sie dürfen alles aus GAME() benutzen (`V3, clamp, lerp, sat, smooth, rnd,
D2R, PI, std, shell, bar, canvasTex, mulberry, world, camera, renderer, particles, audio, settings, $ …`), erzeugen aber
keine neuen Namen außerhalb von `LAND`. Die reinen Dateien enden mit
`if(typeof module!=='undefined')module.exports={…};` und laufen so auch in Node.

## Koordinaten

Meter. Vorne = **-Z**, rechts = +X, oben = +Y (wie die Flugzeuge). Ursprung = Boden unter der Wannenmitte.
Rahmen `hull` (Wanne), `turret` (Ursprung = Turmdrehkranz), `gun` (Ursprung = Schildzapfen, im Turmrahmen).

## Schnittstelle Daten

```js
TANKS[type]={maker,name,summary,side:'west'|'ost',
  mass /*t*/,power /*PS*/,vmax,vrev /*km/h*/,
  turretRate,gunRate /*Grad/s*/,elevMin,elevMax /*Grad*/,
  reload /*s*/,auto /*Ladeautomat*/,rounds,
  round:{name,v0 /*m/s*/,pen0 /*mm bei 0 m, senkrecht*/,loss /*mm je km*/},
  zoom:[min,max],reticle:'nato'|'ru',
  turretPos:[x,y,z] /*im Wannenrahmen*/,gunPos:[x,y,z] /*im Turmrahmen*/,muzzle:[x,y,z] /*im Rohrrahmen*/,
  sightPos:[x,y,z] /*im Turmrahmen*/,dims:{len,width,height,gauge,trackLen}}
```
Typen: `leo2a6`, `leo2a8`, `merkava4`, `t14`, `t90m`, `abrams` (M1A2 SEPv3).

```js
ARMOR[type]={plates:[…],modules:[…]}
plate={id,name /*deutsch*/,frame,q:[[x,y,z]×4] /*konvex, von außen gesehen gegen den Uhrzeigersinn*/,
  kind:'basis'|'era'|'nera',
  ke /*mm KE-Gleichwert entlang der Plattennormale; bei era 0*/,
  cut /*nur era: Anteil 0..1, den ein intaktes Element vom Durchschlag nimmt*/,
  tile:[w,h] /*m, Elementgröße bei era/nera*/}
module={id,name,frame,min:[x,y,z],max:[x,y,z],hp,
  typ:'crew'|'motor'|'getriebe'|'kraftstoff'|'munition'|'verschluss'|'rohr'|'kette'|'turmantrieb'|'optik',
  blowout /*nur munition: true = Ausblasdach, Besatzung überlebt*/}
```
- u-Achse = q0→q1, v-Achse = q0→q3. Raster: `nu=max(1,round(|q1-q0|/tile[0]))`, `nv` entsprechend.
- `ke/cos(Winkel)` ergibt die wirksame Dicke, also **nicht** schon die Schräge in `ke` einrechnen
  (Beispiel: Abrams-Oberwanne ca. 50 mm bei 82°). era/nera liegen als eigene Platten einige cm vor der Grundplatte.
- Die Werte sind Schätzungen nach öffentlichen Quellen für ein Spiel. Schwachstellen müssen spürbar sein: Unterwanne, Turmring,
  Seite, Heck, Dach, Blende. Front eines modernen Panzers hält einen ersten Treffer meist aus.

## Schnittstelle Modell

```js
buildTank(type) → {group,hull,turret,gun /*THREE.Group, Rohr um X drehbar*/,barrel /*Mesh/Group für den Rücklauf*/,
  tracks:{L:{map},R:{map}} /*Textur-offset = Laufband*/,wheels:{L:[…],R:[…]} /*rotation.x drehbar*/,
  era:{[plateId]:{mesh /*InstancedMesh*/,nu,nv}} /*Index = iv*nu+iu; verschwindet, wenn das Element verbraucht ist*/,
  mats:[…] /*für das Ausbrennen*/,radius}
```
Ein Panzer braucht höchstens etwa 25 Zeichenaufrufe (Geometrie je Material und Rahmen zusammenfassen).

## Panzerung (Kern der Aufgabe)

1. Geschosse sind **nur APFSDS-Pfeile**. Durchschlag = `pen0 - loss*km`.
2. Der Strahl läuft durch alle Platten in Reihenfolge der Entfernung (era → nera → basis).
3. Winkel θ zwischen Flugrichtung und Normale. Wirksam = `ke*zustand/cos θ`. Ab etwa 80° Abpraller (nur Kratzer).
4. **Abnutzung an der Stelle:** Jede Platte hat ein Zellraster (ca. 12 cm) mit Zustand 1 → 0,1. Ein Treffer senkt ihn in der Mitte stark
   (rund 35–50 %), mit weichem Rand (Radius ca. 25 cm). Zweiter Treffer daneben: kaum Wirkung. Gleiche Stelle: deutlich dünner.
5. **Reaktivpanzerung (era):** Element getroffen = verbraucht, danach dort kein Schutz mehr. Nachbarn können mitgehen.
6. **Wucht-/Verbundmodule (nera, z. B. Keile des Leopard):** Element verliert je Treffer rund 45 % seiner Wirkung.
7. Restdurchschlag → Splitterkegel durch die Module (Besatzung, Munition, Motor …).
8. Munition ohne Ausblasdach = Turm fliegt. Weniger als 2 Mann Besatzung = zerstört.

`panzerung.js` bietet: `makeArmorState(type)`, `resolveShot(state,rays,pen,{dry,rng})` (rays = Strahl je Rahmen `{o,d}`),
`penAt(round,dist)`. `dry:true` ändert nichts (für die Durchschlagsanzeige). Ergebnis:
`{result:'durchschlag'|'gestoppt'|'abpraller'|'daneben',steps:[{plate,name,kind,theta,ke,zustand,los,penVor,penNach}],rest,hit:{frame,p},modules:[{id,dmg}],frags:[…]}`.

## Zielfernrohr (Vorbild War Thunder, nicht World of Tanks)

- Außenansicht: Kamera hinter dem Panzer, kleiner Punkt = wohin ich schaue, Kreis = wohin das Rohr zeigt. Turm läuft mit begrenzter
  Geschwindigkeit nach. Kein wachsender Streukreis wie bei World of Tanks.
- Visier: runde schwarze Maske, feines Fadenkreuz mit Lücke, waagerechte Strich-Teilung (Vorhalt, in mil), senkrechte Entfernungsleiter
  mit Zahlen (×100 m) nach der echten Fallkurve des Pfeils, stufenloser Zoom im Bereich `zoom`, Anzeige `12,0×`.
- Laser-Entfernungsmesser: setzt die Entfernung, das Rohr hebt sich passend. Vorhalt gegen fahrende Ziele macht der Spieler.
- Farbe des Mittelpunkts: grün/gelb/rot nach Durchschlagschance an genau dieser Stelle (abschaltbar).
- Im Visier ist die Kamera-Nahebene 3–4 m, sonst flimmert es in der Ferne.

## Karte

Dieselbe Welt über `ensureWorld()`. Achtung: Das sichtbare Gelände ist ein Netz mit 51-m-Dreiecken. Höhe für Panzer, Geschosse und Kamera deshalb
aus `world.terrain.geometry` interpolieren (gleiche Diagonale wie PlaneGeometry) + `slabH`, **nicht** aus `groundY`.
Häuser: InstancedMesh in `world.scene` (Box, `VILLAGES.length*22`), Hallen: `airfield.boxes`, Bäume: `world.trees`
(werden beim Überfahren umgelegt). Meer und Kartenrand sperren.

## Handy

Quer. Links Fahr-Joystick, rechte Bildhälfte wischen = zielen, FEUER groß rechts unten (Ziehen auf dem Knopf zielt mit), VISIER, Zoom-Regler,
ENTF. Tasten mindestens 48 px, `env(safe-area-inset-*)`, kein Browser-Zoom, Mehrfinger-Bedienung. Auflösung sinkt automatisch,
wenn die Bildrate unter etwa 30 fällt.

## Tarnungen (Panzer und Flugzeuge)

Jeder Panzer und jedes Flugzeug bekommt 4–6 wählbare Tarnungen. Gegner und Verbündete fahren und fliegen mit passenden, wechselnden Tarnungen.

- `CAMOS[type]=[{id,name,colors:['#…',…]}]` in `panzerdaten.js`; der erste Eintrag ist die Vorgabe. `buildTank(type,{camo:id})` (A).
- `himmelsfront/tarnung/tarnung.js` (Agent C) wird **vor** `LAND` in GAME() eingefügt und liefert
  `const TARN=(()=>{…})();` mit
  `PLANES[type]=[{id,name,colors}]`, `paintPlane(P,type,id)`, `showPicker(list,currentId,onPick)`, `hidePicker()`, `init()`.
  `showPicker` zeigt eine Reihe Farbfelder im Hangar (`#menuL`), für Flugzeuge und Panzer dieselbe.
- `himmelsfront/tarnung/tarnung.css` gehört dazu. `einbau.js` (B) fügt beide Dateien mit ein und ruft `TARN.init()` vor `LAND.init()` auf,
  jeweils vor dem ersten `hangarSetPlane`.
- Der Reiter Land ruft `TARN.showPicker(CAMOS[type],…)`; beim Verlassen übernimmt TARN wieder die Flugzeuge.
- Gespeichert wird je Fahrzeug/Flugzeug in `localStorage` (`himmelsfront_tarnung`).
- Hoheitszeichen: keine verfassungsfeindlichen Symbole. Vorhandene Abzeichen der Flugzeuge bleiben unverändert.

## Drei weitere Panzer: Tiger I, Tiger II, M-84AS1

Typen `tiger1`, `tiger2`, `m84as1`. Kein M-91 Vihor: nur zwei Prototypen, Werk im heutigen Kroatien. Der M-84AS1 ist der serbische Panzer.
Nur PvE, kein Mehrspieler.

Neue Felder in `TANKS` (fehlen sie, gilt der erste Wert):
- `epoche:'modern'|'ww2'` – Gegner und Verbündete kommen immer aus derselben Epoche. Bei `ww2` sind das Tiger I/II auf beiden Seiten
  (Übungsgefecht), sonst hätte der Tiger keine Chance.
- `stab:true|false` – ohne Stabilisierung schwankt das Rohr beim Fahren, genau schießen geht nur im Stand.
- `laser:true|false` – ohne Laser stellt man die Entfernung von Hand ein (Trommel in 100-m-Schritten: Knöpfe − / +, am PC Mausrad mit Strg oder Q/E).
- `reticle:'tzf'` – deutsches Visier: großes Dreieck in der Mitte, kleinere Dreiecke links und rechts (4 mil Abstand), Entfernungsring am Rand.
- `round.typ:'apfsds'|'apcbc'`.

Panzergranate `apcbc` (PzGr 39, alle anderen Panzer schießen weiter nur APFSDS):
- Tiger I: v0 773 m/s, `pen0` 165, `loss` 27. Tiger II: v0 1000 m/s, `pen0` 238, `loss` 43. Schätzwerte. Deutlich mehr Fall und Flugzeit.
- Schräge wirkt stärker als beim Pfeil: wirksam = `ke*zustand/cos(θ)^1.35`; Abpraller ab etwa 68°, sicher ab 72°.
- Sprengladung: nach dem Durchschlag platzt sie 1–2 m dahinter, also breiter Splitterkegel und mehr Schaden im Innenraum.
- Reaktivpanzerung nimmt höchstens 5 %.
- Abnutzung wie gehabt, der Krater ist größer (Radius ca. 30 cm), jeder Treffer nimmt aber etwas weniger (25–35 %).

## Nacht, Munition, Flakpanzer, Luft-Boden (dritte Erweiterung)

**Munition begrenzt (B):** `rounds` aus den Daten ist der echte Vorrat, Anzeige wie beim Flugzeug (Balken, unter 20 % gelb, unter 10 % rot).
Nachladen am Flugplatz (Stillstand auf den Platten, einige Sekunden) wie beim Flugzeug, und nach gewonnener Welle.

**Nachtsicht (B):** Wahl **Tag / Nacht** im Hangar an der Stelle von Luftstart/Startbahn. Im Visier schaltet der Knopf NACHT (Taste N) weiter:
Normal → Restlicht (grün, Rauschen, runde Maske) → Wärmebild (weiß = heiß, Motor/Rohr/Ketten heiß). Tiger: nur Normal.
Geht auch am Tag. Nacht = dunkler Himmel mit Mond, noch spielbar ohne Gerät. Beim Verlassen von Land alles auf Tag zurück.

**Flakpanzer (Modelle A, Logik D):** `gepard` (Gepard 1A2, 2 × 35 mm, west) und `tunguska` (2S6M1, 2 × 30 mm Doppelrohr + 8 × 9M311, ost).
`TANKS`-Felder zusätzlich: `klasse:'flak'`, `flak:{kal,rate /*Schuss/min gesamt*/,v0,reach /*m*/,ammo,burst,sam:null|{name,n,reach,speed}}`,
`elevMax` 85, Rohre über `muzzles:[[x,y,z],…]` im Rohrrahmen, `buildTank` liefert zusätzlich `radar` (drehende Antenne) und `sams:[Mesh…]`.

**Modul `himmelsfront/flak/flak.js` (D):** `const FLAK=(()=>{…})();` in GAME(), nach `LAND` eingefügt. Zwei Aufgaben:
1. *Jet-Test:* Bodenziele auf der Karte (Kampfpanzer + 1–2 Flakpanzer der Gegenseite). Neue Waffe **Luft-Boden** für die Jets:
   F-16 und F-14 AGM-65 Maverick, MiG-29 Ch-29T, MiG-31 Ch-58 (sucht Radar, also Flak). Die Flak beschießt den Spieler, Kanone und Raketen wirken am Boden.
2. *Reiter Land, Flakpanzer selbst fahren:* Einsatz „Luftabwehr“: Flugzeuge greifen in Wellen den Flugplatz und den Spieler an, Radar, Vorhaltepunkt,
   Kanone (Dauerfeuer, Rohr wird heiß), Tunguska zusätzlich Lenkwaffen.
Klassik bleibt unverändert.

**Nachtrag Gepard:** bekommt Stinger: `flak.sam={name:'FIM-92 Stinger',n:4,reach:4800,speed:750,typ:'ir'}` (je 2 Rohre außen an den Kanonen).
Tunguska: `typ:'funk'`, 8 Stück, Reichweite 8000 m, Ziel muss im Kreis bleiben. Stinger: Suchkopf muss kurz auf dem Ziel liegen (Ton, Kreis), danach fliegt sie
selbst; FLARES lenken sie ab. Ausgleich: Tunguska weiter und mehr, Gepard „schießen und vergessen“. Der Knopf RAKETE gilt für beide.

**Ausgleich Tunguska (Wunsch des Nutzers):** Die 9M311 trifft deutlich seltener als die Stinger. Richtwert bei gültigem Schuss auf ein
ausweichendes Ziel ohne Täuschkörper: Stinger ca. 65 %, 9M311 ca. 35 % (nahe ca. 45 %, ab 6 km ca. 20 %). Umsetzen über Lenkfehler und kleineren
Zündabstand, nicht über reines Würfeln: Der Spieler soll sehen, dass sie vorbeifliegt. Gilt für den Spieler und für die KI.

## Flugzeuge ohne Rumpfwert (vom Nutzer freigegeben)

Modul `himmelsfront/schaden/schaden.js` (Agent E): `const SCHADEN=(()=>{…})();` mit `init()`, Reihenfolge TARN → SCHADEN → LAND → FLAK.
Gilt für alle Flugzeuge (Spieler, Gegner, Bomber) in Klassik und Jet-Test. Es gibt keinen Gesamtwert mehr. Ein Abschuss entsteht nur durch:
Flügel oder Leitwerk ab, Pilot ausgefallen, Tank ausgebrannt/explodiert, Absturz nach Motorausfall oder Schäden.
- Schnittstelle für andere Module: `SCHADEN.blast(ac,punkt,staerke,vomSpieler,grund)` = Splitterwirkung einer Explosion auf die nahen Zonen
  (Abstand und Lage zählen). FLAK benutzt das für Raketen und Annäherungszünder, sonst `zoneHit` für direkte Treffer.
- `damage(ac,x,by)` bleibt als Name erhalten und verteilt je nach Ursache auf Zonen; `9999` bleibt „sofort zerstört“.
- `ac.hp` bleibt nur als abgeleiteter Anzeigewert erhalten (schwächste wichtige Zone) und löst selbst keinen Abschuss aus.
- Stürzt ein Gegner nach Treffern des Spielers später ab, zählt der Abschuss für den Spieler.
- Anzeige: statt Rumpfbalken das am stärksten beschädigte Bauteil.
- Dauer bis zum Abschuss im Mittel wie bisher (±20 %), gemessen mit automatischen Testkämpfen vorher/nachher.

## Hangar aufräumen (Agent C)

Modul `himmelsfront/hangar/hangar.js` + `hangar.css`: `const HANGAR=(()=>{…})();` mit `init()`. Reihenfolge TARN → SCHADEN → HANGAR → LAND → FLAK.
- Licht und Boden: keine überstrahlte weiße Fläche mehr, helle Flugzeuge heben sich ab. Boden reicht bis an die Wände, kein Nichts am unteren Rand.
- Kisten und Einrichtung ordentlich, nichts steckt ineinander. Räder stehen sauber auf dem Boden, weicher Schatten an der richtigen Stelle.
- Zuladung: Bomben, Raketen und Luft-Boden-Waffen hängen sichtbar an Trägern direkt unter Flügel/Rumpf, nichts schwebt, nichts steckt im
  Fahrwerk oder Rumpf. Was im Dialog gewählt ist, hängt sofort sichtbar dran. Gilt genauso im Flug.
- „Losfliegen“ (Land: „Losfahren“) wieder unten, deutlich größer, rechte Seite. Die Ecke unten rechts bleibt frei für das Netlify-Schild
  (mindestens 220 × 56 px ab Bildschirmrand). Nichts verdeckt das Fahrzeug in der Mitte.
