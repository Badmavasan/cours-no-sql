#!/bin/bash
# Downloads the dataset of the lab (macOS and Linux, about 12 MB; not stored in git).
# Usage, from the tp-1 folder:   bash data/download.sh
# Optional: without this file, "docker compose up -d" downloads the data by itself.
set -e
cd "$(dirname "$0")"

# If Docker created an empty folder in place of the file, remove it.
if [ -d restaurants.json ]; then rmdir restaurants.json; fi

curl -L --fail -o restaurants.json https://raw.githubusercontent.com/mongodb/docs-assets/primer-dataset/primer-dataset.json
echo "✅ $(wc -l < restaurants.json | tr -d ' ') restaurants downloaded"
echo "Now run:  docker compose up -d"
