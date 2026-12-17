"""
Generates the compact retro 16-bit 'Dermal Field Console / Skin-Layer Scanner' 3D prop
for Room 2: Bamboo Study (assets/models/dermal_field_console.glb).

Blender axes: X = depth (front faces +X into room center), Y = width along wall, Z = up.
Exported to glTF: (X, Z, -Y), minY = 0.
"""
import math
import os
import bpy
import bmesh
from PIL import Image, ImageDraw

OUT_DIR = "/workspace/assets/models"
TEX_DIR = "/workspace/assets/textures"
os.makedirs(OUT_DIR, exist_ok=True)
os.makedirs(TEX_DIR, exist_ok=True)


def generate_screen_texture():
    """Creates a crisp retro 16-bit pixel-art skin-layer scanner display texture."""
    w, h = 256, 192
    img = Image.new("RGB", (w, h), (12, 22, 42))
    d = ImageDraw.Draw(img)

    # Top dark navy HUD bar
    d.rectangle([0, 0, w, 34], fill=(14, 26, 52))
    d.rectangle([0, 34, w, 37], fill=(45, 226, 230))
    # Mini HUD bars (tug-of-war + integrity + ATP)
    d.rectangle([10, 10, 118, 22], fill=(28, 48, 86), outline=(72, 218, 224))
    d.rectangle([12, 12, 76, 20], fill=(64, 240, 220))
    d.rectangle([76, 12, 116, 20], fill=(248, 178, 52))
    d.rectangle([130, 10, 186, 22], fill=(32, 188, 148))
    d.rectangle([196, 10, 246, 22], fill=(168, 88, 246))

    # 5 Warm Peach / Cream / Soft Rose Skin Layers
    layers = [
        (38, 60, (252, 226, 176), (235, 198, 134)),   # Surface Sebum & Ducts
        (60, 88, (246, 204, 172), (222, 172, 140)),   # Stratum Corneum
        (88, 132, (238, 174, 162), (210, 142, 134)),  # Keratinized Epidermis
        (132, 164, (222, 146, 148), (192, 118, 124)), # Stratum Basale
        (164, 192, (164, 112, 152), (124, 82, 122)),  # Basement Membrane
    ]
    for y0, y1, fill_c, line_c in layers:
        d.rectangle([0, y0, w, y1], fill=fill_c)
        d.rectangle([0, y1 - 2, w, y1], fill=line_c)
        # Pixelated cell grid hints
        for x in range(12, w - 8, 22):
            d.rectangle([x, y0 + 5, x + 14, min(y1 - 4, y0 + 13)], outline=line_c)

    # Purple-and-gold sebum vent craters at top
    for vx in (52, 148, 212):
        d.rectangle([vx - 10, 40, vx + 10, 56], fill=(108, 48, 156))
        d.rectangle([vx - 6, 44, vx + 6, 52], fill=(252, 206, 68))

    # Golden budding Malassezia yeast cells
    for mx, my in [(68, 66), (138, 64), (196, 70), (96, 58)]:
        d.ellipse([mx - 6, my - 5, mx + 6, my + 5], fill=(255, 206, 62), outline=(146, 92, 18))
        d.ellipse([mx + 4, my - 8, mx + 10, my - 2], fill=(255, 224, 102), outline=(146, 92, 18))

    # Branching Dermatophyte hyphae
    for hx in (168, 204):
        d.line([(hx, 76), (hx, 146)], fill=(124, 54, 148), width=4)
        d.line([(hx, 104), (hx - 18, 116)], fill=(142, 68, 168), width=3)
        d.line([(hx, 118), (hx + 16, 132)], fill=(142, 68, 168), width=3)

    # Chibi Fugon pixel defender (purple mushroom cap with lime spots + cyan goggles)
    fx, fy = 104, 112
    d.rectangle([fx - 12, fy - 16, fx + 12, fy - 4], fill=(126, 46, 198), outline=(42, 16, 72))
    d.rectangle([fx - 8, fy - 14, fx - 4, fy - 10], fill=(142, 255, 58))
    d.rectangle([fx + 3, fy - 13, fx + 7, fy - 9], fill=(142, 255, 58))
    d.rectangle([fx - 8, fy - 4, fx + 8, fy + 4], fill=(255, 228, 206))
    d.rectangle([fx - 7, fy - 3, fx + 7, fy + 1], fill=(42, 232, 245))
    d.rectangle([fx - 8, fy + 4, fx + 8, fy + 15], fill=(42, 212, 228), outline=(24, 72, 112))
    # Cyan Bio-Pulse beam
    d.ellipse([fx + 14, fy - 4, fx + 34, fy + 12], outline=(42, 248, 255), width=3)

    # Subtle CRT scanline sheen
    for y in range(0, h, 4):
        for x in range(0, w, 2):
            r, g, b = img.getpixel((x, y))
            img.putpixel((x, y), (int(r * 0.90), int(g * 0.90), int(b * 0.92)))

    tex_path = os.path.join(TEX_DIR, "dermal_console_screen.png")
    img.save(tex_path)
    return tex_path


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.45, metallic=0.1, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_screen_mat(tex_path):
    mat = bpy.data.materials.new(name="ConsoleScreenMat")
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = 0.22
    bsdf.inputs["Metallic"].default_value = 0.05
    bsdf.inputs["Emission Strength"].default_value = 0.55

    tex_node = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(tex_path)
    img.pack()
    tex_node.image = img
    nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Emission Color"])
    return mat


def create_beveled_box(name, size, loc, mat, bevel=0.008, rot=(0, 0, 0)):
    sx, sy, sz = size
    mesh = bpy.data.meshes.new(name + "Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.scale(bm, vec=(sx, sy, sz), verts=bm.verts)
    if bevel > 0:
        bmesh.ops.bevel(
            bm,
            geom=list(bm.edges),
            offset=min(bevel, sx * 0.25, sy * 0.25, sz * 0.25),
            segments=2,
            affect="EDGES",
            clamp_overlap=True,
        )
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def create_cyl(name, r1, r2, depth, segs, loc, mat, rot=(0, 0, 0)):
    mesh = bpy.data.meshes.new(name + "Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=r1,
        radius2=r2,
        depth=depth,
    )
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def create_screen_quad(name, width_y, height_z, loc, rot_y, mat):
    """Creates a UV-mapped front-facing (+X) screen plane tilted slightly upward."""
    mesh = bpy.data.meshes.new(name + "Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    hw = width_y * 0.5
    hh = height_z * 0.5
    # Facing +X: when viewed from +X looking toward -X, left is +Y and right is -Y
    # Wait: in Blender, looking from +X toward -X: +Y is RIGHT, -Y is LEFT!
    # Let's verify: cross(( -1, 0, 0 ), (0, 0, 1)) = (0, 1, 0) -> +Y is RIGHT!
    verts = [
        (0.0, -hw, -hh),  # bottom-left
        (0.0, +hw, -hh),  # bottom-right
        (0.0, +hw, +hh),  # top-right
        (0.0, -hw, +hh),  # top-left
    ]
    faces = [(0, 1, 2, 3)]
    mesh.from_pydata(verts, [], faces)

    uv_layer = mesh.uv_layers.new(name="UVMap")
    uvs = [(0.0, 0.0), (1.0, 0.0), (1.0, 1.0), (0.0, 1.0)]
    for i, loop in enumerate(mesh.loops):
        uv_layer.data[i].uv = uvs[i]

    obj.location = loc
    obj.rotation_euler = (0.0, rot_y, 0.0)
    obj.data.materials.append(mat)
    return obj


def build_dermal_field_console():
    tex_path = generate_screen_texture()
    reset_scene()

    m_navy = make_mat("DermalNavy", (0.09, 0.13, 0.24), roughness=0.38, metallic=0.22)
    m_navy_dark = make_mat("DermalNavyDark", (0.05, 0.08, 0.16), roughness=0.45, metallic=0.25)
    m_teal = make_mat("DermalTeal", (0.12, 0.68, 0.72), roughness=0.30, metallic=0.18)
    m_cyan_glow = make_mat(
        "DermalCyanGlow",
        (0.20, 0.94, 0.98),
        roughness=0.18,
        emission=(0.16, 0.90, 0.96),
        emission_strength=1.5,
    )
    m_purple = make_mat("DermalPurple", (0.48, 0.20, 0.76), roughness=0.34, metallic=0.12)
    m_lime = make_mat(
        "DermalLime",
        (0.54, 0.98, 0.24),
        roughness=0.28,
        emission=(0.40, 0.92, 0.18),
        emission_strength=0.9,
    )
    m_gold = make_mat("DermalGold", (0.96, 0.76, 0.24), roughness=0.30, metallic=0.45)
    m_coral = make_mat("DermalCoral", (0.96, 0.36, 0.48), roughness=0.32, metallic=0.08)
    m_brass = make_mat("DermalBrass", (0.82, 0.66, 0.28), roughness=0.28, metallic=0.76)
    m_screen = make_screen_mat(tex_path)

    # All meshes prefixed with "DermalConsole_" for strict raycast targeting
    # 4 tiny rubber/brass feet grounded at z = 0
    for fx in (-0.09, 0.09):
        for fy in (-0.13, 0.13):
            create_cyl(f"DermalConsole_Foot_{fx:.2f}_{fy:.2f}", 0.016, 0.014, 0.016, 10, (fx, fy, 0.008), m_brass)

    # Sloped arcade control deck base (z = 0.016 .. 0.095)
    create_beveled_box("DermalConsole_Base", (0.24, 0.34, 0.072), (0.0, 0.0, 0.052), m_navy, bevel=0.010)
    # Front cyan trim strip
    create_beveled_box("DermalConsole_FrontTrim", (0.014, 0.31, 0.014), (0.118, 0.0, 0.036), m_teal, bevel=0.003)

    # Control deck panel (angled front lip on +X side)
    create_beveled_box(
        "DermalConsole_ControlDeck",
        (0.11, 0.31, 0.022),
        (0.068, 0.0, 0.092),
        m_navy_dark,
        bevel=0.005,
        rot=(0.0, 0.22, 0.0),
    )

    # Retro D-pad cross on left side (-Y) of control deck
    create_beveled_box("DermalConsole_DpadH", (0.016, 0.044, 0.014), (0.076, -0.095, 0.106), m_teal, bevel=0.002, rot=(0, 0.22, 0))
    create_beveled_box("DermalConsole_DpadV", (0.044, 0.016, 0.014), (0.076, -0.095, 0.106), m_teal, bevel=0.002, rot=(0, 0.22, 0))

    # Arcade action buttons on right side (+Y): Cyan Bio-Pulse, Gold Sebum Balance, Lime Immune
    create_cyl("DermalConsole_BtnBio", 0.016, 0.016, 0.016, 14, (0.074, 0.038, 0.107), m_cyan_glow, rot=(0, 0.22, 0))
    create_cyl("DermalConsole_BtnSebum", 0.013, 0.013, 0.015, 14, (0.088, 0.082, 0.104), m_gold, rot=(0, 0.22, 0))
    create_cyl("DermalConsole_BtnImmune", 0.013, 0.013, 0.015, 14, (0.062, 0.108, 0.110), m_lime, rot=(0, 0.22, 0))

    # Main CRT / 16-bit Dermal Scanner Monitor Housing (sitting behind control deck)
    create_beveled_box("DermalConsole_MonitorBody", (0.15, 0.32, 0.21), (-0.045, 0.0, 0.188), m_navy, bevel=0.014)
    # Rear CRT vent bump
    create_beveled_box("DermalConsole_MonitorBack", (0.05, 0.24, 0.15), (-0.125, 0.0, 0.188), m_navy_dark, bevel=0.010)
    # Teal frame bezel around screen
    create_beveled_box("DermalConsole_Bezel", (0.024, 0.295, 0.188), (0.028, 0.0, 0.194), m_teal, bevel=0.006, rot=(0, -0.10, 0))
    # Dark inner screen recess
    create_beveled_box("DermalConsole_ScreenBacking", (0.014, 0.265, 0.162), (0.036, 0.0, 0.194), m_navy_dark, bevel=0.003, rot=(0, -0.10, 0))
    # Glowing 16-bit Skin-Layer Scanner Screen Quad
    create_screen_quad("DermalConsole_Screen", 0.252, 0.150, (0.045, 0.0, 0.195), -0.10, m_screen)

    # Top marquee header crest with purple Fugon mushroom emblem + lime spots
    create_beveled_box("DermalConsole_Marquee", (0.06, 0.28, 0.032), (-0.015, 0.0, 0.305), m_purple, bevel=0.006)
    create_cyl("DermalConsole_LedL", 0.007, 0.007, 0.014, 10, (0.018, -0.105, 0.305), m_lime, rot=(0, math.pi * 0.5, 0))
    create_cyl("DermalConsole_LedR", 0.007, 0.007, 0.014, 10, (0.018, 0.105, 0.305), m_cyan_glow, rot=(0, math.pi * 0.5, 0))
    create_beveled_box("DermalConsole_MarqueeStripe", (0.010, 0.16, 0.010), (0.016, 0.0, 0.305), m_gold, bevel=0.002)

    # Compact handheld cyan dermal scanner probe docked on the right side (+Y)
    create_beveled_box("DermalConsole_ProbeDock", (0.055, 0.032, 0.075), (-0.02, 0.172, 0.145), m_navy_dark, bevel=0.005)
    create_cyl("DermalConsole_ProbeBody", 0.012, 0.015, 0.11, 12, (-0.02, 0.176, 0.185), m_teal)
    create_cyl("DermalConsole_ProbeTip", 0.014, 0.008, 0.026, 12, (-0.02, 0.176, 0.248), m_cyan_glow)
    create_cyl("DermalConsole_ProbeRing", 0.016, 0.016, 0.010, 12, (-0.02, 0.176, 0.232), m_coral)

    # Apply transforms, ensure UVs exist on all meshes, ground min_z = 0
    bpy.ops.object.select_all(action="DESELECT")
    meshes = [o for o in bpy.data.objects if o.type == "MESH"]
    min_z = min(min((o.matrix_world @ v.co).z for v in o.data.vertices) for o in meshes)
    for o in meshes:
        o.location.z -= min_z

    bpy.context.view_layer.update()
    for o in meshes:
        bpy.ops.object.select_all(action="DESELECT")
        o.select_set(True)
        bpy.context.view_layer.objects.active = o
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        if not o.data.uv_layers:
            bpy.ops.object.mode_set(mode="EDIT")
            bpy.ops.mesh.select_all(action="SELECT")
            bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.02)
            bpy.ops.object.mode_set(mode="OBJECT")

    out_path = os.path.join(OUT_DIR, "dermal_field_console.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_lights=False,
        export_image_format="AUTO",
        export_image_quality=88,
    )
    print(f"Exported {out_path} with {len(meshes)} meshes")


if __name__ == "__main__":
    build_dermal_field_console()
