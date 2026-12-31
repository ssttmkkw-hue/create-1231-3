#!/bin/bash
# encode.sh <朗读wav> <音乐wav> <音效wav> <输出>：成品声音。朗读单声道 72k，音乐 112k，环境与音效 80k
set -e; N=$1; M=$2; F=$3; O=$4; mkdir -p "$O"; L='-c:a libmp3lame -ar 44100 -map_metadata -1'
for f in "$N"/*.wav; do echo "$f|-ac 1 $L -b:a 72k -write_xing 0|$O/voice-$(basename "$f" .wav).mp3"; done > /tmp/enc.$$
for f in "$M"/*.wav; do echo "$f|$L -b:a 112k|$O/$(basename "$f")"; done | sed 's/wav$/mp3/' >> /tmp/enc.$$
for f in "$F"/*.wav; do echo "$f|$L -b:a 80k|$O/$(basename "$f")"; done | sed 's/wav$/mp3/' >> /tmp/enc.$$
xargs -P 4 -d '\n' -I{} bash -c 'IFS="|" read -r a b c <<< "{}"; ffmpeg -v error -y -i "$a" $b "$c"' < /tmp/enc.$$; rm /tmp/enc.$$; ls "$O" | wc -l; du -sh "$O"
