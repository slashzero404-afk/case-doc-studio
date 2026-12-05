"""Final mix + master of the three stems onto the rendered picture.

usage: python tools/mix.py <stem_prefix> <video_in.mp4> <out.mp4>
  stems: <prefix>_vo.wav, <prefix>_music.wav, <prefix>_sfx.wav
Targets: VO -16 LUFS | music -29 LUFS (13 dB under VO) + light 3-4 dB duck under speech |
         SFX peaks 9 dB under VO peaks, light 2 dB duck | master -14 LUFS, -1.5 dBTP.
"""
import json, re, subprocess, sys
from pathlib import Path

pre, vin, vout = sys.argv[1], sys.argv[2], sys.argv[3]
VO, MU, FX = Path(pre + '_vo.wav'), Path(pre + '_music.wav'), Path(pre + '_sfx.wav')

def ff(args):
    return subprocess.run(['ffmpeg', '-hide_banner', '-y'] + args, capture_output=True, text=True, encoding='utf-8', errors='ignore').stderr

def meas(path):
    e = ff(['-i', str(path), '-af', 'ebur128=peak=true', '-f', 'null', '-'])
    num = lambda pat: (lambda v: -70.0 if not v or 'inf' in v[-1] else max(-70.0, float(v[-1])))(re.findall(pat, e))
    return num(r'I:\s+(-?inf|-?[\d.]+) LUFS'), num(r'Peak:\s+(-?inf|-?[\d.]+) dBFS')  # silent stem -> -70

vo_i, vo_p = meas(VO); mu_i, _ = meas(MU); fx_i, fx_p = meas(FX)
g_vo = -16 - vo_i if vo_i > -69 else 0
g_mu = -29 - mu_i if mu_i > -69 else 0
g_fx = (vo_p + g_vo - 9) - fx_p if fx_p > -69 and vo_p > -69 else (-24 - fx_i if fx_i > -69 else 0)
print(f'raw VO {vo_i:.1f}/{vo_p:.1f}pk  music {mu_i:.1f}  sfx {fx_i:.1f}/{fx_p:.1f}pk -> gains vo {g_vo:+.1f} mu {g_mu:+.1f} fx {g_fx:+.1f}')
fc = (
    f"[0:a]highpass=f=70,acompressor=threshold=-20dB:ratio=2.5:attack=8:release=160:makeup=1,volume={g_vo}dB,asplit=3[vo][s1][s2];"
    f"[1:a]highpass=f=45,volume={g_mu}dB[m0];[m0][s1]sidechaincompress=threshold=0.05:ratio=2.2:attack=60:release=800:knee=6[mu];"
    f"[2:a]volume={g_fx}dB[f0];[f0][s2]sidechaincompress=threshold=0.08:ratio=1.6:attack=20:release=300:knee=6[fx];"
    f"[vo][mu][fx]amix=inputs=3:normalize=0:duration=longest[mix]"
)
mid = Path(vout).with_suffix('.pre.wav')
ff(['-i', str(VO), '-i', str(MU), '-i', str(FX), '-filter_complex', fc, '-map', '[mix]', '-ar', '48000', '-c:a', 'pcm_s24le', str(mid)])
m = ff(['-i', str(mid), '-af', 'loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json', '-f', 'null', '-'])
j = json.loads(m[m.rindex('{'): m.rindex('}') + 1])
if 'inf' in str(j['input_i']):  # all stems silent (e.g. the demo): just attach the silent track
    ff(['-i', vin, '-i', str(mid), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '128k', '-shortest', vout])
else:
  ff(['-i', vin, '-i', str(mid), '-map', '0:v', '-map', '1:a', '-c:v', 'copy', '-af',
    f"loudnorm=I=-14:TP=-1.5:LRA=11:measured_I={j['input_i']}:measured_TP={j['input_tp']}:measured_LRA={j['input_lra']}:measured_thresh={j['input_thresh']}:offset={j['target_offset']}:linear=true,alimiter=limit=0.84:attack=1:release=60:level=false",
    '-c:a', 'aac', '-b:a', '320k', '-ar', '48000', '-shortest', vout])
fi, fp = meas(vout)
print(f'master {fi:.1f} LUFS  peak {fp:.1f} dBFS -> {vout}')
mid.unlink(missing_ok=True)
