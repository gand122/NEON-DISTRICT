#!/bin/sh
set -eu
mkdir -p .qa
node_modules/.bin/esbuild scripts/"$1".ts --bundle --platform=node --format=esm --outfile=.qa/"$1".mjs
node .qa/"$1".mjs
