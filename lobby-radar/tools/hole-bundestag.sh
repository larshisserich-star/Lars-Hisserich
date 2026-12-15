#!/bin/bash
# Holt die öffentlichen Bundestags-Daten (Übersicht + je Abgeordnetem eine XML) nach $1 (Standard: ./roh).
# Danach: node lobby-radar/tools/import-mdb.js <roh-Ordner>
set -e; D="${1:-roh}"; mkdir -p "$D/bio"
curl -sS -m 60 -L "https://www.bundestag.de/xml/v2/mdb/index.xml" -o "$D/index.xml"
grep -oP '<mdb fraktion="[^"]*"><mdbID status="Aktiv">[0-9]+' "$D/index.xml" | grep -oE '[0-9]+$' > "$D/ids.txt"
echo "$(wc -l < "$D/ids.txt") aktive Abgeordnete"
# 8 gleichzeitige Abrufe, freundlich zum Server
xargs -P 8 -I{} sh -c 'f="'"$D"'/bio/{}.xml"; [ -s "$f" ] || { curl -sS -m 40 -L "https://www.bundestag.de/xml/v2/mdb/biografien/{}.xml" -o "$f" || rm -f "$f"; }' < "$D/ids.txt"
echo "geladen: $(ls "$D/bio" | wc -l)"
# Fotos: Artefakte laden keine fremden Bilder, deshalb werden sie als eigene Dateien mitgeliefert (lobby-radar/fotos/bt-<id>.jpg)
mkdir -p "$D/fotos"
grep -oP '<mdb fraktion="[^"]*"><mdbID status="Aktiv">[0-9]+</mdbID>.*?<mdbFotoGrossURL>[^<]*' "$D/index.xml" | sed -E 's/.*mdbID status="Aktiv">([0-9]+)<\/mdbID>.*<mdbFotoGrossURL>(.*)/\1 \2/' > "$D/fotos.txt"
xargs -P 8 -L1 sh -c 'f="'"$D"'/fotos/bt-$0.jpg"; [ -s "$f" ] || curl -sS -m 40 -L "$1" -o "$f" || rm -f "$f"' < "$D/fotos.txt"
echo "Fotos geladen: $(ls "$D/fotos" | wc -l)"
# Die Verkleinerung und die Bildsammlungen (fotos/atlas-N.jpg) erledigt tools/import-mdb.js
