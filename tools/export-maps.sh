#!/bin/sh
# Saves the maps of the backend running on localhost:8081 for the build that plays without a server.
# A map's file is named by its id, so run the backend on a fresh database, where ids follow application.yml.
set -eu
api=http://localhost:8081/api/beatmaps
out=$(dirname "$0")/../frontend/static-api
rm -rf "$out/beatmaps"
mkdir -p "$out/beatmaps"
curl -fsS "$api" -o "$out/beatmaps.json"
for id in $(grep -o '"id":[0-9]*' "$out/beatmaps.json" | cut -d: -f2); do
  curl -fsS "$api/$id" -o "$out/beatmaps/$id.json"
done
