import os, sys
import bpy
import numpy as np
from PIL import Image, ImageFilter
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import sheet

HUMAN, DRESS, OUT = sys.argv[1:4]
SIDE = 1024
raw, worn = np.load(HUMAN), np.load(DRESS)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene, view = bpy.context.scene, bpy.context.view_layer
scene.render.engine = 'CYCLES'
scene.cycles.samples = 24
images = {name: bpy.data.images.new(name, SIDE, SIDE, float_buffer=True, alpha=True) for name in ('normal', 'hollow', 'place', 'facing')}
for image in images.values():
    image.colorspace_settings.name = 'Non-Color'
    image.pixels.foreach_set(np.zeros(SIDE * SIDE * 4, 'f4'))


def build(name, places, faces, uv=None):
    mesh = bpy.data.meshes.new(name)
    mesh.from_pydata(np.asarray(places).tolist(), [], [list(map(int, f)) for f in faces])
    mesh.polygons.foreach_set('use_smooth', [True] * len(mesh.polygons))
    if uv is not None:
        mesh.uv_layers.new(name='uv').data.foreach_set('uv', np.asarray(uv, 'f4').ravel())
    item = bpy.data.objects.new(name, mesh)
    scene.collection.objects.link(item)
    return item


def paint(item, kind, image):
    stuff = bpy.data.materials.new(kind)
    stuff.use_nodes = True
    nodes, link = stuff.node_tree.nodes, stuff.node_tree.links
    nodes.clear()
    end, glow = nodes.new('ShaderNodeOutputMaterial'), nodes.new('ShaderNodeEmission')
    link.new(glow.outputs[0], end.inputs[0])
    if kind == 'hollow':
        dark = nodes.new('ShaderNodeAmbientOcclusion')
        dark.inputs['Distance'].default_value, dark.samples = 0.03, 12
        link.new(dark.outputs['AO'], glow.inputs[0])
    if kind in ('place', 'facing'):
        spot = nodes.new('ShaderNodeNewGeometry')
        half = nodes.new('ShaderNodeVectorMath')
        half.operation, half.inputs[1].default_value, half.inputs[2].default_value = 'MULTIPLY_ADD', (0.25,) * 3, (0.5,) * 3
        link.new(spot.outputs['Position' if kind == 'place' else 'Normal'], half.inputs[0])
        link.new(half.outputs[0], glow.inputs[0])
    if image:
        sheet_node = nodes.new('ShaderNodeTexImage')
        sheet_node.image = image
        nodes.active = sheet_node
    item.data.materials.clear()
    item.data.materials.append(stuff)


def bake(low, high, kinds, cage, reach):
    for kind in kinds:
        paint(high, kind, None)
        paint(low, 'blank', images[kind])
        bpy.ops.object.select_all(action='DESELECT')
        high.select_set(True)
        low.select_set(True)
        view.objects.active = low
        bpy.ops.object.bake(type='NORMAL' if kind == 'normal' else 'EMIT', use_selected_to_active=True, cage_extrusion=cage, max_ray_distance=reach, margin=6, use_clear=False, normal_space='TANGENT')
        print('baked', low.name, kind)


base, corners = raw['body0.at'], raw['body0.corners']
ends = np.cumsum(raw['body0.sizes'])
uv = sheet.skin(raw['body0.uv'])
faces, coords = [], []
for size, end in zip(raw['body0.sizes'], ends):
    ring = corners[end - size:end]
    if base[ring, 0].mean() > 0 and uv[end - size, 0] < 0.99:
        faces.append(ring)
        coords.append(uv[end - size:end])
low = build('skin', base, faces, np.concatenate(coords))
high = build('sculpt', raw['body3.at'], raw['body3.corners'].reshape(-1, 4))
bake(low, high, ('normal', 'hollow', 'place', 'facing'), 0.004, 0.01)
low.hide_render = high.hide_render = True
for name in ('shirt', 'shorts'):
    at, rings = worn[f'{name}.at'], worn[f'{name}.faces']
    coords = sheet.cloth(name, at, rings, worn['shirt.sleeve'] if name == 'shirt' else None)
    low = build(name, at, rings, coords.reshape(-1, 2))
    high = build(f'{name}Fine', worn[f'{name}.fine'], worn[f'{name}.fineFaces'])
    bake(low, high, ('normal', 'hollow'), 0.012, 0.03)
    low.hide_render = high.hide_render = True
pixels = {}
for name, image in images.items():
    flat = np.empty(SIDE * SIDE * 4, 'f4')
    image.pixels.foreach_get(flat)
    pixels[name] = flat.reshape(SIDE, SIDE, 4)
np.savez(OUT, **pixels)
