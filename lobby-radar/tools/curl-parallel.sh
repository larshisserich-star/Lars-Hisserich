#!/bin/bash
# curl-parallel.sh <Zielordner> <Listendatei>: Zeilen "URL Dateiname", 8 gleichzeitig, bis zu 3 Versuche. Schon geladene Dateien werden übersprungen.
D="$1"; export D
xargs -P 8 -L1 bash -c 'f="$D/$1"; [ -s "$f" ] && exit 0; for i in 1 2 3; do curl -s -m 60 -L -o "$f.tmp" "$0" && [ -s "$f.tmp" ] && mv "$f.tmp" "$f" && exit 0; sleep 2; done; rm -f "$f.tmp"' < "$2"
