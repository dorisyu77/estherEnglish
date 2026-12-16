#!/bin/bash
# 把 AI 生的 4×2 動作表切成 8 格 sprite strip（4096×512，透明底）
# 用法：tools/split-sprites.sh figma-originals/sheet-mochi.png images/room/pet-mochi.png images/room/sprite-mochi.png
# 格子順序：0 stand、1 walk1、2 walk2、3 look、4 stretch、5 sleep1、6 sleep2、7 happy
# 規則：8 格用同一個縮放比例（以 stand 的身高對齊靜態圖 REF 的身高），每格水平置中、底邊對齊 y=500。
set -euo pipefail
SHEET=$1; REF=$2; OUT=$3
TMP=$(mktemp -d); trap 'rm -rf "$TMP"' EXIT
W=$(magick identify -format %w "$SHEET"); H=$(magick identify -format %h "$SHEET")
CW=$((W / 4)); CH=$((H / 2))
# 去背：白底從四角與各邊中點 floodfill
magick "$SHEET" -alpha set -fuzz 5% -fill none \
  -draw "color 0 0 floodfill" -draw "color $((W-1)) 0 floodfill" -draw "color 0 $((H-1)) floodfill" -draw "color $((W-1)) $((H-1)) floodfill" \
  -draw "color $((W/2)) 0 floodfill" -draw "color $((W/2)) $((H-1)) floodfill" -draw "color 0 $((H/2)) floodfill" -draw "color $((W-1)) $((H/2)) floodfill" \
  -draw "color $((W/2)) $((H/2)) floodfill" "$TMP/cut.png"
for i in 0 1 2 3 4 5 6 7; do
  c=$((i % 4)); r=$((i / 4))
  magick "$TMP/cut.png" -crop ${CW}x${CH}+$((c*CW))+$((r*CH)) +repage -trim +repage "$TMP/f$i.png"
done
REFH=$(magick "$REF" -format "%@" info: | awk -F'[x+]' '{print $2}')
STANDH=$(magick identify -format %h "$TMP/f0.png")
SCALE=$(awk -v a=$REFH -v b=$STANDH 'BEGIN{printf "%.4f", a/b*100}')
for i in 0 1 2 3 4 5 6 7; do
  magick "$TMP/f$i.png" -resize ${SCALE}% "$TMP/s$i.png"
  w=$(magick identify -format %w "$TMP/s$i.png"); h=$(magick identify -format %h "$TMP/s$i.png")
  magick -size 512x512 xc:none "$TMP/s$i.png" -geometry +$(((512 - w) / 2))+$((500 - h)) -composite "$TMP/p$i.png"
done
magick "$TMP"/p{0,1,2,3,4,5,6,7}.png +append "$OUT"
echo "$OUT scale=${SCALE}% refH=$REFH standH=$STANDH $(magick identify -format '%wx%h %b' "$OUT")"
