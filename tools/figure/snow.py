import sys, math, json
import bpy
import numpy as np
from mathutils import Matrix

SOURCE, OUT = sys.argv[1:3]
bpy.ops.wm.open_mainfile(filepath=SOURCE, use_scripts=False)
rig = bpy.data.objects['RIG-Snow']
bones = rig.pose.bones
view = bpy.context.view_layer


def fresh():
    view.update()
    return bpy.context.evaluated_depsgraph_get()


def play(name, where=lambda path: True):
    name, _, frame = name.partition('@')
    frame = float(frame or 1)
    action = bpy.data.actions[name]
    bag = action.layers[0].strips[0].channelbags[0]
    for fc in bag.fcurves:
        if not where(fc.data_path):
            continue
        try:
            owner, attr = fc.data_path.rsplit('.', 1)
            target = rig.path_resolve(owner)
            value = getattr(target, attr)
            if hasattr(value, '__len__'):
                value[fc.array_index] = fc.evaluate(frame)
            else:
                setattr(target, attr, fc.evaluate(frame))
        except Exception:
            pass


def swing(name, degrees, axis):
    bone = bones[name]
    pivot = bone.matrix.translation.copy()
    bone.matrix = Matrix.Translation(pivot) @ Matrix.Rotation(math.radians(degrees), 4, axis) @ Matrix.Translation(-pivot) @ bone.matrix
    view.update()


for side in ('left', 'right'):
    bones['Properties'][f'ik_{side}_arm'] = 0.0
for ob in bpy.data.objects:
    for mod in ob.modifiers:
        if mod.type == 'MASK':
            mod.show_viewport = mod.show_render = False
        if mod.type == 'SUBSURF':
            mod.levels = mod.render_levels = 0
fresh()
DOWN = 52
swing('FK-UpperArm.L', DOWN, 'Y')
swing('FK-UpperArm.R', -DOWN, 'Y')
play('Hand Relaxed')
fresh()

PARTS = {'body': 'GEO-snow-body', 'head': 'GEO-snow-head', 'shirt': 'GEO-snow-shirt', 'pants': 'GEO-snow-pants', 'shoe': 'GEO-snow-shoes_base', 'sole': 'GEO-snow-shoes_bottom', 'trimmings': 'GEO-snow-shoes_parts', 'scalp': 'GEO-snow-hair_base',
         'brow': 'GEO-snow-eyebrows', 'teethUp': 'GEO-snow-teeth_upper', 'teethLow': 'GEO-snow-teeth_lower', 'gumsUp': 'GEO-snow-gums_upper', 'gumsLow': 'GEO-snow-gums_lower', 'tongue': 'GEO-snow-tongue', 'eyes': 'GEO-snow-eyes'}
FACE = ['head', 'brow', 'teethUp', 'teethLow', 'gumsUp', 'gumsLow', 'tongue', 'eyes', 'scalp']
MOODS = {'blink': 'Eyemask Closed', 'angry': 'Eyemask Angry', 'sad': 'Eyemask Sad', 'awe': 'Faceposes@200', 'calm': 'Eyemask Relaxed', 'smile': 'Mouth Teethsmile', 'laugh': 'Mouth Opensmile', 'frown': 'Faceposes@60', 'grit': 'Mouth Teethfrown', 'shout': 'Mouth Oo', 'grin': 'Faceposes@20'}
store = {}


def places(name):
    ob = bpy.data.objects[PARTS[name]].evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = ob.data
    out = np.empty(len(mesh.vertices) * 3, 'f4')
    mesh.vertices.foreach_get('co', out)
    world = np.array(ob.matrix_world)
    return out.reshape(-1, 3) @ world[:3, :3].T + world[:3, 3]


for name, label in PARTS.items():
    ob = bpy.data.objects[label].evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = ob.data
    names = [g.name for g in bpy.data.objects[label].vertex_groups]
    store[f'{name}.at'] = places(name)
    store[f'{name}.sizes'] = np.array([len(p.vertices) for p in mesh.polygons], 'i4')
    store[f'{name}.corners'] = np.array([v for p in mesh.polygons for v in p.vertices], 'i4')
    store[f'{name}.stuff'] = np.array([p.material_index for p in mesh.polygons], 'i4')
    uv = np.empty(len(mesh.loops) * 2, 'f4')
    mesh.uv_layers[0].data.foreach_get('uv', uv)
    store[f'{name}.uv'] = uv.reshape(-1, 2)
    rows = [(v.index, g.group, g.weight) for v in mesh.vertices for g in v.groups if g.weight > 0.0005]
    store[f'{name}.weights'] = np.array(rows, 'f4').reshape(-1, 3)
    store[f'{name}.groups'] = np.array(names) if names else np.array([''])
    print(name, len(mesh.vertices), len(mesh.polygons))

store['bones.names'] = np.array([b.name for b in bones if b.name.startswith('DEF-')])
world = rig.matrix_world
store['bones.head'] = np.array([list(world @ b.head) for b in bones if b.name.startswith('DEF-')], 'f4')
store['bones.tail'] = np.array([list(world @ b.tail) for b in bones if b.name.startswith('DEF-')], 'f4')

rest = {b.name: (b.location.copy(), b.rotation_quaternion.copy(), b.rotation_euler.copy(), b.scale.copy(), {k: b[k] for k in b.keys() if isinstance(b[k], (int, float))}) for b in bones}


def reset():
    for bone in bones:
        place, quat, euler, scale, props = rest[bone.name]
        bone.location, bone.rotation_quaternion, bone.rotation_euler, bone.scale = place, quat, euler, scale
        for key, value in props.items():
            bone[key] = value


for mood, label in MOODS.items():
    reset()
    play(label)
    fresh()
    for name in FACE:
        store[f'{name}.{mood}'] = places(name)
    print(mood, float(np.abs(store[f'head.{mood}'] - store['head.at']).max()))
reset()
play('Hand Spread')
fresh()
store['body.spread'] = places('body')
np.savez_compressed(OUT, **store)
