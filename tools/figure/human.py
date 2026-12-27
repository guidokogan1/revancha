import sys
import bpy
import numpy as np

SOURCE, OUT = sys.argv[1:3]
bpy.ops.wm.open_mainfile(filepath=SOURCE, use_scripts=False)
body = bpy.data.objects['GEO-body_male_realistic']
origin = np.array(body.matrix_world.translation)
store = {}


def spots(mesh):
    out = np.empty(len(mesh.vertices) * 3, 'f4')
    mesh.vertices.foreach_get('co', out)
    return out.reshape(-1, 3)


def keep(name, mesh, count=None):
    uv = np.empty(len(mesh.loops) * 2, 'f4')
    mesh.uv_layers[0].data.foreach_get('uv', uv)
    corners = np.empty(len(mesh.loops), 'i4')
    mesh.loops.foreach_get('vertex_index', corners)
    store[f'{name}.uv'], store[f'{name}.corners'] = uv.reshape(-1, 2), corners
    store[f'{name}.sizes'] = np.array([p.loop_total for p in mesh.polygons], 'i4')


many = body.modifiers[0]
for level in (0, 1, 3):
    many.levels = level
    bpy.context.view_layer.update()
    mesh = body.evaluated_get(bpy.context.evaluated_depsgraph_get()).to_mesh()
    store[f'body{level}.at'] = spots(mesh)
    keep(f'body{level}', mesh)
    print(level, len(mesh.vertices), len(mesh.polygons))
store['body0.at'] = store['body3.at'][:len(store['body0.at'])]
eyes = []
for side in 'LR':
    ball = bpy.data.objects[f'GEO-body_male_realistic.eye.{side}']
    world = np.array(ball.matrix_world)
    eyes.append(spots(ball.data) @ world[:3, :3].T + world[:3, 3] - origin)
store['eyes'] = np.stack(eyes)
np.savez(OUT, **store)
