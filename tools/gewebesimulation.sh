#!/bin/sh
# Rechnet alle Spielweisen gleichzeitig, je eine eigene Ausgabe.
cd "$(dirname "$0")/.." || exit 1
ablage=$(mktemp -d)
for i in 0 1 2 3 4 5; do node tools/gewebesimulation.ts "${1:-12}" "$i" > "$ablage/$i" & done
wait
cat "$ablage"/*
rm -r "$ablage"
