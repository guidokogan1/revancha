import glob
import os
import subprocess
import sys

import numpy as np

PACKS, OUT = sys.argv[1], sys.argv[2]
CUTS = {
    'roar': ('*- 03 - Strong*', 5.5, 6.5, 32000, 56, 0.12, 2.7),
    'ooh': ('*- 06 - Soft*', 7.2, 2.6, 32000, 48, 0.12, 1.6),
    'kick': ('thwack-02.wav', 0, 0.22, 32000, 64, 0, 0.05),
    'boom': ('bfh1_hit_02.ogg', 0, 0.7, 32000, 64, 0, 0.3),
    'slap': ('hit_03.ogg', 0, 0.4, 32000, 64, 0, 0.1),
    'body': ('bfh1_wood_hit_02.ogg', 0, 0.28, 32000, 64, 0, 0.06),
    'ring': ('metal_05.ogg', 0, 0.84, 32000, 64, 0, 0.3),
    'glass': ('bfh1_glass_breaking_04.ogg', 0, 0.76, 32000, 64, 0, 0.1),
    'swish': ('swish-9.wav', 0, 0.2, 32000, 64, 0, 0.03),
    'tap': ('select_002.ogg', 0, 0.1, 32000, 64, 0, 0),
    'tick': ('tick_002.ogg', 0, 0.1, 32000, 64, 0, 0),
    'ok': ('confirmation_001.ogg', 0, 0.3, 32000, 64, 0, 0.03),
}


def find(name):
    return next(path for path in glob.glob(f'{PACKS}/**/{name}', recursive=True) if '/._' not in path and '__MACOSX' not in path)


def read(name, rate):
    raw = subprocess.run(['ffmpeg', '-v', 'error', '-i', find(name), '-ac', '1', '-ar', str(rate), '-f', 'f32le', '-'], capture_output=True, check=True).stdout
    return np.frombuffer(raw, np.float32).copy()


def write(name, wave, rate, kbps):
    wave = wave / np.abs(wave).max() * 0.9
    subprocess.run(['ffmpeg', '-v', 'error', '-y', '-f', 'f32le', '-ar', str(rate), '-ac', '1', '-i', '-', '-map_metadata', '-1', '-c:a', 'libmp3lame', '-b:a', f'{kbps}k', f'{OUT}/{name}.mp3'], input=wave.astype(np.float32).tobytes(), check=True)


def level(wave, rate):
    size = rate
    loud = np.sqrt(np.convolve(np.pad(wave ** 2, size // 2, 'edge'), np.ones(size) / size, 'same')[size // 2:-size // 2 or None][:len(wave)])
    return wave / np.maximum(loud, loud.mean() * 0.3)


for name, (source, start, length, rate, kbps, rise, fall) in CUTS.items():
    wave = read(source, rate)
    wave = wave if length < 1 and not start else wave[int(start * rate):]
    if length < 1:
        wave = wave[max(0, int(np.argmax(np.abs(wave) > np.abs(wave).max() * 0.05)) - 30):]
    wave = wave[:int(length * rate)].copy()
    if rise:
        wave[:int(rise * rate)] *= np.linspace(0, 1, int(rise * rate))
    if fall:
        size = min(len(wave), int(fall * rate))
        wave[-size:] *= np.linspace(1, 0, size) ** 1.5
    write(name, wave, rate, kbps)

rate, length, blend, pad = 24000, 10, 2, 0.15
murmur = level(read('*- 10 - Ambience.mp3', rate)[4 * rate:(4 + length + blend) * rate], rate)
turn = np.linspace(0, np.pi / 2, blend * rate)
ring = murmur[:length * rate].copy()
ring[:blend * rate] = ring[:blend * rate] * np.sin(turn) + murmur[length * rate:] * np.cos(turn)
edge = int(pad * rate)
write('crowd', np.concatenate([ring[-edge:], ring, ring[:edge * 2]]), rate, 40)
print({os.path.basename(path): os.path.getsize(path) for path in sorted(glob.glob(f'{OUT}/*.mp3'))})
