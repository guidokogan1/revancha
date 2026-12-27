#!/bin/sh
set -e
here=$(cd "$(dirname "$0")" && pwd)
work=$1
blend=$2
textures=$3
humans=$4
[ -f "$work/snow.npz" ] || python3 "$here/snow.py" "$blend" "$work/snow.npz"
[ -f "$work/human.npz" ] || python3 "$here/human.py" "$humans" "$work/human.npz"
[ -f "$work/dress.npz" ] || python3 "$here/dress.py" "$work/human.npz" "$work/dress.npz"
[ -f "$work/bake.npz" ] || python3 "$here/bake.py" "$work/human.npz" "$work/dress.npz" "$work/bake.npz"
python3 -I "$here/atlas.py" "$work/bake.npz" "$textures" "$work/atlas"
python3 "$here/shape.py" "$work/human.npz" "$work/dress.npz" "$work/snow.npz" "$work/figure"
node "$here/pack.mjs" "$work/figure" "$work/atlas-tone.webp" "$work/atlas-relief.webp" "$here/../../src/gfx/bodies.js"
