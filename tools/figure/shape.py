import json, os, sys
from multiprocessing import get_context
import bpy
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import hair

SNOW, OUT = sys.argv[1:3]
raw = np.load(SNOW)
BONES = ['hips', 'spine', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR']
MOODS = ['blink', 'angry', 'sad', 'awe', 'calm', 'smile', 'laugh', 'frown', 'grit', 'shout', 'grin']
REGION = dict(skin=0, hair=1, shirt=2, trim=3, shorts=4, hem=5, socks=6, boots=7, sole=8, laces=9, glove=10, eye=11, teeth=14, gum=15)
JOINT = dict(hip=1.78, out=0.24, thigh=0.82, shin=0.78, ankle=0.18, spine=1.93, shoulder=(0.5, 2.95), upper=0.6, head=3.35)
HEAD = 4.15
where = {n: i for i, n in enumerate(raw['bones.names'])}
start, finish = raw['bones.head'].astype('f8'), raw['bones.tail'].astype('f8')


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def family(name):
    n = name.replace('DEF-', '')
    side = n[-1] if n.endswith(('.L', '.R')) else ''
    if n.startswith('UpperArm'): return {f'arm{side}': 1}
    if n.startswith(('Forearm', 'Wrist', 'Finger')): return {f'fore{side}': 1}
    if n.startswith('Thigh'): return {f'leg{side}': 1}
    if n.startswith('Knee'): return {f'shin{side}': 1}
    if n.startswith(('Foot', 'Toes')): return {f'foot{side}': 1}
    if n.startswith('Hip'): return {'hips': 1}
    if n.startswith(('Spine', 'RibCage', 'Chest', 'Shoulder')): return {'spine': 1}
    if n == 'Neck': return {'spine': 0.55, 'head': 0.45}
    return {'head': 1}


def weights(name):
    count = len(raw[f'{name}.at'])
    table = np.zeros((count, 13))
    groups = raw[f'{name}.groups']
    for v, g, w in raw[f'{name}.weights']:
        label = str(groups[int(g)])
        if label.startswith('DEF-'):
            for bone, part in family(label).items():
                table[int(v), BONES.index(bone)] += w * part
    total = table.sum(1, keepdims=True)
    return np.where(total > 0, table / np.maximum(total, 1e-9), 0)


def bone_maps():
    maps = {}
    line = lambda a, l, r: r * np.eye(3) + (l - r) * np.outer(a, a)
    maps['hips'] = (np.array([0, -0.01, 0.843]), np.array([0, 0.0, JOINT['hip']]), np.diag([2.6, 2.6, 2.3]))
    maps['spine'] = (np.array([0, -0.01, 0.905]), np.array([0, 0.0, JOINT['spine']]), np.diag([2.6, 2.55, 2.24]))
    maps['head'] = (np.array([0, -0.011, 1.533]), np.array([0, 0.0, JOINT['head']]), np.eye(3) * HEAD)
    for s, sign in (('L', 1), ('R', -1)):
        shoulder, elbow, wrist = start[where[f'DEF-UpperArm_1.{s}']], start[where[f'DEF-Forearm_1.{s}']], start[where[f'DEF-Wrist.{s}']]
        a, b = (elbow - shoulder), (wrist - elbow)
        la, lb = np.linalg.norm(a), np.linalg.norm(b)
        a, b = a / la, b / lb
        at = np.array([sign * JOINT['shoulder'][0], 0.02, JOINT['shoulder'][1]])
        maps[f'arm{s}'] = (shoulder, at, line(a, JOINT['upper'] / la, 2.7))
        maps[f'fore{s}'] = (elbow, at + a * JOINT['upper'], line(b, 2.35, 2.75))
        maps[f'way{s}'] = (a, b)
        hip, knee, ankle = start[where[f'DEF-Thigh_1.{s}']], start[where[f'DEF-Knee_1.{s}']], start[where[f'DEF-Foot.{s}']]
        top = np.array([sign * JOINT['out'], 0, JOINT['hip']])
        maps[f'leg{s}'] = (hip, top, np.diag([2.85, 2.85, JOINT['thigh'] / (hip[2] - knee[2])]))
        maps[f'shin{s}'] = (knee, top - [0, 0, JOINT['thigh']], np.diag([2.75, 2.75, JOINT['shin'] / (knee[2] - ankle[2])]))
        maps[f'foot{s}'] = (np.array([knee[0], knee[1] + 0.012, ankle[2]]), top - [0, 0, JOINT['thigh'] + JOINT['shin']], np.diag([2.75, 2.5, JOINT['ankle'] / (ankle[2] + 0.002)]))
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


def faces_of(name):
    sizes, corners = raw[f'{name}.sizes'], raw[f'{name}.corners']
    ends = np.cumsum(sizes)
    return [(int(e - s), int(e)) for s, e in zip(sizes, ends)], corners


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


ATLAS = dict(skin=lambda u, v: np.select([(u < 1)[:, None], (u < 2)[:, None]], [np.stack([u * 0.5, v * 0.5], 1), np.stack([0.5 + (u - 1) * 0.25, v * 0.25], 1)], np.stack([0.75 + (u - 2) * 0.25, v * 0.25], 1)),
             shirt=lambda u, v: np.stack([0.5 + u * 0.5, 0.5 + v * 0.5], 1), pants=lambda u, v: np.stack([u * 0.5, 0.5 + v * 0.5], 1),
             shoes=lambda u, v: np.stack([0.5 + u * 0.25, 0.25 + v * 0.25], 1), flat=lambda u, v: np.stack([u * 0 + 0.99, u * 0 + 0.49], 1))


def part(name, keep=None, sheet='flat', region=0, at=None):
    at = raw[f'{name}.at'].astype('f8') if at is None else at
    spans, corners = faces_of(name)
    uv = raw[f'{name}.uv']
    table = weights(name)
    seen, rings, source, coords = {}, [], [], []
    for k, (s, e) in enumerate(spans):
        ring = corners[s:e]
        if keep is not None and not keep[ring].all():
            continue
        fresh = []
        for v, t in zip(ring, uv[s:e]):
            key = (int(v), round(float(t[0]), 4), round(float(t[1]), 4)) if sheet != 'flat' else int(v)
            if key not in seen:
                seen[key] = len(source)
                source.append(int(v))
                coords.append(t)
            fresh.append(seen[key])
        rings.append(fresh)
    source, coords = np.array(source), np.array(coords)
    shape = Shape(at[source], table[source], rings, ATLAS[sheet](coords[:, 0], coords[:, 1]), region)
    shape.source = source
    return shape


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


EYE = {s: dict(at=None, r=None) for s in 'LR'}
ball = raw['eyes.at'].astype('f8')
for s, sign in (('L', 1), ('R', -1)):
    mine = ball[ball[:, 0] * sign > 0]
    a = np.hstack([2 * mine, np.ones((len(mine), 1))])
    x = np.linalg.lstsq(a, (mine ** 2).sum(1), rcond=None)[0]
    EYE[s] = dict(at=x[:3], r=float(np.sqrt(x[3] + (x[:3] ** 2).sum())))

EYES = np.array([EYE['L']['at'], EYE['R']['at']])
NOSE, CHIN, MOUTH = start[where['DEF-Nose_Tip']], start[where['DEF-Chin']], (start[where['DEF-Lip_Top1.L']] + start[where['DEF-Lip_Bot1.L']]) / 2
EARS = np.array([start[where['DEF-ROOT-Ear.L']], start[where['DEF-ROOT-Ear.R']]])


def brush(p, center, inner, outer, scale=(1, 1, 1), move=(0, 0, 0)):
    away = np.linalg.norm((p - center) / np.array([1, 1, 1]), axis=1)
    w = (1 - smooth(inner, outer, away))[:, None]
    return p + w * ((p - center) * (np.array(scale) - 1) + np.array(move))


def sculpt(p, f):
    p = p.copy()
    n = f.get('nose', (1, 1, 1))
    p = brush(p, NOSE + [0, 0.022, 0.008], 0.03, 0.08, (n[0], n[1], n[2]), (0, -f.get('noseOut', 0), f.get('noseUp', 0)))
    m = f.get('mouth', 1)
    p = brush(p, MOUTH * [0, 1, 1], 0.02, 0.06, (m, 1, f.get('lips', 1)))
    for eye in EYES:
        side = np.sign(eye[0])
        away = np.linalg.norm((p - eye) * [1, 0.8, 1], axis=1)
        w = (1 - smooth(0.015, 0.125, away))[:, None]
        p = p + w * ((p - eye) * (f.get('eye', 1) - 1) * [1, 0.35, 1] + [side * f.get('apart', 0), 0, f.get('eyeUp', 0)])
    fore = 1 - smooth(-0.07, 0.0, p[:, 1])
    p[:, 2] += fore * (0.008 * np.exp(-((p[:, 2] - 1.578) / 0.022) ** 2) * (1 - smooth(0.02, 0.045, np.abs(p[:, 0]))) - 0.009 * (1 - smooth(1.548, 1.572, p[:, 2])) * smooth(1.44, 1.49, p[:, 2]))
    for ear in EARS:
        side = np.sign(ear[0])
        p = brush(p, ear + [side * 0.018, 0.012, 0.0], 0.038, 0.062, (f.get('ear', 1),) * 3, (-side * f.get('pin', 0), 0, 0))
    low = 1 - smooth(1.5, 1.6, p[:, 2])
    front = 1 - smooth(-0.06, 0.03, p[:, 1])
    head = smooth(1.47, 1.52, p[:, 2])
    p[:, 0] *= 1 + (f.get('jaw', 1) - 1) * low * head
    p[:, 2] += -f.get('chin', 0) * low * front * smooth(1.44, 1.5, p[:, 2])
    p[:, 1] += -f.get('chinOut', 0) * low * front * head
    cheek = np.exp(-((p[:, 2] - 1.578) / 0.03) ** 2) * smooth(0.02, 0.05, np.abs(p[:, 0])) * (1 - smooth(-0.03, 0.03, p[:, 1]))
    p[:, 0] += np.sign(p[:, 0]) * f.get('cheek', 0) * cheek
    p[:, 1] -= 0.6 * f.get('cheek', 0) * cheek
    whole = smooth(1.46, 1.56, p[:, 2])
    p[:, 0] *= 1 + (f.get('wide', 1) - 1) * whole
    p[:, 2] = np.where(p[:, 2] > 1.533, 1.533 + (p[:, 2] - 1.533) * (1 + (f.get('tall', 1) - 1) * whole), p[:, 2])
    brow = np.exp(-((p[:, 2] - 1.668) / 0.02) ** 2) * (1 - smooth(-0.09, -0.04, p[:, 1]))
    p[:, 1] -= f.get('ridge', 0) * brow
    return p


BASE = dict(eye=1.4, ear=0.76, pin=0.008, eyeUp=-0.004, nose=(0.6, 0.72, 0.66), noseUp=0.001, wide=1.08, tall=0.96, chin=-0.011, jaw=0.95, lips=0.88, mouth=1.04)
FACES = [
    {},
    dict(nose=(0.74, 0.76, 0.72), jaw=1.09, chin=-0.003, wide=1.12, eye=1.3, ridge=0.002, lips=0.98, ear=0.84),
    dict(nose=(0.52, 0.84, 0.76), jaw=0.86, chin=-0.003, wide=1.03, tall=1.0, lips=0.74, mouth=0.98),
    dict(nose=(0.6, 0.6, 0.58), noseUp=0.003, cheek=0.003, jaw=1.03, chin=-0.013, wide=1.14, tall=0.95, eye=1.44, ear=0.88, pin=0.003),
    dict(nose=(0.56, 0.94, 0.86), noseOut=0.002, jaw=0.99, chin=0.004, chinOut=0.004, wide=1.03, tall=1.01, eye=1.3, ridge=0.002, lips=0.74, mouth=1.08),
    dict(nose=(0.67, 0.66, 0.62), cheek=0.002, jaw=0.92, chin=-0.012, wide=1.1, eye=1.46, apart=0.002, lips=1.02, mouth=1.02),
]
FACES = [{**BASE, **f} for f in FACES]

at = raw['body.at'].astype('f8')
table = weights('body')
arms = table[:, [3, 4, 5, 6]].sum(1)
legs = table[:, 7:].sum(1)
shape_list = {}
hem = {}
shirt = part('shirt', None, 'shirt', REGION['shirt'])
edge = loops(shirt)
spots = shirt.at[edge]
sleeves, collar = spots[np.abs(spots[:, 0]) > 0.2], spots[(np.abs(spots[:, 0]) < 0.16) & (spots[:, 2] > 1.2)]
shirt.extra[:, 0] = 1
shirt.extra[:, 1] = np.clip(np.minimum(reach(shirt.at, collar) / 0.1, 1), 0, 1)
for s in 'LR':
    way = MAPS[f'way{s}'][0]
    root = start[where[f'DEF-UpperArm_1.{s}']]
    along = (shirt.at - root) @ way
    held = shirt.table[:, BONES.index(f'arm{s}')] * smooth(0.0, 0.05, along)
    mine = (shirt.at[:, 0] * (1 if s == 'L' else -1) > 0.15) & (held > 0.3)
    shirt.extra[mine, 0] = np.clip((along[mine].max() - along[mine]) / 0.07, 0, 1)
    print('sleeve', s, along[mine].max().round(3))
    off = shirt.at - root - along[:, None] * way
    shirt.at += held[:, None] * (way * along[:, None] * 0.42 + off * (0.1 + 0.12 * np.clip(along / 0.12, 0, 1))[:, None])
low = 1 - smooth(0.88, 1.22, shirt.at[:, 2])
shirt.at[:, 0] *= 1 + 0.12 * low
shirt.at[:, 1] = -0.02 + (shirt.at[:, 1] + 0.02) * (1 + 0.14 * low)
shirt.at[:, 2] -= 0.028 * (1 - smooth(0.86, 1.05, shirt.at[:, 2]))
turnup(shirt, 0.006, 0.055, lambda p: np.array([-np.sign(p[0]) * 0.6, 0, 0.8]) if abs(p[0]) > 0.2 else np.array([0, 0, -1.0]) if p[2] > 1.2 else np.array([0, 0, 1.0]))
shape_list['shirt'] = shirt

pants = raw['pants.at']
short = part('pants', pants[:, 2] > 0.585, 'pants', REGION['shorts'])
near = loops(short)
bottom = short.at[near][short.at[near][:, 2] < 0.7]
cut = 0.6
ease = 1 - smooth(cut, cut + 0.035, short.at[:, 2])
short.at[:, 2] += ease * (cut - short.at[:, 2]) * 0.96
drop = 1 - smooth(0.6, 0.86, short.at[:, 2])
side = np.sign(short.at[:, 0])
short.at[:, 0] = side * np.maximum(0.004, 0.086 + (np.abs(short.at[:, 0]) - 0.082) * (1 + 0.42 * drop) + 0.006 * drop)
short.at[:, 1] = -0.008 + (short.at[:, 1] + 0.008) * (1 + 0.38 * drop)
short.extra[:, 0] = np.clip((short.at[:, 2] - cut) / 0.1, 0, 1)
short.at += normals(short.at, short.triangles()) * 0.003
turnup(short, 0.006, 0.05, lambda p: np.array([0, 0, 1.0]) if p[2] < 0.7 else np.array([0, 0, -0.3]))
shape_list['shorts'] = short

far = np.abs(at[:, 0])
sleeve = np.abs(sleeves[:, 0]).min() + 0.03
arm = part('body', (arms > 0.6) & (far > sleeve - 0.055), 'skin', REGION['skin'])
def tuck(shape):
    for s in 'LR':
        way, root = MAPS[f'way{s}'][0], start[where[f'DEF-UpperArm_1.{s}']]
        along = (shape.at - root) @ way
        mine = shape.at[:, 0] * (1 if s == 'L' else -1) > 0
        off = shape.at - root - along[:, None] * way
        shape.at -= (mine * (1 - smooth(0.08, 0.15, along)) * 0.4)[:, None] * off


tuck(arm)
shape_list['arms'] = arm
chest = part('body', (at[:, 2] > 1.29) & (at[:, 2] < 1.46) & (far < 0.13) & (arms < 0.5), 'skin', REGION['skin'])
chest.at -= normals(chest.at, chest.triangles()) * 0.005
shape_list['chest'] = chest
knees = part('body', (legs > 0.5) & (at[:, 2] > 0.33) & (at[:, 2] < 0.72), 'skin', REGION['skin'])
shape_list['knees'] = knees
sock = part('body', (legs > 0.5) & (at[:, 2] < 0.43) & (at[:, 2] > 0.03), 'skin', REGION['socks'])
push = normals(sock.at, sock.triangles())
lip = loops(sock)
ease = 1 - smooth(0.0, 0.03, reach(sock.at, sock.at[lip][sock.at[lip][:, 2] > 0.3]))
sock.at[:, 2] += ease * (0.418 - sock.at[:, 2])
top = sock.at[:, 2]
cuff = smooth(0.385, 0.392, top)
sock.at += push * (0.007 + 0.004 * cuff)[:, None]
sock.extra[:, 0] = np.clip(top / 0.45, 0, 1)
sock.uv[:] = ATLAS['flat'](sock.uv[:, 0], sock.uv[:, 0])
turnup(sock, 0.006, 0.02, lambda p: np.array([0, 0, -1.0]) if p[2] > 0.3 else np.array([0, 0, 1.0]))
shape_list['socks'] = sock

hands = raw['body.spread'].astype('f8')
glove_keep = np.zeros(len(at), bool)
finger = np.zeros(len(at))
for v, g, w in raw['body.weights']:
    label = str(raw['body.groups'][int(g)])
    if 'Finger' in label or 'Wrist' in label:
        finger[int(v)] += w
wrist = {s: start[where[f'DEF-Wrist.{s}']] for s in 'LR'}
glove = part('body', finger > 0.35, 'skin', REGION['glove'], at=hands)
glove.at += normals(glove.at, glove.triangles()) * 0.0085
glove.uv[:] = ATLAS['flat'](glove.uv[:, 0], glove.uv[:, 0])
turnup(glove, 0.006, 0.0, lambda p: np.array([0, 0, 0.0]))
shape_list['glove'] = glove
bare = part('body', (arms > 0.6) & (far > sleeve - 0.055) & (finger < 0.9), 'skin', REGION['skin'])
tuck(bare)
shape_list['forearms'] = bare


def swell(shape):
    for s, sign in (('L', 1), ('R', -1)):
        mine = shape.at[:, 0] * sign > 0
        pull = (shape.source if hasattr(shape, 'source') and len(shape.source) == len(shape.at) else None)
        w = np.zeros(len(shape.at))
        if pull is not None:
            w = finger[pull]
        else:
            w[:len(shape.source)] = finger[shape.source]
            w[len(shape.source):] = 0.4
        w = (np.clip(w, 0, 1) * mine)[:, None]
        shape.at = shape.at + w * (shape.at - wrist[s]) * 0.07


for name in ('arms', 'glove', 'forearms'):
    swell(shape_list[name])

shoe = part('shoe', None, 'shoes', REGION['boots'])
sole = part('sole', None, 'shoes', REGION['sole'])
trim = part('trimmings', None, 'shoes', REGION['laces'])
trim.region = np.where(trim.at[:, 2] < 0.028, REGION['sole'], REGION['laces'])
shape_list['boots'], shape_list['soles'], shape_list['trimmings'] = shoe, sole, trim


def spheres(f):
    out = []
    for s, sign in (('L', 1), ('R', -1)):
        center = sculpt(EYE[s]['at'][None], f)[0]
        ring = sculpt(EYE[s]['at'][None] + np.array([[EYE[s]['r'] * 0.6, 0, 0], [-EYE[s]['r'] * 0.6, 0, 0]]), f)
        wide = np.linalg.norm(ring[0] - ring[1]) / 1.2 * 1.03
        out.append((center + [0, (wide - EYE[s]['r']) * 0.8, 0], wide))
    return out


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
for name, sheet, region in (('head', 'skin', 'skin'), ('brow', 'flat', 'hair'), ('teethUp', 'flat', 'teeth'), ('teethLow', 'flat', 'teeth'), ('gumsUp', 'flat', 'gum'), ('gumsLow', 'flat', 'gum'), ('tongue', 'flat', 'gum')):
    facial[name] = part(name, None, sheet, REGION[region])
facial['brow'].extra[:, 1] = 1


def thin(name, ratio):
    old = facial[name]
    mesh = bpy.data.meshes.new(name)
    tris = old.triangles()
    mesh.from_pydata(old.at.tolist(), [], tris.tolist())
    item = bpy.data.objects.new(name, mesh)
    bpy.context.scene.collection.objects.link(item)
    less = item.modifiers.new('less', 'DECIMATE')
    less.ratio = ratio
    done = item.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    spots = np.array([v.co[:] for v in done.vertices], 'f8')
    near = np.array([np.argmin(((old.at - s) ** 2).sum(1)) for s in spots])
    new = Shape(spots, old.table[near], [list(p.vertices) for p in done.polygons], old.uv[near], old.region[0])
    new.source, new.kin = old.source[near], name
    new.offset = spots - raw[f'{name}.at'][new.source]
    facial[name] = new


for name, ratio in (('teethUp', 0.16), ('teethLow', 0.1), ('gumsUp', 0.2), ('gumsLow', 0.2)):
    thin(name, ratio)
skin_at = raw['head.at']
facial['head'] = part('head', (skin_at[:, 2] > 1.405) | (np.abs(skin_at[:, 0]) < 0.055) | (np.abs(skin_at[:, 0]) < 0.1) & (skin_at[:, 2] > 1.36), 'skin', REGION['skin'])
bury = facial['head']
inside = smooth(0.045, 0.06, np.abs(bury.at[:, 0])) * (1 - smooth(1.385, 1.41, bury.at[:, 2]))
bury.offset = -normals(bury.at, bury.triangles()) * (0.006 * inside)[:, None]
bury.at = bury.at + bury.offset
scalp = part('scalp', None, 'flat', REGION['hair'])
wear = {'bun': scalp}
parent = list(range(len(scalp.at)))


def find(v):
    while parent[v] != v:
        parent[v] = parent[parent[v]]
        v = parent[v]
    return v


for ring in scalp.rings:
    for v in ring[1:]:
        parent[find(v)] = find(ring[0])
islands = np.array([find(v) for v in range(len(scalp.at))])
sizes = {k: (islands == k).sum() for k in set(islands)}
cap_id = max(sizes, key=lambda k: np.ptp(scalp.at[islands == k][:, 1]) * np.ptp(scalp.at[islands == k][:, 2]))
pick = np.where(islands == cap_id)[0]
back = {int(v): i for i, v in enumerate(pick)}
cap = Shape(scalp.at[pick], scalp.table[pick], [[back[v] for v in ring] for ring in scalp.rings if islands[ring[0]] == cap_id], scalp.uv[pick], REGION['hair'], np.zeros((len(pick), 2)))
hat = np.vstack([cap.at[cap.at[:, 2] > 1.66], facial['head'].at[(facial['head'].at[:, 2] > 1.685) & (facial['head'].at[:, 2] < 1.72) & (facial['head'].at[:, 1] < -0.09)], np.tile([[0, -0.02, 1.79], [0.03, -0.02, 1.786], [-0.03, -0.02, 1.786], [0, 0.03, 1.785], [0, -0.07, 1.775]], (12, 1))])
fit = np.linalg.lstsq(np.stack([hat[:, 0] ** 2, hat[:, 1] ** 2, hat[:, 1], hat[:, 2] ** 2, hat[:, 2]], 1), np.ones(len(hat)), rcond=None)[0]
core = np.array([0, -fit[2] / (2 * fit[1]), -fit[4] / (2 * fit[3])])
size = np.sqrt((1 + fit[1] * core[1] ** 2 + fit[3] * core[2] ** 2) / np.array([fit[0], fit[1], fit[3]]))
print('dome', core.round(3), size.round(3))


def dome(p):
    away = (p - core) / size
    long = np.linalg.norm(away, axis=1)
    push = np.maximum(0.985 / np.maximum(long, 1e-6), 1)
    w = smooth(1.69, 1.725, p[:, 2] + 0.03 * smooth(-0.05, 0.05, p[:, 1]))
    return p + (p - core) * ((push - 1) * w)[:, None]


tip = facial['head']
same = weld(tip)
links = np.array(sorted({(min(same[a], same[b]), max(same[a], same[b])) for ring in tip.rings for a, b in zip(ring, ring[1:] + ring[:1]) if same[a] != same[b]}))
calm_at = tip.at.copy()
mask = np.zeros(len(tip.at))
for x, y, z, r in ((0.044, -0.108, 1.585, 0.026), (0.03, -0.124, 1.572, 0.024), (0.045, -0.11, 1.55, 0.024)):
    for s in (1, -1):
        mask = np.maximum(mask, 1 - smooth(r * 0.5, r * 1.25, np.linalg.norm(tip.at - [s * x, y, z], axis=1)))
mask *= smooth(0.0, 0.006, np.array([np.linalg.norm(EYES - p, axis=1).min() for p in tip.at]) - 0.036)
mask *= smooth(0.022, 0.032, np.hypot(tip.at[:, 0] / 1.25, tip.at[:, 2] - MOUTH[2]))
for _ in range(14):
    total, count = np.zeros_like(calm_at), np.zeros(len(calm_at))
    for a, b in (links.T, links.T[::-1]):
        np.add.at(total, a, calm_at[b])
        np.add.at(count, a, 1)
    mean = (total / np.maximum(count, 1)[:, None])[same]
    calm_at += (mean - calm_at) * (0.6 * mask)[:, None]
tip.offset = tip.offset + calm_at - tip.at
tip.at = calm_at
grown = dome(tip.at) - tip.at
tip.at, tip.offset, tip.kin = tip.at + grown, tip.offset + grown, 'head'
skull = BVHTree.FromPolygons([Vector(v) for v in facial['head'].at], [tuple(map(int, t)) for t in facial['head'].triangles()])
print('cap', len(cap.at), cap.at.min(0).round(3), cap.at.max(0).round(3))
wear['fade'] = cap
capn = normals(cap.at, cap.triangles())
tri = cap.triangles()
dice = np.random.default_rng(1)
area = np.linalg.norm(np.cross(cap.at[tri[:, 1]] - cap.at[tri[:, 0]], cap.at[tri[:, 2]] - cap.at[tri[:, 0]]), axis=1)
pickt = dice.choice(len(tri), 6000, p=area / area.sum())
mix = dice.dirichlet([1, 1, 1], 6000)
roots = (cap.at[tri[pickt]] * mix[:, :, None]).sum(1)
rootn = (capn[tri[pickt]] * mix[:, :, None]).sum(1)
rootn /= np.linalg.norm(rootn, axis=1, keepdims=True)
fixed_head = np.zeros((1, 13))
fixed_head[0, 2] = 1
face_at = facial['head'].at
gap = reach(face_at, cap.at)
crown = (face_at[:, 2] > 1.722) & (face_at[:, 1] > -0.128)
bare_top = face_at[crown]
gap = np.minimum(gap, reach(face_at, bare_top) * 1.0)
facial['head'].extra[:, 0] = 1 - smooth(0.004, 0.016, gap)
UP, LOW = MOUTH[2] + 0.005, MOUTH[2] - 0.005


def jaw(p):
    side = np.abs(p[:, 0])
    line = np.interp(side, [0, 0.03, 0.05, 0.07, 0.085, 0.1, 0.12], [1.568, 1.562, 1.552, 1.568, 1.61, 1.65, 1.65])
    under = smooth(line + 0.008, line - 0.006, p[:, 2]) * smooth(1.488, 1.512, p[:, 2] + smooth(-0.06, 0.0, p[:, 1]) * 0.02)
    lips = 1 - smooth(1.0, 1.5, np.hypot(p[:, 0] / 0.027, (p[:, 2] - MOUTH[2]) / 0.0115))
    behind = 1 - smooth(-0.02, 0.0, p[:, 1])
    return np.clip(under - lips, 0, 1) * behind


facial['head'].extra[:, 1] = jaw(face_at)
hn = normals(face_at, facial['head'].triangles())
htri = facial['head'].triangles()
harea = np.linalg.norm(np.cross(face_at[htri[:, 1]] - face_at[htri[:, 0]], face_at[htri[:, 2]] - face_at[htri[:, 0]]), axis=1)
hpick = dice.choice(len(htri), 60000, p=harea / harea.sum())
hmix = dice.dirichlet([1, 1, 1], 60000)
chin_at, chin_n = (face_at[htri[hpick]] * hmix[:, :, None]).sum(1), (hn[htri[hpick]] * hmix[:, :, None]).sum(1)
bearded = jaw(chin_at) > 0.86
patch = bearded & (chin_at[:, 2] > 1.553) & (np.abs(chin_at[:, 0]) < 0.034) | bearded & (chin_at[:, 2] < 1.541) & (np.abs(chin_at[:, 0]) < 0.02) & (chin_at[:, 1] < -0.1)
for name, mask in (('beard', bearded), ('tache', patch)):
    points, rings, along, source = hair.comb(name, chin_at[mask], chin_n[mask], skull)
    tuft = Shape(points, np.repeat(fixed_head, len(points), 0), rings, ATLAS['flat'](along, along), REGION['hair'], np.stack([along, np.full(len(points), 0.5)], 1))
    tuft.source = np.array([facial['head'].source[np.argmin(((face_at - s) ** 2).sum(1))] for s in source])
    tuft.offset = points - raw['head.at'][tuft.source]
    facial[name] = tuft
    print(name, len(points))
for name in hair.STYLES:
    points, rings, along, _ = hair.comb(name, roots, rootn, skull)
    count = len(cap.at)
    joined = Shape(np.vstack([cap.at, points]), np.repeat(fixed_head, count + len(points), 0), cap.rings + [[v + count for v in ring] for ring in rings], np.zeros((count + len(points), 2)), REGION['hair'], np.stack([np.concatenate([np.zeros(count), along]), np.concatenate([np.zeros(count), np.full(len(points), 0.5)])], 1))
    wear[name] = joined
    print(name, len(points))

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
    shape.game = upright(settle(shape.at, shape.table))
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


def head_shape(f, mood=None):
    out = {}
    for name, shape in facial.items():
        label = getattr(shape, 'kin', 'head') if hasattr(shape, 'offset') else name
        source = (GRIN.get(label, raw[f'{label}.at']) if mood == 'grin' else LAUGH if mood == 'laugh' and label == 'head' else raw[f'{label}.{mood}' if mood else f'{label}.at']).astype('f8')[shape.source] + getattr(shape, 'offset', 0)
        out[name] = upright(settle(sculpt(source, f), shape.table))
    return out


def cheer(out, wide, up):
    rest = raw['head.at'].astype('f8')
    for side in (1, -1):
        lift = np.exp(-(((rest - [side * 0.031, MOUTH[1], MOUTH[2]]) * [1, 0.4, 1.1]) ** 2).sum(1) / (2 * 0.013 ** 2)) * smooth(0.004, 0.018, side * rest[:, 0])
        out = out + lift[:, None] * [side * wide, 0.001, up]
    return out


def grin():
    rest, wide = raw['head.at'].astype('f8'), raw['head.smile'].astype('f8')
    delta, near = wide - rest, 1 - smooth(0.05, 0.075, np.linalg.norm(rest - MOUTH * [0, 1, 1], axis=1))
    soft = delta.copy()
    ids = np.where(near > 0)[0]
    for i in ids:
        w = np.exp(-(((rest[ids] - rest[i]) * [1, 0.4, 1]) ** 2).sum(1) / (2 * 0.0085 ** 2))
        soft[i] = (delta[ids] * w[:, None]).sum(0) / w.sum()
    out = rest + delta + (soft - delta) * near[:, None]
    return {'head': cheer(out, 0.002, 0.0075)}


GRIN = grin()
LAUGH = cheer(raw['head.laugh'].astype('f8'), 0.009, 0.012)
first = head_shape(FACES[0])
dressed = [(shape_list[n].game, shape_list[n].tris) for n in ('shirt', 'shorts', 'arms', 'chest', 'knees', 'socks', 'boots', 'soles', 'trimmings')] + [(first['head'], facial['head'].tris)]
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
        entry['eyes'].append(dict(at=save(placed, 'f4'), index=save(tris, 'i4'), center=[float(v) for v in middle], r=float(r * HEAD)))
    bvh = tree(whole)
    for name, shape in facial.items():
        normal = soften(shape, neutral[name])
        dark = shade(neutral[name], normal, bvh, 0.4) if name in ('head', 'brow') else np.full(len(normal), 0.95 if name in ('beard', 'tache') else 0.5 if name == 'tongue' else 0.75)
        entry['pieces'][name] = dict(at=save(neutral[name], 'f4'), normal=save(normal, 'f4'), dark=save(dark, 'f4'))
        if i == 0:
            manifest['pieces'][name] = dict(uv=save(shape.uv, 'f4'), weights=save(shape.table, 'f4'), region=save(shape.region, 'i4'), extra=save(shape.extra, 'f4'), index=save(shape.tris, 'i4'), moods={})
    if i == 0:
        for mood in MOODS:
            other = head_shape(f, mood)
            for name, shape in facial.items():
                manifest['pieces'][name]['moods'][mood] = dict(at=save(other[name] - neutral[name], 'f4'), normal=save(soften(shape, other[name]) - soften(shape, neutral[name]), 'f4'))
    points = {key: upright(settle(sculpt(np.array(p, 'f8')[None], f), fixed))[0].tolist() for key, p in dict(nose=NOSE, chin=CHIN, mouth=MOUTH * [0, 1, 1]).items()}
    entry['marks'] = points
    entry['wide'], entry['tall'] = f['wide'] / BASE['wide'], f['tall'] / BASE['tall']
    manifest['faces'].append(entry)
    print('face', i, {k: [round(x, 2) for x in v] for k, v in points.items()}, [round(x, 3) for x in entry['eyes'][0]['center']], round(entry['eyes'][0]['r'], 3))

for name, shape in wear.items():
    placed = upright(settle(sculpt(shape.at, dict(BASE, ear=1, pin=0)), shape.table))
    normal = soften(shape, placed)
    manifest['hair'][name] = dict(at=save(placed, 'f4'), normal=save(normal, 'f4'), extra=save(shape.extra, 'f4'), index=save(shape.tris, 'i4'), dark=save(shade(placed, normal, tree([(placed, shape.tris), (first['head'], facial['head'].tris)]), 0.3, 12), 'f4'))

open(f'{OUT}.bin', 'wb').write(b''.join(blob))
json.dump(manifest, open(f'{OUT}.json', 'w'))
print({k: len(v.at) for k, v in shape_list.items()}, sum(map(len, blob)) // 1024, 'KB')
