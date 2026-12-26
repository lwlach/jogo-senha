#!/bin/sh
# Plays the game in headless Chrome at every screen size x look x language, twelve runs at a time. Prints failures; exits 1 if there are any.
cd "$(dirname "$0")" || exit 1
out=$(mktemp -d)
play() { node shot.mjs index.html "$1" "$out/$1-$2-$3.png" "const LOOK='$2', LANG='$3'; $(cat test.js)" > "$out/$1-$2-$3.log" 2>&1; }
both() { play "$1" house en & play "$1" house pt & play "$1" classic en & play "$1" classic pt & }
both 360x640; both 390x844; both 1280x800; wait
both 700x800; both 667x375; both 844x390; wait
bad=0
for log in "$out"/*.log; do
  [ "$(cat "$log")" = 'result: "ALL OK"' ] || { bad=1; echo "$(basename "$log" .log): $(cat "$log")"; }
done
[ $bad = 0 ] && echo "ALL OK, 24 runs"
exit $bad
