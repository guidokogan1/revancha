import json, os, sys
from multiprocessing import get_context
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hair
import sheet

HUMAN, DRESS, SNOW, OUT = sys.argv[1:5]
human, worn, raw = np.load(HUMAN), np.load(DRESS), np.load(SNOW)
BONES = ['hips', 'spine', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR']
MOODS = ['blink', 'angry', 'sad', 'awe', 'calm', 'smile', 'laugh', 'frown', 'grit', 'shout', 'grin']
REGION = dict(skin=0, hair=1, shirt=2, trim=3, shorts=4, hem=5, socks=6, boots=7, sole=8, laces=9, glove=10, eye=11, teeth=14, gum=15)
S = 2.37
JOINT = dict(hip=2.07, out=0.21, thigh=0.94, shin=0.93, ankle=0.2, spine=2.23, shoulder=(0.45, 3.23), upper=0.66, head=3.56)
mark = {k[6:]: worn[k] for k in worn.files if k.startswith('joint.')}
start = raw['bones.head'].astype('f8')
where = {n: i for i, n in enumerate(raw['bones.names'])}


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def turn(a, b):
    axis, c = np.cross(a, b), a @ b
    k = np.array([[0, -axis[2], axis[1]], [axis[2], 0, -axis[0]], [-axis[1], axis[0], 0]])
    return np.eye(3) + k + k @ k / (1 + c)


def bone_maps():
    maps, down = {}, np.array([0, 0, -1.0])
    line = lambda a, long, wide=S: wide * np.eye(3) + (long - wide) * np.outer(a, a)
    maps['hips'] = (mark['hips'], np.array([0, 0, JOINT['hip']]), np.eye(3) * S)
    maps['spine'] = (mark['hips'] + [0, 0, 0.0675], np.array([0, 0, JOINT['spine']]), np.eye(3) * S)
    maps['head'] = (mark['skull'], np.array([0, 0, JOINT['head']]), np.eye(3) * S)
    for s, sign in (('L', 1), ('R', -1)):
        flip = np.array([sign, 1, 1])
        shoulder, elbow, wrist = (mark[k] * flip for k in ('arm', 'fore', 'hand'))
        a, b = elbow - shoulder, wrist - elbow
        la, lb = np.linalg.norm(a), np.linalg.norm(b)
        a, b = a / la, b / lb
        at = np.array([sign * JOINT['shoulder'][0], 0.02, JOINT['shoulder'][1]])
        maps[f'arm{s}'] = (shoulder, at, line(a, JOINT['upper'] / la))
        maps[f'fore{s}'] = (elbow, at + a * JOINT['upper'], np.eye(3) * S)
        maps[f'way{s}'] = (a, b)
        hip, knee, ankle = (mark[k] * flip for k in ('leg', 'shin', 'foot'))
        t, c = knee - hip, ankle - knee
        lt, lc = np.linalg.norm(t), np.linalg.norm(c)
        top = np.array([sign * JOINT['out'], 0, JOINT['hip']])
        maps[f'leg{s}'] = (hip, top, turn(t / lt, down) @ line(t / lt, JOINT['thigh'] / lt))
        maps[f'shin{s}'] = (knee, top - [0, 0, JOINT['thigh']], turn(c / lc, down) @ line(c / lc, JOINT['shin'] / lc))
        maps[f'foot{s}'] = (ankle, top - [0, 0, JOINT['thigh'] + JOINT['shin']], np.eye(3) * S)
        lace, sole = start[where[f'DEF-Knee_1.{s}']], start[where[f'DEF-Foot.{s}']]
        maps[f'boot{s}'] = (np.array([lace[0], lace[1] + 0.012, sole[2]]), maps[f'foot{s}'][1], np.diag([2.05, 2.55, JOINT['ankle'] / (sole[2] + 0.002)]))
    return maps


MAPS = bone_maps()


def settle(at, table):
    out = np.zeros_like(at, dtype='f8')
    for i, name in enumerate(BONES):
        pivot, goal, turn = MAPS[name]
        out += table[:, i:i + 1] * (goal + (at - pivot) @ turn.T)
    return out


def upright(p):
    return np.stack([p[:, 0], p[:, 2], -p[:, 1]], 1)


class Shape:
    def __init__(self, at, table, rings, uv, region, extra=None):
        self.at, self.table, self.rings, self.uv = at, table, rings, uv
        self.region = np.full(len(at), region) if np.isscalar(region) else region
        self.extra = np.zeros((len(at), 2)) if extra is None else extra
        self.more = {}

    def triangles(self):
        out = []
        for ring in self.rings:
            for i in range(1, len(ring) - 1):
                out.append((ring[0], ring[i], ring[i + 1]))
        return np.array(out, 'i4')


def normals(at, tris):
    a, b, c = at[tris[:, 0]], at[tris[:, 1]], at[tris[:, 2]]
    flat = np.cross(b - a, c - a)
    out = np.zeros_like(at)
    for k in range(3):
        np.add.at(out, tris[:, k], flat)
    return out / np.maximum(np.linalg.norm(out, axis=1, keepdims=True), 1e-12)


def weld(shape):
    keys = {}
    return np.array([keys.setdefault(tuple(np.round(p, 5)), i) for i, p in enumerate(shape.at)])


def rim(shape):
    same = weld(shape)
    edges = {}
    for ring in shape.rings:
        for a, b in zip(ring, ring[1:] + ring[:1]):
            edges.setdefault((min(same[a], same[b]), max(same[a], same[b])), []).append((a, b))
    return [uses[0] for uses in edges.values() if len(uses) == 1]


def turnup(shape, thick, deep, inward):
    edges = rim(shape)
    normal = normals(shape.at, shape.triangles())
    same = weld(shape)
    total = np.zeros_like(normal)
    np.add.at(total, same, normal)
    normal = total[same] / np.maximum(np.linalg.norm(total[same], axis=1, keepdims=True), 1e-9)
    count = len(shape.at)
    ids = sorted({v for edge in edges for v in edge})
    fold, back = {v: count + i for i, v in enumerate(ids)}, {v: count + len(ids) + i for i, v in enumerate(ids)}
    pull = np.array([inward(shape.at[v]) for v in ids])
    n = normal[ids]
    shape.at = np.vstack([shape.at, shape.at[ids] - n * thick + pull * 0.001, shape.at[ids] - n * thick + pull * deep])
    for key in ('table', 'uv', 'region', 'extra'):
        value = getattr(shape, key)
        setattr(shape, key, np.concatenate([value, value[ids], value[ids]]))
    for a, b in edges:
        shape.rings.append([b, a, fold[a], fold[b]])
        shape.rings.append([fold[b], fold[a], back[a], back[b]])
    return shape


def loops(shape):
    return np.array(sorted({v for edge in rim(shape) for v in edge}))


def reach(points, spots):
    out = np.empty(len(points))
    for i in range(0, len(points), 512):
        out[i:i + 512] = np.sqrt(((points[i:i + 512, None] - spots[None]) ** 2).sum(2)).min(1)
    return out




def family(name):
    side = name[-1]
    table = {'neck': {'spine': 0.55, 'head': 0.45}, f'collar{side}': {'spine': 1}, f'hand{side}': {f'fore{side}': 1}}
    return table.get(name, {name: 1})


WEIGHT = np.zeros((len(worn['weights']), 13))
for column, name in enumerate(worn['names']):
    for bone, share in family(str(name)).items():
        WEIGHT[:, BONES.index(bone)] += worn['weights'][:, column] * share
PART = {str(n): worn['weights'][:, i] for i, n in enumerate(worn['names'])}
at = human['body0.at'].astype('f8')
corners, ends = human['body0.corners'], np.cumsum(human['body0.sizes'])
spans = [(int(e - s), int(e)) for s, e in zip(human['body0.sizes'], ends)]
skin_uv = sheet.skin(human['body0.uv'])


def patch(places, rings, coords, table, region):
    seen, out, source, uv = {}, [], [], []
    for ring, coord in zip(rings, coords):
        fresh = []
        for v, t in zip(ring, coord):
            key = (int(v), round(float(t[0]), 4), round(float(t[1]), 4))
            if key not in seen:
                seen[key] = len(source)
                source.append(int(v))
                uv.append(t)
            fresh.append(seen[key])
        out.append(fresh)
    source = np.array(source)
    shape = Shape(places[source].astype('f8'), table[source], out, np.array(uv, 'f8'), region)
    shape.source = source
    return shape


def flesh(keep, region='skin', places=at):
    chosen = [(s, e) for s, e in spans if keep[corners[s:e]].all()]
    return patch(places, [corners[s:e] for s, e in chosen], [skin_uv[s:e] for s, e in chosen], WEIGHT, REGION[region])


def snowy(name, region, sheet_uv=None, keep=None):
    sizes, ring_of = raw[f'{name}.sizes'], raw[f'{name}.corners']
    stop = np.cumsum(sizes)
    uv = raw[f'{name}.uv'] * 0 + sheet.BLANK if sheet_uv is None else sheet_uv(raw[f'{name}.uv'])
    places = raw[f'{name}.at'].astype('f8')
    pairs = [(int(e - s), int(e)) for s, e in zip(sizes, stop)]
    return patch(places, [ring_of[s:e] for s, e in pairs], [uv[s:e] for s, e in pairs], np.zeros((len(places), 13)), REGION[region])


def calm(p, tris, times, weight, hold=None):
    pairs = np.unique(np.sort(np.concatenate([tris[:, [0, 1]], tris[:, [1, 2]], tris[:, [2, 0]]]), 1), axis=0)
    degree = np.zeros(len(p))
    np.add.at(degree, pairs.ravel(), 1)
    for _ in range(times):
        total = np.zeros_like(p)
        np.add.at(total, pairs[:, 0], p[pairs[:, 1]])
        np.add.at(total, pairs[:, 1], p[pairs[:, 0]])
        step = (total / np.maximum(degree, 1)[:, None] - p) * weight
        p = p + (step if hold is None else step * hold[:, None])
    return p


def limb(p, head, tail):
    along, off = np.zeros(len(p)), np.zeros_like(p)
    for s in (1, -1):
        m = p[:, 0] * s > 0
        a, b = mark[head] * [s, 1, 1], mark[tail] * [s, 1, 1]
        way = (b - a) / np.linalg.norm(b - a)
        along[m] = (p[m] - a) @ way
        off[m] = p[m] - a - along[m][:, None] * way
    return along, off


arm = sum(PART[f'{k}{s}'] for k in ('arm', 'fore', 'hand') for s in 'LR')
hand = PART['handL'] + PART['handR']
leg = sum(PART[f'{k}{s}'] for k in ('leg', 'shin', 'foot') for s in 'LR')
shape_list = {}

shirt = patch(worn['shirt.at'], worn['shirt.faces'], sheet.cloth('shirt', worn['shirt.at'], worn['shirt.faces'], worn['shirt.sleeve']), WEIGHT[worn['shirt.root']], REGION['shirt'])
edge = loops(shirt)
rimmed = shirt.at[edge]
neck = rimmed[(rimmed[:, 2] > 1.33) & (np.abs(rimmed[:, 0]) < 0.15)]
along, _ = limb(shirt.at, 'arm', 'fore')
sleeve = worn['shirt.sleeve'][shirt.source]
shirt.extra[:, 0] = np.where(sleeve > 0.4, np.clip((along[sleeve > 0.4].max() - 0.006 - along) / 0.07, 0, 1), 1)
shirt.extra[:, 1] = np.clip(reach(shirt.at, neck) / 0.075, 0, 1)
tris = shirt.triangles()
same = weld(shirt)
table = shirt.table.copy()
for _ in range(10):
    table = calm(table, same[tris], 1, 0.5)[same]
shirt.table = table / table.sum(1, keepdims=True)
turnup(shirt, 0.0025, 0.03, lambda p: np.array([-np.sign(p[0]) * 0.4, 0, 0.9]) if abs(p[0]) > 0.2 else np.array([0, 0, -1.0]) if p[2] > 1.2 else np.array([0, 0, 1.0]))
shape_list['shirt'] = shirt

short = patch(worn['shorts.at'], worn['shorts.faces'], sheet.cloth('shorts', worn['shorts.at'], worn['shorts.faces']), WEIGHT[worn['shorts.root']], REGION['shorts'])
tris, same = short.triangles(), weld(short)
table = short.table.copy()
for _ in range(6):
    table = calm(table, same[tris], 1, 0.5)[same]
short.table = table / table.sum(1, keepdims=True)
short.extra[:, 0] = np.clip((short.at[:, 2] - short.at[:, 2].min()) / 0.1, 0, 1)
turnup(short, 0.0025, 0.03, lambda p: np.array([0, 0, 1.0]) if p[2] < 0.7 else np.array([0, 0, -0.3]))
shape_list['shorts'] = short


def tuck(shape, near, far):
    along, off = limb(shape.at, 'arm', 'fore')
    shape.at -= (0.3 * (1 - smooth(near, far, along)))[:, None] * off


along, _ = limb(at, 'arm', 'fore')
bare = (arm > 0.55) & (along > 0.11)
shape_list['arms'] = flesh(bare)
tuck(shape_list['arms'], 0.14, 0.2)
shape_list['forearms'] = flesh(bare & (hand < 0.9))
tuck(shape_list['forearms'], 0.14, 0.2)
knees = flesh((leg > 0.6) & (at[:, 2] > 0.36) & (at[:, 2] < 0.67))
_, off = limb(knees.at, 'leg', 'shin')
knees.at -= (0.12 * smooth(0.54, 0.6, knees.at[:, 2]))[:, None] * off
shape_list['knees'] = knees
sock = flesh((leg > 0.6) & (at[:, 2] < 0.425) & (at[:, 2] > 0.045), 'socks')
sock.uv[:] = sheet.BLANK
push = normals(sock.at, sock.triangles())
same = weld(sock)
total = np.zeros_like(push)
np.add.at(total, same, push)
push = total[same] / np.maximum(np.linalg.norm(total[same], axis=1, keepdims=True), 1e-9)
lip = loops(sock)
upper = sock.at[lip][sock.at[lip][:, 2] > 0.3]
ease = 1 - smooth(0.0, 0.03, reach(sock.at, upper))
sock.at[:, 2] += ease * (0.413 - sock.at[:, 2])
top = sock.at[:, 2].copy()
sock.at += push * (0.004 + 0.003 * smooth(0.383, 0.39, top))[:, None]
low = 1 - smooth(0.06, 0.12, top)
_, off = limb(sock.at, 'shin', 'foot')
sock.at -= (0.35 * low)[:, None] * off
sock.extra[:, 0] = np.clip(top / 0.445, 0, 1)
turnup(sock, 0.003, 0.015, lambda p: np.array([0, 0, -1.0]) if p[2] > 0.3 else np.array([0, 0, 1.0]))
shape_list['socks'] = sock

glove = flesh(hand > 0.4, 'glove')
glove.uv[:] = sheet.BLANK
same, tris = weld(glove), glove.triangles()
puffed = calm(glove.at + normals(glove.at, same[tris]) * 0.0075, same[tris], 2, 0.5)
glove.at = puffed[same]
_, off = limb(glove.at, 'fore', 'hand')
turnup(glove, 0.003, 0.0, lambda p: np.zeros(3))
shape_list['glove'] = glove
boots = lambda uv: np.array(sheet.CLOTH['boots'][:2]) + uv * sheet.CLOTH['boots'][2]
for name, source, region in (('boots', 'shoe', 'boots'), ('soles', 'sole', 'sole'), ('trimmings', 'trimmings', 'laces')):
    shape = snowy(source, region, boots)
    for s, sign in (('L', 1), ('R', -1)):
        shape.table[shape.at[:, 0] * sign > 0, BONES.index(f'foot{s}')] = 1
    shape.feet = True
    shape_list[name] = shape
trim = shape_list['trimmings']
trim.region = np.where(trim.at[:, 2] < 0.028, REGION['sole'], REGION['laces'])

EYE = {}
for i, s in enumerate('LR'):
    ball = human['eyes'][i].astype('f8')
    EYE[s] = dict(at=(ball.min(0) + ball.max(0)) / 2, r=float(np.ptp(ball, axis=0).mean() / 2))
EYES = np.array([EYE['L']['at'], EYE['R']['at']])
face = at[(at[:, 2] > 1.46)]
tip = face[np.argmin(face[:, 1] + 10 * (np.abs(face[:, 2] - 1.535) > 0.02))]
NOSE, CHIN, MOUTH = np.array([0, tip[1], tip[2]]), np.array([0, -0.145, 1.474]), np.array([0, -0.15, 1.5032])
print('nose', tip, 'eyes', EYES[0], EYE['L']['r'])
PAIRS = [((0, tip[1], tip[2]), (0, -0.186, 1.579)), ((0, -0.15, 1.5032), (0, -0.158, 1.5335)), ((0.028, -0.13, 1.503), (0.037, -0.142, 1.532)), ((0, -0.145, 1.476), (0, -0.162, 1.488)), ((0, -0.125, 1.457), (0, -0.137, 1.464)), ((0.0329, -0.1342, 1.5737), (0.0412, -0.1417, 1.6225)), ((0.0329, -0.11, 1.5737), (0.0412, -0.09, 1.6225)),
         ((0.0329, -0.132, 1.5797), (0.041, -0.134, 1.639)), ((0.0329, -0.132, 1.568), (0.044, -0.132, 1.605)), ((0.046, -0.12, 1.573), (0.07, -0.119, 1.621)), ((0.0195, -0.127, 1.572), (0.022, -0.134, 1.616)), ((0.03, -0.142, 1.594), (0.043, -0.152, 1.66)), ((0.052, -0.125, 1.592), (0.072, -0.132, 1.657)), ((0.01, -0.146, 1.589), (0.018, -0.158, 1.655)),
         ((0, -0.148, 1.525), (0, -0.165, 1.558)), ((0.076, -0.03, 1.565), (0.101, -0.039, 1.601)), ((0.058, -0.045, 1.498), (0.087, -0.049, 1.529)), ((0, -0.02, 1.684), (0, -0.01, 1.79)), ((0, 0.06, 1.61), (0, 0.056, 1.65)), ((0, -0.135, 1.64), (0, -0.147, 1.72)), ((0.055, -0.11, 1.545), (0.074, -0.121, 1.566))]
flip = lambda p: (-p[0], p[1], p[2])
ours = np.array([p for a, _ in PAIRS for p in ((a, flip(a)) if a[0] else (a,))], 'f8')
theirs = np.array([p for _, b in PAIRS for p in ((b, flip(b)) if b[0] else (b,))], 'f8')


def warp(a, b):
    away = np.linalg.norm(a[:, None] - a[None], axis=2)
    flat = np.hstack([np.ones((len(a), 1)), a])
    full = np.block([[away, flat], [flat.T, np.zeros((4, 4))]])
    solved = np.linalg.solve(full, np.vstack([b, np.zeros((4, 3))]))
    return lambda p: np.linalg.norm(p[:, None] - a[None], axis=2) @ solved[:-4] + np.hstack([np.ones((len(p), 1)), p]) @ solved[-4:]


toward, home = warp(ours, theirs), warp(theirs, ours)


def brush(p, center, inner, outer, scale=(1, 1, 1), move=(0, 0, 0)):
    w = (1 - smooth(inner, outer, np.linalg.norm(p - center, axis=1)))[:, None]
    return p + w * ((p - center) * (np.array(scale) - 1) + np.array(move))


def sculpt(p, f):
    p = p.copy()
    p = brush(p, NOSE + [0, 0.02, 0.006], 0.018, 0.05, f.get('nose', (1, 1, 1)), (0, -f.get('noseOut', 0), f.get('noseUp', 0)))
    p = brush(p, NOSE + [0, 0.012, 0.028], 0.008, 0.026, (f.get('bridge', 1), 1, 1), (0, -f.get('hump', 0), 0))
    p = brush(p, MOUTH + [0, 0.01, 0], 0.014, 0.042, (f.get('mouth', 1) * 0.94, 1, f.get('lips', 1) * 0.8), (0, 0.0016 - f.get('pout', 0), 0))
    front = 1 - smooth(-0.05, 0.02, p[:, 1])
    head = smooth(1.45, 1.475, p[:, 2])
    low = (1 - smooth(1.49, 1.55, p[:, 2])) * head
    p[:, 0] *= 1 + (f.get('jaw', 1) - 1) * low
    p[:, 2] -= f.get('chin', 0) * (1 - smooth(1.485, 1.505, p[:, 2])) * front * head
    p[:, 1] -= f.get('chinOut', 0) * (1 - smooth(1.485, 1.51, p[:, 2])) * front * head
    cheek = np.exp(-((p[:, 2] - 1.547) / 0.022) ** 2) * smooth(0.02, 0.045, np.abs(p[:, 0])) * front
    p[:, 0] += np.sign(p[:, 0]) * f.get('cheek', 0) * cheek
    p[:, 1] -= 0.5 * f.get('cheek', 0) * cheek
    ridge = np.exp(-((p[:, 2] - 1.594) / 0.012) ** 2) * (1 - smooth(-0.12, -0.09, p[:, 1]))
    p[:, 1] -= f.get('ridge', 0) * ridge
    for side in (1, -1):
        p = brush(p, np.array([side * 0.088, -0.018, 1.565]), 0.02, 0.036, (f.get('ear', 1),) * 3, (-side * f.get('pin', 0.003), 0, 0))
    whole = smooth(1.45, 1.52, p[:, 2])
    p[:, 0] *= 1 + (f.get('wide', 1) - 1) * whole
    p[:, 2] += np.maximum(p[:, 2] - 1.5, 0) * (f.get('tall', 1) - 1)
    return p


FACES = [
    dict(nose=(0.94, 0.95, 0.96)),
    dict(nose=(1.12, 0.95, 0.96), jaw=1.06, wide=1.03, ridge=0.002, lips=1.08),
    dict(nose=(0.86, 1.05, 1.02), jaw=0.94, chin=0.003, tall=1.02, lips=0.82, mouth=0.95, hump=0.002, cheek=0.0015),
    dict(nose=(0.96, 0.88, 0.9), noseUp=0.002, cheek=0.0025, jaw=1.0, chin=-0.003, wide=1.04, lips=0.95),
    dict(nose=(0.9, 1.12, 1.06), noseOut=0.002, hump=0.003, chin=0.005, chinOut=0.003, tall=1.03, ridge=0.003, lips=0.78, mouth=1.05, jaw=1.03),
    dict(nose=(1.22, 0.9, 0.92), cheek=0.002, jaw=0.97, wide=1.01, lips=1.22, mouth=1.06, pout=0.002),
]


def spheres(f):
    return [(sculpt(EYE[s]['at'][None], f)[0], EYE[s]['r']) for s in 'LR']


def globe(center, r, rows=14, cols=20):
    points, rings = [np.array([0, -1.0, 0])], []
    for i in range(1, rows):
        t = i / (rows - 1) * 1.7
        for j in range(cols):
            a = j / cols * 2 * np.pi
            points.append(np.array([np.sin(t) * np.cos(a), -np.cos(t), np.sin(t) * np.sin(a)]))
    for j in range(cols):
        rings.append([0, 1 + j, 1 + (j + 1) % cols])
    for i in range(rows - 2):
        for j in range(cols):
            a, b = 1 + i * cols + j, 1 + i * cols + (j + 1) % cols
            rings.append([a, a + cols, b + cols, b])
    return np.array(points) * r + center, rings


facial = {}
neckline = (at[:, 2] > 1.345) & (arm < 0.25) & (np.abs(at[:, 0]) < 0.15)
facial['head'] = flesh(neckline)
bust = facial['head']
bust.at -= normals(bust.at, bust.triangles()) * (0.004 * (1 - smooth(1.37, 1.41, bust.at[:, 2])))[:, None]
for name, region in (('teethUp', 'teeth'), ('teethLow', 'teeth'), ('gumsUp', 'gum'), ('gumsLow', 'gum'), ('tongue', 'gum')):
    shape = snowy(name, region)
    shape.table[:, 2] = 1
    shape.rest = shape.at.copy()
    shape.at = home(shape.rest)
    facial[name] = shape


def thin(name, ratio):
    old = facial[name]
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(old.rest.tolist(), [], old.triangles().tolist())
    item = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(item)
    less = item.modifiers.new('less', 'DECIMATE')
    less.ratio = ratio
    done = item.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    spots = np.array([v.co[:] for v in done.vertices], 'f8')
    near = np.array([np.argmin(((old.rest - s) ** 2).sum(1)) for s in spots])
    new = Shape(home(spots), old.table[near], [list(p.vertices) for p in done.polygons], old.uv[near], old.region[0])
    new.source, new.rest = old.source[near], spots
    facial[name] = new


for name, ratio in (('teethUp', 0.16), ('teethLow', 0.1), ('gumsUp', 0.2), ('gumsLow', 0.2)):
    thin(name, ratio)

LINE = ([-0.16, -0.125, -0.1, -0.078, -0.058, -0.045, -0.03, 0.005, 0.018, 0.04, 0.07], [1.647, 1.645, 1.634, 1.616, 1.58, 1.572, 1.6, 1.604, 1.56, 1.512, 1.505])
growth = lambda p: p[:, 2] - np.interp(p[:, 1], *LINE) - 0.006 * smooth(0.02, 0.05, np.abs(p[:, 0])) * (p[:, 1] < -0.1)
face_at = bust.at
bust.extra[:, 0] = smooth(-0.004, 0.006, growth(face_at)) * (np.abs(face_at[:, 0]) < 0.0805 + 0.02 * (face_at[:, 2] > 1.6))


def jaw(p):
    side = np.abs(p[:, 0])
    line = np.interp(p[:, 1], [-0.16, -0.135, -0.115, -0.09, -0.06, -0.045, -0.03], [1.5255, 1.5255, 1.513, 1.513, 1.54, 1.57, 1.57])
    under = smooth(line + 0.006, line - 0.006, p[:, 2]) * smooth(1.44, 1.462, p[:, 2] + 0.02 * smooth(-0.09, -0.03, p[:, 1]))
    lips = 1 - smooth(1.0, 1.35, np.hypot(p[:, 0] / 0.0275, (p[:, 2] - MOUTH[2]) / 0.0125))
    return np.clip(under - lips, 0, 1) * (1 - smooth(-0.042, -0.03, p[:, 1])) * (side < 0.082)


bust.extra[:, 1] = jaw(face_at)
K, FROM, TO = np.array([1.45, 1.1, 1.31]), np.array([0, 0, 1.684]), np.array([0, -0.0063, 1.79])
into, back = lambda p: (p - FROM) * K + TO, lambda p: (p - TO) / K + FROM
tris = bust.triangles()
level = growth(face_at)
under = (level[tris] > 0.001).all(1) & (np.abs(face_at[tris][:, :, 0]).max(1) < 0.083)
near_ear = ((np.abs(face_at[tris][:, :, 0]).min(1) > 0.07) & (face_at[tris][:, :, 2].max(1) < 1.6) & (face_at[tris][:, :, 1].max(1) > -0.045) & (face_at[tris][:, :, 1].min(1) < 0.01))
under &= ~near_ear
ids, fresh = np.unique(tris[under], return_inverse=True)
fresh = fresh.reshape(-1, 3)
capn = normals(face_at, weld(bust)[tris])
capn = capn[weld(bust)][ids]
cap = Shape(face_at[ids] + capn * (0.0012 + 0.0045 * smooth(0.002, 0.03, level[ids]))[:, None], np.repeat(np.eye(13)[2:3], len(ids), 0), fresh.tolist(), np.tile(sheet.BLANK, (len(ids), 1)), REGION['hair'], np.stack([np.zeros(len(ids)), np.clip(level[ids] / 0.022, 0, 1)], 1))
brim = cap.at[loops(cap)]
cap.extra[:, 1] = np.minimum(cap.extra[:, 1], np.clip(reach(cap.at, brim) / 0.016, 0, 1))
wear = {'fade': cap}
print('cap', len(cap.at), cap.at.min(0).round(3), cap.at.max(0).round(3))
skull = BVHTree.FromPolygons([Vector(v) for v in into(face_at)], [tuple(map(int, t)) for t in tris])
dice = np.random.default_rng(1)


def sample(places, facing, some, count):
    area = np.linalg.norm(np.cross(places[some[:, 1]] - places[some[:, 0]], places[some[:, 2]] - places[some[:, 0]]), axis=1)
    chosen = dice.choice(len(some), count, p=area / area.sum())
    mix = dice.dirichlet([1, 1, 1], count)[:, :, None]
    n = (facing[some[chosen]] * mix).sum(1)
    return (places[some[chosen]] * mix).sum(1), n / np.linalg.norm(n, axis=1, keepdims=True)


roots, rootn = sample(into(cap.at), capn, fresh, 9000)
fixed_head = np.eye(13)[2:3]
chin_at, chin_n = sample(face_at, normals(face_at, tris), tris, 60000)
bearded = jaw(chin_at) > 0.8
patchy = bearded & (chin_at[:, 2] > 1.512) & (np.abs(chin_at[:, 0]) < 0.03) & (chin_at[:, 1] < -0.12) | bearded & (chin_at[:, 2] < 1.494) & (np.abs(chin_at[:, 0]) < 0.016) & (chin_at[:, 1] < -0.12)
for name, mask in (('beard', bearded), ('tache', patchy)):
    points, rings, along, source = hair.comb(name, into(chin_at[mask]), chin_n[mask], skull)
    points, source = back(points), back(source)
    tuft = Shape(points, np.repeat(fixed_head, len(points), 0), rings, np.tile(sheet.BLANK, (len(points), 1)), REGION['hair'], along)
    tuft.host = np.array([np.argmin(((face_at - s) ** 2).sum(1)) for s in source])
    facial[name] = tuft
    print(name, len(points))
for name in hair.STYLES:
    points, rings, along, _ = hair.comb(name, roots, rootn, skull)
    count = len(cap.at)
    wear[name] = Shape(np.vstack([cap.at, back(points)]), np.repeat(fixed_head, count + len(points), 0), cap.rings + [[v + count for v in ring] for ring in rings], np.tile(sheet.BLANK, (count + len(points), 1)), REGION['hair'], np.vstack([cap.extra[:, :2], along]))
    print(name, len(points))
wear['bun'] = wear['slick']

manifest = dict(bones=BONES, moods=MOODS, joint={k: v for k, v in JOINT.items()}, ways={s: [list(map(float, upright(w[None])[0])) for w in MAPS[f'way{s}']] for s in 'LR'}, faces=[], pieces={}, hair={})
blob = []


def save(array, kind):
    data = np.ascontiguousarray(array, dtype=kind)
    spot = sum(len(b) for b in blob)
    blob.append(data.tobytes())
    pad = -len(blob[-1]) % 4
    if pad:
        blob.append(b'\0' * pad)
    return [spot, int(data.size), kind]


solid = []
for name, shape in shape_list.items():
    if hasattr(shape, 'feet'):
        for s in 'LR':
            MAPS[f'foot{s}'], MAPS[f'boot{s}'] = MAPS[f'boot{s}'], MAPS[f'foot{s}']
    shape.game = upright(settle(shape.at, shape.table))
    if hasattr(shape, 'feet'):
        for s in 'LR':
            MAPS[f'foot{s}'], MAPS[f'boot{s}'] = MAPS[f'boot{s}'], MAPS[f'foot{s}']
    shape.tris = shape.triangles()
    same = weld(shape)
    n = normals(shape.game, shape.tris)
    total = np.zeros_like(n)
    np.add.at(total, same, n)
    shape.normal = total[same] / np.maximum(np.linalg.norm(total[same], axis=1, keepdims=True), 1e-9)


def soften(shape, at):
    n = normals(at, shape.tris)
    total = np.zeros_like(n)
    np.add.at(total, shape.same, n)
    return total[shape.same] / np.maximum(np.linalg.norm(total[shape.same], axis=1, keepdims=True), 1e-9)


for shape in list(facial.values()) + list(wear.values()):
    shape.tris, shape.same = shape.triangles(), weld(shape)


def tree(shapes):
    verts, tris, base = [], [], 0
    for at, t in shapes:
        verts.append(at)
        tris.append(t + base)
        base += len(at)
    return BVHTree.FromPolygons([Vector(v) for v in np.vstack(verts)], [tuple(map(int, t)) for t in np.vstack(tris)])


rng = np.random.default_rng(4)
ray = rng.normal(size=(28, 3))
ray /= np.linalg.norm(ray, axis=1, keepdims=True)


HELD = {}


def shade(at, normal, bvh, far=0.75, rays=28):
    if os.environ.get('QUICK'):
        return np.ones(len(at))
    _, first, back = np.unique(np.round(at, 4), axis=0, return_index=True, return_inverse=True)
    HELD['now'] = (bvh, far, ray[:rays])
    chunks = np.array_split(first, 32)
    with get_context('fork').Pool(4) as pool:
        done = pool.starmap(shade_some, [(at[c], normal[c]) for c in chunks if len(c)])
    return np.concatenate(done)[back.ravel()]


def shade_some(at, normal):
    bvh, far, some = HELD['now']
    out = np.empty(len(at))
    for i, (p, n) in enumerate(zip(at, normal)):
        way = some * np.sign(some @ n)[:, None] + n * 0.6
        way /= np.linalg.norm(way, axis=1, keepdims=True)
        base, hit = Vector(p + n * 0.012), 0.0
        for d in way:
            found = bvh.ray_cast(base, Vector(d), far)
            if found[3] is not None:
                hit += (1 - found[3] / far) ** 0.7
        out[i] = 1 - hit / len(some)
    return out


STRONG = dict(angry=0.9, sad=0.9, awe=0.7, calm=0.0, smile=0.6, laugh=0.75, frown=0.8, grit=0.75, shout=0.85, grin=0.6, blink=0.0)
snow_head = raw['head.at'].astype('f8')
bust_far = toward(face_at)
near_face = (face_at[:, 1] < -0.0) & (face_at[:, 2] > 1.42)
lipline = lambda p, mid: np.where(p[:, 2] >= mid, 1, -1)
fall = (raw['head.shout'].astype('f8') - snow_head)[:, 2]
deep = (np.abs(snow_head[:, 0]) < 0.045) & (snow_head[:, 2] > 1.505) & (snow_head[:, 2] < 1.565) & (snow_head[:, 1] < -0.05)
half = np.where(deep, np.where(fall < -0.012, -1, 1), 0)
mine = (np.abs(face_at[:, 0]) < 0.0285) & (face_at[:, 2] > 1.485) & (face_at[:, 2] < 1.53) & (face_at[:, 1] < -0.05)
SHARE = []
for v in np.where(near_face)[0]:
    gap = np.linalg.norm(snow_head - bust_far[v], axis=1)
    if mine[v]:
        gap = gap + 0.05 * (half == (-1 if face_at[v, 2] > MOUTH[2] - 0.0002 else 1))
    best = np.argpartition(gap, 8)[:8]
    w = 1 / (gap[best] + 0.0015) ** 2
    SHARE.append((v, best, w / w.sum()))
same_head, tris_head = weld(bust), bust.triangles()


def lids(p, rest, amount):
    out = p.copy()
    for eye in EYES:
        off = p - eye
        r = np.linalg.norm(off, axis=1)
        front = (off[:, 1] < 0) & (r < 0.024)
        a = np.arctan2(off[:, 2], -off[:, 1])
        wide = np.clip(np.abs(off[:, 0]) / 0.0145, 0, 1)
        open_up, open_low = 0.42 * np.sqrt(1 - wide ** 2 * 0.9), -0.3 * np.sqrt(1 - wide ** 2 * 0.9)
        upper = front & (a > (open_up + open_low) / 2)
        go = np.clip(1 - (a - open_up) / 0.75, 0, 1) * (1 - smooth(0.0145, 0.022, r)) * amount
        turned = np.where(upper, a - go * (open_up - open_low) * 0.94, a)
        size = np.hypot(off[:, 1], off[:, 2])
        moved = np.stack([off[:, 0], -np.cos(turned) * size, np.sin(turned) * size], 1)
        out = np.where(upper[:, None], eye + moved, out)
    return out


def clear(p):
    for s in 'LR':
        off = p - EYE[s]['at']
        r = np.linalg.norm(off, axis=1)
        close = (r < EYE[s]['r'] * 1.035) & (off[:, 1] < 0.002) & (r > EYE[s]['r'] * 0.75)
        p = np.where(close[:, None], EYE[s]['at'] + off / np.maximum(r, 1e-9)[:, None] * EYE[s]['r'] * 1.035, p)
    return p


FELT = {}


def felt(mood):
    if mood in FELT:
        return FELT[mood]
    delta = np.zeros_like(face_at)
    if STRONG[mood]:
        change = raw[f'head.{mood}'].astype('f8') - snow_head
        for v, best, w in SHARE:
            delta[v] = (change[best] * w[:, None]).sum(0)
        moved = home(bust_far + delta) - home(bust_far)
        moved *= smooth(1.43, 1.47, face_at[:, 2])[:, None] * STRONG[mood]
        for _ in range(3):
            moved = calm(moved, same_head[tris_head], 1, 0.45)[same_head]
        delta = moved
    shut = dict(blink=1.0, calm=0.3, smile=0.12, laugh=0.3, angry=0.15, grit=0.2, sad=0.1).get(mood, 0)
    formed = lids(face_at, face_at, shut) + delta
    FELT[mood] = clear(formed) - clear(face_at)
    return FELT[mood]


def head_shape(f, mood=None):
    out = {}
    rest = sculpt(clear(face_at), f)
    for name, shape in facial.items():
        if name == 'head':
            formed = rest + (felt(mood) if mood else 0)
        elif hasattr(shape, 'host'):
            formed = sculpt(shape.at, f) + (felt(mood)[shape.host] if mood else 0)
        else:
            formed = sculpt(shape.at, f)
            if mood and STRONG[mood]:
                change = raw[f'{name}.{mood}'].astype('f8')[shape.source] - raw[f'{name}.at'].astype('f8')[shape.source]
                formed = formed + (home(shape.rest + change) - shape.at) * STRONG[mood]
        out[name] = upright(settle(formed, shape.table))
    return out


if os.environ.get('LOOK'):
    band = (np.abs(face_at[:, 0]) < 0.004) & (face_at[:, 1] < -0.09) & (face_at[:, 2] > 1.47) & (face_at[:, 2] < 1.545)
    for v in np.where(band)[0][np.argsort(-face_at[band][:, 2])]:
        print(face_at[v].round(4), 'clear', (clear(face_at)[v] - face_at[v]).round(4), *(f'{m} {(felt(m)[v] * 1000).round(1)}' for m in ('calm', 'smile', 'grin')), 'half', mine[v])
    sys.exit()
first = head_shape(FACES[0])
dressed = [(shape_list[n].game, shape_list[n].tris) for n in ('shirt', 'shorts', 'arms', 'knees', 'socks', 'boots', 'soles', 'trimmings')] + [(first['head'], facial['head'].tris)]
bvh = tree(dressed)
for name, shape in shape_list.items():
    shape.dark = shade(shape.game, shape.normal, bvh) if name not in ('glove', 'forearms') else np.ones(len(shape.game))
shape_list['forearms'].dark[:] = 0.95

for name, shape in shape_list.items():
    manifest['pieces'][name] = dict(at=save(shape.game, 'f4'), normal=save(shape.normal, 'f4'), uv=save(shape.uv, 'f4'), weights=save(shape.table, 'f4'), region=save(shape.region, 'i4'), extra=save(shape.extra, 'f4'), dark=save(shape.dark, 'f4'), index=save(shape.tris, 'i4'))

for i, f in enumerate(FACES):
    neutral = head_shape(f)
    whole = [(neutral[n], facial[n].tris) for n in facial if n not in ('beard', 'tache')]
    balls = spheres(f)
    entry = dict(eyes=[], pieces={})
    fixed = np.zeros((1, 13))
    fixed[0, 2] = 1
    for center, r in balls:
        points, rings = globe(center, r)
        placed = upright(settle(points, np.repeat(fixed, len(points), 0)))
        middle = upright(settle(center[None], fixed))[0]
        tris = Shape(placed, None, rings, None, 0).triangles()
        whole.append((placed, tris))
        entry['eyes'].append(dict(at=save(placed, 'f4'), index=save(tris, 'i4'), center=[float(v) for v in middle], r=float(r * S)))
    bvh = tree(whole)
    for name, shape in facial.items():
        normal = soften(shape, neutral[name])
        dark = shade(neutral[name], normal, bvh, 0.4) if name == 'head' else np.full(len(normal), 0.95 if name in ('beard', 'tache') else 0.5 if name == 'tongue' else 0.75)
        entry['pieces'][name] = dict(at=save(neutral[name], 'f4'), normal=save(normal, 'f4'), dark=save(dark, 'f4'))
        if i == 0:
            manifest['pieces'][name] = dict(uv=save(shape.uv, 'f4'), weights=save(shape.table, 'f4'), region=save(shape.region, 'i4'), extra=save(shape.extra, 'f4'), index=save(shape.tris, 'i4'), moods={})
    if i == 0:
        for mood in MOODS:
            other = head_shape(f, mood)
            for name, shape in facial.items():
                manifest['pieces'][name]['moods'][mood] = dict(at=save(other[name] - neutral[name], 'f4'), normal=save(soften(shape, other[name]) - soften(shape, neutral[name]), 'f4'))
    points = {key: upright(settle(sculpt(np.array(p, 'f8')[None], f), fixed))[0].tolist() for key, p in dict(nose=NOSE, chin=CHIN, mouth=MOUTH).items()}
    entry['marks'] = points
    entry['wide'], entry['tall'] = f.get('wide', 1), f.get('tall', 1)
    manifest['faces'].append(entry)
    print('face', i, {k: [round(x, 2) for x in v] for k, v in points.items()}, [round(x, 3) for x in entry['eyes'][0]['center']], round(entry['eyes'][0]['r'], 3))

for name, shape in wear.items():
    placed = upright(settle(shape.at, shape.table))
    normal = soften(shape, placed)
    out = placed - upright(settle(np.array([[0, -0.02, 1.6]]), fixed_head))
    out /= np.linalg.norm(out, axis=1, keepdims=True)
    normal = normal * np.where((normal * out).sum(1, keepdims=True) < 0, -1, 1) * 0.55 + out * 0.6
    normal /= np.linalg.norm(normal, axis=1, keepdims=True)
    manifest['hair'][name] = dict(at=save(placed, 'f4'), normal=save(normal, 'f4'), extra=save(shape.extra, 'f4'), index=save(shape.tris, 'i4'), dark=save(shade(placed, normal, tree([(placed, shape.tris), (first['head'], facial['head'].tris)]), 0.3, 12), 'f4'))

open(f'{OUT}.bin', 'wb').write(b''.join(blob))
json.dump(manifest, open(f'{OUT}.json', 'w'))
print({k: len(v.at) for k, v in shape_list.items()}, sum(map(len, blob)) // 1024, 'KB')
