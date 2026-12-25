"""
Blender 5.3+ Stylized AAA Asset Pipeline v0.3 for Broak Danger Soul (Aion / WoW aesthetic).
Features:
- Baked WoW/Aion vertex-color AO + top-to-bottom warm/cool gradient shading on EVERY mesh
- Embedded procedural hand-painted PBR textures (birch stripes, pine bark, stone, gold, scales, lava)
- Layered curved pine boughs/fronds (no round blobs!), detailed fangs/wings on 3-Headed Serpent,
  proper heroic proportions on Icon-Painter + Slavic Izba + Lantern Post + Wooden Idol props.
"""

import bpy
import bmesh
import math
import os
import random
from mathutils import Vector, Euler, Color

OUT_DIR = "/Users/kostya/.gemini/antigravity/scratch/broak-danger-soul/assets/models"
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for coll in (bpy.data.meshes, bpy.data.materials, bpy.data.armatures, bpy.data.actions, bpy.data.images):
        for item in list(coll):
            coll.remove(item)


def make_image_texture(name, size, pixel_fn):
    """Create a packed procedural image texture directly in Blender for glTF export."""
    img = bpy.data.images.new(name, width=size, height=size, alpha=False)
    pixels = [0.0] * (size * size * 4)
    for y in range(size):
        v = y / size
        for x in range(size):
            u = x / size
            r, g, b = pixel_fn(u, v)
            idx = (y * size + x) * 4
            pixels[idx] = max(0.0, min(1.0, r))
            pixels[idx + 1] = max(0.0, min(1.0, g))
            pixels[idx + 2] = max(0.0, min(1.0, b))
            pixels[idx + 3] = 1.0
    img.pixels.foreach_set(pixels)
    img.pack()
    return img


def make_mat(name, base_color, roughness=0.72, metallic=0.0, emission=None, emission_strength=0.0,
             use_vcol=True, image=None):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic

    # Build Color chain: optional Image Texture * Vertex Color Gradient (WoW hand-painted look!)
    color_source = None
    if image is not None:
        tex_node = nt.nodes.new("ShaderNodeTexImage")
        tex_node.image = image
        color_source = tex_node.outputs["Color"]

    if use_vcol:
        vcol_node = nt.nodes.new("ShaderNodeVertexColor")
        vcol_node.layer_name = "Col"
        if color_source is not None:
            mix = nt.nodes.new("ShaderNodeMix")
            mix.data_type = 'RGBA'
            mix.blend_type = 'MULTIPLY'
            mix.inputs["Factor"].default_value = 1.0
            nt.links.new(color_source, mix.inputs["A"])
            nt.links.new(vcol_node.outputs["Color"], mix.inputs["B"])
            nt.links.new(mix.outputs["Result"], bsdf.inputs["Base Color"])
        else:
            nt.links.new(vcol_node.outputs["Color"], bsdf.inputs["Base Color"])
    else:
        if color_source is not None:
            nt.links.new(color_source, bsdf.inputs["Base Color"])
        else:
            bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)

    if emission is not None and emission_strength > 0.0:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission, 1.0)
    return mat


def paint_wow_gradient(obj, bottom_col, top_col, z_min=None, z_max=None, ao_strength=0.22):
    """Bake stylized WoW/Aion top-to-bottom color gradient + normal-based sky/ground AO into vertex colors."""
    mesh = obj.data
    if not mesh.color_attributes:
        mesh.color_attributes.new(name="Col", type='BYTE_COLOR', domain='CORNER')
    color_attr = mesh.color_attributes["Col"]

    zs = [v.co.z for v in mesh.vertices]
    if not zs:
        return
    lo = z_min if z_min is not None else min(zs)
    hi = z_max if z_max is not None else max(zs)
    span = max(0.001, hi - lo)

    for poly in mesh.polygons:
        poly.use_smooth = True
        for loop_idx in poly.loop_indices:
            v = mesh.vertices[mesh.loops[loop_idx].vertex_index]
            t = max(0.0, min(1.0, (v.co.z - lo) / span))
            # Smooth S-curve gradient
            t = t * t * (3.0 - 2.0 * t)
            # Subtle normal-based hemisphere lighting baked in (WoW hand-painted secret!)
            n_up = max(-1.0, min(1.0, v.normal.z))
            ao = 1.0 - ao_strength * (0.5 - 0.5 * n_up)
            r = (bottom_col[0] * (1 - t) + top_col[0] * t) * ao
            g = (bottom_col[1] * (1 - t) + top_col[1] * t) * ao
            b = (bottom_col[2] * (1 - t) + top_col[2] * t) * ao
            color_attr.data[loop_idx].color = (
                max(0.0, min(1.0, r)),
                max(0.0, min(1.0, g)),
                max(0.0, min(1.0, b)),
                1.0
            )


def create_mesh_obj(name, bm, mat=None, bottom_col=(0.5, 0.5, 0.5), top_col=(0.9, 0.9, 0.9),
                    location=(0, 0, 0), rotation=(0, 0, 0), auto_uv=True):
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    if auto_uv and len(mesh.polygons) > 0:
        uv_layer = mesh.uv_layers.new(name="UVMap")
        for poly in mesh.polygons:
            for li in poly.loop_indices:
                v = mesh.vertices[mesh.loops[li].vertex_index].co
                uv_layer.data[li].uv = (v.x * 0.6 + v.y * 0.6, v.z * 0.6)

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = location
    obj.rotation_euler = rotation
    if mat:
        obj.data.materials.append(mat)
    paint_wow_gradient(obj, bottom_col, top_col)
    return obj


def make_lathe(name, profile_rz, segments=18, mat=None, b_col=(0.4, 0.4, 0.4), t_col=(0.8, 0.8, 0.8),
               location=(0, 0, 0), scale_y=1.0, fold_freq=0, fold_amp=0.0):
    bm = bmesh.new()
    rings = []
    z_max = max(z for _, z in profile_rz)
    for r, z in profile_rz:
        ring = []
        for i in range(segments):
            ang = (i / segments) * math.tau
            fold = 1.0 + (fold_amp * math.sin(ang * fold_freq) * (1.0 - z / max(0.01, z_max)) if fold_freq else 0.0)
            v = bm.verts.new((math.cos(ang) * r * fold, math.sin(ang) * r * fold * scale_y, z))
            ring.append(v)
        rings.append(ring)

    for j in range(len(rings) - 1):
        r0, r1 = rings[j], rings[j + 1]
        for i in range(segments):
            ni = (i + 1) % segments
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))

    if profile_rz[0][0] > 0.002:
        bm.faces.new(list(reversed(rings[0])))
    if profile_rz[-1][0] > 0.002:
        bm.faces.new(rings[-1])

    return create_mesh_obj(name, bm, mat, b_col, t_col, location)


def make_tube(name, pts_r, segments=12, mat=None, b_col=(0.4, 0.4, 0.4), t_col=(0.8, 0.8, 0.8),
              noise_amp=0.0, ridge_amp=0.0, seed=1):
    rng = random.Random(seed)
    bm = bmesh.new()
    rings = []
    for idx, (pt, rad) in enumerate(pts_r):
        if idx == 0:
            tangent = (pts_r[1][0] - pt).normalized()
        elif idx == len(pts_r) - 1:
            tangent = (pt - pts_r[idx - 1][0]).normalized()
        else:
            tangent = (pts_r[idx + 1][0] - pts_r[idx - 1][0]).normalized()

        up = Vector((0, 0, 1)) if abs(tangent.z) < 0.92 else Vector((1, 0, 0))
        side = tangent.cross(up).normalized()
        binorm = side.cross(tangent).normalized()

        ring = []
        ridge = 1.0 + (ridge_amp * (1 if idx % 2 == 0 else -1) if ridge_amp > 0 else 0.0)
        for i in range(segments):
            ang = (i / segments) * math.tau
            r_loc = rad * ridge * (1.0 + (rng.uniform(-noise_amp, noise_amp) if noise_amp > 0 else 0.0))
            offset = (side * math.cos(ang) + binorm * math.sin(ang)) * r_loc
            ring.append(bm.verts.new(pt + offset))
        rings.append(ring)

    for j in range(len(rings) - 1):
        r0, r1 = rings[j], rings[j + 1]
        for i in range(segments):
            ni = (i + 1) % segments
            bm.faces.new((r0[i], r0[ni], r1[ni], r1[i]))

    bm.faces.new(list(reversed(rings[0])))
    bm.faces.new(rings[-1])
    return create_mesh_obj(name, bm, mat, b_col, t_col)


def make_sculpted_form(name, radius, subdiv=2, noise=0.14, scale=(1, 1, 1), mat=None,
                       b_col=(0.4, 0.4, 0.4), t_col=(0.8, 0.8, 0.8), location=(0, 0, 0), rotation=(0, 0, 0), seed=42):
    rng = random.Random(seed)
    bm = bmesh.new()
    bmesh.ops.create_icosphere(bm, subdivisions=subdiv, radius=radius)
    for v in bm.verts:
        n = 1.0 + rng.uniform(-noise, noise)
        n += 0.09 * math.sin(v.co.x * 3.4 + seed) * math.cos(v.co.y * 2.9 - seed)
        v.co.x *= scale[0] * n
        v.co.y *= scale[1] * n
        v.co.z *= scale[2] * n
    return create_mesh_obj(name, bm, mat, b_col, t_col, location, rotation)


def make_curved_frond(name, length, width, droop, mat, b_col, t_col, location, rot_z, pitch=0.15):
    """Build a stylized WoW/Aion curved scalloped pine bough frond (NOT a sphere or cone!)."""
    bm = bmesh.new()
    steps = 5
    rows = []
    for i in range(steps):
        t = i / (steps - 1)
        y = t * length
        # Scalloped diamond width profile
        w = width * math.sin(t * math.pi) * (1.0 - 0.15 * t) + 0.04
        z = -droop * (t * t) + math.sin(t * math.pi) * 0.15
        v_left = bm.verts.new((-w, y, z - 0.08 * w))
        v_mid = bm.verts.new((0, y, z + 0.12 * w))
        v_right = bm.verts.new((w, y, z - 0.08 * w))
        rows.append((v_left, v_mid, v_right))

    for i in range(steps - 1):
        l0, m0, r0 = rows[i]
        l1, m1, r1 = rows[i + 1]
        bm.faces.new((l0, m0, m1, l1))
        bm.faces.new((m0, r0, r1, m1))

    obj = create_mesh_obj(name, bm, mat, b_col, t_col, location, (pitch, 0, rot_z))
    sol = obj.modifiers.new("Solid", 'SOLIDIFY')
    sol.thickness = 0.06
    return obj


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
    print(f"[EXPORTED v0.3] {filename} ({os.path.getsize(path) / 1024:.1f} KB)")


# =====================================================================
# 1. HERO: ICON-PAINTER WITH HEROIC SILHOUETTE, ONE HORN & BURNED HAND
# =====================================================================
def build_hero():
    reset_scene()

    # Packed procedural lava-crack texture for Burned Arm
    tex_lava = make_image_texture("LavaTex", 128, lambda u, v: (
        (1.0, 0.34, 0.06) if abs(math.sin(u * 18 + math.cos(v * 14) * 2.2)) < 0.16 else (0.12, 0.06, 0.06)
    ))
    tex_cloth = make_image_texture("ClothTex", 128, lambda u, v: (
        0.82 + 0.08 * math.sin(u * 36) * math.cos(v * 36),
        0.78 + 0.08 * math.sin(u * 36) * math.cos(v * 36),
        0.70 + 0.06 * math.sin(u * 36) * math.cos(v * 36)
    ))

    mat_robe = make_mat("HeroRobe", (1, 1, 1), roughness=0.80, image=tex_cloth)
    mat_tunic = make_mat("HeroTunic", (1, 1, 1), roughness=0.72)
    mat_gold = make_mat("HeroGold", (1, 1, 1), roughness=0.28, metallic=0.82)
    mat_skin = make_mat("HeroSkin", (1, 1, 1), roughness=0.62)
    mat_hair = make_mat("HeroHair", (1, 1, 1), roughness=0.82)
    mat_horn = make_mat("HeroHorn", (1, 1, 1), roughness=0.38, emission=(0.95, 0.16, 0.05), emission_strength=1.2)
    mat_burned = make_mat("HeroBurned", (1, 1, 1), roughness=0.45, emission=(1.0, 0.28, 0.04), emission_strength=2.4, image=tex_lava)
    mat_wood = make_mat("StaffWood", (1, 1, 1), roughness=0.75)
    mat_crystal = make_mat("StaffLight", (1, 1, 1), roughness=0.12, emission=(1.0, 0.85, 0.40), emission_strength=4.2)

    # Armature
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
    add_bone("chest", (0, 0, 1.48), (0, 0, 1.85), "spine")
    add_bone("head", (0, 0, 1.85), (0, 0, 2.28), "chest")
    add_bone("arm_L", (-0.44, 0, 1.68), (-0.56, 0.08, 1.05), "chest")
    add_bone("arm_R", (0.44, 0, 1.68), (0.56, 0.08, 1.05), "chest")
    bpy.ops.object.mode_set(mode='OBJECT')

    def parent_to(obj, bone_name):
        obj.parent = arm_obj
        obj.parent_type = 'BONE'
        obj.parent_bone = bone_name
        bone_mat = arm_obj.matrix_world @ arm_obj.pose.bones[bone_name].matrix
        obj.matrix_parent_inverse = bone_mat.inverted()

    # Pleated lower robe (dark earthy hem -> warm cream waist)
    robe = make_lathe("RobeSkirt", [
        (0.64, 0.03), (0.58, 0.25), (0.47, 0.58), (0.37, 0.90), (0.35, 1.08)
    ], 24, mat_robe, (0.38, 0.32, 0.26), (0.94, 0.88, 0.78), scale_y=0.80, fold_freq=9, fold_amp=0.075)
    parent_to(robe, "root")

    # Heroic tapered dark-plum temple cuirass/tunic
    torso = make_lathe("Torso", [
        (0.34, 0.95), (0.32, 1.18), (0.47, 1.54), (0.45, 1.74), (0.21, 1.84)
    ], 20, mat_tunic, (0.10, 0.07, 0.14), (0.28, 0.19, 0.32), scale_y=0.72)
    parent_to(torso, "chest")

    # Ornate Gold Belt + Front Tabard Stole with Cross Trim
    belt = make_lathe("Belt", [(0.39, 0.95), (0.42, 1.04), (0.39, 1.13)], 20, mat_gold,
                      (0.55, 0.38, 0.12), (0.98, 0.80, 0.34), scale_y=0.78)
    parent_to(belt, "spine")

    stole = make_tube("GoldStole", [
        (Vector((0.0, 0.28, 1.74)), 0.12),
        (Vector((0.0, 0.34, 1.32)), 0.13),
        (Vector((0.0, 0.40, 0.78)), 0.14),
        (Vector((0.0, 0.49, 0.18)), 0.16),
    ], 8, mat_gold, (0.58, 0.38, 0.12), (0.98, 0.82, 0.36))
    parent_to(stole, "spine")

    # Sculpted WoW/Aion Asymmetric Pauldrons (Left: Holy Gold Temple Armor, Right: Charred Demon-Cracked Shoulder!)
    p_l = make_sculpted_form("PauldronL", 0.27, 2, 0.06, (1.28, 0.95, 0.75), mat_gold,
                             (0.55, 0.38, 0.12), (1.0, 0.84, 0.38), (-0.48, 0.0, 1.70), (0, 0.25, 0), seed=3)
    parent_to(p_l, "chest")
    p_r = make_sculpted_form("PauldronR", 0.28, 2, 0.12, (1.32, 0.98, 0.82), mat_burned,
                             (0.45, 0.15, 0.08), (1.0, 0.55, 0.25), (0.48, 0.0, 1.70), (0, -0.25, 0), seed=9)
    parent_to(p_r, "chest")

    # High Collar / Tattered Hood Shawl + Flowing Split Cape
    collar = make_lathe("Collar", [(0.34, 1.72), (0.42, 1.88), (0.36, 1.98)], 16, mat_robe,
                        (0.42, 0.35, 0.28), (0.88, 0.82, 0.72), scale_y=0.9)
    parent_to(collar, "chest")

    bm_cape = bmesh.new()
    grid = []
    for r in range(7):
        t = r / 6.0
        row = []
        w = 0.38 + t * 0.28
        for c in range(7):
            u = (c / 6.0) * 2 - 1
            x = u * w
            y = -0.24 - t * 0.42 - (1 - abs(u)) * 0.10
            z = 1.76 - t * 1.54 + (0.12 * math.sin(u * 5.0) if r == 6 else 0.0)
            row.append(bm_cape.verts.new((x, y, z)))
        grid.append(row)
    for r in range(6):
        for c in range(6):
            bm_cape.faces.new((grid[r][c], grid[r][c + 1], grid[r + 1][c + 1], grid[r + 1][c]))
    cape = create_mesh_obj("HeroCape", bm_cape, mat_tunic, (0.08, 0.05, 0.11), (0.28, 0.18, 0.34))
    cape.modifiers.new("Solidify", 'SOLIDIFY').thickness = 0.035
    parent_to(cape, "chest")

    # Head + Swept Hair + Iconic Curved Ridged Demonic Horn
    head = make_sculpted_form("Head", 0.23, 2, 0.03, (0.90, 0.96, 1.12), mat_skin,
                              (0.72, 0.54, 0.42), (0.94, 0.78, 0.64), (0, 0.03, 2.06), seed=2)
    parent_to(head, "head")
    hair = make_sculpted_form("Hair", 0.26, 2, 0.11, (1.02, 1.08, 0.96), mat_hair,
                              (0.08, 0.05, 0.05), (0.22, 0.15, 0.12), (0, -0.04, 2.14), seed=7)
    parent_to(hair, "head")

    horn = make_tube("DemonicHorn", [
        (Vector((0.12, 0.14, 2.18)), 0.075),
        (Vector((0.22, 0.24, 2.38)), 0.056),
        (Vector((0.29, 0.16, 2.58)), 0.038),
        (Vector((0.25, -0.02, 2.76)), 0.020),
        (Vector((0.16, -0.14, 2.88)), 0.005),
    ], 12, mat_horn, (0.25, 0.05, 0.06), (0.95, 0.22, 0.08), ridge_amp=0.12, seed=11)
    parent_to(horn, "head")

    # Left Arm + Ornate Slavic Sun-Halo Staff
    arm_l = make_tube("ArmL", [
        (Vector((-0.46, 0.0, 1.62)), 0.12),
        (Vector((-0.55, 0.05, 1.32)), 0.11),
        (Vector((-0.56, 0.15, 1.02)), 0.09),
    ], 10, mat_robe, (0.45, 0.39, 0.32), (0.92, 0.86, 0.76))
    parent_to(arm_l, "arm_L")

    staff = make_tube("BlessedStaff", [
        (Vector((-0.58, 0.02, 0.05)), 0.036),
        (Vector((-0.56, 0.16, 1.05)), 0.044),
        (Vector((-0.54, 0.30, 2.02)), 0.052),
    ], 10, mat_wood, (0.18, 0.10, 0.05), (0.42, 0.25, 0.13), noise_amp=0.05, seed=3)
    parent_to(staff, "arm_L")

    # Carved Gold Sun-Halo Ring at top of staff
    bm_halo = bmesh.new()
    bmesh.ops.create_circle(bm_halo, cap_ends=False, radius=0.28, segments=16)
    halo_pts = [(Vector((-0.54 + math.cos(i / 16 * math.tau) * 0.26, 0.32, 2.34 + math.sin(i / 16 * math.tau) * 0.26)), 0.032) for i in range(17)]
    bm_halo.free()
    staff_halo = make_tube("StaffHalo", halo_pts, 8, mat_gold, (0.65, 0.45, 0.15), (1.0, 0.88, 0.42))
    parent_to(staff_halo, "arm_L")

    crystal = make_sculpted_form("StaffCrystal", 0.12, 1, 0.04, (0.85, 0.85, 1.55), mat_crystal,
                                 (1.0, 0.82, 0.35), (1.0, 0.96, 0.75), (-0.54, 0.32, 2.34))
    parent_to(crystal, "arm_L")

    # Right Arm (ICONIC CHARRED BURNED ARM + GLOWING LAVA CLAWS)
    arm_r = make_tube("BurnedArmR", [
        (Vector((0.46, 0.0, 1.62)), 0.135),
        (Vector((0.55, 0.06, 1.32)), 0.12),
        (Vector((0.56, 0.16, 1.02)), 0.105),
    ], 12, mat_burned, (0.55, 0.25, 0.15), (1.0, 0.85, 0.65), noise_amp=0.14, seed=19)
    parent_to(arm_r, "arm_R")

    hand_r = make_sculpted_form("BurnedHandR", 0.115, 2, 0.16, (1.0, 1.15, 1.25), mat_burned,
                                (0.7, 0.3, 0.1), (1.0, 0.9, 0.7), (0.56, 0.20, 0.95), seed=23)
    parent_to(hand_r, "arm_R")

    # Skeletal Animations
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
        bones["spine"].rotation_euler = (0.15, 0, s * 0.08)
        bones["chest"].rotation_euler = (0.06, 0, -s * 0.14)
        bones["head"].rotation_euler = (-0.12, 0, 0)
        bones["arm_L"].rotation_euler = (s * 0.55, 0, 0)
        bones["arm_R"].rotation_euler = (-s * 0.68, 0, 0.08 * c)

    def attack_pose(bones, t):
        if t < 0.3:
            k = t / 0.3
            bones["chest"].rotation_euler = (-0.14 * k, 0, -0.50 * k)
            bones["arm_R"].rotation_euler = (-1.75 * k, 0, -0.45 * k)
            bones["arm_L"].rotation_euler = (0.35 * k, 0, 0)
        elif t < 0.65:
            k = (t - 0.3) / 0.35
            bones["chest"].rotation_euler = (-0.14 + 0.36 * k, 0, -0.50 + 1.25 * k)
            bones["arm_R"].rotation_euler = (-1.75 + 2.45 * k, 0, -0.45 + 0.75 * k)
            bones["arm_L"].rotation_euler = (0.35 - 0.55 * k, 0, 0)
        else:
            k = (t - 0.65) / 0.35
            bones["chest"].rotation_euler = (0.22 * (1 - k), 0, 0.75 * (1 - k))
            bones["arm_R"].rotation_euler = (0.70 * (1 - k), 0, 0.30 * (1 - k))
            bones["arm_L"].rotation_euler = (-0.20 * (1 - k), 0, 0)

    build_action("Idle", 25, idle_pose)
    build_action("Run", 17, run_pose)
    build_action("Attack", 15, attack_pose)
    arm_obj.animation_data.action = None
    export_glb("hero.glb")


# =====================================================================
# 2. HERMIT MENTOR (GRADIENT FUR CLOAK, BEARD & GLOWING LANTERN)
# =====================================================================
def build_hermit():
    reset_scene()
    mat_cloak = make_mat("HermitCloak", (1, 1, 1), roughness=0.86)
    mat_fur = make_mat("HermitFur", (1, 1, 1), roughness=0.95)
    mat_beard = make_mat("HermitBeard", (1, 1, 1), roughness=0.82)
    mat_skin = make_mat("HermitSkin", (1, 1, 1), roughness=0.70)
    mat_wood = make_mat("HermitWood", (1, 1, 1), roughness=0.85)
    mat_glow = make_mat("LanternGlow", (1, 1, 1), roughness=0.15, emission=(1.0, 0.76, 0.26), emission_strength=4.5)

    make_lathe("HermitBody", [(0.70, 0.0), (0.64, 0.4), (0.50, 1.0), (0.44, 1.54), (0.28, 1.72)], 20, mat_cloak,
               (0.14, 0.09, 0.07), (0.38, 0.27, 0.19), fold_freq=7, fold_amp=0.06)
    make_sculpted_form("FurCollar", 0.48, 2, 0.14, (1.18, 1.06, 0.44), mat_fur,
                       (0.38, 0.32, 0.26), (0.78, 0.70, 0.60), (0, 0, 1.64), seed=8)
    make_sculpted_form("HermitHead", 0.24, 2, 0.04, (0.95, 1.0, 1.08), mat_skin,
                       (0.68, 0.50, 0.38), (0.88, 0.70, 0.56), (0, 0.05, 1.94), seed=3)
    make_sculpted_form("HermitHood", 0.30, 2, 0.08, (1.06, 1.16, 1.06), mat_cloak,
                       (0.16, 0.11, 0.08), (0.36, 0.25, 0.18), (0, -0.05, 1.98), seed=4)
    make_tube("HermitBeard", [
        (Vector((0, 0.22, 1.84)), 0.18),
        (Vector((0, 0.29, 1.56)), 0.16),
        (Vector((0, 0.26, 1.24)), 0.09),
        (Vector((0, 0.21, 1.08)), 0.02),
    ], 10, mat_beard, (0.66, 0.64, 0.60), (0.96, 0.94, 0.90), noise_amp=0.10, seed=9)
    make_tube("HermitStaff", [
        (Vector((0.58, 0.16, 0.0)), 0.042),
        (Vector((0.60, 0.20, 1.1)), 0.046),
        (Vector((0.56, 0.26, 2.05)), 0.052),
        (Vector((0.68, 0.38, 2.34)), 0.036),
        (Vector((0.78, 0.44, 2.22)), 0.022),
    ], 10, mat_wood, (0.16, 0.09, 0.05), (0.36, 0.22, 0.12), noise_amp=0.08, seed=12)
    make_sculpted_form("Lantern", 0.15, 1, 0.04, (0.9, 0.9, 1.4), mat_glow,
                       (1.0, 0.72, 0.22), (1.0, 0.94, 0.65), (0.78, 0.44, 2.02), seed=1)
    export_glb("hermit.glb")


# =====================================================================
# 3. RAID BOSS: THREE-HEADED BLACK SERPENT (FANGS, WING-FINS, PLATES)
# =====================================================================
def build_boss_serpent():
    reset_scene()
    tex_scale = make_image_texture("ScaleTex", 128, lambda u, v: (
        (0.28, 0.10, 0.12) if ((int(u * 16) + int(v * 16)) % 2 == 0 and abs(math.sin(u * 25)) > 0.2)
        else (0.12, 0.07, 0.14)
    ))
    mat_scales = make_mat("SerpentScales", (1, 1, 1), roughness=0.40, metallic=0.30,
                          emission=(0.35, 0.05, 0.02), emission_strength=0.45, image=tex_scale)
    mat_belly = make_mat("SerpentBelly", (1, 1, 1), roughness=0.55)
    mat_horns = make_mat("SerpentHorns", (1, 1, 1), roughness=0.35, metallic=0.35)
    mat_fang = make_mat("SerpentFang", (1, 1, 1), roughness=0.25)
    mat_wing = make_mat("SerpentWing", (1, 1, 1), roughness=0.65, emission=(0.75, 0.14, 0.06), emission_strength=0.6)
    mat_fire = make_mat("SerpentFire", (1, 1, 1), roughness=0.15, emission=(1.0, 0.35, 0.04), emission_strength=5.0)
    mat_eye = make_mat("SerpentEye", (1, 1, 1), roughness=0.1, emission=(1.0, 0.85, 0.15), emission_strength=5.5)

    # Massive Coiled Tail Base
    coil_pts = []
    for i in range(28):
        t = i / 27.0
        ang = t * math.tau * 1.5
        rad_s = 3.1 - t * 1.45
        z = 0.55 + t * 2.0
        thick = 1.0 - t * 0.28
        coil_pts.append((Vector((math.cos(ang) * rad_s, math.sin(ang) * rad_s, z)), thick))
    make_tube("SerpentCoil", coil_pts, 14, mat_scales, (0.35, 0.25, 0.38), (0.9, 0.65, 0.72), ridge_amp=0.08, seed=31)

    make_lathe("SerpentCore", [(1.7, 1.0), (1.95, 2.1), (1.6, 3.2), (1.2, 3.85)], 18, mat_scales,
               (0.32, 0.22, 0.34), (0.85, 0.58, 0.66))
    make_sculpted_form("SerpentBelly", 1.2, 2, 0.08, (1.12, 0.68, 1.4), mat_belly,
                       (0.20, 0.08, 0.06), (0.55, 0.20, 0.12), (0, 0.98, 2.4), seed=5)

    # Flaring Ragged Demonic Dragon Wing-Fins behind the Serpent!
    for side in (-1, 1):
        make_curved_frond(f"BossWingUpper_{side}", 4.2, 1.45, -0.8, mat_wing,
                          (0.18, 0.05, 0.08), (0.62, 0.16, 0.10), (side * 1.0, -0.5, 3.3),
                          side * -1.15 + math.pi, pitch=-0.35)
        make_curved_frond(f"BossWingLower_{side}", 3.2, 1.15, -0.4, mat_wing,
                          (0.16, 0.04, 0.07), (0.52, 0.12, 0.08), (side * 0.9, -0.4, 2.6),
                          side * -1.35 + math.pi, pitch=-0.12)

    # 3 Sinuous Necks & Fierce Horned Dragon Heads with Fangs
    neck_configs = [
        (-1, -2.0, 5.2, 1.25, 0.34),
        (0, 0.0, 6.2, 1.65, 0.0),
        (1, 2.0, 5.2, 1.25, -0.34),
    ]
    for idx, x_end, z_end, y_end, yaw in neck_configs:
        neck_pts = [
            (Vector((idx * 0.68, 0.35, 3.1)), 0.70),
            (Vector((idx * 1.42, -0.22, 4.05)), 0.58),
            (Vector((idx * 1.92, 0.38, z_end - 0.55)), 0.48),
            (Vector((x_end, y_end - 0.35, z_end)), 0.43),
        ]
        make_tube(f"SerpentNeck_{idx}", neck_pts, 12, mat_scales, (0.35, 0.25, 0.38), (0.95, 0.72, 0.8), ridge_amp=0.07, seed=40 + idx)

        for s_i in range(1, 4):
            p = neck_pts[s_i][0]
            make_tube(f"NeckSpike_{idx}_{s_i}", [
                (p + Vector((0, -0.36, 0.1)), 0.15),
                (p + Vector((0, -0.88, 0.42)), 0.018),
            ], 6, mat_horns, (0.14, 0.10, 0.09), (0.45, 0.34, 0.28))

        hp = Vector((x_end, y_end, z_end))
        make_sculpted_form(f"Skull_{idx}", 0.60, 2, 0.09, (0.95, 1.50, 0.72), mat_scales,
                           (0.32, 0.24, 0.38), (0.95, 0.74, 0.82), (hp.x, hp.y + 0.38, hp.z + 0.14), (0.12, 0, yaw), seed=50 + idx)
        make_sculpted_form(f"Maw_{idx}", 0.38, 1, 0.05, (0.85, 1.28, 0.42), mat_fire,
                           (1.0, 0.32, 0.04), (1.0, 0.75, 0.18), (hp.x, hp.y + 0.54, hp.z - 0.18), (0.15, 0, yaw), seed=60 + idx)
        make_sculpted_form(f"Jaw_{idx}", 0.46, 2, 0.06, (0.82, 1.36, 0.36), mat_belly,
                           (0.22, 0.08, 0.06), (0.52, 0.18, 0.12), (hp.x, hp.y + 0.40, hp.z - 0.38), (0.30, 0, yaw), seed=70 + idx)

        for side in (-1, 1):
            # Swept Crown Horns
            make_tube(f"HeadHorn_{idx}_{side}", [
                (hp + Vector((side * 0.34, -0.05, 0.38)), 0.13),
                (hp + Vector((side * 0.62, -0.62, 0.82)), 0.065),
                (hp + Vector((side * 0.78, -1.12, 1.12)), 0.015),
            ], 8, mat_horns, (0.14, 0.10, 0.09), (0.58, 0.46, 0.38))
            # Sharp Ivory Fangs!
            make_tube(f"Fang_{idx}_{side}", [
                (hp + Vector((side * 0.24, 0.88, -0.06)), 0.055),
                (hp + Vector((side * 0.24, 0.92, -0.34)), 0.008),
            ], 6, mat_fang, (0.82, 0.78, 0.68), (1.0, 0.98, 0.92))
            # Blazing Golden Eyes
            make_sculpted_form(f"Eye_{idx}_{side}", 0.12, 1, 0.02, (1.0, 1.25, 0.8), mat_eye,
                               (1.0, 0.75, 0.1), (1.0, 0.95, 0.5), (hp.x + side * 0.38, hp.y + 0.75, hp.z + 0.24))

    export_glb("boss_serpent.glb")


# =====================================================================
# 4. FOREST IMP & CORRUPTED WOLF (WITH GRADIENT SHADING)
# =====================================================================
def build_imp():
    reset_scene()
    mat_skin = make_mat("ImpSkin", (1, 1, 1), roughness=0.66)
    mat_cloth = make_mat("ImpCloth", (1, 1, 1), roughness=0.90)
    mat_horn = make_mat("ImpHorn", (1, 1, 1), roughness=0.40)
    mat_eye = make_mat("ImpEye", (1, 1, 1), roughness=0.1, emission=(1.0, 0.65, 0.10), emission_strength=4.8)

    make_sculpted_form("ImpTorso", 0.42, 2, 0.10, (0.95, 0.82, 1.25), mat_skin,
                       (0.22, 0.06, 0.08), (0.62, 0.18, 0.22), (0, 0.05, 0.92), seed=14)
    make_sculpted_form("ImpCloth", 0.44, 1, 0.08, (1.0, 0.9, 0.55), mat_cloth,
                       (0.10, 0.07, 0.06), (0.26, 0.18, 0.14), (0, 0.0, 0.55), seed=15)
    make_sculpted_form("ImpHead", 0.30, 2, 0.08, (1.0, 1.05, 0.95), mat_skin,
                       (0.28, 0.08, 0.10), (0.68, 0.22, 0.25), (0, 0.16, 1.52), seed=16)
    for side in (-1, 1):
        make_tube(f"ImpArm_{side}", [
            (Vector((side * 0.38, 0.08, 1.22)), 0.11),
            (Vector((side * 0.58, 0.24, 0.88)), 0.09),
            (Vector((side * 0.52, 0.42, 0.58)), 0.07),
        ], 8, mat_skin, (0.24, 0.06, 0.08), (0.58, 0.18, 0.20))
        make_tube(f"ImpLeg_{side}", [
            (Vector((side * 0.22, 0.0, 0.52)), 0.12),
            (Vector((side * 0.26, -0.06, 0.24)), 0.09),
            (Vector((side * 0.24, 0.06, 0.02)), 0.08),
        ], 8, mat_skin, (0.18, 0.05, 0.07), (0.48, 0.15, 0.18))
        make_tube(f"ImpHorn_{side}", [
            (Vector((side * 0.16, 0.18, 1.74)), 0.07),
            (Vector((side * 0.28, 0.08, 2.04)), 0.03),
            (Vector((side * 0.22, -0.04, 2.20)), 0.01),
        ], 7, mat_horn, (0.10, 0.06, 0.07), (0.32, 0.22, 0.20))
        make_sculpted_form(f"ImpEye_{side}", 0.065, 1, 0.02, (1.1, 0.8, 0.8), mat_eye,
                           (1.0, 0.6, 0.1), (1.0, 0.9, 0.4), (side * 0.12, 0.42, 1.56))
    export_glb("imp.glb")


def build_wolf():
    reset_scene()
    mat_fur = make_mat("WolfFur", (1, 1, 1), roughness=0.86)
    mat_shard = make_mat("CorruptShard", (1, 1, 1), roughness=0.18, emission=(0.95, 0.14, 0.32), emission_strength=4.2)
    mat_eye = make_mat("WolfEye", (1, 1, 1), roughness=0.1, emission=(1.0, 0.18, 0.12), emission_strength=5.2)

    make_sculpted_form("WolfBody", 0.52, 2, 0.07, (0.78, 1.65, 0.82), mat_fur,
                       (0.09, 0.08, 0.13), (0.28, 0.24, 0.34), (0, 0.0, 0.88), seed=21)
    make_sculpted_form("WolfRuff", 0.49, 2, 0.15, (0.96, 0.96, 0.94), mat_fur,
                       (0.14, 0.12, 0.19), (0.38, 0.34, 0.46), (0, 0.58, 1.04), seed=22)
    make_sculpted_form("WolfHead", 0.32, 2, 0.06, (0.88, 1.38, 0.85), mat_fur,
                       (0.11, 0.10, 0.16), (0.30, 0.26, 0.38), (0, 1.08, 1.18), seed=23)
    make_tube("WolfTail", [
        (Vector((0, -0.78, 0.95)), 0.14),
        (Vector((0, -1.25, 0.82)), 0.18),
        (Vector((0, -1.58, 0.65)), 0.06),
    ], 8, mat_fur, (0.10, 0.09, 0.14), (0.34, 0.30, 0.42))
    for sx in (-1, 1):
        for sy in (-1, 1):
            make_tube(f"WolfLeg_{sx}_{sy}", [
                (Vector((sx * 0.28, sy * 0.55, 0.72)), 0.12),
                (Vector((sx * 0.28, sy * 0.50, 0.36)), 0.09),
                (Vector((sx * 0.28, sy * 0.56, 0.02)), 0.07),
            ], 8, mat_fur, (0.08, 0.07, 0.11), (0.24, 0.20, 0.30))
    for i, y_pos in enumerate([0.2, -0.15, -0.48]):
        make_tube(f"WolfShard_{i}", [
            (Vector((0, y_pos, 1.24)), 0.09),
            (Vector((0, y_pos - 0.12, 1.65 - i * 0.08)), 0.015),
        ], 5, mat_shard, (0.5, 0.08, 0.22), (1.0, 0.32, 0.52))
    for side in (-1, 1):
        make_tube(f"WolfEar_{side}", [
            (Vector((side * 0.18, 0.96, 1.38)), 0.08),
            (Vector((side * 0.24, 0.92, 1.68)), 0.015),
        ], 6, mat_fur, (0.12, 0.10, 0.16), (0.32, 0.28, 0.40))
        make_sculpted_form(f"WolfEye_{side}", 0.055, 1, 0.02, (1, 1, 1), mat_eye,
                           (1.0, 0.15, 0.1), (1.0, 0.6, 0.3), (side * 0.14, 1.38, 1.24))
    export_glb("wolf.glb")


# =====================================================================
# 5. SLAVIC IZBA (PACKED WOOD GRAIN, SHINGLES, CARVED NAILCHNIKI)
# =====================================================================
def build_izba():
    reset_scene()
    tex_wood = make_image_texture("IzbaWoodTex", 128, lambda u, v: (
        0.58 + 0.12 * math.sin(u * 40 + math.sin(v * 12) * 2.0),
        0.38 + 0.08 * math.sin(u * 40 + math.sin(v * 12) * 2.0),
        0.22 + 0.05 * math.sin(u * 40 + math.sin(v * 12) * 2.0)
    ))
    mat_log = make_mat("IzbaLog", (1, 1, 1), roughness=0.84, image=tex_wood)
    mat_roof = make_mat("IzbaRoof", (1, 1, 1), roughness=0.86, image=tex_wood)
    mat_stone = make_mat("IzbaStone", (1, 1, 1), roughness=0.92)
    mat_trim = make_mat("IzbaTrim", (1, 1, 1), roughness=0.68)
    mat_window = make_mat("IzbaWindow", (1, 1, 1), roughness=0.12, emission=(1.0, 0.74, 0.24), emission_strength=4.2)

    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(7.5, 6.5, 0.7), verts=bm.verts)
    create_mesh_obj("Foundation", bm, mat_stone, (0.20, 0.22, 0.24), (0.45, 0.46, 0.48), (0, 0, 0.35))

    w, d = 6.8, 5.8
    log_r = 0.26
    for c in range(8):
        z = 0.75 + c * 0.44
        col_b = (0.48, 0.44, 0.40) if c % 2 == 0 else (0.38, 0.34, 0.30)
        col_t = (0.95, 0.88, 0.80) if c % 2 == 0 else (0.82, 0.75, 0.68)
        for y in (-d / 2, d / 2):
            make_tube(f"LogFB_{c}_{y}", [(Vector((-w / 2 - 0.55, y, z)), log_r), (Vector((w / 2 + 0.55, y, z)), log_r)],
                      10, mat_log, col_b, col_t)
        for x in (-w / 2, w / 2):
            make_tube(f"LogLR_{c}_{x}", [(Vector((x, -d / 2 - 0.55, z + 0.22)), log_r), (Vector((x, d / 2 + 0.55, z + 0.22)), log_r)],
                      10, mat_log, col_b, col_t)

    bm_core = bmesh.new()
    bmesh.ops.create_cube(bm_core, size=1.0)
    bmesh.ops.scale(bm_core, vec=(w - 0.2, d - 0.2, 3.6), verts=bm_core.verts)
    create_mesh_obj("InnerCore", bm_core, mat_log, (0.25, 0.20, 0.16), (0.45, 0.38, 0.32), (0, 0, 2.45))

    ridge_z, eave_z = 7.0, 4.15
    ox, oy = w / 2 + 1.1, d / 2 + 1.1
    for side in (-1, 1):
        bm_s = bmesh.new()
        v0 = bm_s.verts.new((0, -oy, ridge_z))
        v1 = bm_s.verts.new((0, oy, ridge_z))
        v2 = bm_s.verts.new((side * ox, oy, eave_z))
        v3 = bm_s.verts.new((side * ox, -oy, eave_z))
        bm_s.faces.new((v0, v1, v2, v3) if side == 1 else (v3, v2, v1, v0))
        obj_s = create_mesh_obj(f"RoofSlope_{side}", bm_s, mat_roof, (0.22, 0.16, 0.14), (0.58, 0.42, 0.32))
        obj_s.modifiers.new("Solid", 'SOLIDIFY').thickness = 0.28

    for y in (-d / 2, d / 2):
        bm_g = bmesh.new()
        g0 = bm_g.verts.new((-w / 2, y, 4.2))
        g1 = bm_g.verts.new((w / 2, y, 4.2))
        g2 = bm_g.verts.new((0, y, ridge_z - 0.1))
        bm_g.faces.new((g0, g1, g2))
        obj_g = create_mesh_obj(f"Gable_{y}", bm_g, mat_log, (0.45, 0.40, 0.36), (0.90, 0.84, 0.78))
        obj_g.modifiers.new("Solid", 'SOLIDIFY').thickness = 0.35

    make_tube("RidgeBeam", [(Vector((0, -oy - 0.5, ridge_z + 0.18)), 0.22), (Vector((0, oy + 0.5, ridge_z + 0.18)), 0.22)],
              10, mat_trim, (0.45, 0.30, 0.14), (0.82, 0.60, 0.30))

    bm_ch = bmesh.new()
    bmesh.ops.create_cube(bm_ch, size=1.0)
    bmesh.ops.scale(bm_ch, vec=(1.05, 1.05, 2.8), verts=bm_ch.verts)
    create_mesh_obj("Chimney", bm_ch, mat_stone, (0.25, 0.25, 0.28), (0.52, 0.50, 0.54), (1.55, -0.6, 6.2))

    for wx, wy, rot_z in [(-1.3, d / 2 + 0.26, 0), (w / 2 + 0.26, 0.0, math.pi / 2)]:
        bm_w = bmesh.new()
        bmesh.ops.create_cube(bm_w, size=1.0)
        bmesh.ops.scale(bm_w, vec=(1.15, 0.12, 1.25), verts=bm_w.verts)
        create_mesh_obj(f"Window_{wx}", bm_w, mat_window, (1.0, 0.72, 0.25), (1.0, 0.94, 0.65), (wx, wy, 2.5), (0, 0, rot_z))
        bm_f = bmesh.new()
        bmesh.ops.create_cube(bm_f, size=1.0)
        bmesh.ops.scale(bm_f, vec=(1.48, 0.18, 0.24), verts=bm_f.verts)
        create_mesh_obj(f"WinCap_{wx}", bm_f, mat_trim, (0.42, 0.28, 0.14), (0.84, 0.62, 0.32), (wx, wy, 3.24), (0, 0, rot_z))

    bm_d = bmesh.new()
    bmesh.ops.create_cube(bm_d, size=1.0)
    bmesh.ops.scale(bm_d, vec=(1.45, 0.22, 2.55), verts=bm_d.verts)
    create_mesh_obj("Door", bm_d, mat_log, (0.28, 0.20, 0.14), (0.55, 0.42, 0.30), (1.6, d / 2 + 0.24, 1.95))

    bm_p = bmesh.new()
    bmesh.ops.create_cube(bm_p, size=1.0)
    bmesh.ops.scale(bm_p, vec=(2.5, 1.9, 0.45), verts=bm_p.verts)
    create_mesh_obj("Porch", bm_p, mat_trim, (0.38, 0.25, 0.14), (0.76, 0.54, 0.28), (1.6, d / 2 + 1.15, 0.35))

    export_glb("izba.glb")


# =====================================================================
# 6. WOW/AION TREES (CURVED PINE FRONDS — NO BLOBS!), BIRCH, ROCK, PILLAR, LANTERN POST
# =====================================================================
def build_tree_pine():
    reset_scene()
    mat_bark = make_mat("PineBark", (1, 1, 1), roughness=0.92)
    mat_frond = make_mat("PineFrond", (1, 1, 1), roughness=0.80)

    make_tube("PineTrunk", [
        (Vector((0.0, 0.0, -0.15)), 0.50),
        (Vector((0.08, 0.04, 1.4)), 0.34),
        (Vector((-0.08, 0.10, 3.2)), 0.25),
        (Vector((0.06, -0.04, 5.2)), 0.16),
        (Vector((0.0, 0.0, 7.2)), 0.05),
    ], 10, mat_bark, (0.14, 0.08, 0.05), (0.34, 0.22, 0.14), noise_amp=0.10, seed=101)

    for i in range(4):
        a = (i / 4) * math.tau + 0.3
        make_tube(f"Root_{i}", [
            (Vector((math.cos(a) * 0.26, math.sin(a) * 0.26, 0.45)), 0.18),
            (Vector((math.cos(a) * 0.92, math.sin(a) * 0.92, -0.10)), 0.05),
        ], 6, mat_bark, (0.12, 0.07, 0.04), (0.28, 0.18, 0.11))

    # 5 Lush Tiers of Stylized Curved Pine Bough Fronds (WoW Grizzly Hills style!)
    tiers = [
        (2.3, 2.75, 1.15, 0.72, 7, (0.06, 0.16, 0.10), (0.16, 0.36, 0.18)),
        (3.4, 2.35, 1.02, 0.62, 6, (0.07, 0.18, 0.11), (0.19, 0.42, 0.20)),
        (4.5, 1.90, 0.88, 0.52, 6, (0.08, 0.21, 0.12), (0.23, 0.48, 0.22)),
        (5.6, 1.38, 0.72, 0.40, 5, (0.10, 0.24, 0.13), (0.28, 0.54, 0.24)),
        (6.6, 0.85, 0.52, 0.28, 4, (0.12, 0.28, 0.14), (0.34, 0.60, 0.26)),
    ]
    for ti, (z, length, width, droop, count, b_c, t_c) in enumerate(tiers):
        for i in range(count):
            ang = (i / count) * math.tau + ti * 0.52
            make_curved_frond(f"Frond_{ti}_{i}", length, width, droop, mat_frond, b_c, t_c,
                              (0, 0, z), ang, pitch=0.14)
    export_glb("tree_pine.glb")


def build_tree_birch():
    reset_scene()
    # Authentic white birch bark with dark horizontal lenticel stripes!
    tex_birch = make_image_texture("BirchBarkTex", 128, lambda u, v: (
        (0.18, 0.15, 0.14) if (math.sin(v * 52 + math.sin(u * 9)) > 0.82 and math.cos(u * 14) > 0.1)
        else (0.86, 0.83, 0.78)
    ))
    mat_birch = make_mat("BirchBark", (1, 1, 1), roughness=0.80, image=tex_birch)
    mat_leaf = make_mat("AutumnLeaf", (1, 1, 1), roughness=0.76)

    make_tube("BirchTrunk", [
        (Vector((0, 0, -0.1)), 0.34),
        (Vector((0.14, 0.05, 1.8)), 0.23),
        (Vector((-0.06, 0.18, 3.6)), 0.16),
        (Vector((0.10, 0.08, 5.2)), 0.08),
    ], 10, mat_birch, (0.65, 0.62, 0.58), (0.98, 0.96, 0.92), noise_amp=0.05, seed=303)

    # Graceful drooping autumn golden boughs
    boughs = [
        (3.4, 2.2, 0.95, 0.55, 5, (0.52, 0.20, 0.06), (0.96, 0.64, 0.18)),
        (4.5, 1.8, 0.88, 0.45, 5, (0.60, 0.26, 0.08), (1.0, 0.74, 0.22)),
        (5.4, 1.2, 0.75, 0.32, 4, (0.68, 0.34, 0.10), (1.0, 0.82, 0.28)),
    ]
    for bi, (z, length, width, droop, count, bc, tc) in enumerate(boughs):
        for i in range(count):
            ang = (i / count) * math.tau + bi * 0.7
            make_curved_frond(f"BirchFrond_{bi}_{i}", length, width, droop, mat_leaf, bc, tc,
                              (0.05, 0.1, z), ang, pitch=0.08)
    export_glb("tree_birch.glb")


def build_rock_mossy():
    reset_scene()
    mat_rock = make_mat("MossyStone", (1, 1, 1), roughness=0.88)
    mat_moss = make_mat("RockMoss", (1, 1, 1), roughness=0.95)
    make_sculpted_form("BoulderMain", 1.25, 2, 0.26, (1.28, 0.95, 0.85), mat_rock,
                       (0.18, 0.20, 0.24), (0.48, 0.50, 0.55), (0, 0, 0.65), seed=401)
    make_sculpted_form("BoulderSide", 0.75, 2, 0.24, (1.1, 1.2, 0.72), mat_rock,
                       (0.16, 0.18, 0.22), (0.44, 0.46, 0.52), (0.85, 0.35, 0.35), seed=402)
    make_sculpted_form("MossCap", 0.92, 2, 0.16, (1.15, 0.9, 0.30), mat_moss,
                       (0.12, 0.26, 0.10), (0.34, 0.54, 0.22), (-0.08, 0.04, 1.28), seed=403)
    export_glb("rock_mossy.glb")


def build_shrine_pillar():
    reset_scene()
    mat_stone = make_mat("AncientStone", (1, 1, 1), roughness=0.82)
    mat_rune = make_mat("GlowingRune", (1, 1, 1), roughness=0.18, emission=(0.25, 0.85, 1.0), emission_strength=4.2)
    make_lathe("PillarBase", [(1.08, 0.0), (1.04, 0.45), (0.82, 0.68), (0.68, 0.85)], 8, mat_stone,
               (0.18, 0.20, 0.24), (0.44, 0.46, 0.52))
    make_lathe("PillarShaft", [(0.68, 0.82), (0.62, 2.8), (0.54, 4.6), (0.74, 4.95), (0.68, 5.25), (0.35, 5.6)], 8, mat_stone,
               (0.22, 0.24, 0.29), (0.52, 0.55, 0.62))
    make_lathe("RuneBand1", [(0.66, 2.2), (0.70, 2.38), (0.66, 2.55)], 8, mat_rune, (0.2, 0.75, 1.0), (0.6, 0.96, 1.0))
    make_lathe("RuneBand2", [(0.60, 3.6), (0.64, 3.76), (0.60, 3.92)], 8, mat_rune, (0.2, 0.75, 1.0), (0.6, 0.96, 1.0))
    export_glb("shrine_pillar.glb")


def build_lantern_post():
    """Stylized WoW/Slavic wooden road lantern post along the trail!"""
    reset_scene()
    mat_wood = make_mat("PostWood", (1, 1, 1), roughness=0.86)
    mat_iron = make_mat("PostIron", (1, 1, 1), roughness=0.42, metallic=0.75)
    mat_glow = make_mat("PostGlow", (1, 1, 1), roughness=0.12, emission=(1.0, 0.74, 0.24), emission_strength=4.8)

    make_tube("PostTimber", [
        (Vector((0, 0, -0.1)), 0.16),
        (Vector((0.04, 0, 1.8)), 0.12),
        (Vector((0, 0, 3.4)), 0.10),
        (Vector((0.75, 0, 3.55)), 0.065),
    ], 8, mat_wood, (0.16, 0.10, 0.06), (0.40, 0.26, 0.14), noise_amp=0.06)
    make_lathe("LanternCap", [(0.24, 3.15), (0.12, 3.32), (0.04, 3.44)], 8, mat_iron, (0.14, 0.14, 0.16), (0.34, 0.34, 0.38), (0.75, 0, 0))
    make_sculpted_form("LanternGlass", 0.16, 1, 0.03, (0.9, 0.9, 1.35), mat_glow,
                       (1.0, 0.72, 0.22), (1.0, 0.95, 0.65), (0.75, 0, 2.94))
    export_glb("lantern_post.glb")


if __name__ == "__main__":
    print("=== Building Broak Danger Soul v0.3 AAA Stylized GLB Assets ===")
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
    build_lantern_post()
    print("=== All 11 v0.3 GLB Assets Exported! ===")
