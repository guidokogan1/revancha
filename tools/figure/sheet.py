import numpy as np

CELLS = {(0, 0): (0, 0, 0.5), (3, 0): (0.5, 0, 0.25), (2, 0): (0.75, 0, 0.25), (1, 1): (0.75, 0.25, 0.125), (0, 1): (0.875, 0.25, 0.125), (5, 0): (0.75, 0.375, 0.125), (6, 0): (0.875, 0.375, 0.125)}
CLOTH = dict(shirt=(0, 0.5, 0.5), shorts=(0.5, 0.5, 0.5), boots=(0.5, 0.25, 0.25))
BLANK = (0.995, 0.995)
LEG, KNEE = np.array([0.1, 0.0, 0.87]), np.array([0.138, 0.0, 0.47])
ARM, ELBOW = np.array([0.185, 0.022, 1.345]), np.array([0.295, 0.035, 1.085])


def skin(uv):
    tile = np.floor(uv).astype(int)
    out = np.tile(np.array(BLANK), (len(uv), 1))
    for (i, j), (x, y, size) in CELLS.items():
        mine = (tile[:, 0] == i) & (tile[:, 1] % 2 == j)
        out[mine] = np.array([x, y]) + (uv[mine] - tile[mine]) * size
    return out


def turned(angle, faces):
    corner = angle[faces]
    late = np.ptp(corner, axis=1) > np.pi
    corner[late] = np.where(corner[late] < 0, corner[late] + 2 * np.pi, corner[late])
    return ((corner + np.pi) / (2 * np.pi) * 0.88 + 0.01)


def around(p, head, tail):
    way = (tail - head) / np.linalg.norm(tail - head)
    along = (p - head) @ way
    off = p - head - along[:, None] * way
    side = np.cross(way, [0, 1, 0])
    side /= np.linalg.norm(side)
    return along, np.arctan2(off @ side, -(off @ np.cross(side, way)))


def cloth(name, p, faces, sleeve=None):
    out = np.zeros((*faces.shape, 2))
    middle = p[faces].mean(1)
    if name == 'shirt':
        angle = np.arctan2(p[:, 0], -p[:, 1] - 0.005)
        out[..., 0], out[..., 1] = turned(angle, faces), np.clip((p[faces][..., 2] - 0.73) / 0.74, 0, 1) * 0.67 + 0.005
        for i, s in enumerate((1, -1)):
            mine = (sleeve[faces].min(1) > 0.3) & (middle[:, 0] * s > 0)
            along, angle = around(p, ARM * [s, 1, 1], ELBOW * [s, 1, 1])
            out[mine] = np.stack([turned(angle, faces)[mine] * 0.49 + i * 0.5, np.clip((along[faces[mine]] + 0.02) / 0.3, 0, 1) * 0.3 + 0.695], 2)
    else:
        for i, s in enumerate((1, -1)):
            mine = middle[:, 0] * s > 0
            _, angle = around(p, LEG * [s, 1, 1], KNEE * [s, 1, 1])
            out[mine] = np.stack([turned(angle, faces)[mine] * 0.49 + i * 0.5, np.clip((p[faces[mine]][..., 2] - 0.52) / 0.48, 0, 1) * 0.94 + 0.005], 2)
    x, y, size = CLOTH[name]
    return np.array([x, y]) + out * size
