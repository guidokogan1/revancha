#!/bin/sh
set -e
here=$(cd "$(dirname "$0")" && pwd)
work=$1
blend=$2
textures=$3
python3 "$here/snow.py" "$blend" "$work/snow.npz"
python3 "$here/shape.py" "$work/snow.npz" "$work/figure"
python3 -I "$here/atlas.py" "$textures" "$work/atlas.webp"
node "$here/pack.mjs" "$work/figure" "$work/atlas.webp" "$here/../../src/gfx/bodies.js"
