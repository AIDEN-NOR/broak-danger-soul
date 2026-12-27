# Blender 5.3.1: Sculpt 4 majestic mythological 3D models for Broak Danger Soul v1.4:
# 1. archangel_god.glb - Towering Celestial Almighty God / Seraphim (heroic proportions, triple Ophanim halo, 6 sweeping wings, Sun-Spear)
# 2. odin_god.glb      - Animated Allfather Odin (midnight mantle, golden winged crown, Spear Gungnir, glowing rune eye)
# 3. thor_god.glb      - Animated Thunder God Thor (crimson cape, storm armor, crackling blue Mjolnir hammer)
# 4. freya_god.glb     - Animated Goddess Freya (valkyrie golden-emerald mantle, winged diadem, radiant Brisingamen orb)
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

def tint_imported_materials(tint_rgba, val=0.8, sat=0.8, factor=0.5, metallic=0.25, roughness=0.45, emit_col=None, emit_str=0.0):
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
    cd.bevel_resolution = 6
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
# 1. MAJESTIC CELESTIAL GOD / SERAPHIM (archangel_god.glb)
# Heroic tall proportions (3.8m tall), flowing marble-gold robes,
# radiant hooded face, triple-ringed Ophanim Halo, 6 grand wings, Sun-Spear
# =====================================================================
def build_majestic_god():
    scene = reset_scene()
    root = bpy.data.objects.new("AlmightyGodRoot", None)
    scene.collection.objects.link(root)

    mat_robe  = make_mat("GodMarbleRobe", (0.96, 0.94, 0.88), metallic=0.08, roughness=0.35, emit_col=(0.95, 0.90, 0.72), emit_str=0.18)
    mat_gold  = make_mat("GodBurnGold",   (0.98, 0.78, 0.24), metallic=0.95, roughness=0.16, emit_col=(1.0, 0.78, 0.22), emit_str=1.6)
    mat_light = make_mat("GodPureLight",  (1.00, 0.98, 0.88), metallic=0.0,  roughness=0.10, emit_col=(1.0, 0.96, 0.78), emit_str=5.5)
    mat_azure = make_mat("GodCelestial",  (0.35, 0.84, 1.00), metallic=0.25, roughness=0.18, emit_col=(0.35, 0.86, 1.0), emit_str=2.8)
    mat_wing  = make_mat("GodFeather",    (0.98, 0.97, 0.92), metallic=0.12, roughness=0.28, emit_col=(1.0, 0.92, 0.68), emit_str=0.95)

    # Flowing Lower & Upper Celestial Robe (graceful hovering column)
    add_curve_mesh(scene, "GodRobeBody", [
        (0, 0.12, 0.35),
        (0, 0.06, 1.10),
        (0, 0.00, 1.95),
        (0, 0.00, 2.55),
        (0, 0.00, 3.05),
    ], [0.92, 0.70, 0.50, 0.62, 0.42], mat_robe, root)

    # Golden Armor Breastplate + Sash
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.54, depth=0.85, location=(0, -0.04, 2.58))
    plate = bpy.context.active_object
    plate.scale = (1.05, 0.75, 1.0)
    plate.data.materials.append(mat_gold)
    plate.parent = root
    plate.select_set(False)

    # Glowing Celestial Core on Chest
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.22, location=(0, -0.44, 2.66))
    core = bpy.context.active_object
    core.data.materials.append(mat_azure)
    core.parent = root
    core.select_set(False)

    # Sculpted Golden Pauldrons + Draped Arms
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.34, location=(sx*0.66, 0, 2.95))
        sh = bpy.context.active_object
        sh.scale = (1.2, 0.95, 0.75)
        sh.data.materials.append(mat_gold)
        sh.parent = root
        sh.select_set(False)
        add_curve_mesh(scene, f"GodArm_{sx}", [
            (sx*0.66, 0.0, 2.86),
            (sx*0.82, -0.18, 2.25),
            (sx*0.72, -0.42, 1.92),
        ], [0.18, 0.14, 0.11], mat_robe, root)

    # Radiant Hooded Head (Pure Light Face inside Sculpted Marble-Gold Cowl)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=3, radius=0.30, location=(0, -0.06, 3.42))
    face = bpy.context.active_object
    face.data.materials.append(mat_light)
    face.parent = root
    face.select_set(False)

    bpy.ops.mesh.primitive_cone_add(vertices=16, radius1=0.46, radius2=0.14, depth=0.72, location=(0, 0.10, 3.55))
    hood = bpy.context.active_object
    hood.rotation_euler = (math.radians(-18), 0, 0)
    hood.data.materials.append(mat_robe)
    hood.parent = root
    hood.select_set(False)

    # Triple Concentric Spinning Ophanim Halo ("GodHalo")
    halo_root = bpy.data.objects.new("GodHalo", None)
    halo_root.location = (0, 0.25, 3.52)
    halo_root.parent = root
    scene.collection.objects.link(halo_root)
    for rad, thick, tilt in [(0.75, 0.055, 0), (1.15, 0.045, 22), (1.52, 0.035, -22)]:
        bpy.ops.mesh.primitive_torus_add(major_radius=rad, minor_radius=thick, location=(0, 0, 0))
        t = bpy.context.active_object
        t.rotation_euler = (math.radians(90), math.radians(tilt), 0)
        t.data.materials.append(mat_gold if rad < 1.3 else mat_light)
        t.parent = halo_root
        t.select_set(False)

    # 6 Sweeping Layered Seraphim Wings (Wing_L, Wing_R)
    for sx in (-1, 1):
        side = "L" if sx < 0 else "R"
        wp = bpy.data.objects.new(f"Wing_{side}", None)
        wp.location = (sx*0.32, 0.35, 2.75)
        wp.parent = root
        scene.collection.objects.link(wp)
        for tier, z_off, spread in [(0, 0.55, 1.25), (1, 0.05, 1.05), (2, -0.45, 0.85)]:
            # Golden wing arch
            add_curve_mesh(scene, f"GodWingArch_{side}_{tier}", [
                (0, 0, z_off),
                (sx*1.15*spread, 0.35, z_off + 0.95*spread),
                (sx*2.55*spread, 0.55, z_off + 1.15*spread),
            ], [0.09, 0.07, 0.025], mat_gold, wp)
            # Sweeping sculpted feathers
            for f in range(6):
                u = f / 5.0
                p0 = (sx*(0.35 + u*1.95)*spread, 0.15 + u*0.35, z_off + (0.35 + u*0.72)*spread)
                p1 = (sx*(0.65 + u*2.35)*spread, 0.35 + u*0.38, z_off + (-0.35 - (1-u)*0.55)*spread)
                add_curve_mesh(scene, f"GodF_{side}_{tier}_{f}", [p0, p1], [0.085, 0.015], mat_wing if f % 2 == 0 else mat_light, wp)

    # Towering Sun-Spear of Creation in Right Hand
    add_curve_mesh(scene, "SunSpearShaft", [(0.82, -0.42, 0.35), (0.82, -0.42, 4.35)], [0.045, 0.055], mat_gold, root)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.28, location=(0.82, -0.42, 4.55))
    sun_orb = bpy.context.active_object
    sun_orb.data.materials.append(mat_light)
    sun_orb.parent = root
    sun_orb.select_set(False)

    export_glb("archangel_god.glb")

# =====================================================================
# 2. ANIMATED ALLFATHER ODIN (odin_god.glb)
# =====================================================================
def build_odin_god():
    scene = reset_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS_DIR, "king.glb"))
    tint_imported_materials((0.10, 0.16, 0.32, 1.0), val=0.65, sat=0.85, factor=0.58, metallic=0.45, roughness=0.42, emit_col=(0.15, 0.35, 0.72), emit_str=0.2)
    root, min_z, max_z, H = get_root_and_bounds()

    mat_gold  = make_mat("OdinGold", (0.95, 0.76, 0.22), metallic=0.92, roughness=0.20, emit_col=(1.0, 0.78, 0.22), emit_str=0.8)
    mat_rune  = make_mat("OdinRune", (0.40, 0.90, 1.00), metallic=0.1,  roughness=0.15, emit_col=(0.45, 0.92, 1.0), emit_str=4.0)
    head_z = min_z + H * 0.86

    # Winged Allfather Helm + Glowing Cyan Eye
    for sx in (-1, 1):
        add_curve_mesh(scene, f"OdinWing_{sx}", [
            (sx*0.32, 0, head_z + 0.12),
            (sx*0.62, 0.12, head_z + 0.42),
            (sx*0.76, 0.24, head_z + 0.72),
        ], [0.09, 0.065, 0.02], mat_gold, root)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.06, location=(0.14, -0.32, head_z - 0.06))
    eye = bpy.context.active_object
    eye.data.materials.append(mat_rune)
    eye.parent = root
    eye.select_set(False)

    # Spear Gungnir with glowing tip
    add_curve_mesh(scene, "GungnirShaft", [(0.55, -0.18, min_z + 0.1), (0.55, -0.18, min_z + H * 1.25)], [0.04, 0.045], mat_gold, root)
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.12, depth=0.55, location=(0.55, -0.18, min_z + H * 1.35))
    tip = bpy.context.active_object
    tip.data.materials.append(mat_rune)
    tip.parent = root
    tip.select_set(False)

    export_glb("odin_god.glb")

# =====================================================================
# 3. ANIMATED THUNDER GOD THOR (thor_god.glb)
# =====================================================================
def build_thor_god():
    scene = reset_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS_DIR, "blacksmith.glb"))
    tint_imported_materials((0.55, 0.10, 0.12, 1.0), val=0.82, sat=0.88, factor=0.55, metallic=0.5, roughness=0.36)
    root, min_z, max_z, H = get_root_and_bounds()

    mat_iron  = make_mat("ThorIron", (0.68, 0.74, 0.82), metallic=0.92, roughness=0.22)
    mat_volt  = make_mat("ThorVolt", (0.35, 0.85, 1.00), metallic=0.1,  roughness=0.15, emit_col=(0.35, 0.88, 1.0), emit_str=4.5)

    # Crackling Mjolnir Hammer at right hand
    add_curve_mesh(scene, "MjolnirHandle", [(0.52, -0.22, min_z + H * 0.35), (0.52, -0.22, min_z + H * 0.65)], [0.045, 0.045], mat_iron, root)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.52, -0.22, min_z + H * 0.72))
    head = bpy.context.active_object
    head.scale = (0.32, 0.56, 0.34)
    head.data.materials.append(mat_iron)
    head.parent = root
    head.select_set(False)
    bpy.ops.mesh.primitive_torus_add(major_radius=0.26, minor_radius=0.03, location=(0.52, -0.22, min_z + H * 0.72))
    ring = bpy.context.active_object
    ring.data.materials.append(mat_volt)
    ring.parent = root
    ring.select_set(False)

    export_glb("thor_god.glb")

# =====================================================================
# 4. ANIMATED GODDESS FREYA (freya_god.glb)
# =====================================================================
def build_freya_god():
    scene = reset_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS_DIR, "hermit.glb"))
    tint_imported_materials((0.18, 0.58, 0.48, 1.0), val=1.05, sat=0.78, factor=0.58, metallic=0.35, roughness=0.32, emit_col=(0.95, 0.78, 0.25), emit_str=0.22)
    root, min_z, max_z, H = get_root_and_bounds()

    mat_gold  = make_mat("FreyaGold",  (1.0, 0.82, 0.28), metallic=0.94, roughness=0.18, emit_col=(1.0, 0.82, 0.3), emit_str=1.6)
    mat_amber = make_mat("FreyaAmber", (1.0, 0.55, 0.14), metallic=0.15, roughness=0.18, emit_col=(1.0, 0.58, 0.15), emit_str=3.2)
    head_z = min_z + H * 0.86

    # Valkyrie Winged Diadem + Glowing Brisingamen Necklace Orb
    bpy.ops.mesh.primitive_torus_add(major_radius=0.35, minor_radius=0.04, location=(0, 0, head_z + 0.14))
    dia = bpy.context.active_object
    dia.data.materials.append(mat_gold)
    dia.parent = root
    dia.select_set(False)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.14, location=(0, -0.32, min_z + H * 0.64))
    gem = bpy.context.active_object
    gem.data.materials.append(mat_amber)
    gem.parent = root
    gem.select_set(False)

    export_glb("freya_god.glb")

if __name__ == "__main__":
    build_majestic_god()
    build_odin_god()
    build_thor_god()
    build_freya_god()
    print("ALL_V14_GODS_DONE")
