import numpy as np
from mathutils import Vector

CENTER = np.array([0, -0.005, 1.655])


def unit(v):
    return v / max(np.linalg.norm(v), 1e-9)


def ramp(a, b, v):
    t = min(1, max(0, (v - a) / (b - a)))
    return t * t * (3 - 2 * t)


def tube(path, wide, flat, side, sides=9, groove=0.12):
    points, rings, along, prior = [], [], [], None
    steps = len(path)
    for i, p in enumerate(path):
        way = unit(path[min(i + 1, steps - 1)] - path[max(i - 1, 0)])
        across = side if prior is None else prior
        across = unit(across - way * (across @ way))
        prior = across
        lift = np.cross(way, across)
        t = i / (steps - 1)
        for j in range(sides):
            a = j / sides * 2 * np.pi
            ridge = 1 + groove * np.cos(3 * a + 0.6)
            points.append(p + across * np.cos(a) * wide[i] * ridge + lift * np.sin(a) * wide[i] * flat * ridge)
            along.append(t)
    for i in range(steps - 1):
        for j in range(sides):
            a, b = i * sides + j, i * sides + (j + 1) % sides
            rings.append([a, b, b + sides, a + sides])
    points.append(path[-1] + unit(path[-1] - path[-2]) * wide[-1])
    along.append(1)
    for j in range(sides):
        rings.append([(steps - 1) * sides + j, (steps - 1) * sides + (j + 1) % sides, steps * sides])
    return points, rings, along


def scatter(roots, apart, rng, limit=400):
    order = rng.permutation(len(roots))
    kept = []
    for i in order:
        p = roots[i]
        gap = apart(p)
        if all(np.linalg.norm(p - q) > gap for q in kept):
            kept.append(p)
        if len(kept) >= limit:
            break
    return kept


def grow(root, normal, style, skull, rng):
    length = style['length'](root) * (1 + (rng.random() - 0.5) * style.get('mess', 0.35))
    steps = style.get('steps', 10)
    step = length / (steps - 1)
    wide = style['wide'](root) * (0.8 + 0.45 * rng.random())
    way = unit(normal * style.get('lift', 0.5) + style['flow'](root, 0) + rng.normal(size=3) * style.get('jitter', 0.12))
    p = root - normal * 0.004
    path = [p]
    for i in range(1, steps):
        t = i / (steps - 1)
        want = style['flow'](p, t)
        way = unit(way + want * style.get('follow', 0.5) + np.array([0, 0, -1]) * style.get('weight', 0.0) * t)
        p = p + way * step
        near, face, _, gap = skull.find_nearest(Vector(p))
        out = np.array(face)
        inside = (p - np.array(near)) @ out
        room = style.get('rest', 0.006) + wide * 0.35
        if inside < room and np.linalg.norm(p - np.array(near)) < 0.05:
            p = p + out * (room - inside)
        path.append(p)
    path = np.array(path)
    curl = style.get('curl')
    if curl:
        turn = rng.random() * 6.3
        core = path.copy()
        for i in range(len(path)):
            t = i / (steps - 1)
            fore = unit(core[min(i + 1, steps - 1)] - core[max(i - 1, 0)])
            a = unit(np.cross(fore, [0.3, 0.2, 1]))
            b = np.cross(fore, a)
            r = curl[0] * ramp(0, 0.3, t)
            path[i] = core[i] + (a * np.cos(turn + t * curl[1]) + b * np.sin(turn + t * curl[1])) * r
    t = np.linspace(0, 1, steps)
    taper = style.get('tip', 0.08)
    body = np.minimum(1, 0.62 + t * 1.5) * (1 - (1 - taper) * np.clip((t - 0.45) / 0.55, 0, 1) ** 1.6)
    side = np.cross(way, normal)
    return tube(path, wide * body, style.get('flat', 0.5), side if np.linalg.norm(side) > 1e-3 else np.array([1.0, 0, 0]), style.get('sides', 9), style.get('groove', 0.12))


def top(p, z=1.735):
    return ramp(z - 0.02, z + 0.01, p[2])


flat = lambda v: (lambda p: v)
F = lambda x, y, z: np.array([x, y, z], 'f8')


def outward(p):
    return unit((p - CENTER) * [1, 1, 0.6])


STYLES = {
    'quiff': dict(where=lambda p: p[2] > 1.724 - 0.02 * ramp(-0.06, 0.06, p[1]) and abs(p[0]) < 0.079, apart=flat(0.0125), length=lambda p: 0.095 - 0.045 * ramp(-0.12, 0.05, p[1]), wide=flat(0.0125), lift=0.9, follow=0.33, rest=0.008, mess=0.3, jitter=0.1,
                  flow=lambda p, t: F(p[0] * 2.2, 0.2 - 0.9 * (1 - t) * (p[1] < -0.07) + 1.5 * t, 0.9 - 1.1 * t)),
    'crop': dict(where=lambda p: p[2] > 1.712, apart=flat(0.0135), length=lambda p: 0.052 + 0.012 * ramp(-0.08, -0.12, p[1]), wide=flat(0.0115), lift=0.6, follow=0.5, rest=0.005, mess=0.5, jitter=0.35, weight=0.3,
                 flow=lambda p, t: F(p[0] * 1.5, -1.0, -0.25 * t)),
    'spikes': dict(where=lambda p: p[2] > 1.722 - 0.03 * ramp(-0.03, 0.06, p[1]) and abs(p[0]) < 0.084, apart=flat(0.0145), length=lambda p: 0.034 + 0.026 * top(p, 1.755), wide=flat(0.0135), lift=1.0, follow=0.12, rest=0.004, mess=0.4, jitter=0.22, tip=0.02, flat=0.75,
                   flow=lambda p, t: outward(p) * [0.7, 0.8, 1] + F(0, -0.45, 0.8)),
    'slick': dict(where=lambda p: p[2] > 1.69, apart=flat(0.0135), length=lambda p: 0.13 - 0.05 * ramp(-0.05, 0.08, p[1]), wide=flat(0.0115), lift=0.45, follow=0.7, rest=0.004, mess=0.2, jitter=0.05, flat=0.42, steps=12,
                  flow=lambda p, t: F(p[0] * 0.6, 1.0, 0.35 * (p[1] < -0.09) - 1.1 * ramp(0.03, 0.11, p[1]))),
    'mullet': dict(where=lambda p: p[2] > 1.7 or p[1] > 0.02, apart=flat(0.0135), length=lambda p: 0.055 + 0.12 * ramp(0.0, 0.06, p[1]) * ramp(1.75, 1.66, p[2]), wide=flat(0.0125), lift=0.5, follow=0.5, rest=0.005, mess=0.3, jitter=0.16, steps=12,
                   flow=lambda p, t: F(p[0] * 2, -1.0, -0.1) * ramp(0.03, -0.03, p[1]) + F(p[0] * 2.5, 0.25 + 0.5 * t * t, -1.0) * ramp(-0.03, 0.03, p[1])),
    'long': dict(where=lambda p: True, apart=flat(0.0165), length=lambda p: 0.15 + 0.07 * ramp(1.7, 1.77, p[2]), wide=flat(0.0155), lift=0.12, follow=1.6, rest=0.004, mess=0.14, jitter=0.05, steps=16, flat=0.38, sides=7, tip=0.12,
                 flow=lambda p, t: F(np.sign(p[0] + 0.012) * ((0.75 + 1.1 * ramp(-0.05, -0.1, p[1])) * ramp(1.7, 1.75, p[2]) - 0.1 * ramp(1.62, 1.5, p[2])), 0.12 + 0.75 * ramp(-0.05, -0.13, p[1]) * ramp(1.6, 1.68, p[2]), -1.0)),
    'curls': dict(where=lambda p: p[2] > 1.69, apart=flat(0.0155), length=lambda p: 0.05 + 0.03 * top(p), wide=flat(0.0095), lift=1.0, follow=0.3, rest=0.006, mess=0.5, jitter=0.4, steps=14, curl=(0.0115, 9.5), weight=0.5, tip=0.45, flat=0.85, sides=8,
                  flow=lambda p, t: outward(p) * (1 - t) + F(p[0] * 3, -0.4 - 0.4 * (p[1] < -0.05), 0.1)),
    'afro': dict(where=lambda p: True, apart=flat(0.0172), length=lambda p: 0.052 + 0.024 * top(p), wide=flat(0.0118), lift=1.0, follow=0.6, rest=0.004, mess=0.22, jitter=0.2, steps=11, curl=(0.0105, 9.0), tip=0.8, flat=0.9, sides=6, groove=0.0, limit=240,
                 flow=lambda p, t: outward(p) + F(0, 0, 0.25)),
}


BEARDS = {
    'beard': dict(where=lambda p: True, apart=flat(0.0075), length=lambda p: 0.013 + 0.014 * ramp(1.545, 1.505, p[2]), wide=flat(0.0058), lift=0.35, follow=0.7, rest=0.001, mess=0.4, jitter=0.18, steps=6, flat=0.5, sides=6, limit=330,
                  flow=lambda p, t: F(-p[0] * 1.5, -0.25, -1.0)),
    'tache': dict(where=lambda p: p[1] < -0.1, apart=flat(0.0048), length=lambda p: 0.015, wide=flat(0.0043), lift=0.3, follow=0.8, rest=0.001, mess=0.3, jitter=0.12, steps=6, flat=0.55, sides=6,
                  flow=lambda p, t: F(np.sign(p[0]) * 1.0, 0.1, -0.55) if p[2] > 1.552 else F(-p[0], -0.2, -1.0)),
}


def comb(name, roots, normals, skull, seed=3):
    style, rng = {**STYLES, **BEARDS}[name], np.random.default_rng(seed)
    chosen = [i for i, p in enumerate(roots) if style['where'](p)]
    lookup = {tuple(roots[i]): normals[i] for i in chosen}
    points, rings, along, source = [], [], [], []
    for root in scatter([roots[i] for i in chosen], style['apart'], rng, style.get('limit', 300)):
        p, r, t = grow(root, lookup[tuple(root)], style, skull, rng)
        base = len(points)
        points += p
        rings += [[v + base for v in ring] for ring in r]
        along += t
        source += [root] * len(p)
    return np.array(points), rings, np.array(along), np.array(source)
