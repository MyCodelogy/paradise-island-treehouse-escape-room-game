"""
Generates the pastel-styled 'Global Epidemiology & Dimorphism Workbench' 3D prop
for Room 5: Canopy Lookout (assets/models/room5_systemic_workbench.glb).

Features:
- Pastel cream & mint wooden/alloy workbench table with shelves & rounded trim
- Stylized 3D world globe on a tilted brass/pastel meridian arc (with a glowing Thailand beacon)
- Upright pastel Global Epidemiology world map display board behind the desk
- 4 pastel specimen canisters (mint, turquoise, peach pink, hydrangea blue)
- Glowing pastel diagnostic console with tilted screen & tactile buttons

Blender axes: X = width along South wall, Y = depth (front faces +Y in Blender -> -Z North in glTF), Z = up.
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


def generate_map_board_texture():
    """Creates a crisp pastel Global Epidemiology world map board texture."""
    w, h = 512, 288
    img = Image.new("RGB", (w, h), (232, 248, 247))
    d = ImageDraw.Draw(img)

    # Outer pastel hydrangea frame & header bar
    d.rectangle([0, 0, w - 1, h - 1], outline=(107, 155, 242), width=6)
    d.rectangle([6, 6, w - 7, 40], fill=(42, 32, 68))
    # Header pastel dots (mint, lime, turquoise, peach, hydrangea)
    dot_colors = [
        (120, 232, 186),
        (188, 240, 128),
        (110, 224, 232),
        (252, 168, 182),
        (150, 186, 252),
    ]
    for i, c in enumerate(dot_colors):
        cx = 24 + i * 20
        d.ellipse([cx - 6, 17, cx + 6, 29], fill=c)

    # Subtle graticule lines
    for gx in range(40, w - 20, 48):
        d.line([(gx, 46), (gx, h - 18)], fill=(208, 236, 238), width=1)
    for gy in range(72, h - 18, 42):
        d.line([(16, gy), (w - 16, gy)], fill=(208, 236, 238), width=1)

    # Stylized continents in soft warm cream/sage
    land = (218, 238, 206)
    land_edge = (152, 190, 156)
    # North America
    d.polygon([(46, 76), (132, 68), (156, 108), (126, 152), (96, 156), (76, 124)], fill=land, outline=land_edge)
    # South America
    d.polygon([(126, 162), (168, 172), (178, 208), (154, 256), (132, 242), (124, 198)], fill=land, outline=land_edge)
    # Europe & Africa
    d.polygon([(226, 68), (294, 66), (302, 114), (242, 118)], fill=land, outline=land_edge)
    d.polygon([(232, 126), (292, 128), (308, 176), (278, 240), (248, 228), (228, 172)], fill=land, outline=land_edge)
    # Asia & SE Asia
    d.polygon([(304, 66), (434, 72), (456, 124), (412, 162), (356, 156), (312, 126)], fill=land, outline=land_edge)
    # Thailand / Indochina peninsula
    d.polygon([(388, 146), (406, 152), (402, 182), (390, 178)], fill=(142, 236, 194), outline=(44, 168, 126))
    # Australia
    d.polygon([(404, 198), (464, 196), (470, 238), (416, 244)], fill=land, outline=land_edge)

    # 4 Endemic pastel hotspots
    # Blastomyces (Hydrangea Blue - Great Lakes / NA)
    d.ellipse([96, 86, 134, 114], fill=(154, 192, 255), outline=(82, 126, 224), width=2)
    # Histoplasma NA (Mint - Ohio/Miss)
    d.ellipse([98, 108, 130, 136], fill=(134, 240, 198), outline=(40, 168, 125), width=2)
    # Coccidioides (Peach Pink - SW US / Mexico)
    d.ellipse([68, 114, 102, 144], fill=(255, 178, 192), outline=(222, 106, 128), width=2)
    # Paracoccidioides (Turquoise - South America)
    d.ellipse([134, 178, 172, 224], fill=(136, 236, 242), outline=(29, 154, 166), width=2)
    # Histoplasma THAILAND Highlight (Glowing Mint + Gold ring)
    d.ellipse([382, 148, 412, 178], fill=(106, 242, 188), outline=(255, 206, 84), width=3)
    d.ellipse([392, 158, 402, 168], fill=(255, 255, 255))

    # Bottom legend strip
    d.rectangle([16, h - 26, w - 16, h - 8], fill=(250, 246, 238), outline=(196, 214, 220))
    legend_c = [(40, 168, 125), (82, 126, 224), (222, 106, 128), (29, 154, 166)]
    for i, c in enumerate(legend_c):
        lx = 34 + i * 116
        d.ellipse([lx, h - 22, lx + 12, h - 12], fill=c)
        d.rectangle([lx + 18, h - 20, lx + 86, h - 14], fill=(156, 148, 178))

    tex_path = os.path.join(TEX_DIR, "room5_map_board.png")
    img.save(tex_path)
    return tex_path


def generate_console_screen_texture():
    """Creates a pastel glowing Dimorphism & Epidemiology console screen texture."""
    w, h = 256, 192
    img = Image.new("RGB", (w, h), (34, 28, 56))
    d = ImageDraw.Draw(img)

    # Header bar
    d.rectangle([0, 0, w, 28], fill=(48, 40, 78))
    d.rectangle([0, 28, w, 32], fill=(116, 236, 224))
    # 4 pastel stage pills
    pill_c = [(134, 240, 198), (198, 242, 134), (136, 236, 242), (255, 178, 192)]
    for i, c in enumerate(pill_c):
        x0 = 12 + i * 60
        d.rounded_rectangle([x0, 7, x0 + 52, 21], radius=5, fill=c)

    # Left panel: 25C Mold (tuberculate macroconidium)
    d.rounded_rectangle([12, 42, 122, 146], radius=10, fill=(244, 252, 248), outline=(134, 240, 198), width=2)
    d.line([(26, 124), (106, 74)], fill=(120, 138, 156), width=4)
    d.line([(62, 100), (62, 66)], fill=(120, 138, 156), width=3)
    # Spiky tuberculate macroconidium
    cx, cy = 62, 64
    for a in range(0, 360, 45):
        rad = math.radians(a)
        d.line([(cx, cy), (cx + int(math.cos(rad) * 18), cy + int(math.sin(rad) * 18))], fill=(88, 120, 168), width=3)
    d.ellipse([cx - 12, cy - 12, cx + 12, cy + 12], fill=(154, 192, 255), outline=(66, 98, 154), width=2)

    # Right panel: 37C Host (spherule & yeasts)
    d.rounded_rectangle([134, 42, 244, 146], radius=10, fill=(254, 244, 248), outline=(255, 178, 192), width=2)
    scx, scy = 189, 92
    d.ellipse([scx - 28, scy - 28, scx + 28, scy + 28], fill=(176, 214, 255), outline=(82, 126, 224), width=4)
    for ox, oy in [(-12, -10), (10, -10), (0, 0), (-12, 10), (10, 10), (0, -14), (0, 14)]:
        d.ellipse([scx + ox - 6, scy + oy - 6, scx + ox + 6, scy + oy + 6], fill=(116, 164, 246), outline=(56, 86, 158))

    # Bottom status bar
    d.rounded_rectangle([12, 156, 244, 180], radius=6, fill=(58, 48, 92), outline=(136, 236, 242), width=2)
    d.rounded_rectangle([20, 163, 170, 173], radius=3, fill=(134, 240, 198))
    d.ellipse([222, 162, 234, 174], fill=(255, 178, 192))

    tex_path = os.path.join(TEX_DIR, "room5_console_screen.png")
    img.save(tex_path)
    return tex_path


def generate_globe_texture():
    """Creates an equirectangular pastel globe texture with Thailand highlighted."""
    w, h = 256, 128
    img = Image.new("RGB", (w, h), (154, 228, 234))
    d = ImageDraw.Draw(img)

    # Soft pastel continents
    land = (182, 238, 196)
    # Americas
    d.ellipse([28, 22, 74, 64], fill=land)
    d.ellipse([54, 62, 86, 108], fill=(144, 232, 226))
    # Europe / Africa
    d.ellipse([116, 20, 156, 48], fill=land)
    d.ellipse([118, 48, 158, 98], fill=land)
    # Asia
    d.ellipse([156, 20, 224, 66], fill=land)
    # Australia
    d.ellipse([198, 76, 232, 102], fill=(246, 226, 186))

    # Endemic pastel dots on globe
    d.ellipse([44, 34, 60, 48], fill=(154, 192, 255))   # NA Blastomyces/Histo
    d.ellipse([36, 44, 50, 56], fill=(255, 178, 192))   # SW US Coccidioides
    d.ellipse([64, 72, 80, 94], fill=(116, 236, 240))   # SA Paracoccidioides
    # Thailand bright mint/gold beacon
    d.ellipse([186, 50, 204, 68], fill=(92, 242, 178), outline=(255, 214, 92), width=2)

    tex_path = os.path.join(TEX_DIR, "room5_globe_tex.png")
    img.save(tex_path)
    return tex_path


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, color, roughness=0.45, metallic=0.08, emission=None, emission_strength=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if alpha < 1.0:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND"
    if emission is not None:
        if "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        elif "Emission" in bsdf.inputs:
            bsdf.inputs["Emission"].default_value = (*emission, 1.0)
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_textured_mat(name, img_path, roughness=0.25, emission_strength=0.55):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    tex = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(img_path)
    img.pack()
    tex.image = img
    nt.links.new(tex.outputs["Color"], bsdf.inputs["Base Color"])
    if emission_strength > 0:
        if "Emission Color" in bsdf.inputs:
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission Color"])
        elif "Emission" in bsdf.inputs:
            nt.links.new(tex.outputs["Color"], bsdf.inputs["Emission"])
        if "Emission Strength" in bsdf.inputs:
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = 0.02
    return mat


def add_box(name, size, loc, mat, rot=(0, 0, 0), bevel=0.012):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if bevel > 0:
        mod = obj.modifiers.new("Bevel", "BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    obj.data.materials.append(mat)
    return obj


def add_cyl(name, radius, depth, loc, mat, rot=(0, 0, 0), verts=24):
    bpy.ops.mesh.primitive_cylinder_add(vertices=verts, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    obj.data.materials.append(mat)
    return obj


def add_uv_plane(name, width, height, loc, rot, mat):
    mesh = bpy.data.meshes.new(name)
    bm = bmesh.new()
    hw, hh = width * 0.5, height * 0.5
    v0 = bm.verts.new((-hw, 0, -hh))
    v1 = bm.verts.new((hw, 0, -hh))
    v2 = bm.verts.new((hw, 0, hh))
    v3 = bm.verts.new((-hw, 0, hh))
    face = bm.faces.new((v0, v1, v2, v3))
    uv_layer = bm.loops.layers.uv.new("UVMap")
    uvs = [(0, 0), (1, 0), (1, 1), (0, 1)]
    for loop, uv in zip(face.loops, uvs):
        loop[uv_layer].uv = uv
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    return obj


def build_workbench():
    reset_scene()
    map_tex = generate_map_board_texture()
    screen_tex = generate_console_screen_texture()
    globe_tex = generate_globe_texture()

    # Pastel palette materials
    mat_cream = make_mat("R5_CreamWood", (0.95, 0.92, 0.85), roughness=0.52, metallic=0.04)
    mat_mint_frame = make_mat("R5_MintFrame", (0.64, 0.90, 0.78), roughness=0.38, metallic=0.12)
    mat_hydrangea = make_mat("R5_Hydrangea", (0.64, 0.76, 0.96), roughness=0.36, metallic=0.14)
    mat_peach = make_mat("R5_Peach", (0.96, 0.68, 0.74), roughness=0.36, metallic=0.10)
    mat_turquoise = make_mat("R5_Turquoise", (0.48, 0.86, 0.90), roughness=0.34, metallic=0.14)
    mat_lime = make_mat("R5_Lime", (0.76, 0.93, 0.54), roughness=0.36, metallic=0.10)
    mat_brass = make_mat("R5_Brass", (0.86, 0.72, 0.42), roughness=0.28, metallic=0.68)
    mat_plum = make_mat("R5_DarkPlum", (0.18, 0.14, 0.28), roughness=0.40, metallic=0.18)

    mat_can_mint = make_mat("R5_CanMint", (0.42, 0.92, 0.74), roughness=0.14, metallic=0.05, emission=(0.30, 0.88, 0.68), emission_strength=0.45)
    mat_can_turq = make_mat("R5_CanTurq", (0.34, 0.88, 0.94), roughness=0.14, metallic=0.05, emission=(0.24, 0.82, 0.90), emission_strength=0.45)
    mat_can_peach = make_mat("R5_CanPeach", (0.98, 0.62, 0.72), roughness=0.14, metallic=0.05, emission=(0.95, 0.52, 0.64), emission_strength=0.45)
    mat_can_blue = make_mat("R5_CanBlue", (0.56, 0.74, 0.98), roughness=0.14, metallic=0.05, emission=(0.48, 0.68, 0.98), emission_strength=0.45)
    mat_glow_led = make_mat("R5_GlowLED", (0.45, 0.98, 0.86), roughness=0.2, emission=(0.45, 0.98, 0.86), emission_strength=2.4)

    mat_map_board = make_textured_mat("R5_MapBoardTex", map_tex, roughness=0.28, emission_strength=0.38)
    mat_console_screen = make_textured_mat("R5_ConsoleScreenTex", screen_tex, roughness=0.18, emission_strength=0.95)
    mat_globe = make_textured_mat("R5_GlobeTex", globe_tex, roughness=0.30, emission_strength=0.24)

    # 1. Workbench Table (1.85m wide x 0.82m deep x 0.84m tall)
    # 4 legs
    for sx in (-0.82, 0.82):
        for sy in (-0.32, 0.32):
            add_box(f"Room5Workbench_Leg_{sx:.1f}_{sy:.1f}", (0.09, 0.09, 0.80), (sx, sy, 0.40), mat_mint_frame, bevel=0.015)
            add_cyl(f"Room5Workbench_Foot_{sx:.1f}_{sy:.1f}", 0.055, 0.04, (sx, sy, 0.02), mat_brass)
    # Lower storage shelf
    add_box("Room5Workbench_LowerShelf", (1.62, 0.60, 0.045), (0.0, 0.0, 0.24), mat_cream, bevel=0.01)
    # Pastel storage drawers under desktop
    add_box("Room5Workbench_DrawerLeft", (0.52, 0.54, 0.14), (-0.48, 0.06, 0.69), mat_hydrangea, bevel=0.012)
    add_box("Room5Workbench_DrawerRight", (0.52, 0.54, 0.14), (0.48, 0.06, 0.69), mat_peach, bevel=0.012)
    add_cyl("Room5Workbench_KnobL", 0.024, 0.04, (-0.48, 0.35, 0.69), mat_brass, rot=(math.pi / 2, 0, 0))
    add_cyl("Room5Workbench_KnobR", 0.024, 0.04, (0.48, 0.35, 0.69), mat_brass, rot=(math.pi / 2, 0, 0))
    # Main tabletop
    add_box("Room5Workbench_Top", (1.88, 0.84, 0.065), (0.0, 0.0, 0.82), mat_cream, bevel=0.016)
    # Pastel front trim strip
    add_box("Room5Workbench_Trim", (1.84, 0.024, 0.03), (0.0, 0.422, 0.82), mat_turquoise, bevel=0.005)

    desk_top_z = 0.852

    # 2. Upright Global Epidemiology World Map Board (back-center, facing +Y)
    # Support struts
    add_box("Room5Workbench_BoardPostL", (0.05, 0.05, 0.86), (-0.64, -0.33, desk_top_z + 0.43), mat_mint_frame, bevel=0.008)
    add_box("Room5Workbench_BoardPostR", (0.05, 0.05, 0.86), (0.64, -0.33, desk_top_z + 0.43), mat_mint_frame, bevel=0.008)
    # Board backing frame
    add_box("Room5Workbench_MapFrame", (1.42, 0.055, 0.82), (0.0, -0.32, desk_top_z + 0.52), mat_hydrangea, bevel=0.014)
    # Textured map face facing +Y
    add_uv_plane("Room5Workbench_MapFace", 1.32, 0.74, (0.0, -0.290, desk_top_z + 0.52), (0, 0, math.pi), mat_map_board)
    # Top light bar on map board
    add_box("Room5Workbench_MapLamp", (0.76, 0.06, 0.035), (0.0, -0.25, desk_top_z + 0.95), mat_brass, bevel=0.008)
    add_box("Room5Workbench_MapLampGlow", (0.68, 0.03, 0.014), (0.0, -0.25, desk_top_z + 0.928), mat_glow_led, bevel=0.002)

    # 3. Stylized 3D World Globe (left side of tabletop)
    gx, gy = -0.58, 0.08
    add_cyl("Room5Workbench_GlobeBase", 0.13, 0.035, (gx, gy, desk_top_z + 0.018), mat_brass)
    add_cyl("Room5Workbench_GlobeStem", 0.025, 0.11, (gx, gy, desk_top_z + 0.08), mat_brass)
    # Tilted brass meridian ring
    bpy.ops.mesh.primitive_torus_add(
        major_radius=0.225,
        minor_radius=0.014,
        major_segments=32,
        minor_segments=10,
        location=(gx, gy, desk_top_z + 0.34),
        rotation=(math.radians(90), math.radians(22), math.radians(15)),
    )
    ring = bpy.context.active_object
    ring.name = "Room5Workbench_GlobeRing"
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    ring.data.materials.append(mat_brass)
    # Globe sphere
    bpy.ops.mesh.primitive_uv_sphere_add(
        segments=28,
        ring_count=16,
        radius=0.195,
        location=(gx, gy, desk_top_z + 0.34),
        rotation=(0.0, math.radians(22), math.radians(-35)),
    )
    globe = bpy.context.active_object
    globe.name = "Room5Workbench_Globe"
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    globe.data.materials.append(mat_globe)
    # Small glowing Thailand beacon pin on the front-right of the globe
    bpy.ops.mesh.primitive_uv_sphere_add(segments=12, ring_count=8, radius=0.022, location=(gx + 0.10, gy + 0.16, desk_top_z + 0.37))
    pin = bpy.context.active_object
    pin.name = "Room5Workbench_ThailandPin"
    pin.data.materials.append(mat_glow_led)

    # 4. Glowing Pastel Diagnostic Console (center-right of tabletop)
    cx, cy = 0.08, 0.06
    # Angled housing
    add_box("Room5Workbench_ConsoleBase", (0.56, 0.36, 0.10), (cx, cy + 0.04, desk_top_z + 0.05), mat_cream, bevel=0.016)
    add_box("Room5Workbench_ConsoleBody", (0.52, 0.24, 0.36), (cx, cy - 0.04, desk_top_z + 0.24), mat_plum, rot=(math.radians(-16), 0, 0), bevel=0.018)
    add_box("Room5Workbench_ConsoleBezel", (0.48, 0.03, 0.32), (cx, cy + 0.075, desk_top_z + 0.25), mat_turquoise, rot=(math.radians(-16), 0, 0), bevel=0.008)
    # Glowing screen face (facing +Y tilted slightly upward)
    add_uv_plane(
        "Room5Workbench_ConsoleScreen",
        0.43,
        0.27,
        (cx, cy + 0.092, desk_top_z + 0.254),
        (math.radians(-16), 0, math.pi),
        mat_console_screen,
    )
    # Pastel tactile console buttons on front deck
    btn_mats = [mat_mint_frame, mat_lime, mat_turquoise, mat_peach, mat_hydrangea]
    for i, bm_mat in enumerate(btn_mats):
        bx = cx - 0.18 + i * 0.09
        add_box(f"Room5Workbench_Btn_{i}", (0.062, 0.052, 0.022), (bx, cy + 0.16, desk_top_z + 0.108), bm_mat, bevel=0.005)

    # 5. Four Pastel Specimen Canisters (right side of tabletop in a neat rack)
    rx, ry = 0.64, 0.05
    add_box("Room5Workbench_RackBase", (0.42, 0.24, 0.035), (rx, ry, desk_top_z + 0.018), mat_mint_frame, bevel=0.008)
    canister_specs = [
        (-0.14, -0.04, 0.24, mat_can_mint),
        (-0.04, 0.05, 0.28, mat_can_blue),
        (0.06, -0.04, 0.25, mat_can_peach),
        (0.15, 0.05, 0.27, mat_can_turq),
    ]
    for idx, (ox, oy, ch, cmat) in enumerate(canister_specs):
        add_cyl(f"Room5Workbench_Canister_{idx}", 0.042, ch, (rx + ox, ry + oy, desk_top_z + 0.035 + ch * 0.5), cmat)
        add_cyl(f"Room5Workbench_CanCap_{idx}", 0.046, 0.034, (rx + ox, ry + oy, desk_top_z + 0.035 + ch + 0.015), mat_brass)

    # Export GLB
    out_path = os.path.join(OUT_DIR, "room5_systemic_workbench.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_lights=False,
        export_image_format="AUTO",
        export_image_quality=85,
    )
    print(f"Exported {out_path}")


if __name__ == "__main__":
    build_workbench()
