#!/bin/bash
# 只留下这本书用到的字，并保留竖排标点。用法：fonts.sh <原字体文件夹> <venv/bin>
set -e; F=$1; B=$2; cd "$(dirname "$0")/.."; T=$(mktemp)
cat index.html engine/*.js book/*.js source/*.txt tools/narration/script.py 2>/dev/null > $T; echo '﹃﹄﹁﹂「」『』︵︶ 0123456789:.×，。；：？！、—…·“”‘’《》（）' >> $T
sub(){ $B/pyftsubset "$1" --text-file=$T --layout-features='vert,vrt2,vkna,halt,vhal,kern,liga,palt' --flavor=woff2 --output-file=fonts/$2.woff2 --no-hinting; echo "$2 $(stat -c %s fonts/$2.woff2)"; }
sub $F/zq/ZhuqueFangsong-Regular.ttf fangsong & sub $F/LXGWWenKai-Regular.ttf wenkai & wait
T2=$(mktemp); cat tools/fonts-brush.txt > $T2; $B/pyftsubset $F/MaShanZheng-Regular.ttf --text-file=$T2 --layout-features='vert,vrt2' --flavor=woff2 --output-file=fonts/brush.woff2 --no-hinting; echo "brush $(stat -c %s fonts/brush.woff2)"
