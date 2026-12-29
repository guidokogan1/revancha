import base64
import json
import os
import sys

import bpy
import numpy as np

SOURCE = sys.argv[1]
CLIPS = {
    'strike': ('Strike_Foward_Jog', 0, 39), 'placed': ('Soccer_Penalty_Kick', 0, 45), 'pass': ('Soccer_Pass', 2, 40), 'punt': ('Goalkeeper_Drop_Kick', 36, 90),
    'dive': ('Goalkeeper_Diving_Save', 4, 97), 'block': ('Goalkeeper_Body_Block', 2, 74), 'above': ('Goalkeeper_Catch', 4, 60),
    'chest': ('Goalkeeper_Catch_4', 0, 38), 'scoop': ('Goalkeeper_Catch_3', 4, 56), 'tip': ('Goalkeeper_Miss', 4, 84), 'ready': ('Goalkeeper_Idle', 0, 139),
    'nod': ('Soccer_Header', 8, 64),
}
TURNED = ['Hips', 'Spine2', 'Head', 'LeftFoot', 'RightFoot', 'LeftUpLeg', 'RightUpLeg', 'LeftArm', 'RightArm']
PLACED = ['Hips', 'LeftUpLeg', 'LeftLeg', 'LeftFoot', 'RightUpLeg', 'RightLeg', 'RightFoot', 'LeftArm', 'LeftForeArm', 'LeftHand', 'RightArm', 'RightForeArm', 'RightHand']
JOINTS = ['hips', 'spine', 'head', 'armL', 'foreL', 'armR', 'foreR', 'legL', 'shinL', 'footL', 'legR', 'shinR', 'footR']
AXES = np.array([[1, 0, 0], [0, 0, 1], [0, -1, 0]], float)
LEG_LENGTH = 2.07


def unit(v):
    return v / max(np.linalg.norm(v), 1e-9)


def ortho(m):
    u, _, vt = np.linalg.svd(m)
    return u @ vt


def limb(upper, lower, guess, fold):
    along = unit(upper)
    angle = np.arccos(np.clip(along @ unit(lower), -1, 1))
    bend = fold * (unit(lower) - along * (along @ unit(lower)))
    trust = np.clip((angle - 0.12) / 0.3, 0, 1)
    hint = guess - along * (along @ guess)
    front = unit(unit(hint) * (1 - trust) + (unit(bend) if np.linalg.norm(bend) > 1e-6 else unit(hint)) * trust)
    front = unit(front - along * (along @ front))
    up = -along
    return np.stack([np.cross(up, front), up, front], 1), angle


def about_x(a):
    c, s = np.cos(a), np.sin(a)
    return np.array([[1, 0, 0], [0, c, -s], [0, s, c]])


def quaternion(m):
    w = np.sqrt(max(0, 1 + m[0, 0] + m[1, 1] + m[2, 2])) / 2
    x = np.copysign(np.sqrt(max(0, 1 + m[0, 0] - m[1, 1] - m[2, 2])) / 2, m[2, 1] - m[1, 2])
    y = np.copysign(np.sqrt(max(0, 1 - m[0, 0] + m[1, 1] - m[2, 2])) / 2, m[0, 2] - m[2, 0])
    z = np.copysign(np.sqrt(max(0, 1 - m[0, 0] - m[1, 1] + m[2, 2])) / 2, m[1, 0] - m[0, 1])
    q = np.array([x, y, z, w])
    return q / np.linalg.norm(q)


def read(name, first, last):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.fbx(filepath=os.path.join(SOURCE, f'{name}.fbx'))
    rig = next(o for o in bpy.data.objects if o.type == 'ARMATURE')
    bones = {b.name.split(':')[-1]: b for b in rig.pose.bones}
    world = lambda m: AXES @ np.array(m)
    rest = {k: ortho(world((rig.matrix_world @ bones[k].bone.matrix_local).to_3x3())) for k in TURNED}
    at_rest = {k: world((rig.matrix_world @ bones[k].bone.matrix_local).translation) for k in PLACED}
    start = int(rig.animation_data.action.frame_range[0])
    frames = []
    for f in range(start + first, start + last + 1):
        bpy.context.scene.frame_set(f)
        turn = {k: ortho(world((rig.matrix_world @ bones[k].matrix).to_3x3())) @ rest[k].T for k in TURNED}
        spot = {k: world((rig.matrix_world @ bones[k].matrix).translation) for k in PLACED}
        frames.append((turn, spot))
    return at_rest, frames


def convert(name, first, last):
    rest, frames = read(name, first, last)
    leg = sum(np.linalg.norm(rest[a] - rest[b]) for a, b in (('LeftUpLeg', 'LeftLeg'), ('LeftLeg', 'LeftFoot'))) + rest['LeftFoot'][1]
    scale = LEG_LENGTH / leg
    origin = frames[0][1]['Hips'] * [1, 0, 1]
    turns, places = [], []
    for turn, spot in frames:
        hips, spine, head = turn['Hips'], turn['Spine2'], turn['Head']
        local = {'hips': hips, 'spine': hips.T @ spine, 'head': spine.T @ head}
        for side, long in (('L', 'Left'), ('R', 'Right')):
            thigh, knee = limb(spot[f'{long}Leg'] - spot[f'{long}UpLeg'], spot[f'{long}Foot'] - spot[f'{long}Leg'], turn[f'{long}UpLeg'] @ [0, 0, 1], -1)
            shin = thigh @ about_x(knee)
            local[f'leg{side}'], local[f'shin{side}'], local[f'foot{side}'] = hips.T @ thigh, about_x(knee), shin.T @ turn[f'{long}Foot']
            upper, elbow = limb(spot[f'{long}ForeArm'] - spot[f'{long}Arm'], spot[f'{long}Hand'] - spot[f'{long}ForeArm'], turn[f'{long}Arm'] @ [0, 0, 1], 1)
            local[f'arm{side}'], local[f'fore{side}'] = spine.T @ upper, about_x(-elbow)
        centre = (spot['LeftUpLeg'] + spot['RightUpLeg']) / 2
        turns.append([quaternion(local[j]) for j in JOINTS])
        places.append((centre - origin) * scale)
    turns = np.array(turns)
    for f in range(1, len(turns)):
        flip = np.sum(turns[f] * turns[f - 1], -1) < 0
        turns[f][flip] *= -1
    return turns, np.array(places)


if __name__ == '__main__':
    table, blob = {}, b''
    for key, (name, first, last) in CLIPS.items():
        turns, places = convert(name, first, last)
        table[key] = [len(turns), len(blob) // 2]
        blob += np.round(turns * 32767).astype('<i2').tobytes() + np.round(places * 3000).astype('<i2').tobytes()
        print(key, len(turns), places[0].round(2), places[len(places) // 2].round(2), places[-1].round(2), flush=True)
    open(sys.argv[2], 'w').write(f'export const CLIPS = {json.dumps(table)};\nexport const CLIP_DATA = "{base64.b64encode(blob).decode()}";\n')
    print(len(blob))
