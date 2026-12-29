import base64
import sys

import numpy as np

import moves

FRAMES, STEPS, FIRST = 16, 24, 4.6
turns, places = moves.convert('Fast_Run', 0, FRAMES)
travel = places[FRAMES, 2] - places[0, 2]
loop, spots = [], []
for step in range(STEPS):
    at = (FIRST + step * FRAMES / STEPS) % FRAMES
    i, k = int(at), at % 1
    a, b = turns[i], turns[i + 1].copy()
    b[np.sum(a * b, -1) < 0] *= -1
    mixed = a * (1 - k) + b * k
    loop.append(mixed / np.linalg.norm(mixed, axis=-1, keepdims=True))
    place = places[i] * (1 - k) + places[i + 1] * k
    spots.append([place[0], place[1], place[2] - travel * at / FRAMES])
spots = np.array(spots)
spots[:, 2] -= spots[:, 2].mean()
spots[:, 0] -= spots[:, 0].mean()
data = np.round(np.array(loop) * 32767).astype('<i2').tobytes() + np.round(spots * 3000).astype('<i2').tobytes()
open(sys.argv[2], 'w').write(f'export const SPRINT = {{ steps: {STEPS}, stride: {travel:.3f}, data: "{base64.b64encode(data).decode()}" }};\n')
print(travel, spots.round(2)[:, 1], len(data))
