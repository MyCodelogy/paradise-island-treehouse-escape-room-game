import bpy
import bmesh
import math
import os
from mathutils import Vector

OUT_PATH = os.path.abspath("assets/models/room1_arcade_lab_console.glb")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_color, roughness=0.45, metallic=0.05, emission=None, emission_strength=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*base_color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if emission is not None and emission_strength > 0.0:
        bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
        bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def add_uv_box(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.0):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if bevel > 0.0:
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = bevel
        mod.segments = 2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if mat is not None:
        obj.data.materials.append(mat)
    # Smart UV projection so TEXCOORD_0 is present
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.cube_project(cube_size=1.0)
    bpy.ops.object.mode_set(mode="OBJECT")
    return obj


def add_uv_cyl(name, radius, depth, loc, rot=(0, 0, 0), vertices=16, mat=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if mat is not None:
        obj.data.materials.append(mat)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.cube_project(cube_size=1.0)
    bpy.ops.object.mode_set(mode="OBJECT")
    return obj


def add_uv_sphere(name, radius, loc, mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=radius, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    if mat is not None:
        obj.data.materials.append(mat)
    return obj


def build_arcade_lab_console():
    clear_scene()

    # Classic retro arcade palette matching Room 1 lab
    royal_blue = make_mat("CabinetRoyalBlue", (0.08, 0.16, 0.56), roughness=0.38, metallic=0.1)
    navy_dark = make_mat("CabinetNavyDark", (0.05, 0.09, 0.28), roughness=0.5, metallic=0.15)
    crimson_red = make_mat("TrimCrimsonRed", (0.82, 0.11, 0.10), roughness=0.32, metallic=0.08)
    gold_orange = make_mat("MarqueeOrangeGold", (0.94, 0.52, 0.04), roughness=0.28, metallic=0.12,
                           emission=(0.96, 0.56, 0.08), emission_strength=0.65)
    maze_tan = make_mat("ScreenMazeTan", (0.88, 0.69, 0.34), roughness=0.2, metallic=0.05,
                        emission=(0.88, 0.69, 0.34), emission_strength=0.75)
    maze_green = make_mat("ScreenMazeGreen", (0.28, 0.78, 0.10), roughness=0.22, metallic=0.05,
                          emission=(0.30, 0.82, 0.12), emission_strength=0.85)
    cream_bench = make_mat("BenchCreamTop", (0.95, 0.92, 0.85), roughness=0.35, metallic=0.05)
    warm_wood = make_mat("BenchWarmWood", (0.42, 0.24, 0.12), roughness=0.58, metallic=0.02)
    brass_metal = make_mat("ScopeBrass", (0.78, 0.62, 0.22), roughness=0.28, metallic=0.85)
    chrome_metal = make_mat("ChromeMetal", (0.78, 0.82, 0.86), roughness=0.22, metallic=0.9)
    lcb_blue = make_mat("LCBStainBlue", (0.10, 0.42, 0.86), roughness=0.15, metallic=0.05,
                        emission=(0.12, 0.48, 0.95), emission_strength=0.55)
    scope_enamel = make_mat("ScopeEnamel", (0.92, 0.94, 0.97), roughness=0.25, metallic=0.15)

    # ── 1. RETRO ARCADE CABINET (Left side: x around -0.42) ──
    cx = -0.44
    # Base plinth
    add_uv_box("ArcadeBase", (0.74, 0.66, 0.14), (cx, 0.0, 0.07), mat=navy_dark, bevel=0.01)
    # Lower body
    add_uv_box("ArcadeLowerBody", (0.70, 0.60, 0.72), (cx, -0.01, 0.50), mat=royal_blue, bevel=0.015)
    # Coin door panel on front (+Y is front in Blender, exported as +Z; let's orient front toward +Y)
    add_uv_box("ArcadeCoinDoor", (0.34, 0.04, 0.36), (cx, 0.30, 0.42), mat=navy_dark, bevel=0.008)
    add_uv_box("ArcadeCoinSlotL", (0.06, 0.02, 0.08), (cx - 0.07, 0.325, 0.48), mat=crimson_red)
    add_uv_box("ArcadeCoinSlotR", (0.06, 0.02, 0.08), (cx + 0.07, 0.325, 0.48), mat=crimson_red)

    # Control deck (protruding forward)
    add_uv_box("ArcadeControlDeck", (0.74, 0.34, 0.10), (cx, 0.24, 0.88), rot=(0.12, 0, 0), mat=navy_dark, bevel=0.012)
    # Joystick + red ball top
    add_uv_cyl("ArcadeJoystickShaft", 0.014, 0.09, (cx - 0.18, 0.28, 0.96), mat=chrome_metal)
    add_uv_sphere("ArcadeJoystickBall", 0.032, (cx - 0.18, 0.28, 1.015), mat=crimson_red)
    # Arcade action buttons (gold, lime, crimson)
    add_uv_cyl("ArcadeBtn1", 0.026, 0.025, (cx + 0.06, 0.28, 0.94), mat=gold_orange)
    add_uv_cyl("ArcadeBtn2", 0.026, 0.025, (cx + 0.14, 0.26, 0.945), mat=maze_green)
    add_uv_cyl("ArcadeBtn3", 0.026, 0.025, (cx + 0.22, 0.28, 0.94), mat=crimson_red)

    # Upper CRT housing
    add_uv_box("ArcadeUpperHousing", (0.70, 0.56, 0.62), (cx, -0.04, 1.18), mat=royal_blue, bevel=0.015)
    # CRT Screen Bezel + Glowing Maze Display
    add_uv_box("ArcadeScreenBezel", (0.58, 0.06, 0.46), (cx, 0.22, 1.21), rot=(-0.22, 0, 0), mat=navy_dark, bevel=0.01)
    add_uv_box("ArcadeScreenFloor", (0.50, 0.03, 0.38), (cx, 0.245, 1.215), rot=(-0.22, 0, 0), mat=maze_tan)
    # Mini lime-green maze blocks on the screen
    for bx, bz, bw, bh in [
        (-0.13, 0.08, 0.14, 0.05),
        (0.11, 0.09, 0.14, 0.05),
        (-0.02, -0.02, 0.16, 0.05),
        (-0.14, -0.10, 0.11, 0.05),
        (0.13, -0.09, 0.12, 0.05),
    ]:
        add_uv_box(f"ArcadeScreenBlock_{bx:.2f}_{bz:.2f}", (bw, 0.02, bh),
                   (cx + bx, 0.262 + bz * 0.22, 1.215 + bz), rot=(-0.22, 0, 0), mat=maze_green)
    # Mini radar dot (crimson) on screen
    add_uv_box("ArcadeScreenFlag", (0.04, 0.025, 0.04), (cx + 0.03, 0.268, 1.27), rot=(-0.22, 0, 0), mat=crimson_red)

    # Marquee header canopy
    add_uv_box("ArcadeMarqueeBox", (0.72, 0.44, 0.24), (cx, 0.08, 1.59), mat=royal_blue, bevel=0.015)
    add_uv_box("ArcadeMarqueeGlow", (0.62, 0.05, 0.16), (cx, 0.295, 1.59), rot=(-0.15, 0, 0), mat=gold_orange, bevel=0.006)

    # Crimson T-molding side strips
    for sx in (-0.36, 0.36):
        add_uv_box(f"ArcadeTrim_{sx:.2f}", (0.035, 0.04, 1.56), (cx + sx, 0.24, 0.86), mat=crimson_red)
        add_uv_box(f"ArcadeTrimTop_{sx:.2f}", (0.035, 0.56, 0.04), (cx + sx, 0.02, 1.71), mat=crimson_red)

    # ── 2. INTEGRATED LCB MICROSCOPE LAB BENCH (Right side: x around +0.46) ──
    bx = 0.44
    # Wooden bench frame & legs
    for lx in (bx - 0.42, bx + 0.42):
        for ly in (-0.25, 0.25):
            add_uv_box(f"BenchLeg_{lx:.2f}_{ly:.2f}", (0.07, 0.07, 0.82), (lx, ly, 0.41), mat=warm_wood, bevel=0.008)
    # Lower storage shelf
    add_uv_box("BenchLowerShelf", (0.90, 0.54, 0.04), (bx, 0.0, 0.26), mat=warm_wood, bevel=0.006)
    # Cream lab benchtop with royal-blue front edge trim
    add_uv_box("BenchTop", (0.98, 0.64, 0.07), (bx, 0.0, 0.855), mat=cream_bench, bevel=0.01)
    add_uv_box("BenchFrontTrim", (0.98, 0.03, 0.07), (bx, 0.325, 0.855), mat=royal_blue, bevel=0.005)
    add_uv_box("BenchCrimsonAccent", (0.98, 0.02, 0.022), (bx, 0.34, 0.88), mat=crimson_red)

    # Binocular LCB Microscope sitting on the bench
    mx, my, mz = bx - 0.08, -0.02, 0.89
    add_uv_box("ScopeBase", (0.22, 0.28, 0.05), (mx, my, mz + 0.025), mat=scope_enamel, bevel=0.01)
    add_uv_cyl("ScopeLamp", 0.042, 0.03, (mx, my + 0.05, mz + 0.06), mat=lcb_blue)
    add_uv_box("ScopeArm", (0.07, 0.08, 0.30), (mx, my - 0.09, mz + 0.19), rot=(0.15, 0, 0), mat=scope_enamel, bevel=0.01)
    add_uv_box("ScopeStage", (0.18, 0.18, 0.022), (mx, my + 0.04, mz + 0.18), mat=navy_dark, bevel=0.004)
    # Blue LCB glass slide on stage
    add_uv_box("ScopeSlide", (0.11, 0.045, 0.008), (mx, my + 0.04, mz + 0.196), mat=lcb_blue)
    # Revolving nosepiece & objectives
    add_uv_cyl("ScopeNosepiece", 0.045, 0.025, (mx, my + 0.04, mz + 0.29), mat=brass_metal)
    add_uv_cyl("ScopeObjective1", 0.014, 0.055, (mx, my + 0.04, mz + 0.25), mat=chrome_metal)
    add_uv_cyl("ScopeObjective2", 0.012, 0.045, (mx + 0.025, my + 0.02, mz + 0.26), rot=(0, 0.35, 0), mat=chrome_metal)
    # Binocular head + eyepieces
    add_uv_box("ScopeHead", (0.12, 0.14, 0.09), (mx, my + 0.01, mz + 0.35), mat=scope_enamel, bevel=0.012)
    add_uv_cyl("ScopeEyepieceL", 0.018, 0.11, (mx - 0.032, my + 0.08, mz + 0.42), rot=(-0.55, 0, 0), mat=navy_dark)
    add_uv_cyl("ScopeEyepieceR", 0.018, 0.11, (mx + 0.032, my + 0.08, mz + 0.42), rot=(-0.55, 0, 0), mat=navy_dark)
    # Focus knobs
    add_uv_cyl("ScopeFocusKnob", 0.032, 0.14, (mx, my - 0.09, mz + 0.13), rot=(0, math.pi / 2, 0), mat=brass_metal)

    # LCB Reagent Dropper Bottle & Slide Tray on right side of bench
    add_uv_cyl("LCBBottleBody", 0.045, 0.13, (bx + 0.28, 0.06, mz + 0.065), mat=lcb_blue)
    add_uv_cyl("LCBBottleCap", 0.024, 0.045, (bx + 0.28, 0.06, mz + 0.15), mat=navy_dark)
    add_uv_box("SlideTray", (0.20, 0.26, 0.025), (bx + 0.24, -0.14, mz + 0.0125), mat=royal_blue, bevel=0.005)
    for i in range(4):
        add_uv_box(f"TraySlide_{i}", (0.15, 0.04, 0.008), (bx + 0.24, -0.21 + i * 0.05, mz + 0.028), mat=lcb_blue)

    # Ensure grounded at z=0 in Blender (y=0 in glTF)
    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_PATH,
        export_format="GLB",
        export_lights=False,
        export_image_format="AUTO",
        export_image_quality=85,
    )
    print(f"Exported {OUT_PATH}")


if __name__ == "__main__":
    build_arcade_lab_console()
