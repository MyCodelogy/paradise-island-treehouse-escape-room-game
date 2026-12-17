"""
Generates the two pastel-styled 3D laboratory stations for Room 6: Opportunistic Mycoses Sanctuary
1) Station A: India Ink CSF Microscope Workbench (assets/models/room6_india_ink_workbench.glb)
   - Pastel cream, mint, turquoise & hydrangea-blue microscopy workbench with shelves & drawers
   - Prominent pastel turquoise/cream binocular laboratory microscope (centered for clear click targeting)
   - Pastel hydrangea-blue CSF sample tube rack with 4 glass-capped CSF tubes
   - Dark plum-glass India ink dropper bottle with pastel peach-pink dropper bulb & glass pipette
   - Mint-green clinical slide tray with glass slides & coverslips + pastel bench blotter
2) Station B: Hyphal Morphology Console (assets/models/room6_hyphal_console.glb)
   - Pastel cream, peach-pink, lime-green & hydrangea-blue pathology console
   - Illuminated cream-mint tabletop slide light-box viewer
   - Two pastel tissue slide storage boxes (peach-pink & mint-green) with slide slots
   - Two angled wooden/pastel watercolor reference frames with non-spoiler pastel mycology prints

Blender axes: X = width along bench, Y = depth (front faces +Y in Blender -> -Z in glTF), Z = up.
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


def generate_station_a_blotter_tex():
    """Crisp pastel clinical bench blotter diagram (no organism/letter spoilers)."""
    w, h = 512, 256
    img = Image.new("RGB", (w, h), (242, 252, 248))
    d = ImageDraw.Draw(img)

    d.rectangle([4, 4, w - 5, h - 5], outline=(102, 206, 198), width=4)
    d.rectangle([12, 12, w - 13, 44], fill=(42, 34, 70))
    dots = [(134, 240, 198), (198, 242, 134), (136, 236, 242), (255, 178, 192), (154, 192, 255)]
    for i, c in enumerate(dots):
        cx = 30 + i * 22
        d.ellipse([cx - 6, 22, cx + 6, 34], fill=c)

    # Left: CSF tube diagram
    d.rounded_rectangle([24, 62, 154, 224], radius=12, fill=(255, 250, 240), outline=(146, 184, 244), width=3)
    for idx in range(3):
        tx = 46 + idx * 34
        d.rounded_rectangle([tx, 84, tx + 20, 192], radius=8, fill=(224, 244, 250), outline=(82, 140, 204), width=2)
        d.rectangle([tx + 2, 136, tx + 18, 188], fill=(246, 238, 212))
        d.rectangle([tx - 2, 76, tx + 22, 86], fill=(134, 224, 192))

    # Center: Dark negative stain circular field icon (abstract halo circles)
    d.rounded_rectangle([176, 62, 336, 224], radius=12, fill=(255, 250, 240), outline=(102, 206, 198), width=3)
    d.ellipse([204, 88, 308, 192], fill=(26, 22, 42), outline=(136, 236, 242), width=3)
    for (cx, cy, r) in [(242, 134, 16), (274, 152, 14), (254, 168, 11)]:
        d.ellipse([cx - r, cy - r, cx + r, cy + r], fill=(238, 250, 248))
        d.ellipse([cx - r // 2, cy - r // 2, cx + r // 2, cy + r // 2], fill=(182, 214, 232), outline=(92, 128, 166), width=2)

    # Right: Glass slide & dropper icon
    d.rounded_rectangle([358, 62, 488, 224], radius=12, fill=(255, 250, 240), outline=(244, 162, 178), width=3)
    d.rounded_rectangle([376, 152, 470, 190], radius=6, fill=(214, 244, 248), outline=(96, 178, 196), width=2)
    d.ellipse([412, 158, 434, 182], fill=(42, 34, 66))
    # Dropper tip above slide
    d.polygon([(418, 86), (428, 86), (424, 132), (422, 132)], fill=(188, 228, 236), outline=(88, 138, 168))
    d.ellipse([414, 72, 432, 92], fill=(248, 162, 178))

    path = os.path.join(TEX_DIR, "room6_station_a_blotter.jpg")
    img.save(path, quality=92)
    return path


def generate_station_b_watercolor_tex(variant: int):
    """Crisp pastel botanical/hyphal watercolor reference frame texture (no spoilers)."""
    w, h = 256, 320
    bg = (255, 250, 242) if variant == 1 else (244, 252, 248)
    img = Image.new("RGB", (w, h), bg)
    d = ImageDraw.Draw(img)

    border_c = (242, 164, 180) if variant == 1 else (130, 214, 190)
    d.rectangle([6, 6, w - 7, h - 7], outline=border_c, width=6)
    d.rectangle([16, 16, w - 17, 46], fill=(44, 34, 72))
    for i, c in enumerate([(134, 240, 198), (255, 178, 192), (154, 192, 255)]):
        d.ellipse([28 + i * 20, 25, 40 + i * 20, 37], fill=c)

    if variant == 1:
        # Soft pastel watercolor branching septate filaments
        d.ellipse([36, 74, 220, 256], fill=(240, 248, 255), outline=(176, 204, 244), width=3)
        # Main stem + 45-degree branches
        d.line([(128, 236), (128, 112)], fill=(96, 152, 214), width=8)
        d.line([(128, 182), (82, 136)], fill=(112, 184, 196), width=7)
        d.line([(128, 162), (176, 118)], fill=(112, 184, 196), width=7)
        d.line([(82, 136), (62, 108)], fill=(138, 206, 186), width=5)
        d.line([(176, 118), (196, 96)], fill=(138, 206, 186), width=5)
        # Septa bars
        for sy in [212, 190, 164, 138]:
            d.line([(122, sy), (134, sy)], fill=(48, 62, 108), width=3)
    else:
        # Soft pastel watercolor broad ribbon-like branching filaments
        d.ellipse([36, 74, 220, 256], fill=(255, 242, 246), outline=(244, 180, 196), width=3)
        d.line([(84, 232), (124, 168), (118, 98)], fill=(214, 118, 148), width=14)
        d.line([(122, 168), (188, 162)], fill=(230, 146, 168), width=12)
        d.line([(120, 126), (72, 124)], fill=(230, 146, 168), width=11)
        d.ellipse([108, 84, 132, 108], fill=(248, 194, 134), outline=(188, 124, 78), width=2)

    # Bottom decorative bars
    d.rounded_rectangle([32, 272, 224, 296], radius=6, fill=(236, 244, 248), outline=(182, 200, 218), width=2)
    d.rectangle([48, 281, 140, 287], fill=(128, 118, 156))
    d.rectangle([152, 281, 206, 287], fill=border_c)

    path = os.path.join(TEX_DIR, f"room6_station_b_frame{variant}.jpg")
    img.save(path, quality=92)
    return path


def generate_lightbox_tex():
    """Soft glowing pastel slide light-box surface for Station B."""
    w, h = 256, 192
    img = Image.new("RGB", (w, h), (242, 252, 248))
    d = ImageDraw.Draw(img)
    d.rectangle([4, 4, w - 5, h - 5], outline=(112, 214, 206), width=5)
    # 3 stained glass slide thumbnails resting on the illuminated panel
    slide_colors = [(255, 194, 208), (176, 236, 212), (186, 212, 255)]
    for i, c in enumerate(slide_colors):
        x0 = 22 + i * 74
        d.rounded_rectangle([x0, 32, x0 + 60, 160], radius=6, fill=(255, 255, 255), outline=(156, 186, 204), width=2)
        d.rectangle([x0 + 8, 42, x0 + 52, 62], fill=c)
        d.ellipse([x0 + 16, 86, x0 + 44, 114], fill=c, outline=(96, 86, 128), width=2)
        d.rectangle([x0 + 10, 132, x0 + 50, 146], fill=(232, 242, 246))
    path = os.path.join(TEX_DIR, "room6_station_b_lightbox.jpg")
    img.save(path, quality=92)
    return path


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, rgba, roughness=0.45, metallic=0.05, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = rgba
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0:
        bsdf.inputs["Emission Color"].default_value = emission
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def make_tex_mat(name, image_path, roughness=0.35, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    tex_node = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(image_path)
    img.pack()
    tex_node.image = img
    nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    if emission_strength > 0:
        nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Emission Color"])
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_uv_box(name, size, location, mat, bevel=0.012, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    if bevel > 0:
        bm = bmesh.new()
        bm.from_mesh(obj.data)
        bmesh.ops.bevel(bm, geom=bm.edges[:], offset=bevel, segments=2, affect='EDGES', clamp_overlap=True)
        bm.to_mesh(obj.data)
        bm.free()
    # Clean box UV projection
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.cube_project(cube_size=1.0)
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.data.materials.append(mat)
    return obj


def add_uv_cyl(name, radius, depth, location, mat, segments=20, rotation=(0, 0, 0)):
    bpy.ops.mesh.primitive_cylinder_add(vertices=segments, radius=radius, depth=depth, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.cylinder_project()
    bpy.ops.object.mode_set(mode='OBJECT')
    obj.data.materials.append(mat)
    return obj


def add_uv_sphere(name, radius, location, mat, segments=16, rings=12):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=radius, location=location)
    obj = bpy.context.active_object
    obj.name = name
    obj.data.materials.append(mat)
    return obj


def add_textured_plane(name, w, h, location, rotation, mat):
    bpy.ops.mesh.primitive_plane_add(size=1.0, location=location, rotation=rotation)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (w, h, 1.0)
    bpy.ops.object.transform_apply(location=False, rotation=False, scale=True)
    obj.data.materials.append(mat)
    return obj


def build_station_a():
    """Station A: Pastel 3D India Ink CSF Microscope Workbench."""
    clear_scene()
    blotter_tex = generate_station_a_blotter_tex()

    # Pastel palette materials
    mat_cream = make_mat("CreamWood", (0.98, 0.94, 0.87, 1.0), roughness=0.48)
    mat_mint = make_mat("PastelMint", (0.64, 0.93, 0.81, 1.0), roughness=0.40)
    mat_turq = make_mat("PastelTurquoise", (0.48, 0.88, 0.91, 1.0), roughness=0.34, metallic=0.12)
    mat_hydrangea = make_mat("PastelHydrangea", (0.62, 0.77, 0.98, 1.0), roughness=0.38)
    mat_peach = make_mat("PastelPeach", (0.98, 0.71, 0.77, 1.0), roughness=0.42)
    mat_lime = make_mat("PastelLime", (0.76, 0.94, 0.56, 1.0), roughness=0.42)
    mat_plum = make_mat("DarkPlum", (0.18, 0.14, 0.28, 1.0), roughness=0.32, metallic=0.18)
    mat_ink_glass = make_mat("IndiaInkGlass", (0.09, 0.07, 0.15, 1.0), roughness=0.12, metallic=0.25)
    mat_glass = make_mat("ClearGlass", (0.82, 0.95, 0.98, 1.0), roughness=0.10, metallic=0.15)
    mat_csf = make_mat("CsfFluid", (0.95, 0.92, 0.78, 1.0), roughness=0.22)
    mat_brass = make_mat("SoftBrass", (0.88, 0.76, 0.44, 1.0), roughness=0.28, metallic=0.65)
    mat_lamp = make_mat("CondenserLamp", (0.88, 0.99, 0.96, 1.0), roughness=0.2,
                        emission=(0.58, 0.96, 0.92, 1.0), emission_strength=2.2)
    mat_blotter = make_tex_mat("BlotterMat", blotter_tex, roughness=0.42, emission_strength=0.18)

    # ── 1. Pastel Workbench Table (W=1.88, D=0.84, H=0.84) ──
    add_uv_box("DeskTop", (1.88, 0.84, 0.06), (0, 0, 0.84), mat_cream, bevel=0.015)
    add_uv_box("DeskTrimFront", (1.90, 0.04, 0.05), (0, 0.41, 0.805), mat_mint, bevel=0.008)
    add_uv_box("DeskBackLip", (1.88, 0.05, 0.14), (0, -0.395, 0.93), mat_mint, bevel=0.01)

    # 4 tapered pastel legs + lower shelf
    for sx in (-0.84, 0.84):
        for sy in (-0.34, 0.34):
            add_uv_box(f"Leg_{sx}_{sy}", (0.08, 0.08, 0.82), (sx, sy, 0.41), mat_cream, bevel=0.01)
            add_uv_box(f"Foot_{sx}_{sy}", (0.10, 0.10, 0.06), (sx, sy, 0.03), mat_turq, bevel=0.008)
    add_uv_box("LowerShelf", (1.68, 0.66, 0.04), (0, 0, 0.24), mat_cream, bevel=0.008)

    # Two pastel under-desk drawers (left mint, right hydrangea)
    add_uv_box("DrawerLeft", (0.76, 0.68, 0.16), (-0.42, 0.03, 0.71), mat_mint, bevel=0.01)
    add_uv_box("DrawerLeftPull", (0.18, 0.04, 0.03), (-0.42, 0.38, 0.71), mat_brass, bevel=0.006)
    add_uv_box("DrawerRight", (0.76, 0.68, 0.16), (0.42, 0.03, 0.71), mat_hydrangea, bevel=0.01)
    add_uv_box("DrawerRightPull", (0.18, 0.04, 0.03), (0.42, 0.38, 0.71), mat_brass, bevel=0.006)

    # Clinical blotter mat in center-front of desk
    add_textured_plane("BlotterPad", 0.74, 0.37, (0.0, 0.12, 0.873), (0, 0, 0), mat_blotter)

    # ── 2. Prominent Pastel Binocular Microscope (centered at X=0.02, Y=-0.04, Z=0.87) ──
    mx, my, mz = 0.02, -0.04, 0.87
    # Base horseshoe & deck
    add_uv_box("ScopeBase", (0.28, 0.34, 0.055), (mx, my, mz + 0.028), mat_turq, bevel=0.014)
    add_uv_box("ScopeBaseAccent", (0.24, 0.28, 0.025), (mx, my + 0.02, mz + 0.062), mat_cream, bevel=0.008)
    # Glowing condenser lamp on base
    add_uv_cyl("ScopeCondenser", 0.048, 0.04, (mx, my + 0.07, mz + 0.088), mat_lamp, segments=20)
    # Curved upright arm (back pillar + upper bridge)
    add_uv_box("ScopePillar", (0.075, 0.09, 0.36), (mx, my - 0.11, mz + 0.22), mat_cream, bevel=0.014)
    add_uv_box("ScopeArmTop", (0.078, 0.22, 0.075), (mx, my - 0.02, mz + 0.39), mat_cream, bevel=0.014)
    add_uv_box("ScopeArmStripe", (0.082, 0.05, 0.28), (mx, my - 0.11, mz + 0.22), mat_mint, bevel=0.006)
    # Stage platform & glass slide with India ink drop
    add_uv_box("ScopeStage", (0.20, 0.19, 0.022), (mx, my + 0.05, mz + 0.21), mat_plum, bevel=0.006)
    add_uv_box("ScopeStageSlide", (0.12, 0.05, 0.008), (mx, my + 0.06, mz + 0.226), mat_glass, bevel=0.002)
    add_uv_cyl("ScopeInkSpot", 0.016, 0.004, (mx, my + 0.06, mz + 0.231), mat_ink_glass, segments=16)
    # Coarse & fine focus knobs on both sides
    for s in (-1, 1):
        add_uv_cyl(f"FocusCoarse_{s}", 0.036, 0.028, (mx + s * 0.055, my - 0.08, mz + 0.18), mat_peach,
                   segments=18, rotation=(0, math.pi / 2, 0))
        add_uv_cyl(f"FocusFine_{s}", 0.022, 0.024, (mx + s * 0.075, my - 0.08, mz + 0.18), mat_brass,
                   segments=16, rotation=(0, math.pi / 2, 0))
    # Revolving nosepiece & 3 objective lenses
    add_uv_cyl("ScopeNosepiece", 0.052, 0.032, (mx, my + 0.06, mz + 0.34), mat_plum, segments=18)
    for ang, col in [(0.0, mat_brass), (2.1, mat_turq), (4.2, mat_peach)]:
        ox = mx + math.cos(ang) * 0.028
        oy = my + 0.06 + math.sin(ang) * 0.028
        add_uv_cyl(f"Objective_{ang:.1f}", 0.013, 0.068, (ox, oy, mz + 0.295), col, segments=14)
    # Binocular head & angled eyepieces (angled toward front +Y so player sees them clearly)
    add_uv_box("ScopeHead", (0.11, 0.12, 0.09), (mx, my + 0.05, mz + 0.44), mat_turq, bevel=0.014)
    for s in (-1, 1):
        add_uv_cyl(f"EyepieceTube_{s}", 0.020, 0.13, (mx + s * 0.034, my + 0.11, mz + 0.51), mat_plum,
                   segments=16, rotation=(math.radians(-42), 0, 0))
        add_uv_cyl(f"EyepieceCup_{s}", 0.025, 0.024, (mx + s * 0.034, my + 0.155, mz + 0.558), mat_peach,
                   segments=16, rotation=(math.radians(-42), 0, 0))

    # ── 3. CSF Sample Tube Rack (Left of microscope, X=-0.56, Y=-0.06) ──
    rx, ry = -0.56, -0.06
    add_uv_box("CsfRackBase", (0.34, 0.12, 0.024), (rx, ry, mz + 0.012), mat_hydrangea, bevel=0.006)
    add_uv_box("CsfRackTop", (0.34, 0.12, 0.022), (rx, ry, mz + 0.125), mat_hydrangea, bevel=0.006)
    for sx in (-0.15, 0.15):
        add_uv_box(f"CsfRackSide_{sx}", (0.024, 0.11, 0.13), (rx + sx, ry, mz + 0.07), mat_hydrangea, bevel=0.004)
    cap_mats = [mat_mint, mat_peach, mat_lime, mat_turq]
    for i in range(4):
        tx = rx - 0.105 + i * 0.07
        add_uv_cyl(f"CsfTube_{i}", 0.018, 0.18, (tx, ry, mz + 0.11), mat_glass, segments=14)
        add_uv_cyl(f"CsfFluid_{i}", 0.014, 0.09, (tx, ry, mz + 0.072), mat_csf, segments=12)
        add_uv_cyl(f"CsfCap_{i}", 0.021, 0.028, (tx, ry, mz + 0.21), cap_mats[i], segments=14)

    # ── 4. India Ink Dropper Bottle (Right-front of microscope, X=0.42, Y=0.04) ──
    bx, by = 0.42, 0.04
    add_uv_cyl("InkBottleBody", 0.056, 0.145, (bx, by, mz + 0.073), mat_ink_glass, segments=20)
    add_uv_cyl("InkBottleLabel", 0.058, 0.068, (bx, by, mz + 0.072), mat_cream, segments=20)
    add_uv_cyl("InkBottleBand", 0.059, 0.018, (bx, by, mz + 0.095), mat_peach, segments=20)
    add_uv_cyl("InkBottleNeck", 0.028, 0.036, (bx, by, mz + 0.16), mat_plum, segments=16)
    add_uv_cyl("InkDropperBulb", 0.022, 0.052, (bx, by, mz + 0.205), mat_peach, segments=16)
    add_uv_sphere("InkDropperTop", 0.022, (bx, by, mz + 0.232), mat_peach, segments=14, rings=10)
    # Extra glass pipette resting neatly beside bottle
    add_uv_cyl("SparePipette", 0.007, 0.17, (bx + 0.10, by + 0.04, mz + 0.012), mat_glass,
               segments=12, rotation=(0, math.pi / 2, math.radians(18)))
    add_uv_cyl("SparePipetteBulb", 0.015, 0.042, (bx + 0.18, by + 0.065, mz + 0.016), mat_mint,
               segments=12, rotation=(0, math.pi / 2, math.radians(18)))

    # ── 5. Clinical Slide Tray (Far right of desk, X=0.66, Y=-0.10) ──
    sx_t, sy_t = 0.66, -0.10
    add_uv_box("SlideTrayBase", (0.28, 0.34, 0.024), (sx_t, sy_t, mz + 0.012), mat_mint, bevel=0.006)
    for row in range(3):
        ry_s = sy_t - 0.10 + row * 0.10
        add_uv_box(f"TraySlide_{row}", (0.18, 0.062, 0.008), (sx_t, ry_s, mz + 0.028), mat_glass, bevel=0.002)
        add_uv_box(f"TraySlideTag_{row}", (0.044, 0.056, 0.010), (sx_t - 0.065, ry_s, mz + 0.029),
                   [mat_peach, mat_hydrangea, mat_lime][row], bevel=0.001)

    # Lower shelf storage box
    add_uv_box("ShelfSupplyBox", (0.46, 0.34, 0.22), (-0.42, -0.02, 0.37), mat_peach, bevel=0.012)
    add_uv_box("ShelfSupplyLid", (0.48, 0.36, 0.04), (-0.42, -0.02, 0.49), mat_cream, bevel=0.008)

    out_path = os.path.join(OUT_DIR, "room6_india_ink_workbench.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_lights=False,
        export_image_format="AUTO",
        export_image_quality=85,
    )
    print(f"Exported {out_path}")


def build_station_b():
    """Station B: Pastel 3D Hyphal Morphology Console (opposite bench in Room 6)."""
    clear_scene()
    frame1_tex = generate_station_b_watercolor_tex(1)
    frame2_tex = generate_station_b_watercolor_tex(2)
    lightbox_tex = generate_lightbox_tex()

    mat_cream = make_mat("B_CreamWood", (0.98, 0.94, 0.87, 1.0), roughness=0.48)
    mat_peach = make_mat("B_PastelPeach", (0.98, 0.72, 0.78, 1.0), roughness=0.40)
    mat_mint = make_mat("B_PastelMint", (0.64, 0.93, 0.81, 1.0), roughness=0.40)
    mat_lime = make_mat("B_PastelLime", (0.76, 0.94, 0.56, 1.0), roughness=0.40)
    mat_hydrangea = make_mat("B_PastelHydrangea", (0.62, 0.77, 0.98, 1.0), roughness=0.38)
    mat_turq = make_mat("B_PastelTurquoise", (0.48, 0.88, 0.91, 1.0), roughness=0.35)
    mat_plum = make_mat("B_DarkPlum", (0.20, 0.16, 0.30, 1.0), roughness=0.36)
    mat_brass = make_mat("B_SoftBrass", (0.88, 0.76, 0.44, 1.0), roughness=0.28, metallic=0.6)
    mat_frame1 = make_tex_mat("B_Frame1Mat", frame1_tex, roughness=0.40, emission_strength=0.14)
    mat_frame2 = make_tex_mat("B_Frame2Mat", frame2_tex, roughness=0.40, emission_strength=0.14)
    mat_lightbox = make_tex_mat("B_LightboxMat", lightbox_tex, roughness=0.25, emission_strength=0.65)

    # ── 1. Pastel Pathology Console Desk (W=1.78, D=0.76, H=0.84) ──
    add_uv_box("ConsoleTop", (1.78, 0.76, 0.06), (0, 0, 0.84), mat_cream, bevel=0.015)
    add_uv_box("ConsoleFrontTrim", (1.80, 0.04, 0.05), (0, 0.37, 0.805), mat_peach, bevel=0.008)
    add_uv_box("ConsoleBackRail", (1.78, 0.05, 0.14), (0, -0.355, 0.93), mat_hydrangea, bevel=0.01)

    for sx in (-0.80, 0.80):
        for sy in (-0.30, 0.30):
            add_uv_box(f"B_Leg_{sx}_{sy}", (0.08, 0.08, 0.82), (sx, sy, 0.41), mat_cream, bevel=0.01)
            add_uv_box(f"B_Foot_{sx}_{sy}", (0.10, 0.10, 0.06), (sx, sy, 0.03), mat_peach, bevel=0.008)
    add_uv_box("B_LowerShelf", (1.58, 0.58, 0.04), (0, 0, 0.24), mat_cream, bevel=0.008)

    # Pastel drawers
    add_uv_box("B_DrawerL", (0.72, 0.62, 0.16), (-0.40, 0.03, 0.71), mat_peach, bevel=0.01)
    add_uv_box("B_PullL", (0.16, 0.04, 0.03), (-0.40, 0.35, 0.71), mat_brass, bevel=0.006)
    add_uv_box("B_DrawerR", (0.72, 0.62, 0.16), (0.40, 0.03, 0.71), mat_lime, bevel=0.01)
    add_uv_box("B_PullR", (0.16, 0.04, 0.03), (0.40, 0.35, 0.71), mat_brass, bevel=0.006)

    mz = 0.87

    # ── 2. Tilted Illuminated Slide Light-Box Viewer (center) ──
    add_uv_box("LightboxHousing", (0.58, 0.40, 0.08), (0.0, 0.02, mz + 0.045), mat_plum, bevel=0.012,
               rotation=(math.radians(14), 0, 0))
    add_textured_plane("LightboxScreen", 0.50, 0.34, (0.0, 0.03, mz + 0.088),
                       (math.radians(14), 0, 0), mat_lightbox)

    # ── 3. Two Pastel Tissue Slide Boxes (left side of console) ──
    add_uv_box("SlideBox1", (0.28, 0.22, 0.09), (-0.58, 0.05, mz + 0.045), mat_peach, bevel=0.008)
    add_uv_box("SlideBox1Lid", (0.29, 0.23, 0.025), (-0.58, 0.05, mz + 0.098), mat_cream, bevel=0.006)
    add_uv_box("SlideBox1Clasp", (0.06, 0.02, 0.035), (-0.58, 0.168, mz + 0.085), mat_brass, bevel=0.003)

    add_uv_box("SlideBox2", (0.26, 0.20, 0.08), (-0.56, 0.04, mz + 0.15), mat_mint, bevel=0.008,
               rotation=(0, 0, math.radians(10)))
    add_uv_box("SlideBox2Lid", (0.27, 0.21, 0.024), (-0.56, 0.04, mz + 0.198), mat_cream, bevel=0.006,
               rotation=(0, 0, math.radians(10)))

    # ── 4. Two Upright Watercolor Reference Frames (back-left and back-right) ──
    # Frame 1 (back-right)
    fx1, fy1 = 0.56, -0.14
    add_uv_box("RefFrame1", (0.34, 0.04, 0.42), (fx1, fy1, mz + 0.21), mat_cream, bevel=0.008,
               rotation=(math.radians(-12), 0, math.radians(-14)))
    add_textured_plane("RefArt1", 0.29, 0.36, (fx1 - 0.006, fy1 + 0.024, mz + 0.213),
                       (math.radians(78), 0, math.radians(-14)), mat_frame1)

    # Frame 2 (back-left)
    fx2, fy2 = -0.54, -0.18
    add_uv_box("RefFrame2", (0.34, 0.04, 0.42), (fx2, fy2, mz + 0.21), mat_turq, bevel=0.008,
               rotation=(math.radians(-12), 0, math.radians(12)))
    add_textured_plane("RefArt2", 0.29, 0.36, (fx2 + 0.005, fy2 + 0.024, mz + 0.213),
                       (math.radians(78), 0, math.radians(12)), mat_frame2)

    # Tissue stain jar & magnifier prop on right front
    add_uv_cyl("StainJar", 0.045, 0.11, (0.58, 0.14, mz + 0.055), mat_hydrangea, segments=16)
    add_uv_cyl("StainJarCap", 0.048, 0.026, (0.58, 0.14, mz + 0.12), mat_cream, segments=16)

    out_path = os.path.join(OUT_DIR, "room6_hyphal_console.glb")
    bpy.ops.export_scene.gltf(
        filepath=out_path,
        export_format="GLB",
        export_lights=False,
        export_image_format="AUTO",
        export_image_quality=85,
    )
    print(f"Exported {out_path}")


if __name__ == "__main__":
    build_station_a()
    build_station_b()
