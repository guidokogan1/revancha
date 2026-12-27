cd $(dirname $0); S=/tmp/claude-0/s/401014459659/scratchpad; npx --no-install esbuild refes.js --bundle --outfile=out4.js --log-level=warning || exit 1
j=""; for m in $*; do j="$j $S/r-$m.png=refes.html?m~$m $S/r-$m-menu.png=refes.html?m~$m&v~menu=720x1280"; done
sed -i "s/replace('~', '=')/replaceAll('~', '=')/" foto.mjs; timeout 150 node foto.mjs $j; python3 junta.py $S $*
