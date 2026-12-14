#!/bin/bash
# Builds promo/whip-buddy-promo.mp4: renders frames, mixes voice-over + cracks, encodes.
# Voice-over clips: promo/audio/vo1..8.mp3 (ElevenLabs, voice "Liam").
set -e
cd "$(dirname "$0")"
FR=${1:-/tmp/whip-buddy-frames}
rm -rf "$FR"
../node_modules/electron/dist/electron --ozone-platform=x11 render.js "$FR" 2>/dev/null | grep frames
DUR=24.5
VO=(0.15 2.55 6.65 8.95 13.05 15.05 17.65 19.7 11.35)
IN=(); FC=""; L=""; n=0
for i in 1 2 3 4 5 6 7 8 9; do
  ms=$(python3 -c "print(int(${VO[$((i-1))]}*1000))")
  IN+=(-i audio/vo$i.mp3); FC+="[$n:a]aresample=48000,adelay=$ms:all=1,volume=1.6[a$n];"; L+="[a$n]"; n=$((n+1))
done
S=(A C E)
j=0
for t in $(python3 -c "import json;print(' '.join(str(x) for x in json.load(open('$FR/cracks.json'))))"); do
  ms=$(python3 -c "print(int($t*1000))")
  IN+=(-i ../assets/sounds/${S[$((j%3))]}.wav); FC+="[$n:a]aresample=48000,adelay=$ms:all=1,volume=0.7[a$n];"; L+="[a$n]"; n=$((n+1)); j=$((j+1))
done
FC+="${L}amix=inputs=$n:normalize=0:duration=longest,apad=whole_dur=$DUR,atrim=0:$DUR[out]"
ffmpeg -y -loglevel error "${IN[@]}" -filter_complex "$FC" -map "[out]" -c:a pcm_s16le "$FR/audio.wav"
ffmpeg -y -loglevel error -framerate 30 -i "$FR/%05d.png" -i "$FR/audio.wav" -c:v libx264 -pix_fmt yuv420p -crf 18 -preset medium \
  -c:a aac -b:a 192k -shortest -movflags +faststart whip-buddy-promo.mp4
echo "written promo/whip-buddy-promo.mp4"
