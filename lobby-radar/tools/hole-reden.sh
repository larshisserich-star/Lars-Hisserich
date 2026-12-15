#!/bin/bash
# Holt alle Plenarprotokolle der 21. Wahlperiode (XML, offene Daten) nach $1/pp. Danach: node lobby-radar/tools/import-reden.js <roh-Ordner>
D="${1:-roh}"; mkdir -p "$D/pp"
seq 1 200 | xargs -P 6 -I{} sh -c 'n=$(printf "21%03d" {}); f="'"$D"'/pp/$n.xml"; [ -s "$f" ] || { c=$(curl -s -m 90 -L -o "$f" -w "%{http_code}" "https://dserver.bundestag.de/btp/21/$n.xml"); [ "$c" = 200 ] && grep -q "<dbtplenarprotokoll" "$f" || rm -f "$f"; }'
echo "Protokolle: $(ls "$D/pp" | wc -l)"
