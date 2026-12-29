import bpy, math, random, sys, os
from mathutils import Vector
PH, OUT, JOB, WIDE, SPP = sys.argv[1], sys.argv[2], sys.argv[3], int(sys.argv[4]), int(sys.argv[5])
random.seed(7)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
SUN = Vector((-0.80, 0.50, 0.30)).normalized()

def collection(name):
    c = bpy.data.collections.new(name); scene.collection.children.link(c); return c
LAYERS = {n: collection(n) for n in ('far', 'mid', 'near', 'south', 'ground', 'aside')}

def matter(name, folder, size=2.0, tint=None, amount=1.0, rough=None, bump=0.6, bright=1.0):
    m = bpy.data.materials.new(name); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']
    at = n.new('ShaderNodeTexCoord'); scale = n.new('ShaderNodeMapping'); scale.inputs['Scale'].default_value = (1 / size,) * 3; l.new(at.outputs['Object'], scale.inputs['Vector'])
    def image(file, data):
        t = n.new('ShaderNodeTexImage'); t.image = bpy.data.images.load(f'{PH}/{folder}/{file}.jpg', check_existing=True); t.projection = 'BOX'; t.projection_blend = 0.1
        if data: t.image.colorspace_settings.name = 'Non-Color'
        l.new(scale.outputs['Vector'], t.inputs['Vector']); return t
    colour = image('Diffuse', False).outputs['Color']
    if tint:
        mix = n.new('ShaderNodeMix'); mix.data_type = 'RGBA'; mix.blend_type = 'MULTIPLY'; mix.inputs['Factor'].default_value = amount; l.new(colour, mix.inputs['A']); mix.inputs['B'].default_value = (*tint, 1); colour = mix.outputs['Result']
    grime = n.new('ShaderNodeTexNoise'); grime.inputs['Scale'].default_value = 0.35; grime.inputs['Detail'].default_value = 6; l.new(at.outputs['Object'], grime.inputs['Vector'])
    ramp = n.new('ShaderNodeMapRange'); ramp.inputs['From Min'].default_value = 0.35; ramp.inputs['From Max'].default_value = 0.7; ramp.inputs['To Min'].default_value = 0.62 * bright; ramp.inputs['To Max'].default_value = 1.08 * bright; l.new(grime.outputs['Fac'], ramp.inputs['Value'])
    dirt = n.new('ShaderNodeMix'); dirt.data_type = 'RGBA'; dirt.blend_type = 'MULTIPLY'; dirt.inputs['Factor'].default_value = 1; l.new(colour, dirt.inputs['A']); l.new(ramp.outputs['Result'], dirt.inputs['B']); l.new(dirt.outputs['Result'], b.inputs['Base Color'])
    grain = image('Rough', True); l.new(grain.outputs['Color'], b.inputs['Roughness'])
    lump = n.new('ShaderNodeBump'); lump.inputs['Strength'].default_value = bump; lump.inputs['Distance'].default_value = 0.03; l.new(grain.outputs['Color'], lump.inputs['Height']); l.new(lump.outputs['Normal'], b.inputs['Normal'])
    return m
def plain(name, colour, rough=0.6, metal=0.0, glow=0):
    m = bpy.data.materials.new(name); m.use_nodes = True; b = m.node_tree.nodes['Principled BSDF']; b.inputs['Base Color'].default_value = (*colour, 1); b.inputs['Roughness'].default_value = rough; b.inputs['Metallic'].default_value = metal
    if glow: b.inputs['Emission Color'].default_value = (*colour, 1); b.inputs['Emission Strength'].default_value = glow
    return m
WALLS = [matter('crema', 'plastered_wall_04', 3, (1.0, 0.82, 0.58), 1, bright=1.25), matter('rosa', 'plastered_wall_04', 3, (0.95, 0.58, 0.46), 1, bright=1.2), matter('gastado', 'damaged_plaster', 3.2), matter('cemento', 'grey_plaster_02', 3.4), matter('ladrillo', 'worn_brick_wall', 2.2, (1.0, 0.52, 0.36), 1, bright=1.1), matter('celeste', 'blue_plaster_weathered', 3.2), matter('ocre', 'yellow_plaster', 3), matter('blanco', 'plastered_wall_04', 3.4, (1, 0.95, 0.86), 1, bright=1.5)]
MURO = matter('muro', 'damaged_plaster', 2.6, bright=1.1); SHEET = matter('chapa', 'corrugated_iron_02', 1.6, (1.1, 1.0, 0.9), 1, bright=1.5); BLIND = matter('persiana', 'rusty_metal_shutter', 1.0, bright=1.0)
GLASS = plain('vidrio', (0.03, 0.04, 0.05), 0.08, 0.0); LIT = plain('luz', (1.0, 0.62, 0.28), 0.5, 0, 2.2); FRAME = plain('marco', (0.62, 0.58, 0.5), 0.6); IRON = plain('hierro', (0.06, 0.055, 0.05), 0.6, 0.4); TANK = plain('tanque', (0.42, 0.42, 0.4), 0.8); BLACK = plain('negro', (0.02, 0.02, 0.022), 0.7); CLOTHS = [plain(f'ropa{i}', c, 0.9) for i, c in enumerate([(0.75, 0.12, 0.1), (0.9, 0.88, 0.8), (0.12, 0.25, 0.5), (0.85, 0.6, 0.15), (0.3, 0.45, 0.3)])]

def box(layer, x, y, z, w, d, h, material, turn=0.0, about=None):
    me = bpy.data.meshes.new('b'); a, b, c = w / 2, d / 2, h
    v = [(-a, -b, 0), (a, -b, 0), (a, b, 0), (-a, b, 0), (-a, -b, c), (a, -b, c), (a, b, c), (-a, b, c)]
    me.from_pydata(v, [], [(0, 3, 2, 1), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)]); me.materials.append(material)
    o = bpy.data.objects.new('b', me); LAYERS[layer].objects.link(o); at = Vector((x, y, z))
    if about is not None:
        c0, s0 = math.cos(turn), math.sin(turn); p = at - about; at = about + Vector((p.x * c0 - p.y * s0, p.x * s0 + p.y * c0, p.z))
    o.location = at; o.rotation_euler.z = turn
    return o
def tube(layer, a, b, r, material, sides=10):
    a, b = Vector(a), Vector(b); turn = (b - a).to_track_quat('Z', 'Y'); long = (b - a).length; me = bpy.data.meshes.new('t'); v = []
    for end in (0, long): v += [turn @ Vector((math.cos(k * math.tau / sides) * r, math.sin(k * math.tau / sides) * r, end)) + a for k in range(sides)]
    me.from_pydata(v, [], [(k, (k + 1) % sides, sides + (k + 1) % sides, sides + k) for k in range(sides)] + [tuple(range(sides, 2 * sides))]); me.materials.append(material)
    if sides > 6: me.polygons.foreach_set('use_smooth', [True] * sides + [False])
    o = bpy.data.objects.new('t', me); LAYERS[layer].objects.link(o); return o

def house(layer, x, y, w, d, floors, wall, turn=0.0, tower=False):
    about = Vector((x, y, 0)); high = 2.9; top = floors * high + 0.5
    def put(px, py, pz, pw, pd, ph, m): return box(layer, x + px, y + py, pz, pw, pd, ph, m, turn, about)
    put(0, 0, 0, w, d, top, wall); put(0, -d / 2 - 0.04, top, w + 0.12, 0.28, 0.16, FRAME); put(0, 0, top, w, d, 0.05, WALLS[3])
    n = max(1, int(w / (2.7 if not tower else 2.5))); gap = w / n; face = -d / 2
    for f in range(floors):
        base = f * high + 0.2
        for i in range(n):
            px = -w / 2 + gap * (i + 0.5); balcony = f > 0 and ((i + f // 1) % 2 == 0 if not tower else i % 3 != 1); ww, wh, wz = (1.7, 2.05, base + 0.05) if balcony else (1.25, 1.25, base + 0.95)
            if f == 0 and i == 0 and not tower: ww, wh, wz = 0.95, 2.15, 0.02
            lit = random.random() < 0.13
            put(px, face - 0.005, wz - 0.06, ww + 0.2, 0.09, wh + 0.12, FRAME); put(px, face - 0.045, wz, ww, 0.06, wh, LIT if lit else GLASS)
            if random.random() < 0.6: drop = wh * random.choice([0.3, 0.45, 0.7, 1.0]); put(px, face - 0.075, wz + wh - drop, ww, 0.05, drop, BLIND)
            else: put(px, face - 0.08, wz, 0.05, 0.04, wh, FRAME)
            if balcony:
                put(px, face - 0.55, base - 0.12, ww + 0.7, 1.1, 0.13, WALLS[3])
                if random.random() < 0.5: put(px, face - 1.07, base, ww + 0.7, 0.07, 0.95, wall)
                else:
                    put(px, face - 1.07, base + 0.92, ww + 0.7, 0.05, 0.05, IRON)
                    for k in range(int((ww + 0.7) / 0.14)): put(px - (ww + 0.7) / 2 + 0.07 + k * 0.14, face - 1.07, base, 0.025, 0.025, 0.93, IRON)
                if random.random() < 0.5:
                    for k in range(random.randint(2, 4)): put(px - 0.7 + k * 0.42, face - 1.12, base + 0.35, 0.34, 0.03, 0.58, random.choice(CLOTHS))
            elif f > 0 and random.random() < 0.35: put(px + ww / 2 + 0.55, face - 0.2, wz + 0.1, 0.8, 0.36, 0.55, FRAME)
    if not tower:
        put(0, face + 0.1, top, w, 0.16, 0.85, wall); put(-w / 2 + 0.08, 0, top, 0.16, d, 0.85, wall); put(w / 2 - 0.08, 0, top, 0.16, d, 0.85, wall)
        if random.random() < 0.8:
            tx = random.uniform(-w / 3, w / 3); c0, s0 = math.cos(turn), math.sin(turn); put(tx, 0.4, top, 1.3, 1.3, 1.7, wall); tube(layer, (x + tx * c0 - 0.4 * s0, y + tx * s0 + 0.4 * c0, top + 1.7), (x + tx * c0 - 0.4 * s0, y + tx * s0 + 0.4 * c0, top + 3.0), 0.58, TANK, 20)
        ax = random.uniform(-w / 3, w / 3); tube(layer, (x + ax, y, top), (x + ax, y, top + 3.2), 0.025, IRON); [tube(layer, (x + ax - 0.5, y, top + 2.5 + k * 0.2), (x + ax + 0.5, y, top + 2.5 + k * 0.2), 0.012, IRON, 5) for k in range(4)]
    else:
        put(0, 0, top, 3.2, 3.2, 2.6, WALLS[3]); put(-w / 4, 0, top, 2.2, 2.2, 1.8, TANK)

STOCK = {}
def model(name):
    if name in STOCK: return STOCK[name]
    before = set(bpy.data.objects); bpy.ops.import_scene.gltf(filepath=f'{PH}/{name}/{name}.gltf'); fresh = [o for o in bpy.data.objects if o not in before]; STOCK[name] = []
    for o in fresh:
        for c in list(o.users_collection): c.objects.unlink(o)
        if o.type == 'MESH': STOCK[name].append((o.name, o.data, o.matrix_world.copy()))
    print(name, [(n, len(d.polygons), [round(v, 1) for v in bpy.data.objects[n].dimensions]) for n, d, _ in STOCK[name]], flush=True)
    return STOCK[name]
def plant(layer, name, x, y, z=0, size=1.0, turn=0.0, only=None):
    from mathutils import Matrix
    for n, data, m in model(name):
        if only and only not in n: continue
        o = bpy.data.objects.new(n, data); LAYERS[layer].objects.link(o); m = m.copy()
        if only: m.translation = (0, 0, 0)
        o.matrix_world = Matrix.Translation((x, y, z)) @ Matrix.Rotation(turn, 4, 'Z') @ Matrix.Scale(size, 4) @ m

def letters(layer, text, x, y, z, size, colour, font=None):
    cu = bpy.data.curves.new('t', 'FONT'); cu.body = text; cu.size = size; cu.align_x = 'CENTER'; cu.space_character = 1.08; cu.extrude = 0.001
    if font: cu.font = bpy.data.fonts.load(font, check_existing=True)
    o = bpy.data.objects.new('t', cu); LAYERS[layer].objects.link(o); o.location = (x, y, z); o.rotation_euler = (math.pi / 2, 0, 0)
    m = bpy.data.materials.new('pintura'); m.use_nodes = True; n = m.node_tree.nodes; l = m.node_tree.links; b = n['Principled BSDF']; b.inputs['Base Color'].default_value = (*colour, 1); b.inputs['Roughness'].default_value = 0.9
    at = n.new('ShaderNodeTexCoord'); noise = n.new('ShaderNodeTexNoise'); noise.inputs['Scale'].default_value = 5; noise.inputs['Detail'].default_value = 9; noise.inputs['Roughness'].default_value = 0.72; l.new(at.outputs['Object'], noise.inputs['Vector']); r = n.new('ShaderNodeMapRange'); r.inputs['From Min'].default_value = 0.3; r.inputs['From Max'].default_value = 0.42; r.inputs['To Max'].default_value = 0.88; l.new(noise.outputs['Fac'], r.inputs['Value']); l.new(r.outputs['Result'], b.inputs['Alpha']); cu.materials.append(m)

def barrio():
    font = os.environ.get('LETRA')
    box('near', 0, 9.0, 0, 46, 0.3, 2.7, MURO); box('near', 0, 9.0, 2.7, 46, 0.42, 0.09, WALLS[3])
    for x in (-21, -14, 14, 21): box('near', x, 8.9, 0, 0.42, 0.42, 2.9, MURO)
    letters('near', 'PROHIBIDO JUGAR', 0, 8.84, 1.52, 0.86, (0.05, 0.06, 0.16), font); letters('near', 'A LA PELOTA', 0, 8.84, 0.62, 0.86, (0.05, 0.06, 0.16), font)
    letters('near', 'AGUANTE EL BARRIO', -10.6, 8.84, 1.0, 0.62, (0.55, 0.08, 0.07), font); letters('near', 'VISITANTE LLORÓN', 11.4, 8.84, 1.1, 0.6, (0.08, 0.2, 0.42), font)
    row = [(-25, 8, 2, 2), (-17.4, 7, 3, 0), (-10.6, 6.4, 2, 5), (-4.4, 5.8, 3, 4), (1.6, 6, 2, 7), (8, 6.6, 3, 1), (15, 7.2, 2, 6), (22.6, 7.6, 3, 2)]
    for i, (x, w, floors, wall) in enumerate(row): house('mid', x, 15.6 + (i % 3) * 0.7, w, 8, floors, WALLS[wall])
    for x, y, w, floors, wall in [(-34, 52, 17, 9, 0), (-9, 60, 15, 11, 7), (15, 50, 16, 8, 3), (38, 58, 18, 12, 0), (-58, 64, 18, 10, 7), (62, 66, 18, 9, 1)]: house('far', x, y, w, 12, floors, WALLS[wall], random.uniform(-0.12, 0.12), True)
    plant('near', 'jacaranda_tree', -7.7, 7.0, 0, 0.62, 0.6); plant('near', 'island_tree_02', 9.0, 7.2, 0, 1.75, 1.2)
    plant('mid', 'island_tree_01', 5.6, 11.2, 0, 1.6, 2.0); plant('mid', 'tree_small_02', -13.5, 11.2, 0, 1.6, 0.3); plant('mid', 'island_tree_03', 19, 11.4, 0, 2.2, 0.9); plant('mid', 'island_tree_02', -21, 11.4, 0, 1.9, 3)
    for i in range(34):
        x = random.uniform(-22, 22); plant('near', random.choice(['shrub_02', 'shrub_03', 'shrub_04', 'weed_plant_02']), x, random.uniform(8.2, 8.75), 0, random.uniform(0.5, 1.1), random.uniform(0, 6))
    for x in (-15.5, 2.9, 17.5):
        tube('mid', (x, 10.4, 0), (x, 10.4, 8.4), 0.13, TANK, 14); box('mid', x, 10.4, 7.6, 2.0, 0.12, 0.12, IRON); box('mid', x, 10.4, 7.0, 1.4, 0.1, 0.1, IRON)
    for k, (z, dx) in enumerate([(7.76, -0.9), (7.76, 0), (7.76, 0.9), (7.14, -0.5), (7.14, 0.5)]):
        for a, b in ((-40, -15.5), (-15.5, 2.9), (2.9, 17.5), (17.5, 42)):
            last = None
            for i in range(17):
                t = i / 16; p = (a + (b - a) * t + dx * 0.3, 10.4 + dx * 0.25, z - (0.9 + k * 0.1) * 4 * t * (1 - t))
                if last: tube('mid', last, p, 0.016, BLACK, 5)
                last = p
def south():
    for i, (x, w, floors, wall) in enumerate([(-27, 8, 2, 0), (-19, 7, 3, 5), (-12, 6.5, 2, 4), (-5.4, 6, 2, 7), (1, 6.4, 3, 1), (8, 7, 2, 6), (15.5, 7.4, 3, 2), (23.5, 8, 2, 0)]): house('south', x, -47 - (i % 3) * 0.6, w, 8, floors, WALLS[wall], math.pi)
    box('south', 0, -41, 0, 60, 0.3, 1.9, MURO)
    for x, y, w, floors, wall in [(-24, -84, 17, 9, 7), (6, -92, 16, 11, 0), (34, -82, 16, 8, 3)]: house('south', x, y, w, 12, floors, WALLS[wall], math.pi, True)
    plant('south', 'island_tree_02', -9, -39.4, 0, 2.0, 0.4); plant('south', 'jacaranda_tree', 7.5, -39, 0, 0.62, 2); plant('south', 'island_tree_01', 18, -39.5, 0, 1.7, 1); plant('south', 'tree_small_02', -19, -39.4, 0, 1.7, 1)
def aside():
    for x, y, w, floors in [(-24, -29, 9, 2), (-24, -15.5, 8, 2), (-24, -1.5, 7, 1)]: house('aside', x, y, 8, w, floors, WALLS[0])
    plant('aside', 'island_tree_02', -15.5, -8.6, 0, 1.8, 0.4); plant('aside', 'island_tree_01', -16, -21.5, 0, 1.6, 1.4); plant('aside', 'jacaranda_tree', -15.8, 1.2, 0, 0.55, 2)

def sky():
    w = bpy.data.worlds.new('w'); scene.world = w; w.use_nodes = True; n, l = w.node_tree.nodes, w.node_tree.links; e = n.new('ShaderNodeTexEnvironment'); e.image = bpy.data.images.load(f'{PH}/qwantani_sunset_puresky/qwantani_sunset_puresky.hdr'); l.new(e.outputs['Color'], n['Background'].inputs['Color']); n['Background'].inputs['Strength'].default_value = 0.95
    s = bpy.data.lights.new('sol', 'SUN'); s.energy = 7.5; s.angle = math.radians(1.1); s.color = (1.0, 0.63, 0.34); o = bpy.data.objects.new('sol', s); scene.collection.objects.link(o); o.rotation_euler = SUN.to_track_quat('Z', 'Y').to_euler()

def camera(at, look, fov, w, h):
    c = bpy.data.cameras.new('c'); o = bpy.data.objects.new('c', c); scene.collection.objects.link(o); o.location = at; o.rotation_euler = (Vector(look) - Vector(at)).to_track_quat('-Z', 'Y').to_euler(); c.sensor_fit = 'HORIZONTAL'; c.angle = math.radians(fov); c.clip_end = 400; scene.camera = o; scene.render.resolution_x = w; scene.render.resolution_y = h
    return c

scene.render.engine = 'CYCLES'; cy = scene.cycles; cy.samples = SPP; cy.use_adaptive_sampling = True; cy.adaptive_threshold = 0.04; cy.use_denoising = True; cy.max_bounces = 5; cy.transparent_max_bounces = 12; cy.caustics_reflective = cy.caustics_refractive = False
scene.render.film_transparent = True; scene.view_settings.view_transform = 'Standard'; scene.render.image_settings.file_format = 'PNG'; scene.render.image_settings.color_mode = 'RGBA'; scene.render.image_settings.color_depth = '16'; scene.view_settings.exposure = -0.35
scene.render.use_persistent_data = True; sky()
floor = box('ground', 0, 0, -0.1, 260, 260, 0.1, matter('piso', 'withered_grass', 4, (0.7, 0.75, 0.5), 1))
def only(*names):
    for n, c in LAYERS.items():
        for o in c.objects: o.visible_camera = n in names
def shoot(name): scene.render.filepath = f'{OUT}/{name}.png'; bpy.ops.render.render(write_still=True); print('LISTO', name, flush=True)
if JOB in ('todo', 'far', 'mid', 'near'):
    barrio(); camera((0, -12, 2.8), (0, 20, 2.8), 84, WIDE, int(WIDE * 0.42)).shift_y = 0.12
    for n in (['far', 'mid', 'near'] if JOB != 'todo' else [None]): only(*([n] if n else ['far', 'mid', 'near', 'ground'])); shoot(n or 'todo')
if JOB == 'south':
    south(); camera((0, -6, 1.7), (0, -40, 1.7), 84, WIDE, int(WIDE * 0.42)).shift_y = 0.12; only('south'); shoot('south')
if JOB == 'mask':
    barrio(); aside(); c = camera((0, -12, 60), (0, -12, 0), 40, WIDE, WIDE); c.type = 'ORTHO'; c.ortho_scale = 60; scene.camera.rotation_euler = (0, 0, 0); only('ground')
    white = plain('blanco puro', (0.8, 0.8, 0.8), 1); floor.data.materials[0] = white; scene.world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0; scene.render.film_transparent = False; cy.max_bounces = 0; shoot('mask')
