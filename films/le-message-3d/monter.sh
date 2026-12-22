#!/bin/sh
# monter.sh DOSSIER_IMAGES SON.wav SORTIE.mp4 : débruitage dans le temps, agrandissement 1080×1920, vignette, grain, sous-titre, carton, son.
set -e
I=$1; W=$2; O=$3; T=$(mktemp -d); F=${POLICE:-$(fc-match -f '%{file}' serif)}
for p in A B C; do for f in "$I"/${p}_*.png; do echo "file '$(realpath "$f")'"; echo "duration 0.0416667"; done; done > "$T/liste"
printf '« Léa… »' > "$T/st"; printf 'LE MESSAGE' > "$T/titre"
ffmpeg -y -v error -f concat -safe 0 -i "$T/liste" -i "$W" -filter_complex "[0:v]fps=24,hqdn3d=1.2:1:4:3,scale=1080:1920:flags=lanczos:out_color_matrix=bt709:out_range=tv,format=yuv444p,eq=gamma=1.22:saturation=1.04,unsharp=5:5:.45,vignette=PI/9,noise=alls=5:allf=t,tpad=stop_mode=add:stop_duration=1.8:color=black,drawtext=fontfile=$F:textfile=$T/st:fontsize=64:fontcolor=0xE8DCC8:borderw=3:bordercolor=black@.7:x=(w-tw)/2:y=1330:enable='between(t,13.72,15.02)',drawtext=fontfile=$F:textfile=$T/titre:fontsize=84:fontcolor=0xB02018:x=(w-tw)/2:y=(h-th)/2-60:enable='gte(t,17.05)',format=yuv420p[v];[1:a]alimiter=limit=.84:level=false[a]" -map "[v]" -map "[a]" -c:v libx264 -colorspace bt709 -color_primaries bt709 -color_trc bt709 -color_range tv -preset medium -crf 18 -maxrate 10M -bufsize 20M -c:a aac -b:a 192k -movflags +faststart -t 18.4 "$O"
rm -rf "$T"
