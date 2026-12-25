"""
Blender 5.3+ Stylized 3D Asset Pipeline for Broak Danger Soul (Aion / WoW aesthetic).
Generates sculpted, subdivided, shaded, and rigged/animated .glb assets into assets/models/.
Run headless:
  /Applications/Blender.app/Contents/MacOS/Blender --background --python scripts/build_assets_blender.py
"""

import bpy
import bmesh
import math
import os
import random
from mathutils import Vector, Euler, Matrix

OUT_DIR = "/Users/kostya/.gemini/antigravity/scratch/broak-danger-soul/assets/models"
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    # Remove any leftover data
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.armatures, bpy.data.actions, bpy.data.curves):
        for item in list(coll):
            coll.remove(item)


def make_mat(name, base_color, roughness=0.75, metallic=0.0, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission, 1.0)
    return mat


def set_smooth(obj):
    if obj.type != 'MESH':
        return
    for poly in obj.data.polygons:
        poly.use_smooth = True


def add_subsurf(obj, levels=1):
    mod = obj.modifiers.new("Subsurf", 'SUBSURF')
    mod.levels = levels
    mod.render_levels = levels


def create_mesh_obj(name, bm, mat=None, location=(0, 0, 0), rotation=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = rotation
    if mat:
        obj.data.materials.append(mat)
    set_smooth(obj)
    return obj


def make_lathe(name, profile_rz, segments=16, mat=None, location=(0, 0, 0), cap_top=True, cap_bottom=True):
    """Build a smooth organic revolved mesh from (radius, z) profile points."""
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        ring = []
        for i in range(segments):
            ang = (i / segments) * math.tau
            v = bm.verts.new((math.cos(ang) * r, math.sin(ang) * r, z))
            ring.append(v)
        rings.append(ring)

    for j in range(len(rings) - 1):
        r0, r1 = rings[j], rings[j + 1]
        for i in range(segments):
            ni = (i + 1) % segments
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))

    if cap_bottom and profile_rz[0][0] > 0.001:
        bm.faces.new(list(reversed(rings[0])))
    if cap_top and profile_rz[-1][0] > 0.001:
        bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return create_mesh_obj(name, bm, mat, location)


def make_tube_along_points(name, points_with_radius, segments=12, mat=None, noise_amp=0.0, seed=1):
    """Extrude a smooth organic tube along 3D control points [(Vector, radius), ...]."""
    rng = random.Random(seed)
    bm = bmesh.new()
    rings = []

    for idx, (pt, rad) in enumerate(points_with_radius):
        if idx == 0:
            tangent = (points_with_radius[1][0] - pt).normalized()
        elif idx == len(points_with_radius) - 1:
            tangent = (pt - points_with_radius[idx - 1][0]).normalized()
        else:
            tangent = (points_with_radius[idx + 1][0] - points_with_radius[idx - 1][0]).normalized()

        up = Vector((0, 0, 1)) if abs(tangent.z) < 0.92 else Vector((1, 0, 0))
        side = tangent.cross(up).normalized()
        binorm = side.cross(tangent).normalized()

        ring = []
        for i in range(segments):
            ang = (i / segments) * math.tau
            r_local = rad * (1.0 + (rng.uniform(-noise_amp, noise_amp) if noise_amp > 0 else 0.0))
            offset = (side * math.cos(ang) + binorm * math.sin(ang)) * r_local
            ring.append(bm.verts.new(pt + offset))
        rings.append(ring)

    for j in range(len(rings) - 1):
        r0, r1 = rings[j], rings[j + 1]
        for i in range(segments):
            ni = (i + 1) % segments
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))

    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return create_mesh_obj(name, bm, mat)


def make_organic_blob(name, radius, subdivisions=2, noise=0.18, scale=(1, 1, 1), mat=None, location=(0, 0, 0), seed=42):
    rng = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdivisions, radius=radius)
    for v in bm.verts:
        n = 1.0 + rng.uniform(-noise, noise)
        # Gentle directional organic modulation
        n += 0.1 * math.sin(v.co.x * 3.1 + seed) * math.cos(v.co.y * 2.7 - seed)
        v.co.x *= scale[0] * n
        v.co.y *= scale[1] * n
        v.co.z *= scale[2] * n
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    return create_mesh_obj(name, bm, mat, location)


def export_glb(filename):
    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        export_apply=True,
        export_yup=True,
        export_animations=True,
        export_skins=True,
        export_materials='EXPORT'
    )
    size_kb = os.path.getsize(path) / 1024
    print(f"[EXPORTED] {filename} ({size_kb:.1f} KB)")


# =====================================================================
# 1. HERO: ICON-PAINTER WITH ONE HORN, BURNED HAND, TEMPLE ROBE & STAFF
# =====================================================================
def build_hero():
    reset_scene()

    mat_robe = make_mat("HeroRobe", (0.76, 0.70, 0.59), roughness=0.82)
    mat_tunic = make_mat("HeroTunic", (0.16, 0.12, 0.19), roughness=0.78)
    mat_gold = make_mat("HeroGold", (0.86, 0.65, 0.24), roughness=0.35, metallic=0.72)
    mat_leather = make_mat("HeroLeather", (0.28, 0.16, 0.10), roughness=0.72)
    mat_skin = make_mat("HeroSkin", (0.85, 0.67, 0.54), roughness=0.65)
    mat_hair = make_mat("HeroHair", (0.13, 0.09, 0.07), roughness=0.85)
    mat_horn = make_mat("HeroHorn", (0.20, 0.05, 0.06), roughness=0.42, emission=(0.85, 0.15, 0.06), emission_strength=0.9)
    mat_burned = make_mat("HeroBurned", (0.08, 0.04, 0.04), roughness=0.55, emission=(1.0, 0.26, 0.04), emission_strength=2.6)
    mat_wood = make_mat("StaffWood", (0.30, 0.18, 0.10), roughness=0.78)
    mat_crystal = make_mat("StaffLight", (1.0, 0.88, 0.50), roughness=0.15, emission=(1.0, 0.82, 0.35), emission_strength=3.5)

    # Create Armature
    arm_data = bpy.data.armatures.new("HeroArmature")
    arm_obj = bpy.data.objects.new("HeroRig", arm_data)
    bpy.context.collection.objects.link(arm_obj)
    bpy.context.view_layer.objects.active = arm_obj
    bpy.ops.object.mode_set(mode='EDIT')

    def add_bone(name, head, tail, parent=None):
        b = arm_data.edit_bones.new(name)
        b.head = Vector(head)
        b.tail = Vector(tail)
        if parent:
            b.parent = arm_data.edit_bones[parent]
        return b

    add_bone("root", (0, 0, 0.0), (0, 0, 0.35))
    add_bone("spine", (0, 0, 0.85), (0, 0, 1.48), "root")
    add_bone("chest", (0, 0, 1.48), (0, 0, 1.82), "spine")
    add_bone("head", (0, 0, 1.82), (0, 0, 2.25), "chest")
    add_bone("arm_L", (-0.42, 0, 1.66), (-0.54, 0.08, 1.05), "chest")
    add_bone("arm_R", (0.42, 0, 1.66), (0.54, 0.08, 1.05), "chest")
    bpy.ops.object.mode_set(mode='OBJECT')

    def parent_to_bone(obj, bone_name):
        obj.parent = arm_obj
        obj.parent_type = 'BONE'
        obj.parent_bone = bone_name
        # Keep world transform
        bone_mat = arm_obj.matrix_world @ arm_obj.pose.bones[bone_name].matrix
        obj.matrix_parent_inverse = bone_mat.inverted()

    # Flowing sculpted lower robe (flared with organic folds)
    robe_pts = [
        (0.62, 0.04), (0.56, 0.28), (0.46, 0.56), (0.37, 0.88), (0.35, 1.08)
    ]
    robe = make_lathe("RobeSkirt", robe_pts, segments=20, mat=mat_robe)
    # Add vertical cloth folds
    for v in robe.data.vertices:
        ang = math.atan2(v.co.y, v.co.x)
        fold = 1.0 + 0.065 * math.sin(ang * 7.0) * (1.0 - v.co.z / 1.15)
        v.co.x *= fold
        v.co.y *= fold * 0.82
    parent_to_bone(robe, "root")

    # Heroic sculpted chest tunic
    torso = make_lathe("Torso", [(0.34, 0.95), (0.32, 1.18), (0.44, 1.50), (0.42, 1.72), (0.20, 1.82)], 18, mat_tunic)
    for v in torso.data.vertices:
        v.co.y *= 0.72
    parent_to_bone(torso, "chest")

    # Ornate Golden Temple Belt & Stole
    belt = make_lathe("Belt", [(0.38, 0.96), (0.40, 1.04), (0.38, 1.12)], 18, mat_leather)
    for v in belt.data.vertices:
        v.co.y *= 0.78
    parent_to_bone(belt, "spine")

    stole = make_tube_along_points("GoldStole", [
        (Vector((0.0, 0.28, 1.72)), 0.11),
        (Vector((0.0, 0.34, 1.35)), 0.12),
        (Vector((0.0, 0.38, 0.85)), 0.13),
        (Vector((0.0, 0.45, 0.25)), 0.14),
    ], segments=8, mat=mat_gold)
    parent_to_bone(stole, "spine")

    # WoW/Aion Stylized Layered Pauldrons (Shoulders)
    for side, name in [(-1, "PauldronL"), (1, "PauldronR")]:
        p = make_organic_blob(name, 0.24, subdivisions=2, noise=0.06, scale=(1.2, 0.95, 0.78),
                              mat=mat_gold if side == -1 else mat_burned, location=(side * 0.45, 0.0, 1.68), seed=side + 5)
        parent_to_bone(p, "chest")

    # Flowing Back Cape (tattered)
    bm_cape = bmesh.new()
    rows = 6
    cols = 5
    grid = []
    for r in range(rows):
        t = r / (rows - 1)
        row = []
        w = 0.36 + t * 0.24
        for c in range(cols):
            u = (c / (cols - 1)) * 2 - 1
            x = u * w
            y = -0.24 - t * 0.34 - (1 - abs(u)) * 0.08
            z = 1.74 - t * 1.48 + (0.08 * math.sin(u * 4.0) if r == rows - 1 else 0)
            row.append(bm_cape.verts.new((x, y, z)))
        grid.append(row)
    for r in range(rows - 1):
        for c in range(cols - 1):
            bm_cape.faces.new((grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]))
    cape = create_mesh_obj("HeroCape", bm_cape, mat_tunic)
    mod_solid = cape.modifiers.new("Solidify", 'SOLIDIFY')
    mod_solid.thickness = 0.03
    parent_to_bone(cape, "chest")

    # Sculpted Head + Hair + Hood Collar
    head = make_organic_blob("Head", 0.23, subdivisions=2, noise=0.03, scale=(0.92, 0.96, 1.12),
                             mat=mat_skin, location=(0, 0.02, 2.04), seed=2)
    parent_to_bone(head, "head")

    hair = make_organic_blob("Hair", 0.25, subdivisions=2, noise=0.10, scale=(1.0, 1.05, 0.95),
                             mat=mat_hair, location=(0, -0.04, 2.12), seed=7)
    parent_to_bone(hair, "head")

    # ICONIC CURVED RIDGED DEMONIC HORN (Right brow, sweeping back & up!)
    horn_pts = [
        (Vector((0.12, 0.14, 2.18)), 0.068),
        (Vector((0.20, 0.22, 2.34)), 0.052),
        (Vector((0.26, 0.16, 2.52)), 0.036),
        (Vector((0.24, 0.02, 2.68)), 0.018),
        (Vector((0.18, -0.08, 2.78)), 0.004),
    ]
    horn = make_tube_along_points("DemonicHorn", horn_pts, segments=12, mat=mat_horn, noise_amp=0.08, seed=11)
    parent_to_bone(horn, "head")

    # LEFT ARM (Temple sleeve + Ornate Slavic Icon-Painter Staff)
    arm_l = make_tube_along_points("ArmL", [
        (Vector((-0.44, 0.0, 1.62)), 0.12),
        (Vector((-0.52, 0.05, 1.32)), 0.11),
        (Vector((-0.54, 0.14, 1.04)), 0.09),
    ], segments=10, mat=mat_robe)
    parent_to_bone(arm_l, "arm_L")

    hand_l = make_organic_blob("HandL", 0.08, 1, 0.05, (0.9, 1.0, 1.1), mat_skin, (-0.54, 0.17, 0.98))
    parent_to_bone(hand_l, "arm_L")

    # Ornate Staff with Golden Crook & Glowing Crystal
    staff = make_tube_along_points("BlessedStaff", [
        (Vector((-0.56, 0.02, 0.05)), 0.035),
        (Vector((-0.55, 0.16, 1.05)), 0.042),
        (Vector((-0.53, 0.30, 1.98)), 0.048),
        (Vector((-0.53, 0.38, 2.28)), 0.062),
        (Vector((-0.53, 0.52, 2.40)), 0.038),
        (Vector((-0.53, 0.56, 2.24)), 0.022),
    ], segments=10, mat=mat_wood, noise_amp=0.05, seed=3)
    parent_to_bone(staff, "arm_L")

    staff_ring = make_lathe("StaffCollar", [(0.065, 1.92), (0.08, 1.98), (0.065, 2.04)], 12, mat_gold, (-0.53, 0.30, 0))
    parent_to_bone(staff_ring, "arm_L")

    crystal = make_organic_blob("StaffCrystal", 0.11, 1, 0.05, (0.85, 0.85, 1.45), mat_crystal, (-0.53, 0.48, 2.18))
    parent_to_bone(crystal, "arm_L")

    # RIGHT ARM (ICONIC CHARRED BURNED ARM + GLOWING LAVA CLAWS)
    arm_r = make_tube_along_points("BurnedArmR", [
        (Vector((0.44, 0.0, 1.62)), 0.13),
        (Vector((0.52, 0.06, 1.32)), 0.115),
        (Vector((0.54, 0.16, 1.02)), 0.105),
    ], segments=12, mat=mat_burned, noise_amp=0.14, seed=19)
    parent_to_bone(arm_r, "arm_R")

    hand_r = make_organic_blob("BurnedHandR", 0.105, 2, 0.15, (1.0, 1.1, 1.2), mat_burned, (0.54, 0.19, 0.96), seed=23)
    parent_to_bone(hand_r, "arm_R")

    # Keyframed Skeletal Animations (Idle, Run, Attack)
    def build_action(name, frame_end, pose_fn):
        act = bpy.data.actions.new(name)
        arm_obj.animation_data_create()
        arm_obj.animation_data.action = act
        for f in range(1, frame_end + 1):
            t = (f - 1) / (frame_end - 1)
            pose_fn(arm_obj.pose.bones, t)
            for b in arm_obj.pose.bones:
                b.rotation_mode = 'XYZ'
                b.keyframe_insert(data_path="rotation_euler", frame=f)
                b.keyframe_insert(data_path="location", frame=f)
        # Push to NLA track so glTF exports all actions
        track = arm_obj.animation_data.nla_tracks.new()
        track.name = name
        track.strips.new(name, 1, act)

    def idle_pose(bones, t):
        s = math.sin(t * math.tau)
        bones["root"].location = (0, 0, s * 0.025)
        bones["chest"].rotation_euler = (s * 0.04, 0, 0)
        bones["head"].rotation_euler = (-s * 0.03, 0, math.sin(t * math.tau * 0.5) * 0.05)
        bones["arm_L"].rotation_euler = (0.06 + s * 0.05, 0, 0)
        bones["arm_R"].rotation_euler = (-0.08 - s * 0.06, 0, 0.04)

    def run_pose(bones, t):
        s = math.sin(t * math.tau)
        c = math.cos(t * math.tau)
        bones["root"].location = (0, 0, abs(s) * 0.09)
        bones["spine"].rotation_euler = (0.14, 0, s * 0.08)
        bones["chest"].rotation_euler = (0.06, 0, -s * 0.14)
        bones["head"].rotation_euler = (-0.12, 0, 0)
        bones["arm_L"].rotation_euler = (s * 0.55, 0, 0)
        bones["arm_R"].rotation_euler = (-s * 0.65, 0, 0.08 * c)

    def attack_pose(bones, t):
        # Fast heroic cleave with burned right hand
        if t < 0.3:
            k = t / 0.3
            bones["chest"].rotation_euler = (-0.12 * k, 0, -0.45 * k)
            bones["arm_R"].rotation_euler = (-1.6 * k, 0, -0.4 * k)
            bones["arm_L"].rotation_euler = (0.3 * k, 0, 0)
        elif t < 0.65:
            k = (t - 0.3) / 0.35
            bones["chest"].rotation_euler = (-0.12 + 0.32 * k, 0, -0.45 + 1.15 * k)
            bones["arm_R"].rotation_euler = (-1.6 + 2.3 * k, 0, -0.4 + 0.7 * k)
            bones["arm_L"].rotation_euler = (0.3 - 0.5 * k, 0, 0)
        else:
            k = (t - 0.65) / 0.35
            bones["chest"].rotation_euler = (0.20 * (1 - k), 0, 0.70 * (1 - k))
            bones["arm_R"].rotation_euler = (0.70 * (1 - k), 0, 0.30 * (1 - k))
            bones["arm_L"].rotation_euler = (-0.20 * (1 - k), 0, 0)

    build_action("Idle", 25, idle_pose)
    build_action("Run", 17, run_pose)
    build_action("Attack", 15, attack_pose)
    arm_obj.animation_data.action = None

    export_glb("hero.glb")


# =====================================================================
# 2. HERMIT MENTOR (SLAVIC ELDER WITH FUR CLOAK, BEARD & LANTERN)
# =====================================================================
def build_hermit():
    reset_scene()
    mat_cloak = make_mat("HermitCloak", (0.27, 0.20, 0.15), roughness=0.88)
    mat_fur = make_mat("HermitFur", (0.58, 0.50, 0.42), roughness=0.95)
    mat_beard = make_mat("HermitBeard", (0.88, 0.85, 0.80), roughness=0.85)
    mat_skin = make_mat("HermitSkin", (0.80, 0.63, 0.50), roughness=0.72)
    mat_wood = make_mat("HermitWood", (0.26, 0.16, 0.09), roughness=0.85)
    mat_glow = make_mat("LanternGlow", (1.0, 0.78, 0.32), roughness=0.2, emission=(1.0, 0.74, 0.25), emission_strength=4.0)

    # Thick layered cloak
    cloak = make_lathe("HermitBody", [(0.68, 0.0), (0.62, 0.4), (0.50, 1.0), (0.44, 1.52), (0.28, 1.72)], 18, mat_cloak)
    fur = make_organic_blob("FurCollar", 0.46, 2, 0.12, (1.15, 1.05, 0.45), mat_fur, (0, 0, 1.62), seed=8)
    head = make_organic_blob("HermitHead", 0.24, 2, 0.04, (0.95, 1.0, 1.08), mat_skin, (0, 0.05, 1.94), seed=3)
    hood = make_organic_blob("HermitHood", 0.29, 2, 0.08, (1.05, 1.15, 1.05), mat_cloak, (0, -0.05, 1.98), seed=4)
    beard = make_tube_along_points("HermitBeard", [
        (Vector((0, 0.22, 1.84)), 0.17),
        (Vector((0, 0.28, 1.58)), 0.15),
        (Vector((0, 0.26, 1.28)), 0.09),
        (Vector((0, 0.22, 1.12)), 0.02),
    ], 10, mat_beard, noise_amp=0.1, seed=9)

    # Gnarled Shepherd Staff + Hanging Lantern
    staff = make_tube_along_points("HermitStaff", [
        (Vector((0.58, 0.16, 0.0)), 0.04),
        (Vector((0.60, 0.20, 1.1)), 0.045),
        (Vector((0.56, 0.26, 2.05)), 0.05),
        (Vector((0.66, 0.36, 2.32)), 0.035),
        (Vector((0.76, 0.42, 2.22)), 0.02),
    ], 10, mat_wood, noise_amp=0.08, seed=12)

    lantern = make_organic_blob("Lantern", 0.14, 1, 0.05, (0.9, 0.9, 1.35), mat_glow, (0.76, 0.42, 2.02), seed=1)
    export_glb("hermit.glb")


# =====================================================================
# 3. EPIC BOSS: THREE-HEADED BLACK SERPENT (MUSHOKU TENSEI STYLE!)
# =====================================================================
def build_boss_serpent():
    reset_scene()
    mat_scales = make_mat("SerpentScales", (0.11, 0.08, 0.12), roughness=0.45, metallic=0.25,
                          emission=(0.35, 0.04, 0.02), emission_strength=0.45)
    mat_belly = make_mat("SerpentBelly", (0.28, 0.12, 0.10), roughness=0.58)
    mat_horns = make_mat("SerpentHorns", (0.18, 0.14, 0.12), roughness=0.38, metallic=0.35)
    mat_fire = make_mat("SerpentFire", (1.0, 0.35, 0.05), roughness=0.2, emission=(1.0, 0.32, 0.04), emission_strength=4.5)
    mat_eye = make_mat("SerpentEye", (1.0, 0.82, 0.15), roughness=0.1, emission=(1.0, 0.78, 0.12), emission_strength=5.0)

    # Massive Coiled Serpentine Tail Base (spiral tube)
    coil_pts = []
    for i in range(26):
        t = i / 25.0
        ang = t * math.tau * 1.45
        rad_spiral = 2.9 - t * 1.35
        z = 0.55 + t * 1.85
        thickness = 0.95 - t * 0.25
        coil_pts.append((Vector((math.cos(ang) * rad_spiral, math.sin(ang) * rad_spiral, z)), thickness))
    make_tube_along_points("SerpentCoil", coil_pts, segments=14, mat=mat_scales, noise_amp=0.06, seed=31)

    # Muscular Central Torso Rising Up
    make_lathe("SerpentCore", [(1.65, 1.0), (1.85, 2.0), (1.55, 3.1), (1.15, 3.7)], 16, mat_scales)
    make_organic_blob("SerpentChestPlate", 1.15, 2, 0.08, (1.1, 0.65, 1.35), mat_belly, (0, 0.95, 2.35), seed=5)

    # 3 Sinuous Sculpted Necks & Fierce Dragon-Serpent Heads
    neck_configs = [
        (-1, -1.9, 5.1, 1.15, 0.32),
        (0, 0.0, 6.0, 1.55, 0.0),
        (1, 1.9, 5.1, 1.15, -0.32),
    ]

    for idx, x_end, z_end, y_end, yaw in neck_configs:
        neck_pts = [
            (Vector((idx * 0.65, 0.35, 3.0)), 0.68),
            (Vector((idx * 1.35, -0.15, 3.95)), 0.56),
            (Vector((idx * 1.85, 0.35, z_end - 0.5)), 0.46),
            (Vector((x_end, y_end - 0.35, z_end)), 0.42),
        ]
        make_tube_along_points(f"SerpentNeck_{idx}", neck_pts, segments=12, mat=mat_scales, noise_amp=0.07, seed=40 + idx)

        # Dorsal Spines along each neck
        for s_i in range(1, 4):
            p = neck_pts[s_i][0]
            make_tube_along_points(f"NeckSpike_{idx}_{s_i}", [
                (p + Vector((0, -0.35, 0.1)), 0.14),
                (p + Vector((0, -0.78, 0.35)), 0.02),
            ], 6, mat_horns)

        # Sculpted Fierce Head
        head_pos = Vector((x_end, y_end, z_end))
        # Upper skull
        skull = make_organic_blob(f"Skull_{idx}", 0.58, 2, 0.09, (0.95, 1.45, 0.72), mat_scales,
                                  (head_pos.x, head_pos.y + 0.35, head_pos.z + 0.12), seed=50 + idx)
        skull.rotation_euler = (0.12, 0, yaw)

        # Glowing fiery open maw
        maw = make_organic_blob(f"Maw_{idx}", 0.38, 1, 0.05, (0.85, 1.25, 0.42), mat_fire,
                                (head_pos.x, head_pos.y + 0.52, head_pos.z - 0.18), seed=60 + idx)
        maw.rotation_euler = (0.15, 0, yaw)

        # Lower jaw
        jaw = make_organic_blob(f"Jaw_{idx}", 0.46, 2, 0.06, (0.82, 1.32, 0.36), mat_belly,
                                (head_pos.x, head_pos.y + 0.38, head_pos.z - 0.36), seed=70 + idx)
        jaw.rotation_euler = (0.28, 0, yaw)

        # Swept Dragon Horns & Glowing Eyes
        for side in (-1, 1):
            make_tube_along_points(f"HeadHorn_{idx}_{side}", [
                (head_pos + Vector((side * 0.32, -0.05, 0.36)), 0.12),
                (head_pos + Vector((side * 0.58, -0.58, 0.78)), 0.06),
                (head_pos + Vector((side * 0.72, -1.05, 1.05)), 0.015),
            ], 8, mat_horns)

            make_organic_blob(f"Eye_{idx}_{side}", 0.12, 1, 0.02, (1.0, 1.2, 0.8), mat_eye,
                              (head_pos.x + side * 0.38, head_pos.y + 0.72, head_pos.z + 0.24), seed=1)

    export_glb("boss_serpent.glb")


# =====================================================================
# 4. FOREST IMP & CORRUPTED WOLF
# =====================================================================
def build_imp():
    reset_scene()
    mat_skin = make_mat("ImpSkin", (0.42, 0.12, 0.16), roughness=0.68)
    mat_cloth = make_mat("ImpCloth", (0.16, 0.11, 0.09), roughness=0.9)
    mat_horn = make_mat("ImpHorn", (0.12, 0.08, 0.09), roughness=0.4)
    mat_eye = make_mat("ImpEye", (1.0, 0.65, 0.12), roughness=0.1, emission=(1.0, 0.6, 0.08), emission_strength=4.5)

    # Hunched muscular goblin-imp torso
    make_organic_blob("ImpTorso", 0.42, 2, 0.10, (0.95, 0.82, 1.25), mat_skin, (0, 0.05, 0.92), seed=14)
    make_organic_blob("ImpCloth", 0.44, 1, 0.08, (1.0, 0.9, 0.55), mat_cloth, (0, 0.0, 0.55), seed=15)
    make_organic_blob("ImpHead", 0.30, 2, 0.08, (1.0, 1.05, 0.95), mat_skin, (0, 0.16, 1.52), seed=16)

    for side in (-1, 1):
        # Arms with long claws
        make_tube_along_points(f"ImpArm_{side}", [
            (Vector((side * 0.38, 0.08, 1.22)), 0.11),
            (Vector((side * 0.58, 0.24, 0.88)), 0.09),
            (Vector((side * 0.52, 0.42, 0.58)), 0.07),
        ], 8, mat_skin)
        # Legs
        make_tube_along_points(f"ImpLeg_{side}", [
            (Vector((side * 0.22, 0.0, 0.52)), 0.12),
            (Vector((side * 0.26, -0.06, 0.24)), 0.09),
            (Vector((side * 0.24, 0.06, 0.02)), 0.08),
        ], 8, mat_skin)
        # Curved horns & bat ears
        make_tube_along_points(f"ImpHorn_{side}", [
            (Vector((side * 0.16, 0.18, 1.74)), 0.07),
            (Vector((side * 0.28, 0.08, 2.02)), 0.03),
            (Vector((side * 0.22, -0.04, 2.18)), 0.01),
        ], 7, mat_horn)
        make_organic_blob(f"ImpEye_{side}", 0.065, 1, 0.02, (1.1, 0.8, 0.8), mat_eye,
                          (side * 0.12, 0.42, 1.56), seed=1)

    export_glb("imp.glb")


def build_wolf():
    reset_scene()
    mat_fur = make_mat("WolfFur", (0.16, 0.14, 0.20), roughness=0.88)
    mat_ruff = make_mat("WolfRuff", (0.24, 0.20, 0.28), roughness=0.92)
    mat_shard = make_mat("CorruptShard", (0.85, 0.14, 0.35), roughness=0.2, emission=(0.95, 0.12, 0.28), emission_strength=3.5)
    mat_eye = make_mat("WolfEye", (1.0, 0.2, 0.15), roughness=0.1, emission=(1.0, 0.18, 0.12), emission_strength=5.0)

    # Muscular wolf body + thick furry shoulder ruff
    make_organic_blob("WolfBody", 0.52, 2, 0.07, (0.78, 1.65, 0.82), mat_fur, (0, 0.0, 0.88), seed=21)
    make_organic_blob("WolfRuff", 0.48, 2, 0.14, (0.95, 0.95, 0.92), mat_ruff, (0, 0.58, 1.04), seed=22)
    make_organic_blob("WolfHead", 0.32, 2, 0.06, (0.88, 1.35, 0.85), mat_fur, (0, 1.08, 1.18), seed=23)

    # Bushy tail
    make_tube_along_points("WolfTail", [
        (Vector((0, -0.78, 0.95)), 0.14),
        (Vector((0, -1.25, 0.82)), 0.18),
        (Vector((0, -1.58, 0.65)), 0.06),
    ], 8, mat_ruff)

    # 4 legs
    for sx in (-1, 1):
        for sy in (-1, 1):
            make_tube_along_points(f"WolfLeg_{sx}_{sy}", [
                (Vector((sx * 0.28, sy * 0.55, 0.72)), 0.12),
                (Vector((sx * 0.28, sy * 0.50, 0.36)), 0.09),
                (Vector((sx * 0.28, sy * 0.56, 0.02)), 0.07),
            ], 8, mat_fur)

    # Glowing corruption shards along spine
    for i, y_pos in enumerate([0.2, -0.15, -0.48]):
        make_tube_along_points(f"WolfShard_{i}", [
            (Vector((0, y_pos, 1.24)), 0.09),
            (Vector((0, y_pos - 0.12, 1.62 - i * 0.08)), 0.015),
        ], 5, mat_shard)

    # Pointed ears & glowing eyes
    for side in (-1, 1):
        make_tube_along_points(f"WolfEar_{side}", [
            (Vector((side * 0.18, 0.96, 1.38)), 0.08),
            (Vector((side * 0.24, 0.92, 1.66)), 0.015),
        ], 6, mat_fur)
        make_organic_blob(f"WolfEye_{side}", 0.055, 1, 0.02, (1, 1, 1), mat_eye, (side * 0.14, 1.38, 1.24))

    export_glb("wolf.glb")


# =====================================================================
# 5. AUTHENTIC SLAVIC IZBA (LOG CABIN WITH INTERLOCKING LOGS & PORCH)
# =====================================================================
def build_izba():
    reset_scene()
    mat_log = make_mat("IzbaLog", (0.34, 0.21, 0.11), roughness=0.86)
    mat_log_dark = make_mat("IzbaLogDark", (0.22, 0.13, 0.07), roughness=0.9)
    mat_roof = make_mat("IzbaRoof", (0.20, 0.12, 0.08), roughness=0.88)
    mat_stone = make_mat("IzbaStone", (0.35, 0.36, 0.39), roughness=0.92)
    mat_trim = make_mat("IzbaTrim", (0.62, 0.44, 0.22), roughness=0.72)
    mat_window = make_mat("IzbaWindow", (1.0, 0.78, 0.35), roughness=0.15, emission=(1.0, 0.72, 0.24), emission_strength=3.6)

    # Stone foundation
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(7.4, 6.4, 0.65), verts=bm.verts)
    create_mesh_obj("Foundation", bm, mat_stone, (0, 0, 0.32))

    # Interlocking Horizontal Timber Logs ("Сруб в чашу" with protruding ends!)
    w, d = 6.8, 5.8
    log_r = 0.26
    num_courses = 8
    for c in range(num_courses):
        z = 0.75 + c * 0.44
        # Front & Back logs
        for y in (-d / 2, d / 2):
            make_tube_along_points(f"LogFB_{c}_{y}", [
                (Vector((-w / 2 - 0.55, y, z)), log_r),
                (Vector((w / 2 + 0.55, y, z)), log_r),
            ], 10, mat_log if c % 2 == 0 else mat_log_dark)
        # Left & Right logs (offset vertically by half log)
        for x in (-w / 2, w / 2):
            make_tube_along_points(f"LogLR_{c}_{x}", [
                (Vector((x, -d / 2 - 0.55, z + 0.22)), log_r),
                (Vector((x, d / 2 + 0.55, z + 0.22)), log_r),
            ], 10, mat_log_dark if c % 2 == 0 else mat_log)

    # Solid inner wall core so no light leaks between logs
    bm_core = bmesh.new()
    bmesh.ops.create_cube(bm_core, size=1.0)
    bmesh.ops.scale(bm_core, vec=(w - 0.2, d - 0.2, 3.6), verts=bm_core.verts)
    create_mesh_obj("InnerCore", bm_core, mat_log_dark, (0, 0, 2.45))

    # Gable Roof (Two Steep Pitched Slopes + Carved Ridge Beam "Конёк")
    bm_roof = bmesh.new()
    # Triangle gables front/back + steep pitched slopes
    ridge_z = 6.9
    eave_z = 4.15
    overhang_x = w / 2 + 1.05
    overhang_y = d / 2 + 1.05

    # Left slope slab
    for side in (-1, 1):
        bm_s = bmesh.new()
        v0 = bm_s.verts.new((0, -overhang_y, ridge_z))
        v1 = bm_s.verts.new((0, overhang_y, ridge_z))
        v2 = bm_s.verts.new((side * overhang_x, overhang_y, eave_z))
        v3 = bm_s.verts.new((side * overhang_x, -overhang_y, eave_z))
        bm_s.faces.new((v0, v1, v2, v3) if side == 1 else (v3, v2, v1, v0))
        obj_s = create_mesh_obj(f"RoofSlope_{side}", bm_s, mat_roof)
        sol = obj_s.modifiers.new("Solid", 'SOLIDIFY')
        sol.thickness = 0.28

    # Gable triangular walls
    for y in (-d / 2, d / 2):
        bm_g = bmesh.new()
        g0 = bm_g.verts.new((-w / 2, y, 4.2))
        g1 = bm_g.verts.new((w / 2, y, 4.2))
        g2 = bm_g.verts.new((0, y, ridge_z - 0.1))
        bm_g.faces.new((g0, g1, g2))
        obj_g = create_mesh_obj(f"Gable_{y}", bm_g, mat_log)
        sol = obj_g.modifiers.new("Solid", 'SOLIDIFY')
        sol.thickness = 0.35

    # Carved Ridge Beam ("Конёк")
    make_tube_along_points("RidgeBeam", [
        (Vector((0, -overhang_y - 0.45, ridge_z + 0.18)), 0.22),
        (Vector((0, overhang_y + 0.45, ridge_z + 0.18)), 0.22),
    ], 10, mat_trim)

    # Stone Chimney
    bm_ch = bmesh.new()
    bmesh.ops.create_cube(bm_ch, size=1.0)
    bmesh.ops.scale(bm_ch, vec=(1.05, 1.05, 2.8), verts=bm_ch.verts)
    create_mesh_obj("Chimney", bm_ch, mat_stone, (1.55, -0.6, 6.2))

    # Glowing Slavic Windows with Carved Frames ("Наличники")
    for wx, wy, rot_z in [(-1.3, d / 2 + 0.26, 0), (w / 2 + 0.26, 0.0, math.pi / 2)]:
        bm_w = bmesh.new()
        bmesh.ops.create_cube(bm_w, size=1.0)
        bmesh.ops.scale(bm_w, vec=(1.15, 0.12, 1.25), verts=bm_w.verts)
        create_mesh_obj(f"Window_{wx}", bm_w, mat_window, (wx, wy, 2.5), (0, 0, rot_z))

        bm_f = bmesh.new()
        bmesh.ops.create_cube(bm_f, size=1.0)
        bmesh.ops.scale(bm_f, vec=(1.42, 0.16, 0.22), verts=bm_f.verts)
        create_mesh_obj(f"WinCap_{wx}", bm_f, mat_trim, (wx, wy, 3.22), (0, 0, rot_z))

    # Front Wooden Door + Porch Steps
    bm_d = bmesh.new()
    bmesh.ops.create_cube(bm_d, size=1.0)
    bmesh.ops.scale(bm_d, vec=(1.45, 0.22, 2.55), verts=bm_d.verts)
    create_mesh_obj("Door", bm_d, mat_log_dark, (1.6, d / 2 + 0.24, 1.95))

    bm_p = bmesh.new()
    bmesh.ops.create_cube(bm_p, size=1.0)
    bmesh.ops.scale(bm_p, vec=(2.4, 1.8, 0.45), verts=bm_p.verts)
    create_mesh_obj("Porch", bm_p, mat_trim, (1.6, d / 2 + 1.15, 0.35))

    export_glb("izba.glb")


# =====================================================================
# 6. STYLIZED WOW / AION TREES, MOSSY BOULDER & CARVED RUNE PILLAR
# =====================================================================
def build_tree_pine():
    reset_scene()
    mat_bark = make_mat("PineBark", (0.26, 0.17, 0.10), roughness=0.92)
    mat_foliage = make_mat("PineFoliage", (0.11, 0.28, 0.16), roughness=0.84)
    mat_foliage_tip = make_mat("PineFoliageTip", (0.18, 0.38, 0.20), roughness=0.82)

    # Gnarled curved trunk with root flare
    make_tube_along_points("PineTrunk", [
        (Vector((0.0, 0.0, -0.15)), 0.52),
        (Vector((0.06, 0.04, 1.2)), 0.34),
        (Vector((-0.08, 0.10, 2.8)), 0.26),
        (Vector((0.05, -0.04, 4.6)), 0.18),
        (Vector((0.0, 0.0, 6.4)), 0.08),
    ], 10, mat_bark, noise_amp=0.10, seed=101)

    # Exposed gnarled roots
    for i in range(4):
        a = (i / 4) * math.tau + 0.3
        make_tube_along_points(f"Root_{i}", [
            (Vector((math.cos(a) * 0.28, math.sin(a) * 0.28, 0.45)), 0.18),
            (Vector((math.cos(a) * 0.85, math.sin(a) * 0.85, -0.08)), 0.06),
        ], 6, mat_bark)

    # Layered organic boughs & stylized WoW foliage clusters (NOT cones!)
    rng = random.Random(202)
    tiers = [
        (2.4, 2.1, 6, 1.15),
        (3.8, 1.65, 5, 1.05),
        (5.1, 1.15, 4, 0.92),
        (6.2, 0.45, 3, 0.78),
    ]
    for t_idx, (z, spread, count, blob_r) in enumerate(tiers):
        for i in range(count):
            a = (i / count) * math.tau + t_idx * 0.65
            bx = math.cos(a) * spread
            by = math.sin(a) * spread
            # Branch wood
            make_tube_along_points(f"Branch_{t_idx}_{i}", [
                (Vector((0, 0, z + 0.2)), 0.11),
                (Vector((bx * 0.85, by * 0.85, z - 0.15)), 0.045),
            ], 6, mat_bark)
            # Layered organic foliage pad
            mat_use = mat_foliage_tip if t_idx >= 2 else mat_foliage
            make_organic_blob(
                f"Foliage_{t_idx}_{i}",
                blob_r,
                subdivisions=2,
                noise=0.22,
                scale=(1.25, 1.25, 0.58),
                mat=mat_use,
                location=(bx, by, z + rng.uniform(-0.15, 0.2)),
                seed=t_idx * 17 + i
            )
    # Crown top
    make_organic_blob("CrownTop", 0.95, 2, 0.2, (1.0, 1.0, 1.2), mat_foliage_tip, (0, 0, 6.85), seed=99)
    export_glb("tree_pine.glb")


def build_tree_birch():
    reset_scene()
    mat_birch = make_mat("BirchBark", (0.82, 0.79, 0.73), roughness=0.82)
    mat_gold_leaf = make_mat("AutumnGold", (0.78, 0.45, 0.14), roughness=0.78)
    mat_amber_leaf = make_mat("AutumnAmber", (0.62, 0.24, 0.10), roughness=0.80)

    # Graceful slightly curved Slavic birch trunk
    make_tube_along_points("BirchTrunk", [
        (Vector((0, 0, -0.1)), 0.34),
        (Vector((0.12, 0.05, 1.6)), 0.24),
        (Vector((-0.05, 0.16, 3.4)), 0.17),
        (Vector((0.10, 0.08, 4.9)), 0.10),
    ], 10, mat_birch, noise_amp=0.06, seed=303)

    # Spreading branches + lush golden autumn canopy clusters
    clusters = [
        (0.0, 0.1, 5.4, 1.35, mat_gold_leaf),
        (-1.25, 0.65, 4.5, 1.15, mat_amber_leaf),
        (1.25, -0.45, 4.7, 1.2, mat_gold_leaf),
        (0.35, 1.15, 4.4, 1.05, mat_gold_leaf),
        (-0.55, -1.05, 4.3, 1.1, mat_amber_leaf),
    ]
    for i, (cx, cy, cz, rad, mat) in enumerate(clusters):
        make_tube_along_points(f"BirchBranch_{i}", [
            (Vector((0, 0.08, 3.3)), 0.09),
            (Vector((cx * 0.75, cy * 0.75, cz - 0.35)), 0.04),
        ], 6, mat_birch)
        make_organic_blob(f"BirchLeaf_{i}", rad, 2, 0.22, (1.15, 1.15, 0.85), mat, (cx, cy, cz), seed=310 + i)

    export_glb("tree_birch.glb")


def build_rock_mossy():
    reset_scene()
    mat_rock = make_mat("MossyStone", (0.32, 0.34, 0.38), roughness=0.90)
    mat_moss = make_mat("RockMoss", (0.20, 0.36, 0.17), roughness=0.95)

    # Multi-faceted craggy stylized boulder + moss cap
    make_organic_blob("BoulderMain", 1.25, 2, 0.26, (1.25, 0.95, 0.85), mat_rock, (0, 0, 0.65), seed=401)
    make_organic_blob("BoulderSide", 0.75, 2, 0.24, (1.1, 1.2, 0.72), mat_rock, (0.85, 0.35, 0.35), seed=402)
    make_organic_blob("MossCap", 0.92, 2, 0.16, (1.15, 0.9, 0.32), mat_moss, (-0.08, 0.04, 1.28), seed=403)
    export_glb("rock_mossy.glb")


def build_shrine_pillar():
    reset_scene()
    mat_stone = make_mat("AncientStone", (0.34, 0.35, 0.40), roughness=0.85)
    mat_rune = make_mat("GlowingRune", (0.30, 0.85, 1.0), roughness=0.2, emission=(0.25, 0.82, 1.0), emission_strength=3.8)

    # Weathered carved Slavic stone obelisk / pillar with beveled plinth & glowing rune bands
    make_lathe("PillarBase", [(1.05, 0.0), (1.02, 0.45), (0.82, 0.68), (0.68, 0.85)], 8, mat_stone)
    make_lathe("PillarShaft", [(0.68, 0.82), (0.62, 2.8), (0.54, 4.6), (0.72, 4.95), (0.68, 5.25), (0.35, 5.55)], 8, mat_stone)
    make_lathe("RuneBand1", [(0.66, 2.2), (0.69, 2.38), (0.66, 2.55)], 8, mat_rune)
    make_lathe("RuneBand2", [(0.60, 3.6), (0.63, 3.76), (0.60, 3.92)], 8, mat_rune)
    export_glb("shrine_pillar.glb")


if __name__ == "__main__":
    print("=== Building Broak Danger Soul Stylized 3D Assets in Blender ===")
    build_hero()
    build_hermit()
    build_boss_serpent()
    build_imp()
    build_wolf()
    build_izba()
    build_tree_pine()
    build_tree_birch()
    build_rock_mossy()
    build_shrine_pillar()
    print("=== All 10 GLB Assets Exported Successfully! ===")
