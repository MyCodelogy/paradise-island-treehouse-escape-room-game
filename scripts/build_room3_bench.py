import bpy
import math
import os

OUT_PATH = os.path.abspath("assets/models/room3_subcutaneous_bench.glb")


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


def build_room3_subcutaneous_bench():
    clear_scene()

    # 8-bit platformer palette: periwinkle sky, terracotta brick, kelly green, cream card, dark ink
    terracotta = make_mat("BrickTerracotta", (0.72, 0.36, 0.16), roughness=0.58, metallic=0.04)
    terracotta_dark = make_mat("BrickDark", (0.48, 0.21, 0.08), roughness=0.65, metallic=0.04)
    kelly_green = make_mat("PipeKellyGreen", (0.15, 0.66, 0.13), roughness=0.32, metallic=0.08)
    lime_green = make_mat("PipeLimeHighlight", (0.34, 0.79, 0.21), roughness=0.28, metallic=0.08)
    periwinkle_screen = make_mat(
        "ScreenPeriwinkle",
        (0.61, 0.64, 0.96),
        roughness=0.18,
        metallic=0.05,
        emission=(0.56, 0.60, 0.94),
        emission_strength=0.95,
    )
    ink_dark = make_mat("ConsoleInkDark", (0.09, 0.11, 0.20), roughness=0.45, metallic=0.15)
    cream_top = make_mat("BenchCreamTop", (0.98, 0.97, 0.93), roughness=0.35, metallic=0.05)
    brass = make_mat("BrassMetal", (0.82, 0.64, 0.24), roughness=0.28, metallic=0.82)
    amber_jar = make_mat(
        "ScleroticAmber",
        (0.84, 0.52, 0.08),
        roughness=0.2,
        metallic=0.05,
        emission=(0.82, 0.48, 0.08),
        emission_strength=0.45,
    )
    rose_jar = make_mat(
        "AsteroidRose",
        (0.82, 0.24, 0.56),
        roughness=0.2,
        metallic=0.05,
        emission=(0.78, 0.22, 0.52),
        emission_strength=0.45,
    )
    lcb_blue = make_mat(
        "GraphiumBlue",
        (0.14, 0.45, 0.88),
        roughness=0.2,
        metallic=0.05,
        emission=(0.14, 0.48, 0.92),
        emission_strength=0.50,
    )

    # Note: In Blender +Y is front, which maps to -Z in Three.js glTF export (or +Z depending on rotation).
    # We'll orient the console front toward +Y in Blender, and rotate the group in TreehouseArea.ts so it faces -X into Room 3.

    # ── 1. LEFT SIDE: 8-BIT RETRO CONSOLE CABINET (x = -0.44) ──
    cx = -0.44
    # Terracotta brick plinth & lower body
    add_uv_box("R3Console_Plinth", (0.76, 0.66, 0.14), (cx, 0.0, 0.07), mat=terracotta_dark, bevel=0.01)
    add_uv_box("R3Console_Body", (0.72, 0.60, 0.74), (cx, -0.01, 0.51), mat=terracotta, bevel=0.015)

    # Brick mortar decorative ridges on front panel
    for row_z in (0.28, 0.44, 0.60, 0.76):
        add_uv_box(f"R3Console_Mortar_{row_z:.2f}", (0.68, 0.02, 0.018), (cx, 0.295, row_z), mat=terracotta_dark)

    # Kelly-green retro control deck
    add_uv_box("R3Console_ControlDeck", (0.74, 0.34, 0.08), (cx, 0.20, 0.90), rot=(-0.18, 0, 0), mat=kelly_green, bevel=0.01)
    # Joystick + 3 arcade buttons
    add_uv_cyl("R3Console_JoyShaft", 0.014, 0.09, (cx - 0.18, 0.24, 0.96), mat=brass)
    add_uv_sphere("R3Console_JoyBall", 0.032, (cx - 0.18, 0.24, 1.01), mat=terracotta)
    for idx, (bx, bmat) in enumerate([(-0.02, cream_top), (0.09, lime_green), (0.20, amber_jar)]):
        add_uv_cyl(f"R3Console_Btn_{idx}", 0.028, 0.024, (cx + bx, 0.24, 0.94), mat=bmat)

    # Upper monitor housing
    add_uv_box("R3Console_MonitorShell", (0.72, 0.52, 0.66), (cx, -0.05, 1.26), mat=terracotta, bevel=0.015)
    add_uv_box("R3Console_Bezel", (0.62, 0.06, 0.48), (cx, 0.20, 1.27), mat=ink_dark, bevel=0.01)
    # Glowing periwinkle-lavender 8-bit CRT screen
    add_uv_box("R3Console_Screen", (0.54, 0.03, 0.40), (cx, 0.225, 1.27), mat=periwinkle_screen)
    # 8-bit decorative green pipe & brick strip on the screen face
    add_uv_box("R3Console_ScreenFloor", (0.52, 0.015, 0.055), (cx, 0.242, 1.105), mat=terracotta)
    add_uv_box("R3Console_ScreenPipeL", (0.07, 0.015, 0.12), (cx - 0.17, 0.242, 1.19), mat=kelly_green)
    add_uv_box("R3Console_ScreenPipeR", (0.07, 0.015, 0.16), (cx + 0.17, 0.242, 1.21), mat=lime_green)
    add_uv_box("R3Console_ScreenCloud", (0.14, 0.015, 0.055), (cx + 0.02, 0.242, 1.38), mat=cream_top)

    # Top kelly-green marquee header
    add_uv_box("R3Console_MarqueeBox", (0.74, 0.28, 0.18), (cx, 0.06, 1.66), mat=kelly_green, bevel=0.012)
    add_uv_box("R3Console_MarqueeFace", (0.64, 0.02, 0.11), (cx, 0.202, 1.66), mat=lime_green)

    # ── 2. RIGHT SIDE: SUBCUTANEOUS LAB BENCH (x = +0.44) ──
    bx = 0.44
    # Cream tabletop & terracotta-trimmed cabinet legs
    add_uv_box("R3Bench_Top", (0.98, 0.66, 0.07), (bx, 0.0, 0.86), mat=cream_top, bevel=0.01)
    add_uv_box("R3Bench_Apron", (0.92, 0.60, 0.12), (bx, 0.0, 0.77), mat=terracotta, bevel=0.008)
    add_uv_box("R3Bench_LowerShelf", (0.88, 0.56, 0.05), (bx, 0.0, 0.24), mat=terracotta_dark, bevel=0.008)

    # Kelly-green pipe-style corner legs
    for lx in (bx - 0.42, bx + 0.42):
        for ly in (-0.25, 0.25):
            add_uv_cyl(f"R3Bench_Leg_{lx:.2f}_{ly:.2f}", 0.042, 0.76, (lx, ly, 0.38), vertices=14, mat=kelly_green)
            add_uv_cyl(f"R3Bench_Collar_{lx:.2f}_{ly:.2f}", 0.056, 0.07, (lx, ly, 0.72), vertices=14, mat=lime_green)

    # Benchtop specimen rack with 3 glowing diagnostic vials (sclerotic amber, asteroid rose, graphium blue)
    add_uv_box("R3Bench_Rack", (0.36, 0.14, 0.04), (bx - 0.22, -0.08, 0.915), mat=ink_dark, bevel=0.005)
    for v_idx, (vx, vmat) in enumerate([(bx - 0.33, amber_jar), (bx - 0.22, rose_jar), (bx - 0.11, lcb_blue)]):
        add_uv_cyl(f"R3Bench_Vial_{v_idx}", 0.032, 0.15, (vx, -0.08, 1.00), vertices=14, mat=vmat)
        add_uv_cyl(f"R3Bench_Cap_{v_idx}", 0.036, 0.025, (vx, -0.08, 1.085), vertices=14, mat=cream_top)

    # Compact brass & ink benchtop microscope on right side of bench
    mx = bx + 0.24
    my = 0.02
    add_uv_box("R3Scope_Base", (0.18, 0.22, 0.04), (mx, my, 0.915), mat=ink_dark, bevel=0.006)
    add_uv_box("R3Scope_Arm", (0.04, 0.05, 0.24), (mx, my - 0.07, 1.05), mat=cream_top, bevel=0.005)
    add_uv_box("R3Scope_Stage", (0.14, 0.14, 0.02), (mx, my + 0.01, 1.02), mat=ink_dark)
    add_uv_cyl("R3Scope_Tube", 0.026, 0.20, (mx, my + 0.02, 1.18), rot=(0.24, 0, 0), vertices=14, mat=brass)
    add_uv_cyl("R3Scope_Eyepiece", 0.020, 0.06, (mx, my - 0.01, 1.29), rot=(0.24, 0, 0), vertices=14, mat=ink_dark)

    # Specimen slide tray in front of microscope
    add_uv_box("R3Bench_SlideTray", (0.28, 0.16, 0.018), (bx - 0.12, 0.16, 0.905), mat=terracotta, bevel=0.004)
    add_uv_box("R3Bench_Slide1", (0.09, 0.04, 0.008), (bx - 0.19, 0.16, 0.918), mat=cream_top)
    add_uv_box("R3Bench_Slide2", (0.09, 0.04, 0.008), (bx - 0.05, 0.16, 0.918), mat=cream_top)

    os.makedirs(os.path.dirname(OUT_PATH), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_PATH,
        export_format="GLB",
        export_materials="EXPORT",
        export_lights=False,
    )
    print(f"Exported {OUT_PATH}")


if __name__ == "__main__":
    build_room3_subcutaneous_bench()
