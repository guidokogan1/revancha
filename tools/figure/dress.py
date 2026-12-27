import math, sys
import bpy
import numpy as np

HUMAN, OUT = sys.argv[1:3]
raw = np.load(HUMAN)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene, view = bpy.context.scene, bpy.context.view_layer
JOINTS = dict(hips=(0, 0.0, 0.87), spine=(0, 0.02, 0.94), neck=(0, 0.02, 1.43), skull=(0, 0.005, 1.5), crown=(0, 0, 1.68), arm=(0.185, 0.022, 1.345), fore=(0.295, 0.035, 1.085), hand=(0.385, -0.06, 0.87), tip=(0.42, -0.1, 0.73), leg=(0.09, 0.0, 0.87), shin=(0.138, 0.0, 0.47), foot=(0.172, 0.05, 0.085), toe=(0.21, -0.12, 0.02))
at = {k: np.array(v, 'f8') for k, v in JOINTS.items()}


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def quads(level):
    return raw[f'body{level}.corners'].reshape(-1, 4) if (raw[f'body{level}.sizes'] == 4).all() else None


def build(name, places, faces):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(np.asarray(places).tolist(), [], [list(map(int, f)) for f in faces])
    mesh.update()
    item = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(item)
    return item


def rings(level):
    corners, ends = raw[f'body{level}.corners'], np.cumsum(raw[f'body{level}.sizes'])
    return [corners[e - s:e] for s, e in zip(raw[f'body{level}.sizes'], ends)]


def rig():
    frame = bpy.data.armatures.new('rig')
    item = bpy.data.objects.new('rig', frame)
    scene.collection.objects.link(item)
    view.objects.active = item
    bpy.ops.object.mode_set(mode='EDIT')
    flip = np.array([-1, 1, 1])
    spans = [('hips', at['hips'] - [0, 0, 0.02], at['spine']), ('spine', at['spine'], at['neck']), ('neck', at['neck'], at['skull']), ('head', at['skull'], at['crown'])]
    for side, turn in (('L', 1), ('R', flip)):
        spans += [(f'collar{side}', at['neck'] * [0, 1, 1] + np.array([0.03, 0, -0.06]) * turn, at['arm'] * turn), (f'arm{side}', at['arm'] * turn, at['fore'] * turn), (f'fore{side}', at['fore'] * turn, at['hand'] * turn), (f'hand{side}', at['hand'] * turn, at['tip'] * turn)]
        spans += [(f'leg{side}', at['leg'] * turn, at['shin'] * turn), (f'shin{side}', at['shin'] * turn, at['foot'] * turn), (f'foot{side}', at['foot'] * turn, at['toe'] * turn)]
    for name, head, tail in spans:
        bone = frame.edit_bones.new(name)
        bone.head, bone.tail = head, tail
    bpy.ops.object.mode_set(mode='OBJECT')
    return item


out = {}
base = raw['body0.at'].astype('f8')
skin = build('skin', base, rings(0))
frame = rig()
bpy.ops.object.select_all(action='DESELECT')
skin.select_set(True)
frame.select_set(True)
view.objects.active = frame
bpy.ops.object.parent_set(type='ARMATURE_AUTO')
names = [g.name for g in skin.vertex_groups]
table = np.zeros((len(base), len(names)))
for v in skin.data.vertices:
    for g in v.groups:
        table[v.index, g.group] = g.weight
total = table.sum(1)
print('unweighted', (total < 0.01).sum(), names)
out['names'], out['weights'] = np.array(names), table / np.maximum(total, 1e-9)[:, None]
skin.parent = None
skin.modifiers.clear()

one = raw['body1.at'].astype('f8')
wall = build('wall', one, rings(1))
wall.modifiers.new('hit', 'COLLISION')
wall.collision.thickness_outer, wall.collision.thickness_inner, wall.collision.cloth_friction = 0.003, 0.01, 6
faces1 = np.array([r for r in rings(1)])


def around(p, bone, tail):
    a, b = at[bone] * [np.sign(p[:, 0].mean()), 1, 1], at[tail] * [np.sign(p[:, 0].mean()), 1, 1]
    way = (b - a) / np.linalg.norm(b - a)
    along = (p - a) @ way
    return along, p - a - along[:, None] * way, way


def links(faces, count):
    pairs = np.unique(np.sort(np.concatenate([np.stack([faces[:, i], faces[:, (i + 1) % 4]], 1) for i in range(4)]), 1), axis=0)
    return pairs


def even(p, pairs, times, weight, hold=None):
    degree = np.zeros(len(p))
    np.add.at(degree, pairs.ravel(), 1)
    for _ in range(times):
        total = np.zeros_like(p)
        np.add.at(total, pairs[:, 0], p[pairs[:, 1]])
        np.add.at(total, pairs[:, 1], p[pairs[:, 0]])
        step = (total / degree[:, None] - p) * weight
        p = p + (step if hold is None else step * hold[:, None])
    return p


def facing(p, faces):
    n = np.zeros_like(p)
    flat = np.cross(p[faces[:, 2]] - p[faces[:, 0]], p[faces[:, 3]] - p[faces[:, 1]])
    for k in range(4):
        np.add.at(n, faces[:, k], flat)
    return n / np.maximum(np.linalg.norm(n, axis=1, keepdims=True), 1e-12)


def border(faces):
    edges = np.sort(np.concatenate([np.stack([faces[:, i], faces[:, (i + 1) % 4]], 1) for i in range(4)]), 1)
    pairs, count = np.unique(edges, axis=0, return_counts=True)
    return pairs[count == 1]


def tidy(p, edges, times):
    ids = np.unique(edges)
    slot = {int(v): i for i, v in enumerate(ids)}
    local = np.array([[slot[int(a)], slot[int(b)]] for a, b in edges])
    p[ids] = even(p[ids], local, times, 0.5)
    return p


def cut(keep):
    some = faces1[keep[faces1].all(1)]
    while True:
        edges = border(some)
        ids, many = np.unique(edges, return_counts=True)
        sharp = np.isin(some, ids).sum(1) >= 4
        if not sharp.any():
            break
        some = some[~sharp]
    ids, back = np.unique(some, return_inverse=True)
    return ids, back.reshape(some.shape)


def drape(name, p, faces, frames, pins=None, more=0.0, bend=0.6, tension=12, mass=0.18, keyframes=None):
    item = build(name, p, faces)
    item.data.polygons.foreach_set('use_smooth', [True] * len(item.data.polygons))
    fine = item.modifiers.new('fine', 'SUBSURF')
    fine.levels = fine.render_levels = 2
    cloth = item.modifiers.new('cloth', 'CLOTH')
    s, c = cloth.settings, cloth.collision_settings
    s.quality, s.mass, s.air_damping = 10, mass, 2
    s.tension_stiffness = s.compression_stiffness = tension
    s.shear_stiffness, s.bending_stiffness = tension * 0.35, bend
    s.tension_damping = s.compression_damping = s.shear_damping = 8
    s.shrink_min = -more
    c.collision_quality, c.distance_min, c.use_self_collision = 3, 0.004, False
    c.self_distance_min = 0.003
    if pins is not None:
        group = item.vertex_groups.new(name='pin')
        for i in np.where(pins > 0)[0]:
            group.add([int(i)], float(pins[i]), 'REPLACE')
        s.vertex_group_mass = 'pin'
    cloth.point_cache.frame_start, cloth.point_cache.frame_end = 1, frames
    for f in range(1, frames + 1):
        scene.frame_set(f)
    mesh = item.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    done = np.array([v.co[:] for v in mesh.vertices])
    ringed = np.array([list(q.vertices) for q in mesh.polygons])
    print(name, len(p), len(done), 'moved', np.abs(done[:len(p)] - p).max().round(3), done.min(0).round(3), done.max(0).round(3))
    scene.frame_set(1)
    bpy.data.objects.remove(item)
    return done, ringed


near0 = np.concatenate([np.argmin(((one[i:i + 500, None] - base[None]) ** 2).sum(2), 1) for i in range(0, len(one), 500)])
heavy = out['weights'][near0]
col = {n: i for i, n in enumerate(names)}
arm = heavy[:, [col[k] for k in ('armL', 'foreL', 'handL', 'armR', 'foreR', 'handR')]].sum(1)
side = np.where(one[:, 0] > 0, 1, -1)
along = np.zeros(len(one))
for s in (1, -1):
    m = side == s
    along[m] = around(one[m], 'arm', 'fore')[0]
inside = (one[:, 2] > 0.535) & (one[:, 2] < 0.985) & (arm < 0.3) & (np.abs(one[:, 0]) < 0.24)
ids, faces = cut(inside)
p = one[ids].copy()
pairs, edge = links(faces, len(p)), border(faces)
n = even(facing(p, faces), pairs, 10, 0.6)
n /= np.linalg.norm(n, axis=1, keepdims=True)
drop = smooth(0.86, 0.6, p[:, 2])
p = p + n * (0.007 + 0.006 * drop)[:, None]
p = even(p, pairs, 14, 0.5, smooth(0.985, 0.93, p[:, 2]))
for s in (1, -1):
    m = p[:, 0] * s > 0
    a, b = at['leg'] * [s, 1, 1], at['shin'] * [s, 1, 1]
    way = (b - a) / np.linalg.norm(b - a)
    run = (p[m] - a) @ way
    off = p[m] - a - run[:, None] * way
    p[m] += off * (0.32 * drop[m])[:, None] * np.where(off[:, 0] * s < 0, 0.55, 1)[:, None]
    p[m, 0] = np.where(p[m, 0] * s < 0.006, s * 0.006 * drop[m], p[m, 0])
p = tidy(p, edge, 20)
belt = smooth(0.955, 0.97, p[:, 2])
done, dense = drape('shorts', p, faces, 40, belt, more=0.02, bend=1.2, mass=0.2)
out['shorts.at'], out['shorts.faces'], out['shorts.fine'], out['shorts.fineFaces'], out['shorts.root'] = done[:len(p)], faces, done, dense, near0[ids]
cover = build('cover', done, dense)
cover.modifiers.new('hit', 'COLLISION')
cover.collision.thickness_outer, cover.collision.cloth_friction = 0.003, 4
collar = one[:, 2] - (1.418 + 0.4 * one[:, 1])
inside = (one[:, 2] > 0.785) & ~((collar > 0) & (np.abs(one[:, 0]) < 0.1)) & ((arm < 0.5) | (along < 0.215)) & ~((np.abs(one[:, 0]) > 0.24) & (one[:, 2] < 1.05)) & (one[:, 2] < 1.47)
ids, faces = cut(inside)
p = one[ids].copy()
pairs, edge = links(faces, len(p)), border(faces)
n = facing(p, faces)
sleeve = smooth(0.35, 0.8, arm[ids]) * smooth(0.0, 0.1, along[ids])
low = smooth(1.25, 0.95, p[:, 2]) * (1 - sleeve)
soft = even(n, pairs, 12, 0.6)
soft /= np.linalg.norm(soft, axis=1, keepdims=True)
top = smooth(1.3, 1.4, p[:, 2]) * (1 - sleeve)
p = p + soft * (0.016 + 0.017 * low + 0.013 * sleeve * smooth(0.05, 0.2, along[ids]) - 0.01 * top)[:, None]
p = even(p, pairs, 30, 0.5, (1 - 0.85 * top) * (1 - 0.8 * sleeve))
p = tidy(p, edge, 25)
p[:, 2] -= 0.035 * smooth(1.0, 0.8, p[:, 2]) * (1 - sleeve)
p = p + facing(p, faces) * 0.004
ringed = np.zeros(len(p))
neckline = [i for i in np.unique(edge) if p[i, 2] > 1.3 and abs(p[i, 0]) < 0.14]
ringed[neckline] = 1
done, dense = drape('shirt', p, faces, 45, ringed, more=0.02, bend=1.2)
out['shirt.at'], out['shirt.faces'], out['shirt.fine'], out['shirt.fineFaces'], out['shirt.root'] = done[:len(p)], faces, done, dense, near0[ids]
out['shirt.sleeve'] = sleeve

np.savez(OUT, **out, **{f'joint.{k}': v for k, v in at.items()})
