# Blender 5.3.1: Generate 4 high-detail stylized .glb models for Broak Danger Soul v1.2:
# 1. airship.glb      - Detailed Fantasy Flying Galleon Airship (hull, deck, cabin, brass-ribbed balloon, arcane crystal, Propeller)
# 2. jarl_ice.glb     - Ice Jarl Ragnar of Severograd (frost-fur cloak, horned Nordic helm, glowing ice battleaxe)
# 3. emperor_gold.glb - Golden Emperor Svyatoslav of Solntsegrad (imperial mantle, radiant sun crown, solar scepter)
# 4. pirate_crew.glb  - Boatswain Torvald / Pirate Crew (red bandana, sea coat, boarding cutlass)
import bpy, bmesh, math, os
from mathutils import Vector

MODELS_DIR = "/Users/kostya/.gemini/antigravity/scratch/broak-danger-soul/assets/models"

def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    return bpy.context.scene

def make_mat(name, base_col, metallic=0.2, roughness=0.45, emit_col=None, emit_str=0.0):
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
# 1. DETAILED FANTASY FLYING GALLEON AIRSHIP (airship.glb)
# Forward = -Y in Blender (Three.js +Z)
# =====================================================================
def build_airship():
    scene = reset_scene()
    root = bpy.data.objects.new("AirshipRoot", None)
    scene.collection.objects.link(root)

    mat_wood  = make_mat("ShipWood",    (0.28, 0.14, 0.06), metallic=0.05, roughness=0.72)
    mat_deck  = make_mat("ShipDeck",    (0.42, 0.25, 0.12), metallic=0.05, roughness=0.68)
    mat_brass = make_mat("ShipBrass",   (0.86, 0.64, 0.18), metallic=0.92, roughness=0.25)
    mat_silk  = make_mat("ShipBalloon", (0.90, 0.84, 0.72), metallic=0.02, roughness=0.62)
    mat_trim  = make_mat("ShipAccent",  (0.68, 0.10, 0.14), metallic=0.10, roughness=0.45)
    mat_glow  = make_mat("ShipWindow",  (1.00, 0.76, 0.26), metallic=0.0,  roughness=0.15, emit_col=(1.0, 0.75, 0.22), emit_str=3.5)
    mat_core  = make_mat("ShipArcane",  (0.25, 0.88, 1.00), metallic=0.1,  roughness=0.12, emit_col=(0.25, 0.88, 1.0), emit_str=4.5)
    mat_iron  = make_mat("ShipIron",    (0.20, 0.22, 0.28), metallic=0.82, roughness=0.35)

    # A. Sleek Tapered Galleon Hull (curved loft along Y from stern +5.2 to bow -6.8)
    add_curve_mesh(scene, "GalleonHull", [
        (0,  5.2, 2.5),
        (0,  3.2, 2.1),
        (0,  0.0, 1.9),
        (0, -3.4, 2.1),
        (0, -5.6, 2.5),
        (0, -7.2, 3.1),
    ], [1.65, 2.15, 2.35, 2.05, 1.15, 0.18], mat_wood, root)

    # Flat Walkable Deck + Brass Gunwale Trim
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, -0.4, 3.25))
    deck = bpy.context.active_object
    deck.scale = (3.5, 9.2, 0.28)
    deck.data.materials.append(mat_deck)
    deck.parent = root
    deck.select_set(False)

    # Stern Captain's Cabin with Glowing Lantern Windows
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 3.2, 4.15))
    cabin = bpy.context.active_object
    cabin.scale = (3.2, 3.1, 1.65)
    cabin.data.materials.append(mat_wood)
    cabin.parent = root
    cabin.select_set(False)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 3.2, 5.05))
    roof = bpy.context.active_object
    roof.scale = (3.5, 3.4, 0.22)
    roof.data.materials.append(mat_brass)
    roof.parent = root
    roof.select_set(False)

    for wx in (-0.95, 0, 0.95):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(wx, 4.78, 4.25))
        win = bpy.context.active_object
        win.scale = (0.55, 0.12, 0.65)
        win.data.materials.append(mat_glow)
        win.parent = root
        win.select_set(False)

    # Side Deck Railings & Portholes
    for sx in (-1, 1):
        for py in (-3.2, -1.6, 0.0, 1.6):
            bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.09, depth=0.95, location=(sx*1.75, py, 3.75))
            post = bpy.context.active_object
            post.data.materials.append(mat_brass)
            post.parent = root
            post.select_set(False)
        add_curve_mesh(scene, f"Rail_{sx}", [(sx*1.75, -4.4, 4.2), (sx*1.75, 1.8, 4.2)], [0.09, 0.09], mat_brass, root)

    # Glowing Arcane Levitation Crystal under Keel
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=0.85, location=(0, -0.4, 0.55))
    crys = bpy.context.active_object
    crys.scale = (0.8, 1.6, 0.8)
    crys.data.materials.append(mat_core)
    crys.parent = root
    crys.select_set(False)

    # B. Grand Sculpted Zeppelin Balloon Envelope (tapered teardrop, high smooth segments)
    add_curve_mesh(scene, "BalloonEnvelope", [
        (0,  9.2, 10.6),
        (0,  6.5, 10.6),
        (0,  2.5, 10.8),
        (0, -2.5, 10.8),
        (0, -6.5, 10.6),
        (0, -9.6, 10.5),
    ], [0.25, 2.35, 3.95, 4.15, 2.75, 0.25], mat_silk, root)

    # Ornate Brass & Crimson Rib Bands around Balloon
    for by, rad in [(-5.4, 3.25), (-2.2, 4.18), (1.4, 4.08), (4.8, 3.15)]:
        bpy.ops.mesh.primitive_torus_add(major_radius=rad, minor_radius=0.16, location=(0, by, 10.75))
        band = bpy.context.active_object
        band.rotation_euler = (math.radians(90), 0, 0)
        band.data.materials.append(mat_brass if by < 0 else mat_trim)
        band.parent = root
        band.select_set(False)

    # Sculpted Sail Fins (Tail Rudders + Side Stabilizer Wings)
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx*3.6, 5.8, 10.6))
        fin = bpy.context.active_object
        fin.scale = (2.8, 3.4, 0.14)
        fin.rotation_euler = (0, sx*0.18, sx*-0.22)
        fin.data.materials.append(mat_trim)
        fin.parent = root
        fin.select_set(False)
        # Side mini-wings on hull
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(sx*3.2, -0.5, 3.4))
        w = bpy.context.active_object
        w.scale = (2.4, 1.8, 0.12)
        w.rotation_euler = (0.15, sx*-0.12, sx*0.18)
        w.data.materials.append(mat_silk)
        w.parent = root
        w.select_set(False)

    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0, 6.2, 13.6))
    topfin = bpy.context.active_object
    topfin.scale = (0.16, 3.6, 2.6)
    topfin.data.materials.append(mat_trim)
    topfin.parent = root
    topfin.select_set(False)

    # Rigging Suspension Cables (Hull -> Balloon)
    for sx in (-1, 1):
        for py in (-3.6, -0.6, 2.4):
            add_curve_mesh(scene, f"Cable_{sx}_{py}", [
                (sx*1.75, py, 4.2),
                (sx*2.65, py, 7.6),
                (sx*3.25, py, 9.8),
            ], [0.06, 0.055, 0.06], mat_iron, root)

    # C. Spinning Rear Propeller Group (named "Propeller")
    prop = bpy.data.objects.new("Propeller", None)
    prop.location = (0, 5.65, 2.65)
    prop.parent = root
    scene.collection.objects.link(prop)
    for i in range(4):
        a = i * (math.pi / 2)
        bpy.ops.mesh.primitive_cube_add(size=1.0, location=(math.cos(a)*1.05, 0, math.sin(a)*1.05))
        bl = bpy.context.active_object
        bl.scale = (2.0, 0.08, 0.36)
        bl.rotation_euler = (0.28, a, 0)
        bl.data.materials.append(mat_brass)
        bl.parent = prop
        bl.select_set(False)

    export_glb("airship.glb")

# =====================================================================
# 2. ICE JARL RAGNAR (jarl_ice.glb)
# =====================================================================
def build_jarl_ice():
    scene = reset_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS_DIR, "blacksmith.glb"))
    tint_imported_materials((0.18, 0.42, 0.68, 1.0), val=0.95, sat=0.75, factor=0.58, metallic=0.42, roughness=0.38, emit_col=(0.12, 0.45, 0.72), emit_str=0.18)
    root, min_z, max_z, H = get_root_and_bounds()

    mat_fur   = make_mat("JarlFur",    (0.86, 0.92, 0.98), metallic=0.0, roughness=0.85)
    mat_steel = make_mat("JarlSilver", (0.76, 0.84, 0.92), metallic=0.92, roughness=0.22)
    mat_ice   = make_mat("JarlIce",    (0.32, 0.88, 1.00), metallic=0.1, roughness=0.15, emit_col=(0.35, 0.90, 1.0), emit_str=3.2)

    head_z = min_z + H * 0.86
    # White Frost-Fur Mantle around shoulders
    bpy.ops.mesh.primitive_torus_add(major_radius=0.58, minor_radius=0.22, location=(0, 0.04, min_z + H * 0.66))
    fur = bpy.context.active_object
    fur.data.materials.append(mat_fur)
    fur.parent = root
    fur.select_set(False)

    # Silver Nordic Horned Crown
    bpy.ops.mesh.primitive_torus_add(major_radius=0.36, minor_radius=0.055, location=(0, 0, head_z + 0.14))
    circ = bpy.context.active_object
    circ.data.materials.append(mat_steel)
    circ.parent = root
    circ.select_set(False)
    for sx in (-1, 1):
        add_curve_mesh(scene, f"JarlHorn_{sx}", [
            (sx*0.34, 0, head_z + 0.15),
            (sx*0.62, -0.08, head_z + 0.36),
            (sx*0.52, -0.18, head_z + 0.66),
        ], [0.085, 0.06, 0.015], mat_ice, root)

    # Glowing Ice Battleaxe at right side
    add_curve_mesh(scene, "JarlAxeHaft", [(0.54, -0.18, min_z + 0.25), (0.54, -0.18, min_z + H * 0.95)], [0.045, 0.045], mat_steel, root)
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.54, -0.36, min_z + H * 0.82))
    blade = bpy.context.active_object
    blade.scale = (0.08, 0.52, 0.62)
    blade.data.materials.append(mat_ice)
    blade.parent = root
    blade.select_set(False)

    export_glb("jarl_ice.glb")

# =====================================================================
# 3. GOLDEN EMPEROR SVYATOSLAV (emperor_gold.glb)
# =====================================================================
def build_emperor_gold():
    scene = reset_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS_DIR, "hermit.glb"))
    tint_imported_materials((0.78, 0.52, 0.12, 1.0), val=1.1, sat=0.85, factor=0.62, metallic=0.65, roughness=0.28, emit_col=(0.85, 0.55, 0.1), emit_str=0.22)
    root, min_z, max_z, H = get_root_and_bounds()

    mat_gold = make_mat("EmpGold", (1.0, 0.78, 0.20), metallic=0.95, roughness=0.18, emit_col=(1.0, 0.78, 0.2), emit_str=1.5)
    mat_ruby = make_mat("EmpRuby", (0.85, 0.08, 0.14), metallic=0.2, roughness=0.25, emit_col=(0.95, 0.12, 0.16), emit_str=1.2)

    head_z = min_z + H * 0.88
    # Tall Radiant Sunburst Imperial Crown
    bpy.ops.mesh.primitive_torus_add(major_radius=0.38, minor_radius=0.055, location=(0, 0, head_z + 0.16))
    crown = bpy.context.active_object
    crown.data.materials.append(mat_gold)
    crown.parent = root
    crown.select_set(False)
    for i in range(8):
        a = (i / 8) * math.pi * 2
        bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.06, depth=0.45, location=(math.cos(a)*0.36, math.sin(a)*0.36, head_z + 0.36))
        ray = bpy.context.active_object
        ray.data.materials.append(mat_gold if i % 2 == 0 else mat_ruby)
        ray.parent = root
        ray.select_set(False)

    # Imperial Crimson-Gold Pauldrons + Sun Scepter
    for sx in (-1, 1):
        bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.24, location=(sx*0.48, 0, min_z + H * 0.66))
        sh = bpy.context.active_object
        sh.data.materials.append(mat_gold)
        sh.parent = root
        sh.select_set(False)

    add_curve_mesh(scene, "SunScepter", [(0.52, -0.22, min_z + 0.2), (0.52, -0.22, min_z + H * 0.96)], [0.04, 0.045], mat_gold, root)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.20, location=(0.52, -0.22, min_z + H * 1.02))
    orb = bpy.context.active_object
    orb.data.materials.append(mat_ruby)
    orb.parent = root
    orb.select_set(False)

    export_glb("emperor_gold.glb")

# =====================================================================
# 4. PIRATE CREW / BOATSWAIN TORVALD (pirate_crew.glb)
# =====================================================================
def build_pirate_crew():
    scene = reset_scene()
    bpy.ops.import_scene.gltf(filepath=os.path.join(MODELS_DIR, "villager.glb"))
    tint_imported_materials((0.12, 0.16, 0.24, 1.0), val=0.62, sat=0.85, factor=0.58, metallic=0.18, roughness=0.55)
    root, min_z, max_z, H = get_root_and_bounds()

    mat_band  = make_mat("CrewBandana", (0.82, 0.10, 0.12), metallic=0.05, roughness=0.55)
    mat_gold  = make_mat("CrewGold",    (0.92, 0.72, 0.18), metallic=0.92, roughness=0.25)
    mat_steel = make_mat("CrewSteel",   (0.78, 0.82, 0.88), metallic=0.95, roughness=0.20)

    head_z = min_z + H * 0.84
    # Red Pirate Bandana + Trailing Knot
    bpy.ops.mesh.primitive_torus_add(major_radius=0.38, minor_radius=0.075, location=(0, 0, head_z + 0.08))
    band = bpy.context.active_object
    band.data.materials.append(mat_band)
    band.parent = root
    band.select_set(False)
    add_curve_mesh(scene, "BandanaTail", [(0.15, 0.36, head_z + 0.05), (0.32, 0.56, head_z - 0.12)], [0.055, 0.025], mat_band, root)

    # Gold Earring + Belt Cutlass
    bpy.ops.mesh.primitive_torus_add(major_radius=0.08, minor_radius=0.02, location=(-0.38, 0, head_z - 0.08))
    ear = bpy.context.active_object
    ear.data.materials.append(mat_gold)
    ear.parent = root
    ear.select_set(False)

    add_curve_mesh(scene, "CrewCutlass", [(0.42, -0.05, min_z + H * 0.45), (0.48, -0.58, min_z + H * 0.50), (0.44, -0.96, min_z + H * 0.62)], [0.04, 0.045, 0.012], mat_steel, root)

    export_glb("pirate_crew.glb")

if __name__ == "__main__":
    build_airship()
    build_jarl_ice()
    build_emperor_gold()
    build_pirate_crew()
    print("ALL_V12_MODELS_DONE")
