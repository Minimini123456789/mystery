#!/bin/sh
# Builds the Cases plugin from its three parts. Run: sh dev/cases/build.sh
cd "$(dirname "$0")"
cat head.js chatstore.js body.js > ../../plugins/cases/plugin.js
echo "built plugins/cases/plugin.js"
