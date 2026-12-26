# Blender 5.3.1: Kitbash pro KayKit armored knight (with full skeletal rig & animations!)
# into a badass Dark-Fantasy Winged Devil Lord ("Дьявол") -> exports assets/models/devil_boss.glb
import bpy, bmesh, math
from mathutils import Vector

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

# 1. Import pro stylized armored knight base (preserves real anatomy, armor & animations!)
BASE_GLB = "/Users/kostya/.gemini/antigravity/scratch/broak-danger-soul/assets/models/elite_knight.glb"
bpy.ops.import_scene.gltf(filepath=BASE_GLB)

# Recolor base armor materials to Dark Obsidian Steel + Crimson Hellfire Emissive!
for mat in bpy.data.materials:
    if not mat.use_nodes:
        continue
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    if not bsdf:
        continue
    # Darken albedo into menacing obsidian-crimson metallic armor
    base_in = bsdf.inputs["Base Color"]
    if base_in.is_linked:
        # Insert Hue/Sat/Value node to darken & tint crimson-obsidian
        links = mat.node_tree.links
        from_sock = base_in.links[0].from_socket
        hsv = mat.node_tree.nodes.new("ShaderNodeHueSaturation")
        hsv.inputs["Hue"].default_value = 0.0
        hsv.inputs["Saturation"].default_value = 0.45
        hsv.inputs["Value"].default_value = 0.22
        mix = mat.node_tree.nodes.new("ShaderNodeMix")
        mix.data_type = 'RGBA'
        mix.inputs["Factor"].default_value = 0.35
        mix.inputs[7].default_value = (0.35, 0.03, 0.05, 1.0)
        links.new(from_sock, hsv.inputs["Color"])
        links.new(hsv.outputs["Color"], mix.inputs[6])
        links.new(mix.outputs[2], base_in)
    else:
        base_in.default_value = (0.08, 0.04, 0.06, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.65
    bsdf.inputs["Roughness"].default_value = 0.32
    bsdf.inputs["Emission Color"].default_value = (0.75, 0.08, 0.04, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 0.22

# Find armature & root bounds
arm = next((o for o in bpy.data.objects if o.type == 'ARMATURE'), None)
meshes = [o for o in bpy.data.objects if o.type == 'MESH']
min_z = min((o.matrix_world @ Vector(b)).z for o in meshes for b in o.bound_box)
max_z = max((o.matrix_world @ Vector(b)).z for o in meshes for b in o.bound_box)
H = max_z - min_z
print(f"Base knight height: {H:.2f} (z={min_z:.2f}..{max_z:.2f}), armature={arm.name if arm else None}")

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

mat_horn  = make_mat("DevilHorn",  (0.10, 0.08, 0.08), metallic=0.15, roughness=0.38)
mat_magma = make_mat("DevilMagma", (1.00, 0.20, 0.03), metallic=0.0,  roughness=0.18, emit_col=(1.0, 0.25, 0.04), emit_str=5.5)
mat_gold  = make_mat("DevilGold",  (0.62, 0.38, 0.08), metallic=0.92, roughness=0.24)
mat_wing  = make_mat("DevilWing",  (0.16, 0.02, 0.04), metallic=0.12, roughness=0.52, emit_col=(0.45, 0.03, 0.05), emit_str=0.45)

def add_curve_mesh(name, pts, radii, mat, parent_obj):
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
    for p in obj.data.polygons: p.use_smooth = True
    obj.parent = parent_obj
    obj.select_set(False)
    return obj

parent_root = arm if arm else bpy.data.objects[0]

# ===== 2. MASSIVE SWEPT CURVED DEMON HORNS + GLOWING EYES + FLOATING CROWN =====
head_z = min_z + H * 0.84
for sx in (-1, 1):
    side = "L" if sx < 0 else "R"
    # Sweeping curved horns (front of KayKit models is +Y in Blender -> -Z/forward)
    add_curve_mesh(f"DemonHorn_{side}", [
        (sx*0.22, -0.02, head_z + 0.16),
        (sx*0.58,  0.14, head_z + 0.48),
        (sx*0.78,  0.04, head_z + 0.92),
        (sx*0.58, -0.26, head_z + 1.28),
        (sx*0.36, -0.38, head_z + 1.45)
    ], [0.14, 0.11, 0.08, 0.045, 0.015], mat_horn, parent_root)

    # Glowing Hellfire Eyes tucked right inside the skull eye sockets!
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=2, radius=0.075, location=(sx*0.16, -0.34, head_z - 0.17))
    eye = bpy.context.active_object
    eye.name = f"DevilEye_{side}"
    eye.data.materials.append(mat_magma)
    eye.parent = parent_root
    eye.select_set(False)

# Floating Jagged Obsidian-Gold Crown
bpy.ops.mesh.primitive_torus_add(major_radius=0.38, minor_radius=0.04, location=(0, 0, head_z + 0.48))
crown = bpy.context.active_object
crown.name = "DevilCrown"
crown.data.materials.append(mat_gold)
crown.parent = parent_root
crown.select_set(False)
for i in range(6):
    a = (i / 6) * math.pi * 2
    bpy.ops.mesh.primitive_cone_add(vertices=4, radius1=0.06, depth=0.32, location=(math.cos(a)*0.38, math.sin(a)*0.38, head_z + 0.62))
    sp = bpy.context.active_object
    sp.data.materials.append(mat_magma)
    sp.parent = parent_root
    sp.select_set(False)

# ===== 3. HUGE ARTICULATED BAT-LIKE DEMON WINGS (Wing_L, Wing_R) =====
wing_z = min_z + H * 0.62
for sx in (-1, 1):
    side = "L" if sx < 0 else "R"
    wp = bpy.data.objects.new(f"Wing_{side}", None)
    wp.location = (sx*0.32, 0.34, wing_z)
    wp.parent = parent_root
    scene.collection.objects.link(wp)

    add_curve_mesh(f"WingBone_{side}", [
        (0, 0, 0),
        (sx*0.95, 0.42, 0.95),
        (sx*2.05, 0.65, 1.25),
        (sx*2.65, 0.40, 0.65)
    ], [0.11, 0.085, 0.065, 0.02], mat_horn, wp)

    for fi, (p0, p1) in enumerate([
        ((sx*0.95, 0.42, 0.95), (sx*1.35, 0.55, -0.25)),
        ((sx*1.58, 0.58, 1.15), (sx*2.05, 0.62, -0.45)),
        ((sx*2.05, 0.65, 1.25), (sx*2.68, 0.48, -0.28))
    ]):
        add_curve_mesh(f"WingRib_{side}_{fi}", [p0, p1], [0.045, 0.015], mat_horn, wp)

    bm = bmesh.new()
    vs = [bm.verts.new(v) for v in [
        (0, 0, -0.35),
        (sx*0.95, 0.42, 0.95),
        (sx*2.05, 0.65, 1.25),
        (sx*2.65, 0.40, 0.65),
        (sx*2.68, 0.48, -0.28),
        (sx*2.05, 0.62, -0.45),
        (sx*1.35, 0.55, -0.25),
        (sx*0.55, 0.25, -0.48)
    ]]
    bm.faces.new(vs)
    wm = bpy.data.meshes.new(f"WingMem_{side}")
    bm.to_mesh(wm)
    bm.free()
    wobj = bpy.data.objects.new(f"WingMem_{side}", wm)
    scene.collection.objects.link(wobj)
    wobj.parent = wp
    wobj.data.materials.append(mat_wing)
    sol = wobj.modifiers.new("Sol", "SOLIDIFY")
    sol.thickness = 0.04

# ===== 4. BARBED DEMON TAIL =====
add_curve_mesh("DevilTail", [
    (0, 0.28, min_z + H * 0.36),
    (0, 0.85, min_z + H * 0.22),
    (0.25, 1.38, min_z + H * 0.18),
    (0.10, 1.85, min_z + H * 0.35)
], [0.13, 0.095, 0.065, 0.025], mat_horn, parent_root)

# Export to assets/models/devil_boss.glb!
out_glb = "/Users/kostya/.gemini/antigravity/scratch/broak-danger-soul/assets/models/devil_boss.glb"
bpy.ops.export_scene.gltf(
    filepath=out_glb,
    export_format='GLB',
    export_apply=True,
    export_materials='EXPORT'
)
print("EXPORTED_KITBASH_DEVIL:", out_glb)

# Render preview PNG!
scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x = 640
scene.render.resolution_y = 640
scene.world = bpy.data.worlds.new("PrevWorld")
scene.world.use_nodes = True
scene.world.node_tree.nodes["Background"].inputs[0].default_value = (0.04, 0.02, 0.05, 1.0)

cam = bpy.data.objects.new("Cam", bpy.data.cameras.new("Cam"))
scene.collection.objects.link(cam)
cam.location = (1.8, -5.8, H * 0.72)
cam.rotation_euler = (Vector((0, 0, H * 0.58)) - cam.location).to_track_quat('-Z', 'Y').to_euler()
scene.camera = cam

kl = bpy.data.lights.new("Key", type='AREA'); kl.energy = 380; kl.color = (1.0, 0.75, 0.58)
ko = bpy.data.objects.new("Key", kl); ko.location = (3.2, -4.5, 4.5); scene.collection.objects.link(ko)
rl = bpy.data.lights.new("Rim", type='POINT'); rl.energy = 320; rl.color = (1.0, 0.22, 0.12)
ro = bpy.data.objects.new("Rim", rl); ro.location = (-3.0, 2.8, 3.8); scene.collection.objects.link(ro)

prev_png = "/Users/kostya/.gemini/antigravity/brain/89bdd1ba-9b0f-46e5-9db2-f3fa854501af/scratch/devil_boss_preview.png"
scene.render.filepath = prev_png
bpy.ops.render.render(write_still=True)
print("PREVIEW_PNG:", prev_png)
