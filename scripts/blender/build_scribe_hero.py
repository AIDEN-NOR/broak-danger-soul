import bpy
import bmesh
import math
from mathutils import Vector, Matrix, Euler

"""
Broak Danger Soul — Scribe Hero v2 (Переписчик)
Blender 5.3.1 procedural sculpting & rigging script.
Exports: assets/models/cosmetics/scribe_hero_v2.glb

Features:
- Anatomically proportioned arms + 10 separate sculpted fingers (5 per hand)
- Detailed strapped boots with soles, cuffs & metallic buckles
- Multi-layered robe, tunic & sculpted cloth folds
- Leather waist belt, cross-strap & brass clasps
- Sculpted layered shoulder pauldrons with Scribe open-diamond insignia
- Flowing multi-fold cape with arcane inscription trim
- Burned right forearm with glowing magma cracks (Scribe_BurnedArm_R)
- Codex of Eternity ledger strapped to waist (Scribe_Codex_Waist)
- Compatible armature bone names (root, hips, spine, chest, head, upperarm.l/r,
  lowerarm.l/r, hand.l/r, handslot.l/r, upperleg.l/r, lowerleg.l/r, foot.l/r)
- Built-in Idle_Breathing & Walk_Flow animations
"""

OUT_PATH = "/Users/kostya/.gemini/antigravity/scratch/broak-danger-soul/assets/models/cosmetics/scribe_hero_v2.glb"

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def make_mat(name, base_color, roughness=0.65, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


MAT_CLOTH_DARK = make_mat("Mat_ScribeIndigo", (0.10, 0.14, 0.28), roughness=0.82)
MAT_CLOTH_INNER = make_mat("Mat_ScribeTeal", (0.09, 0.34, 0.38), roughness=0.76)
MAT_CAPE = make_mat("Mat_ScribeCape", (0.07, 0.11, 0.24), roughness=0.85)
MAT_LEATHER = make_mat("Mat_Leather", (0.20, 0.12, 0.07), roughness=0.68)
MAT_GOLD = make_mat("Mat_GoldTrim", (0.88, 0.68, 0.24), roughness=0.28, metallic=0.88)
MAT_STEEL = make_mat("Mat_SteelArmor", (0.56, 0.62, 0.72), roughness=0.32, metallic=0.85)
MAT_SKIN = make_mat("Mat_Skin", (0.86, 0.72, 0.60), roughness=0.62)
MAT_BURNED = make_mat("Mat_BurnedArm", (0.11, 0.05, 0.05), roughness=0.72, metallic=0.15)
MAT_CRACK = make_mat("Mat_BurnedCrack", (1.0, 0.28, 0.04), roughness=0.25, emission=(1.0, 0.28, 0.04), emission_strength=2.8)
MAT_RUNE = make_mat("Mat_ArcaneRune", (0.35, 0.88, 1.0), roughness=0.20, emission=(0.35, 0.88, 1.0), emission_strength=2.2)
MAT_BOOK_COVER = make_mat("Mat_CodexCover", (0.34, 0.09, 0.12), roughness=0.55, metallic=0.15)
MAT_PAGES = make_mat("Mat_CodexPages", (0.93, 0.88, 0.74), roughness=0.85)
MAT_EYE_GLOW = make_mat("Mat_EyeGlow", (0.55, 0.94, 1.0), roughness=0.1, emission=(0.55, 0.94, 1.0), emission_strength=2.4)


def add_mesh_obj(name, bm, mat, loc=(0, 0, 0), rot=(0, 0, 0), parent=None, bone_name=None):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    bm.normal_update()
    bm.to_mesh(mesh)
    bm.free()
    for poly in mesh.polygons:
        poly.use_smooth = True
    obj = bpy.data.objects.new(name, mesh)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    scene.collection.objects.link(obj)
    if parent is not None:
        obj.parent = parent
        if bone_name is not None:
            obj.parent_type = "BONE"
            obj.parent_bone = bone_name
            # Cancel Blender's bone-tail offset so coordinates stay in world/armature space
            bone = parent.data.bones[bone_name]
            obj.matrix_parent_inverse = (parent.matrix_world @ Matrix.Translation(bone.tail_local)).inverted()
    return obj


def make_lathe(profile_rz, segs=16, fold_amp=0.0, fold_freq=6):
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        ring = []
        for i in range(segs):
            a = (i / segs) * math.tau
            rf = r * (1.0 + fold_amp * math.sin(a * fold_freq) * max(0.0, 1.0 - z * 0.6))
            ring.append(bm.verts.new((math.cos(a) * rf, math.sin(a) * rf, z)))
        rings.append(ring)
    for k in range(len(rings) - 1):
        for i in range(segs):
            ni = (i + 1) % segs
            bm.faces.new((rings[k][i], rings[k][ni], rings[k + 1][ni], rings[k + 1][i]))
    bmesh.ops.contextual_create(bm, geom=rings[0])
    bmesh.ops.contextual_create(bm, geom=rings[-1])
    return bm


def make_capsule(r1, r2, h, segs=10):
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=True, cap_tris=False, segments=segs, radius1=r1, radius2=r2, depth=h)
    return bm


def make_box(sx, sy, sz):
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    return bm


# ----------------------------------------------------------------------
# 1. COMPATIBLE ARMATURE (matches hero.glb bone names & sockets!)
# ----------------------------------------------------------------------
arm_data = bpy.data.armatures.new("ScribeRig")
arm_obj = bpy.data.objects.new("Rig", arm_data)
scene.collection.objects.link(arm_obj)
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.mode_set(mode="EDIT")

eb = arm_data.edit_bones


def add_bone(name, head, tail, parent=None):
    b = eb.new(name)
    b.head = Vector(head)
    b.tail = Vector(tail)
    if parent:
        b.parent = eb[parent]
    return b


# Total character height ~ 1.85m (Z-up in Blender -> Y-up on glTF export!)
add_bone("root", (0, 0, 0), (0, 0, 0.20))
add_bone("hips", (0, 0, 0.92), (0, 0, 1.08), "root")
add_bone("spine", (0, 0, 1.08), (0, 0, 1.28), "hips")
add_bone("chest", (0, 0, 1.28), (0, 0, 1.52), "spine")
add_bone("head", (0, 0, 1.52), (0, 0, 1.82), "chest")

for side, s in (("l", 1.0), ("r", -1.0)):
    add_bone(f"upperarm.{side}", (s * 0.22, 0, 1.44), (s * 0.40, 0, 1.24), "chest")
    add_bone(f"lowerarm.{side}", (s * 0.40, 0, 1.24), (s * 0.50, -0.05, 1.00), f"upperarm.{side}")
    add_bone(f"hand.{side}", (s * 0.50, -0.05, 1.00), (s * 0.54, -0.08, 0.90), f"lowerarm.{side}")
    add_bone(f"handslot.{side}", (s * 0.54, -0.08, 0.91), (s * 0.58, -0.10, 0.88), f"hand.{side}")
    add_bone(f"upperleg.{side}", (s * 0.11, 0, 0.90), (s * 0.12, 0, 0.50), "hips")
    add_bone(f"lowerleg.{side}", (s * 0.12, 0, 0.50), (s * 0.12, 0.02, 0.14), f"upperleg.{side}")
    add_bone(f"foot.{side}", (s * 0.12, 0.02, 0.14), (s * 0.12, -0.16, 0.04), f"lowerleg.{side}")

bpy.ops.object.mode_set(mode="OBJECT")

# ----------------------------------------------------------------------
# 2. SCULPTED BODY, LAYERED ROBES, FOLDS, BELTS & BUCKLES
# ----------------------------------------------------------------------
# Lower layered robe skirt with sculpted vertical fabric folds
skirt_bm = make_lathe(
    [(0.34, 0.16), (0.31, 0.36), (0.26, 0.62), (0.21, 0.86), (0.19, 0.98)],
    segs=20,
    fold_amp=0.075,
    fold_freq=7,
)
add_mesh_obj("Scribe_RobeSkirt", skirt_bm, MAT_CLOTH_DARK, parent=arm_obj, bone_name="hips")

# Inner teal tabard panel front & back
for y_off in (-0.20, 0.19):
    tab_bm = make_box(0.20, 0.04, 0.72)
    add_mesh_obj(f"Scribe_Tabard_{'F' if y_off < 0 else 'B'}", tab_bm, MAT_CLOTH_INNER, loc=(0, y_off, 0.58), parent=arm_obj, bone_name="hips")

# Sculpted torso / layered doublet coat
torso_bm = make_lathe(
    [(0.18, 0.95), (0.19, 1.12), (0.23, 1.32), (0.24, 1.46), (0.14, 1.54)],
    segs=18,
    fold_amp=0.03,
    fold_freq=6,
)
add_mesh_obj("Scribe_TorsoCoat", torso_bm, MAT_CLOTH_DARK, parent=arm_obj, bone_name="chest")

# Inner collar & teal chest mantle
collar_bm = make_lathe([(0.17, 1.44), (0.20, 1.50), (0.16, 1.56)], segs=16)
add_mesh_obj("Scribe_Collar", collar_bm, MAT_CLOTH_INNER, parent=arm_obj, bone_name="chest")

# Leather waist belt + diagonal chest sash + metallic brass buckle
belt_bm = make_lathe([(0.205, 0.92), (0.212, 0.96), (0.205, 1.01)], segs=18)
add_mesh_obj("Scribe_LeatherBelt", belt_bm, MAT_LEATHER, parent=arm_obj, bone_name="hips")

buckle_bm = make_box(0.09, 0.04, 0.08)
add_mesh_obj("Scribe_BeltBuckle", buckle_bm, MAT_GOLD, loc=(0, -0.215, 0.965), parent=arm_obj, bone_name="hips")

sash_bm = make_box(0.06, 0.03, 0.56)
add_mesh_obj("Scribe_CrossStrap", sash_bm, MAT_LEATHER, loc=(0.02, -0.215, 1.24), rot=(0.08, 0.58, 0.0), parent=arm_obj, bone_name="chest")

# Arcane Open-Diamond Scribe Insignia on chest
for i, (dx, dz, rot_y) in enumerate([(-0.045, 1.33, 0.78), (0.045, 1.33, -0.78), (-0.045, 1.24, -0.78), (0.045, 1.24, 0.78)]):
    bar = make_box(0.08, 0.022, 0.018)
    add_mesh_obj(f"Scribe_ChestRune_{i}", bar, MAT_RUNE, loc=(dx, -0.238, dz), rot=(0, rot_y, 0), parent=arm_obj, bone_name="chest")

# ----------------------------------------------------------------------
# 3. CODEX OF ETERNITY AT WAIST (Scribe_Codex_Waist)
# ----------------------------------------------------------------------
codex_cover = make_box(0.07, 0.22, 0.28)
add_mesh_obj("Scribe_Codex_Waist", codex_cover, MAT_BOOK_COVER, loc=(0.24, -0.06, 0.86), rot=(0.12, 0.18, 0.15), parent=arm_obj, bone_name="hips")
codex_pages = make_box(0.052, 0.195, 0.255)
add_mesh_obj("Scribe_Codex_Pages", codex_pages, MAT_PAGES, loc=(0.248, -0.06, 0.86), rot=(0.12, 0.18, 0.15), parent=arm_obj, bone_name="hips")
codex_clasp = make_box(0.082, 0.045, 0.06)
add_mesh_obj("Scribe_Codex_Clasp", codex_clasp, MAT_GOLD, loc=(0.255, -0.15, 0.86), rot=(0.12, 0.18, 0.15), parent=arm_obj, bone_name="hips")

# ----------------------------------------------------------------------
# 4. SCULPTED LAYERED PAULDRONS & FLOWING CAPE
# ----------------------------------------------------------------------
for side, s in (("L", 1.0), ("R", -1.0)):
    pauldron_bm = bmesh.new()
    bmesh.ops.create_icosphere(pauldron_bm, subdivisions=2, radius=0.145)
    bmesh.ops.scale(pauldron_bm, vec=(1.25, 1.05, 0.68), verts=pauldron_bm.verts)
    add_mesh_obj(f"Scribe_Pauldron_{side}", pauldron_bm, MAT_STEEL, loc=(s * 0.27, 0.0, 1.48), rot=(0, s * 0.28, 0), parent=arm_obj, bone_name="chest")
    trim_bm = make_box(0.24, 0.22, 0.03)
    add_mesh_obj(f"Scribe_PauldronTrim_{side}", trim_bm, MAT_GOLD, loc=(s * 0.28, 0.0, 1.44), rot=(0, s * 0.28, 0), parent=arm_obj, bone_name="chest")

# Flowing multi-fold cape anchored to chest/back
cape_bm = bmesh.new()
rows, cols = 8, 9
cape_grid = []
for r in range(rows):
    t = r / (rows - 1)
    row = []
    width = 0.24 + t * 0.22
    z = 1.46 - t * 1.18
    y = 0.18 + t * 0.18 + t * t * 0.08
    for c in range(cols):
        u = (c / (cols - 1)) * 2.0 - 1.0
        x = u * width
        fold = math.sin(u * math.pi * 2.5) * 0.035 * t
        row.append(cape_bm.verts.new((x, y + fold, z)))
    cape_grid.append(row)
for r in range(rows - 1):
    for c in range(cols - 1):
        cape_bm.faces.new((cape_grid[r][c], cape_grid[r][c + 1], cape_grid[r + 1][c + 1], cape_grid[r + 1][c]))
bmesh.ops.solidify(cape_bm, geom=cape_bm.faces[:], thickness=0.02)
add_mesh_obj("Scribe_FlowingCape", cape_bm, MAT_CAPE, parent=arm_obj, bone_name="chest")

# ----------------------------------------------------------------------
# 5. HEAD, HOODED COWL & GLOWING SCRIBE EYES
# ----------------------------------------------------------------------
head_bm = bmesh.new()
bmesh.ops.create_uvsphere(head_bm, u_segments=16, v_segments=12, radius=0.13)
add_mesh_obj("Scribe_Head", head_bm, MAT_SKIN, loc=(0, -0.01, 1.66), parent=arm_obj, bone_name="head")

cowl_bm = bmesh.new()
bmesh.ops.create_icosphere(cowl_bm, subdivisions=2, radius=0.185)
for v in cowl_bm.verts:
    if v.co.y < -0.09:
        v.co.y = -0.09
    if v.co.y > 0.10 and v.co.z > 0.02:
        v.co.y += 0.10
        v.co.z += 0.04
add_mesh_obj("Scribe_HoodCowl", cowl_bm, MAT_CLOTH_DARK, loc=(0, 0.01, 1.68), parent=arm_obj, bone_name="head")

# Golden hood brow trim & glowing eyes
brow_bm = make_box(0.24, 0.03, 0.026)
add_mesh_obj("Scribe_HoodTrim", brow_bm, MAT_GOLD, loc=(0, -0.11, 1.77), parent=arm_obj, bone_name="head")
for side, s in (("L", 1.0), ("R", -1.0)):
    eye_bm = make_box(0.032, 0.015, 0.014)
    add_mesh_obj(f"Scribe_Eye_{side}", eye_bm, MAT_EYE_GLOW, loc=(s * 0.048, -0.132, 1.675), rot=(0, 0, s * 0.12), parent=arm_obj, bone_name="head")

# ----------------------------------------------------------------------
# 6. ANATOMICALLY PROPORTIONED ARMS + 10 SEPARATE FINGERS + BURNED RIGHT ARM
# ----------------------------------------------------------------------
for side, s in (("l", 1.0), ("r", -1.0)):
    is_burned = (side == "r")
    arm_mat = MAT_BURNED if is_burned else MAT_CLOTH_INNER
    hand_mat = MAT_BURNED if is_burned else MAT_SKIN

    # Upper arm sleeve
    ua_bm = make_capsule(0.062, 0.074, 0.28, 10)
    add_mesh_obj(
        f"Scribe_UpperArm_{side.upper()}",
        ua_bm,
        MAT_CLOTH_DARK,
        loc=(s * 0.31, 0, 1.34),
        rot=(0, s * 0.68, 0),
        parent=arm_obj,
        bone_name=f"upperarm.{side}",
    )
    # Lower arm / forearm (Right arm is charred & cracked with glowing magma veins!)
    la_bm = make_capsule(0.046, 0.060, 0.26, 10)
    la_name = "Mage_ArmRight" if is_burned else "Mage_ArmLeft"
    add_mesh_obj(
        la_name,
        la_bm,
        arm_mat,
        loc=(s * 0.45, -0.025, 1.12),
        rot=(0.18, s * 0.40, 0),
        parent=arm_obj,
        bone_name=f"lowerarm.{side}",
    )
    if is_burned:
        # Pulsing magma cracks along burned right forearm
        for k in range(4):
            crack_bm = make_box(0.016, 0.016, 0.09)
            ang = k * 1.55
            add_mesh_obj(
                f"Scribe_BurnedCrack_{k}",
                crack_bm,
                MAT_CRACK,
                loc=(s * (0.43 + k * 0.015) + math.cos(ang) * 0.045, -0.025 + math.sin(ang) * 0.045, 1.18 - k * 0.045),
                rot=(0.25, s * 0.55, ang),
                parent=arm_obj,
                bone_name="lowerarm.r",
            )
    else:
        # Leather bracer on left forearm
        bracer_bm = make_capsule(0.056, 0.062, 0.12, 10)
        add_mesh_obj("Scribe_Bracer_L", bracer_bm, MAT_LEATHER, loc=(s * 0.46, -0.03, 1.09), rot=(0.18, s * 0.40, 0), parent=arm_obj, bone_name="lowerarm.l")

    # Palm
    palm_bm = make_box(0.068, 0.034, 0.075)
    add_mesh_obj(f"Scribe_Palm_{side.upper()}", palm_bm, hand_mat, loc=(s * 0.52, -0.065, 0.96), rot=(0.2, s * 0.25, 0), parent=arm_obj, bone_name=f"hand.{side}")

    # 5 Separate Articulated Fingers per hand (4 fingers + opposable thumb!)
    for fi in range(4):
        fx = s * 0.52 + (fi - 1.5) * 0.016
        f_bm = make_capsule(0.0065, 0.0085, 0.055, 6)
        add_mesh_obj(
            f"Scribe_Finger_{side.upper()}_{fi}",
            f_bm,
            hand_mat,
            loc=(fx, -0.075, 0.90),
            rot=(0.35, s * 0.12, 0),
            parent=arm_obj,
            bone_name=f"hand.{side}",
        )
    thumb_bm = make_capsule(0.008, 0.010, 0.042, 6)
    add_mesh_obj(
        f"Scribe_Thumb_{side.upper()}",
        thumb_bm,
        hand_mat,
        loc=(s * 0.48, -0.088, 0.945),
        rot=(0.45, -s * 0.55, 0),
        parent=arm_obj,
        bone_name=f"hand.{side}",
    )

# ----------------------------------------------------------------------
# 7. DETAILED STRAPPED BOOTS WITH SOLES, CUFFS & BUCKLES
# ----------------------------------------------------------------------
for side, s in (("l", 1.0), ("r", -1.0)):
    # Thigh & shin
    ul_bm = make_capsule(0.072, 0.086, 0.38, 10)
    add_mesh_obj(f"Scribe_Thigh_{side.upper()}", ul_bm, MAT_CLOTH_DARK, loc=(s * 0.115, 0, 0.70), parent=arm_obj, bone_name=f"upperleg.{side}")
    ll_bm = make_capsule(0.056, 0.070, 0.34, 10)
    add_mesh_obj(f"Scribe_Shin_{side.upper()}", ll_bm, MAT_LEATHER, loc=(s * 0.12, 0.01, 0.32), parent=arm_obj, bone_name=f"lowerleg.{side}")
    # Boot cuff & brass buckle
    cuff_bm = make_lathe([(0.074, 0.34), (0.080, 0.42), (0.076, 0.46)], segs=12)
    add_mesh_obj(f"Scribe_BootCuff_{side.upper()}", cuff_bm, MAT_LEATHER, loc=(s * 0.12, 0.01, 0.0), parent=arm_obj, bone_name=f"lowerleg.{side}")
    strap_bm = make_box(0.042, 0.025, 0.032)
    add_mesh_obj(f"Scribe_BootBuckle_{side.upper()}", strap_bm, MAT_GOLD, loc=(s * 0.12, -0.068, 0.36), parent=arm_obj, bone_name=f"lowerleg.{side}")
    # Sculpted boot foot & sole
    foot_bm = make_box(0.105, 0.24, 0.095)
    add_mesh_obj(f"Scribe_BootFoot_{side.upper()}", foot_bm, MAT_LEATHER, loc=(s * 0.12, -0.06, 0.065), parent=arm_obj, bone_name=f"foot.{side}")
    sole_bm = make_box(0.115, 0.255, 0.028)
    add_mesh_obj(f"Scribe_BootSole_{side.upper()}", sole_bm, MAT_BURNED, loc=(s * 0.12, -0.06, 0.014), parent=arm_obj, bone_name=f"foot.{side}")

# ----------------------------------------------------------------------
# 8. BUILT-IN ANIMATIONS: Idle (breathing) & Running_A (walk + cloth sway)
# ----------------------------------------------------------------------
bpy.context.view_layer.objects.active = arm_obj
bpy.ops.object.mode_set(mode="POSE")


def bake_action(action_name, frames, pose_fn):
    act = bpy.data.actions.new(name=action_name)
    arm_obj.animation_data_create()
    arm_obj.animation_data.action = act
    for f in frames:
        scene.frame_set(f)
        for pb in arm_obj.pose.bones:
            pb.rotation_mode = "XYZ"
            pb.rotation_euler = (0.0, 0.0, 0.0)
            pb.location = (0.0, 0.0, 0.0)
        pose_fn(f)
        for pb in arm_obj.pose.bones:
            pb.keyframe_insert(data_path="rotation_euler", frame=f)
            pb.keyframe_insert(data_path="location", frame=f)
    track = arm_obj.animation_data.nla_tracks.new()
    track.name = action_name
    track.strips.new(action_name, start=1, action=act)
    arm_obj.animation_data.action = None


def idle_pose(f):
    t = (f - 1) / 40.0 * math.tau
    pb = arm_obj.pose.bones
    pb["chest"].rotation_euler = (math.sin(t) * 0.035, 0, 0)
    pb["chest"].location = (0, 0, math.sin(t) * 0.012)
    pb["head"].rotation_euler = (-math.sin(t) * 0.02, math.sin(t * 0.5) * 0.03, 0)
    pb["upperarm.l"].rotation_euler = (0.05 + math.sin(t) * 0.03, 0, 0)
    pb["upperarm.r"].rotation_euler = (0.05 - math.sin(t) * 0.03, 0, 0)


def walk_pose(f):
    t = (f - 1) / 24.0 * math.tau
    pb = arm_obj.pose.bones
    pb["hips"].location = (0, 0, abs(math.sin(t)) * 0.035)
    pb["hips"].rotation_euler = (0.04, 0, math.sin(t) * 0.06)
    pb["chest"].rotation_euler = (0.06, 0, -math.sin(t) * 0.08)
    pb["upperleg.l"].rotation_euler = (math.sin(t) * 0.48, 0, 0)
    pb["upperleg.r"].rotation_euler = (-math.sin(t) * 0.48, 0, 0)
    pb["lowerleg.l"].rotation_euler = (max(0.0, -math.cos(t)) * 0.55, 0, 0)
    pb["lowerleg.r"].rotation_euler = (max(0.0, math.cos(t)) * 0.55, 0, 0)
    pb["upperarm.l"].rotation_euler = (-math.sin(t) * 0.36, 0, 0)
    pb["upperarm.r"].rotation_euler = (math.sin(t) * 0.36, 0, 0)


bake_action("Idle", [1, 11, 21, 31, 41], idle_pose)
bake_action("Running_A", [1, 7, 13, 19, 25], walk_pose)

bpy.ops.object.mode_set(mode="OBJECT")

# Count polygons & export GLB
total_tris = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == "MESH")
bpy.ops.export_scene.gltf(
    filepath=OUT_PATH,
    export_format="GLB",
    export_animations=True,
    export_nla_strips=True,
    export_apply=False,
)
print(f"EXPORTED {OUT_PATH} | objects={len(bpy.data.objects)} | polys={total_tris}")
