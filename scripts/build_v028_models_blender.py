# Blender 5.3.1: Generate 4 unique stylized RPG .glb models for Broak Danger Soul v0.28:
# 1. pirate_askeladd.glb (Pirate Captain Askeladd)
# 2. archangel_god.glb (God / Archangel of the Sky Islands)
# 3. ancient_dragon.glb (Ancient Winged Dragon)
# 4. hermit_true_devil.glb (Hermit in True Devil Form - Final Boss Part III)
import bpy, bmesh, math, os
from mathutils import Vector

MODELS_DIR = "/Users/kostya/.gemini/antigravity/scratch/broak-danger-soul/assets/models"

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene

def make_mat(name, base_col, metallic=0.2, roughness=0.4, emit_col=None, emit_str=0.0):
    m = bpy.data.materials.new(name=name)
    m.use_nodes = True
    bsdf = m.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_col, 1.0)
    bsdf.inputs["Metallic"].default_value = metallic
    bsdf.inputs["Roughness"].default_value = roughness
    if emit_col and emit_str > 0:
        bsdf.inputs["Emission Color"].default_value = (*emit_col, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emit_str
    return m

def tint_imported_materials(tint_rgba, val=0.6, sat=0.8, factor=0.45, metallic=0.25, roughness=0.45, emit_col=None, emit_str=0.0):
    for mat in bpy.data.materials:
        if not mat.use_nodes:
            continue
        bsdf = mat.node_tree.nodes.get("Principled BSDF")
        if not bsdf:
            continue
        base_in = bsdf.inputs["Base Color"]
        if base_in.is_linked:
            links = mat.node_tree.links
            from_sock = base_in.links[0].from_socket
            hsv = mat.node_tree.nodes.new("ShaderNodeHueSaturation")
            hsv.inputs["Saturation"].default_value = sat
            hsv.inputs["Value"].default_value = val
            mix = mat.node_tree.nodes.new("ShaderNodeMix")
            mix.data_type = 'RGBA'
            mix.inputs["Factor"].default_value = factor
            mix.inputs[7].default_value = tint_rgba
            links.new(from_sock, hsv.inputs["Color"])
            links.new(hsv.outputs["Color"], mix.inputs[6])
            links.new(mix.outputs[2], base_in)
        else:
            base_in.default_value = tint_rgba
        bsdf.inputs["Metallic"].default_value = metallic
        bsdf.inputs["Roughness"].default_value = roughness
        if emit_col and emit_str > 0:
            bsdf.inputs["Emission Color"].default_value = (*emit_col, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emit_str

def add_curve_mesh(scene, name, pts, radii, mat, parent_obj=None):
    cd = bpy.data.curves.new(name + "_c", type='CURVE')
    cd.dimensions = '3D'
    cd.bevel_depth = 1.0
    cd.bevel_resolution = 5
    cd.use_fill_caps = True
    sp = cd.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for i, (pt, r) in enumerate(zip(pts, radii)):
        sp.points[i].co = (pt[0], pt[1], pt[2], 1.0)
        sp.points[i].radius = r
    obj = bpy.data.objects.new(name, cd)
    scene.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.convert(target='MESH')
    obj = bpy.context.active_object
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    if parent_obj:
        obj.parent = parent_obj
    obj.select_set(False)
    return obj

def get_root_and_bounds():
    arm = next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)
    meshes = [o for o in bpy.data.objects if o.type == 'MESH']
    min_z = min((o.matrix_world @ Vector(b)).z for o in meshes for b in o.bound_box)
    max_z = max((o.matrix_world @ Vector(b)).z for o in meshes for b in o.bound_box)
    return (arm if arm else bpy.data.objects[0]), min_z, max_z, max_z - min_z

def export_glb(filename):
    out_path = os.path.join(MODELS_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format='GLB',
        export_apply=True,
        export_materials='EXPORT'
    )
    print(f"EXPORTED: {out_path} ({os.path.getsize(out_path)} bytes)")

# =====================================================================
# 1. PIRATE CAPTAIN ASKELADD (pirate_askeladd.glb)
# =====================================================================
def build_pirate_askeladd():
    scene = reset_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS_DIR, "king.glb"))
    tint_imported_materials((0.12, 0.05, 0.09, 1.0), val=0.55, sat=0.85, factor=0.52, metallic=0.35, roughness=0.48)
    root, min_z, max_z, H = get_root_and_bounds()

    mat_hat   = make_mat("PirateHat",   (0.08, 0.06, 0.09), metallic=0.1, roughness=0.58)
    mat_gold  = make_mat("PirateGold",  (0.88, 0.66, 0.14), metallic=0.9, roughness=0.25)
    mat_red   = make_mat("PirateRed",   (0.75, 0.08, 0.10), metallic=0.05, roughness=0.55)
    mat_steel = make_mat("PirateSteel", (0.78, 0.82, 0.88), metallic=0.95, roughness=0.18)

    head_z = min_z + H * 0.86
    # Tricorne Pirate Hat
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.42, depth=0.34, location=(0, 0.02, head_z + 0.18))
    crown = bpy.context.active_object
    crown.name = "PirateHatCrown"
    crown.data.materials.append(mat_hat)
    crown.parent = root
    crown.select_set(False)

    # 3-corner folded brim
    for i in range(3):
        a = i * (2 * math.pi / 3) - math.pi / 2
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.48, depth=0.52, location=(math.cos(a)*0.32, math.sin(a)*0.32, head_z + 0.12))
        brim = bpy.context.active_object
        brim.rotation_euler = (math.sin(a)*0.55, -math.cos(a)*0.55, a)
        brim.scale = (1.15, 0.32, 0.55)
        brim.data.materials.append(mat_hat)
        brim.parent = root
        brim.select_set(False)

    # Gold Hat Band + Plume Feather
    bpy.ops.mesh.primitive_torus_add(major_radius=0.43, minor_radius=0.035, location=(0, 0.02, head_z + 0.05))
    band = bpy.context.active_object
    band.data.materials.append(mat_gold)
    band.parent = root
    band.select_set(False)

    add_curve_mesh(scene, "PirateFeather", [
        (-0.35, 0.02, head_z + 0.14),
        (-0.62, 0.15, head_z + 0.48),
        (-0.78, 0.34, head_z + 0.72),
        (-0.68, 0.48, head_z + 0.82)
    ], [0.05, 0.10, 0.08, 0.02], mat_red, root)

    # Crimson Captain Sash across chest
    add_curve_mesh(scene, "PirateSash", [
        (-0.38, -0.22, min_z + H * 0.68),
        (0.0,   -0.30, min_z + H * 0.54),
        (0.36,  -0.22, min_z + H * 0.40)
    ], [0.08, 0.09, 0.08], mat_red, root)

    # Curved Pirate Cutlass at right side
    add_curve_mesh(scene, "PirateCutlass", [
        (0.46, -0.05, min_z + H * 0.44),
        (0.56, -0.45, min_z + H * 0.48),
        (0.54, -0.92, min_z + H * 0.58),
        (0.48, -1.32, min_z + H * 0.74)
    ], [0.045, 0.055, 0.045, 0.012], mat_steel, root)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.11, minor_radius=0.022, location=(0.46, -0.04, min_z + H * 0.44))
    guard = bpy.context.active_object
    guard.data.materials.append(mat_gold)
    guard.parent = root
    guard.select_set(False)

    export_glb("pirate_askeladd.glb")

# =====================================================================
# 2. GOD / ARCHANGEL OF SKY ISLANDS (archangel_god.glb)
# =====================================================================
def build_archangel_god():
    scene = reset_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS_DIR, "hero.glb"))
    tint_imported_materials((0.96, 0.94, 0.86, 1.0), val=1.35, sat=0.25, factor=0.72, metallic=0.35, roughness=0.28, emit_col=(1.0, 0.92, 0.68), emit_str=0.32)
    root, min_z, max_z, H = get_root_and_bounds()

    mat_gold  = make_mat("GodGold",  (1.0, 0.84, 0.30), metallic=0.92, roughness=0.18, emit_col=(1.0, 0.82, 0.25), emit_str=2.2)
    mat_light = make_mat("GodLight", (1.0, 0.98, 0.85), metallic=0.1,  roughness=0.15, emit_col=(1.0, 0.95, 0.72), emit_str=3.5)
    mat_wing  = make_mat("GodWing",  (0.98, 0.97, 0.92), metallic=0.1, roughness=0.32, emit_col=(1.0, 0.92, 0.65), emit_str=1.1)

    head_z = min_z + H * 0.88
    # Radiant Floating Halo + Sunburst Rays
    bpy.ops.mesh.primitive_torus_add(major_radius=0.55, minor_radius=0.045, location=(0, 0.14, head_z + 0.36))
    halo = bpy.context.active_object
    halo.name = "GodHalo"
    halo.rotation_euler = (math.radians(78), 0, 0)
    halo.data.materials.append(mat_gold)
    halo.parent = root
    halo.select_set(False)

    for i in range(12):
        a = (i / 12) * math.pi * 2
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.045, depth=0.38, location=(math.cos(a)*0.72, 0.16, head_z + 0.36 + math.sin(a)*0.72))
        ray = bpy.context.active_object
        ray.rotation_euler = (0, a - math.pi/2, 0)
        ray.data.materials.append(mat_light)
        ray.parent = root
        ray.select_set(False)

    # 6 Majestic Seraphim Wings (3 pairs left & right)
    wing_z = min_z + H * 0.62
    for sx in (-1, 1):
        side = "L" if sx < 0 else "R"
        wp = bpy.data.objects.new(f"Wing_{side}", None)
        wp.location = (sx * 0.22, 0.28, wing_z)
        wp.parent = root
        scene.collection.objects.link(wp)
        for tier, z_off, spread in [(0, 0.35, 1.0), (1, 0.0, 0.85), (2, -0.32, 0.68)]:
            for f in range(5):
                t = f / 4.0
                p0 = (sx * 0.08, 0.0, z_off)
                p1 = (sx * (0.9 + t * 0.95) * spread, 0.28 + t * 0.22, z_off + (0.75 - t * 0.85) * spread)
                p2 = (sx * (1.45 + t * 1.15) * spread, 0.42 + t * 0.18, z_off + (0.45 - t * 1.05) * spread)
                add_curve_mesh(scene, f"SeraphFeather_{side}_{tier}_{f}", [p0, p1, p2], [0.05, 0.095, 0.018], mat_wing if f % 2 == 0 else mat_light, wp)

    export_glb("archangel_god.glb")

# =====================================================================
# 3. ANCIENT WINGED DRAGON (ancient_dragon.glb)
# =====================================================================
def build_ancient_dragon():
    scene = reset_scene()
    root = bpy.data.objects.new("AncientDragonRoot", None)
    scene.collection.objects.link(root)

    mat_scale = make_mat("DragonScale", (0.14, 0.06, 0.07), metallic=0.38, roughness=0.38)
    mat_belly = make_mat("DragonBelly", (0.42, 0.18, 0.09), metallic=0.25, roughness=0.45)
    mat_horn  = make_mat("DragonHorn",  (0.16, 0.13, 0.11), metallic=0.22, roughness=0.35)
    mat_fire  = make_mat("DragonFire",  (1.0, 0.34, 0.05),  metallic=0.0,  roughness=0.18, emit_col=(1.0, 0.38, 0.05), emit_str=5.2)
    mat_wing  = make_mat("DragonWing",  (0.24, 0.05, 0.06), metallic=0.12, roughness=0.52, emit_col=(0.55, 0.08, 0.03), emit_str=0.35)

    # Muscular Body + Arched Neck + Head along -Y forward (Blender -Y = Three.js +Z forward)
    add_curve_mesh(scene, "DragonBodySpine", [
        (0,  2.85, 0.55),  # tail tip
        (0,  1.85, 0.72),
        (0,  0.85, 1.05),  # hips
        (0, -0.15, 1.35),  # chest
        (0, -1.15, 1.75),  # neck base
        (0, -1.75, 2.35),  # neck arch
        (0, -2.25, 2.55),  # skull
        (0, -2.85, 2.35),  # snout
    ], [0.06, 0.22, 0.48, 0.68, 0.42, 0.32, 0.40, 0.20], mat_scale, root)

    # Armored Belly Ridge
    add_curve_mesh(scene, "DragonBellyRidge", [
        (0,  1.15, 0.72),
        (0, -0.15, 0.88),
        (0, -1.25, 1.48),
        (0, -1.95, 2.12),
    ], [0.32, 0.52, 0.30, 0.20], mat_belly, root)

    # Lower Jaw + Glowing Throat Fire
    add_curve_mesh(scene, "DragonJaw", [
        (0, -2.18, 2.28),
        (0, -2.75, 2.12),
    ], [0.22, 0.12], mat_scale, root)

    # Swept Dragon Horns + Glowing Eyes
    for sx in (-1, 1):
        side = "L" if sx < 0 else "R"
        add_curve_mesh(scene, f"DragonHorn_{side}", [
            (sx*0.22, -2.15, 2.74),
            (sx*0.52, -1.65, 3.12),
            (sx*0.66, -1.05, 3.35),
        ], [0.11, 0.075, 0.02], mat_horn, root)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.09, location=(sx*0.22, -2.52, 2.54))
        eye = bpy.context.active_object
        eye.data.materials.append(mat_fire)
        eye.parent = root
        eye.select_set(False)

    # Dorsal Spikes along back & tail
    for i in range(9):
        t = i / 8.0
        y = -1.35 + t * 3.6
        z = 2.08 - t * 1.15
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.11*(1-t*0.5), depth=0.45*(1-t*0.4), location=(0, y, z + 0.35))
        sp = bpy.context.active_object
        sp.rotation_euler = (math.radians(-22), 0, 0)
        sp.data.materials.append(mat_fire if i % 2 == 0 else mat_horn)
        sp.parent = root
        sp.select_set(False)

    # 4 Muscular Legs + Claws
    for sx in (-1, 1):
        for ly, lz, name_tag in [(-0.55, 1.15, "Front"), (0.72, 1.02, "Back")]:
            add_curve_mesh(scene, f"DragonLeg_{name_tag}_{sx}", [
                (sx*0.48, ly, lz),
                (sx*0.78, ly + 0.15, lz * 0.55),
                (sx*0.72, ly - 0.10, 0.12),
            ], [0.24, 0.18, 0.15], mat_scale, root)

    # Huge Articulated Dragon Wings (Wing_L, Wing_R)
    for sx in (-1, 1):
        side = "L" if sx < 0 else "R"
        wp = bpy.data.objects.new(f"Wing_{side}", None)
        wp.location = (sx * 0.45, -0.35, 1.65)
        wp.parent = root
        scene.collection.objects.link(wp)

        add_curve_mesh(scene, f"DragonWingArm_{side}", [
            (0, 0, 0),
            (sx*1.45, 0.15, 1.25),
            (sx*3.25, 0.45, 1.65),
            (sx*4.25, 0.20, 0.85),
        ], [0.16, 0.12, 0.085, 0.025], mat_horn, wp)

        bm = bmesh.new()
        vs = [bm.verts.new(v) for v in [
            (0, 0.45, -0.35),
            (sx*1.45, 0.15, 1.25),
            (sx*3.25, 0.45, 1.65),
            (sx*4.25, 0.20, 0.85),
            (sx*3.85, 1.25, -0.15),
            (sx*2.65, 1.45, -0.35),
            (sx*1.35, 1.25, -0.25),
        ]]
        bm.faces.new(vs)
        wm = bpy.data.meshes.new(f"DragonWingMem_{side}")
        bm.to_mesh(wm)
        bm.free()
        wobj = bpy.data.objects.new(f"DragonWingMem_{side}", wm)
        scene.collection.objects.link(wobj)
        wobj.parent = wp
        wobj.data.materials.append(mat_wing)
        sol = wobj.modifiers.new("Sol", "SOLIDIFY")
        sol.thickness = 0.05

    export_glb("ancient_dragon.glb")

# =====================================================================
# 4. HERMIT TRUE DEVIL FORM (hermit_true_devil.glb - Final Boss Part III)
# =====================================================================
def build_hermit_true_devil():
    scene = reset_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS_DIR, "hermit.glb"))
    tint_imported_materials((0.18, 0.02, 0.04, 1.0), val=0.22, sat=0.65, factor=0.55, metallic=0.45, roughness=0.38, emit_col=(0.95, 0.14, 0.02), emit_str=0.45)
    root, min_z, max_z, H = get_root_and_bounds()

    mat_obs   = make_mat("TrueObsidian", (0.06, 0.03, 0.05), metallic=0.75, roughness=0.25)
    mat_magma = make_mat("TrueMagma",    (1.0, 0.24, 0.02),  metallic=0.0,  roughness=0.14, emit_col=(1.0, 0.28, 0.03), emit_str=6.5)
    mat_void  = make_mat("TrueVoidWing", (0.12, 0.01, 0.08), metallic=0.2,  roughness=0.42, emit_col=(0.85, 0.10, 0.18), emit_str=0.85)

    head_z = min_z + H * 0.85
    # 4 Massive Jagged Demon Horns (2 upper + 2 lower ram horns)
    for sx in (-1, 1):
        side = "L" if sx < 0 else "R"
        add_curve_mesh(scene, f"TrueHornUpper_{side}", [
            (sx*0.20, 0.0, head_z + 0.12),
            (sx*0.68, 0.18, head_z + 0.62),
            (sx*0.95, 0.02, head_z + 1.25),
            (sx*0.62, -0.35, head_z + 1.72),
        ], [0.15, 0.12, 0.08, 0.02], mat_obs, root)
        add_curve_mesh(scene, f"TrueHornLower_{side}", [
            (sx*0.26, 0.05, head_z - 0.02),
            (sx*0.72, -0.18, head_z + 0.18),
            (sx*0.58, -0.45, head_z + 0.45),
        ], [0.10, 0.075, 0.02], mat_magma, root)
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.085, location=(sx*0.16, -0.32, head_z - 0.10))
        eye = bpy.context.active_object
        eye.data.materials.append(mat_magma)
        eye.parent = root
        eye.select_set(False)

    # Blazing Exposed Soul-Core in Chest + Floating Crown of Ash
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.24, location=(0, -0.26, min_z + H * 0.56))
    core = bpy.context.active_object
    core.data.materials.append(mat_magma)
    core.parent = root
    core.select_set(False)

    bpy.ops.mesh.primitive_torus_add(major_radius=0.58, minor_radius=0.045, location=(0, 0.05, head_z + 0.68))
    ring = bpy.context.active_object
    ring.rotation_euler = (math.radians(15), 0, 0)
    ring.data.materials.append(mat_magma)
    ring.parent = root
    ring.select_set(False)

    # 4 Blazing Arch-Demon Wings (Upper + Lower pair)
    wing_z = min_z + H * 0.62
    for sx in (-1, 1):
        side = "L" if sx < 0 else "R"
        wp = bpy.data.objects.new(f"Wing_{side}", None)
        wp.location = (sx * 0.28, 0.32, wing_z)
        wp.parent = root
        scene.collection.objects.link(wp)

        for idx, (z_off, scale_w) in enumerate([(0.25, 1.15), (-0.32, 0.78)]):
            add_curve_mesh(scene, f"TrueWingBone_{side}_{idx}", [
                (0, 0, z_off),
                (sx*1.15*scale_w, 0.35, z_off + 1.15*scale_w),
                (sx*2.45*scale_w, 0.55, z_off + 1.45*scale_w),
                (sx*3.05*scale_w, 0.30, z_off + 0.65*scale_w),
            ], [0.12, 0.09, 0.06, 0.02], mat_obs, wp)

            bm = bmesh.new()
            vs = [bm.verts.new(v) for v in [
                (0, 0, z_off - 0.32),
                (sx*1.15*scale_w, 0.35, z_off + 1.15*scale_w),
                (sx*2.45*scale_w, 0.55, z_off + 1.45*scale_w),
                (sx*3.05*scale_w, 0.30, z_off + 0.65*scale_w),
                (sx*2.55*scale_w, 0.50, z_off - 0.45*scale_w),
                (sx*1.15*scale_w, 0.40, z_off - 0.38*scale_w),
            ]]
            bm.faces.new(vs)
            wm = bpy.data.meshes.new(f"TrueWingMem_{side}_{idx}")
            bm.to_mesh(wm)
            bm.free()
            wobj = bpy.data.objects.new(f"TrueWingMem_{side}_{idx}", wm)
            scene.collection.objects.link(wobj)
            wobj.parent = wp
            wobj.data.materials.append(mat_void)
            sol = wobj.modifiers.new("Sol", "SOLIDIFY")
            sol.thickness = 0.04

    export_glb("hermit_true_devil.glb")

if __name__ == "__main__":
    build_pirate_askeladd()
    build_archangel_god()
    build_ancient_dragon()
    build_hermit_true_devil()
    print("ALL_4_MODELS_DONE")
