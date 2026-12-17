import bpy
import bmesh
import math
import os
from mathutils import Vector, Matrix, Euler

OUT_DIR = "/workspace/assets/models"
os.makedirs(OUT_DIR, exist_ok=True)


def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(
    name,
    color,
    roughness=0.5,
    metallic=0.0,
    emission=None,
    emission_strength=0.0,
    alpha=1.0,
    double_sided=False,
):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    mat.use_backface_culling = not double_sided
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    if bsdf:
        bsdf.inputs["Base Color"].default_value = (*color, 1.0)
        bsdf.inputs["Roughness"].default_value = roughness
        bsdf.inputs["Metallic"].default_value = metallic
        if alpha < 0.999 and "Alpha" in bsdf.inputs:
            bsdf.inputs["Alpha"].default_value = alpha
            if hasattr(mat, "blend_method"):
                mat.blend_method = 'BLEND'
        if emission is not None and "Emission Color" in bsdf.inputs:
            bsdf.inputs["Emission Color"].default_value = (*emission, 1.0)
            bsdf.inputs["Emission Strength"].default_value = emission_strength
    return mat


def bake_height_ao(obj, min_z=0.0, max_z=1.2, dark=0.68, bright=1.0):
    mesh = obj.data
    if not mesh.color_attributes:
        mesh.color_attributes.new(name="Col", type='BYTE_COLOR', domain='CORNER')
    col_layer = mesh.color_attributes["Col"]
    span = max(0.05, max_z - min_z)
    for poly in mesh.polygons:
        n = poly.normal
        # Subtle upward-facing light boost + height AO
        up_bias = 0.88 + 0.12 * max(0.0, n.z)
        for li in poly.loop_indices:
            vi = mesh.loops[li].vertex_index
            wco = obj.matrix_world @ mesh.vertices[vi].co
            t = max(0.0, min(1.0, (wco.z - min_z) / span))
            v = (dark + (bright - dark) * (t ** 0.65)) * up_bias
            v = max(0.5, min(1.0, v))
            col_layer.data[li].color = (v, v, v, 1.0)


def create_beveled_box(name, size_xyz, loc, mat, bevel=0.012, rot=(0, 0, 0)):
    sx, sy, sz = size_xyz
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
            offset=min(bevel, min(sx, sy, sz) * 0.22),
            segments=2,
            affect='EDGES',
            clamp_overlap=True,
        )
    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def create_tapered_cyl(name, r_bot, r_top, height, segs, loc, mat, rot=(0, 0, 0), cap_ends=True):
    mesh = bpy.data.meshes.new(name + "Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=cap_ends,
        cap_tris=False,
        segments=segs,
        radius1=r_bot,
        radius2=r_top,
        depth=height,
    )
    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def create_tube_along_points(name, points, radius_list, segs, mat, cap_ends=True):
    mesh = bpy.data.meshes.new(name + "Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    rings = []
    n_pts = len(points)
    for i, pt in enumerate(points):
        p = Vector(pt)
        if i == 0:
            tangent = (Vector(points[1]) - p).normalized()
        elif i == n_pts - 1:
            tangent = (p - Vector(points[i - 1])).normalized()
        else:
            tangent = (Vector(points[i + 1]) - Vector(points[i - 1])).normalized()
        up = Vector((0, 0, 1)) if abs(tangent.z) < 0.92 else Vector((1, 0, 0))
        side = tangent.cross(up).normalized()
        up2 = side.cross(tangent).normalized()
        r = radius_list[i] if isinstance(radius_list, (list, tuple)) else radius_list
        ring = []
        for s in range(segs):
            ang = 2.0 * math.pi * s / segs
            vpos = p + (side * math.cos(ang) + up2 * math.sin(ang)) * r
            ring.append(bm.verts.new(vpos))
        rings.append(ring)

    for i in range(n_pts - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))
    if cap_ends and len(rings) >= 2:
        bm.faces.new(list(reversed(rings[0])))
        bm.faces.new(rings[-1])

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def create_lathe(name, profile_rz, segs, loc, mat, rot=(0, 0, 0)):
    """Revolve (radius, z) profile around local Z axis."""
    mesh = bpy.data.meshes.new(name + "Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    rings = []
    for r, z in profile_rz:
        if r < 1e-4:
            rings.append([bm.verts.new((0.0, 0.0, z))])
        else:
            ring = []
            for s in range(segs):
                ang = 2.0 * math.pi * s / segs
                ring.append(bm.verts.new((r * math.cos(ang), r * math.sin(ang), z)))
            rings.append(ring)

    for i in range(len(rings) - 1):
        r0 = rings[i]
        r1 = rings[i + 1]
        if len(r0) == 1 and len(r1) > 1:
            for s in range(segs):
                sn = (s + 1) % segs
                bm.faces.new((r0[0], r1[s], r1[sn]))
        elif len(r0) > 1 and len(r1) == 1:
            for s in range(segs):
                sn = (s + 1) % segs
                bm.faces.new((r0[s], r0[sn], r1[0]))
        elif len(r0) > 1 and len(r1) > 1:
            for s in range(segs):
                sn = (s + 1) % segs
                bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc
    obj.rotation_euler = rot
    obj.data.materials.append(mat)
    for p in obj.data.polygons:
        p.use_smooth = True
    return obj


def finalize_and_export(filename):
    bpy.context.view_layer.update()
    meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
    # Apply transforms so world space is baked
    bpy.ops.object.select_all(action='DESELECT')
    for obj in meshes:
        obj.select_set(True)
        bpy.context.view_layer.objects.active = obj
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        obj.select_set(False)

    # Ground min_z to 0
    min_z = float('inf')
    max_z = float('-inf')
    for obj in meshes:
        for v in obj.data.vertices:
            w = obj.matrix_world @ v.co
            if w.z < min_z:
                min_z = w.z
            if w.z > max_z:
                max_z = w.z
    if min_z != float('inf') and abs(min_z) > 1e-4:
        for obj in meshes:
            obj.location.z -= min_z
        max_z -= min_z
        min_z = 0.0
    bpy.context.view_layer.update()

    # Bake vertex color AO + Smart UV project
    for obj in meshes:
        bake_height_ao(obj, min_z=0.0, max_z=max(0.5, max_z))
        bpy.context.view_layer.objects.active = obj
        obj.select_set(True)
        bpy.ops.object.mode_set(mode='EDIT')
        bpy.ops.mesh.select_all(action='SELECT')
        bpy.ops.uv.smart_project(angle_limit=1.15, island_margin=0.02)
        bpy.ops.object.mode_set(mode='OBJECT')
        obj.select_set(False)

    path = os.path.join(OUT_DIR, filename)
    bpy.ops.export_scene.gltf(
        filepath=path,
        export_format='GLB',
        export_lights=False,
        export_apply=True,
        export_vertex_color='ACTIVE',
    )
    print(f"Exported {path} (height={max_z:.3f}m, meshes={len(meshes)})")


def build_lab2_workbench():
    """
    3D Microscope Lab Workbench for Room 2: Bamboo Study.
    Blender axes: X = depth (front faces -X toward room center), Y = length along wall (glTF -Z), Z = up (glTF Y).
    Note: Blender (X, Y, Z) exports to glTF as (X, Z, -Y).
    So in Blender:
      X in [-0.41, +0.41] (0.82m deep; front faces -X)
      Y in [-0.94, +0.94] (1.88m long along the East wall)
      Z in [0, ~1.40] (tabletop at Z = 0.86m)
    """
    reset_scene()

    # Materials
    m_teak = make_mat("TeakTop", (0.48, 0.29, 0.14), roughness=0.58)
    m_teak_dark = make_mat("TeakDark", (0.30, 0.17, 0.08), roughness=0.68)
    m_bamboo = make_mat("BambooSlat", (0.72, 0.56, 0.30), roughness=0.65)
    m_brass = make_mat("BrushedBrass", (0.86, 0.68, 0.26), roughness=0.28, metallic=0.78)
    m_silver = make_mat("SatinSilver", (0.80, 0.84, 0.86), roughness=0.26, metallic=0.82)
    m_slate = make_mat("DarkSlate", (0.14, 0.17, 0.20), roughness=0.45, metallic=0.25)

    # Pastel mint/aqua & coral-pink microscope palette
    m_mint = make_mat("ScopeMint", (0.42, 0.88, 0.78), roughness=0.32, metallic=0.12)
    m_mint_deep = make_mat("ScopeMintDeep", (0.20, 0.68, 0.62), roughness=0.36, metallic=0.18)
    m_coral = make_mat("ScopeCoral", (0.98, 0.46, 0.54), roughness=0.32, metallic=0.08)
    m_cream = make_mat("WarmCream", (0.96, 0.93, 0.85), roughness=0.45)

    # Glass, glowing condenser, and dropper liquids
    m_stage_glow = make_mat(
        "CondenserGlow",
        (0.75, 1.0, 0.96),
        roughness=0.18,
        emission=(0.24, 0.94, 0.86),
        emission_strength=1.1,
    )
    m_lamp_bulb = make_mat(
        "TaskLampBulb",
        (0.96, 0.86, 0.66),
        roughness=0.45,
        emission=(0.92, 0.72, 0.42),
        emission_strength=0.25,
    )
    m_glass_slide = make_mat("GlassSlide", (0.76, 0.96, 0.98), roughness=0.12, metallic=0.05, alpha=0.85)
    m_koh_amber = make_mat("KohAmberGlass", (0.78, 0.36, 0.08), roughness=0.18, metallic=0.08)
    m_saline_aqua = make_mat("SalineAquaGlass", (0.38, 0.88, 0.92), roughness=0.15, metallic=0.06)
    m_specimen_purple = make_mat("SpecPurple", (0.64, 0.36, 0.84), roughness=0.35)
    m_specimen_gold = make_mat("SpecGold", (0.94, 0.74, 0.24), roughness=0.35)

    # ── 1. LAB WORKBENCH TABLE ──
    table_h = 0.86
    top_thick = 0.06
    top_z = table_h - top_thick * 0.5
    # Main chamfered teak tabletop
    create_beveled_box("BenchTop", (0.82, 1.88, top_thick), (0.0, 0.0, top_z), m_teak, bevel=0.014)
    # Recessed lab work mat (soft cream/mint cutting-style mat under the microscope)
    create_beveled_box("LabMat", (0.62, 1.02, 0.008), (-0.04, 0.02, table_h + 0.004), m_cream, bevel=0.003)

    # Apron frame under tabletop
    apron_h = 0.13
    apron_z = table_h - top_thick - apron_h * 0.5 + 0.005
    create_beveled_box("ApronBody", (0.70, 1.72, apron_h), (0.0, 0.0, apron_z), m_teak_dark, bevel=0.008)

    # Two front drawers facing -X with brass/coral pulls
    for dy in (-0.42, 0.42):
        create_beveled_box(f"DrawerFront_{dy:.1f}", (0.03, 0.74, 0.105), (-0.36, dy, apron_z), m_teak, bevel=0.006)
        create_tapered_cyl(
            f"DrawerKnobBase_{dy:.1f}",
            0.016,
            0.012,
            0.024,
            10,
            (-0.382, dy, apron_z),
            m_brass,
            rot=(0, math.pi * 0.5, 0),
        )
        create_lathe(
            f"DrawerKnob_{dy:.1f}",
            [(0.001, -0.012), (0.018, -0.006), (0.021, 0.003), (0.014, 0.012), (0.001, 0.014)],
            12,
            (-0.398, dy, apron_z),
            m_coral,
            rot=(0, -math.pi * 0.5, 0),
        )

    # 4 sturdy tapered corner legs
    leg_h = table_h - top_thick
    for lx in (-0.33, 0.33):
        for ly in (-0.84, 0.84):
            create_tapered_cyl(
                f"Leg_{lx:.2f}_{ly:.2f}",
                0.032,
                0.044,
                leg_h,
                10,
                (lx, ly, leg_h * 0.5),
                m_teak_dark,
            )
            # Brass foot ferrule
            create_tapered_cyl(
                f"Foot_{lx:.2f}_{ly:.2f}",
                0.035,
                0.034,
                0.045,
                10,
                (lx, ly, 0.0225),
                m_brass,
            )

    # Lower bamboo slatted storage shelf at z = 0.22
    shelf_z = 0.22
    create_beveled_box("ShelfRailL", (0.64, 0.045, 0.035), (0.0, -0.84, shelf_z), m_teak_dark, bevel=0.005)
    create_beveled_box("ShelfRailR", (0.64, 0.045, 0.035), (0.0, 0.84, shelf_z), m_teak_dark, bevel=0.005)
    for i in range(6):
        sx = -0.26 + i * 0.104
        create_beveled_box(f"ShelfSlat_{i}", (0.072, 1.66, 0.022), (sx, 0.0, shelf_z + 0.014), m_bamboo, bevel=0.004)

    # Lower shelf props: wooden slide storage box + field lab binder
    create_beveled_box("LowerSlideBox", (0.28, 0.34, 0.11), (-0.04, -0.45, shelf_z + 0.08), m_teak, bevel=0.008)
    create_beveled_box("LowerSlideBoxClasp", (0.02, 0.06, 0.03), (-0.185, -0.45, shelf_z + 0.10), m_brass, bevel=0.003)
    create_beveled_box("LowerNotebook1", (0.26, 0.32, 0.038), (-0.02, 0.32, shelf_z + 0.044), m_mint_deep, bevel=0.005, rot=(0, 0, 0.08))
    create_beveled_box("LowerNotebook2", (0.24, 0.30, 0.034), (0.0, 0.34, shelf_z + 0.080), m_coral, bevel=0.005, rot=(0, 0, -0.05))

    # ── 2. 3D COMPOUND MICROSCOPE (soft mint/aqua & coral-pink accents) ──
    # Placed centrally on the tabletop, facing -X toward the player.
    # All microscope meshes are prefixed with "Microscope_" for strict click/tap raycasting.
    mx, my, mz = -0.02, 0.02, table_h + 0.008

    # Sculpted base plate & anti-slip pad
    create_beveled_box("Microscope_Pad", (0.31, 0.25, 0.014), (mx, my, mz + 0.007), m_slate, bevel=0.005)
    create_beveled_box("Microscope_Base", (0.29, 0.23, 0.052), (mx + 0.005, my, mz + 0.038), m_mint, bevel=0.014)
    # Coral-pink accent front power toggle + status dot on base
    create_beveled_box("Microscope_Switch", (0.024, 0.036, 0.018), (mx - 0.135, my - 0.06, mz + 0.046), m_coral, bevel=0.004)
    create_tapered_cyl("Microscope_LED", 0.008, 0.008, 0.012, 8, (mx - 0.138, my + 0.06, mz + 0.046), m_stage_glow, rot=(0, math.pi * 0.5, 0))

    # Substage illuminator housing + glowing condenser lens
    create_tapered_cyl("Microscope_Illuminator", 0.055, 0.046, 0.042, 16, (mx - 0.045, my, mz + 0.082), m_mint_deep)
    create_tapered_cyl("Microscope_CondenserGlow", 0.036, 0.036, 0.016, 16, (mx - 0.045, my, mz + 0.106), m_stage_glow)

    # Curved C-arm pillar rising from rear (+X) of base and arching forward to optical head
    arm_pts = [
        (mx + 0.10, my, mz + 0.055),
        (mx + 0.135, my, mz + 0.155),
        (mx + 0.132, my, mz + 0.265),
        (mx + 0.095, my, mz + 0.355),
        (mx + 0.025, my, mz + 0.395),
        (mx - 0.045, my, mz + 0.388),
    ]
    arm_radii = [0.038, 0.034, 0.032, 0.030, 0.028, 0.026]
    create_tube_along_points("Microscope_Arm", arm_pts, arm_radii, 12, m_mint)

    # Coral-pink decorative collar ring on the arm
    create_tapered_cyl("Microscope_ArmCollar", 0.038, 0.038, 0.032, 14, (mx + 0.133, my, mz + 0.22), m_coral)

    # Coaxial coarse & fine focus knobs on BOTH sides (+Y and -Y) of the lower arm
    for side in (-1, 1):
        create_tapered_cyl(
            f"Microscope_CoarseKnob_{side}",
            0.032,
            0.032,
            0.026,
            16,
            (mx + 0.11, my + side * 0.055, mz + 0.145),
            m_coral,
            rot=(math.pi * 0.5, 0, 0),
        )
        create_tapered_cyl(
            f"Microscope_FineKnob_{side}",
            0.019,
            0.019,
            0.022,
            14,
            (mx + 0.11, my + side * 0.074, mz + 0.145),
            m_silver,
            rot=(math.pi * 0.5, 0, 0),
        )

    # Mechanical stage + glowing aperture + clips + mounted slide
    stage_z = mz + 0.195
    create_beveled_box("Microscope_Stage", (0.19, 0.19, 0.020), (mx - 0.035, my, stage_z), m_slate, bevel=0.004)
    create_tapered_cyl("Microscope_StageApertureGlow", 0.024, 0.024, 0.022, 14, (mx - 0.045, my, stage_z + 0.002), m_stage_glow)
    # Mounted glass slide on stage
    create_beveled_box("Microscope_StageSlide", (0.052, 0.145, 0.005), (mx - 0.045, my, stage_z + 0.013), m_glass_slide, bevel=0.001)
    create_tapered_cyl("Microscope_StageSpecimenDot", 0.012, 0.012, 0.006, 10, (mx - 0.045, my, stage_z + 0.015), m_coral)
    # Stage slide clips
    for sy in (-0.052, 0.052):
        create_beveled_box(f"Microscope_StageClip_{sy:.2f}", (0.075, 0.012, 0.006), (mx - 0.025, my + sy, stage_z + 0.017), m_silver, bevel=0.001)

    # Revolving nosepiece turret + 3 objective lenses
    turret_z = mz + 0.342
    create_tapered_cyl("Microscope_Nosepiece", 0.050, 0.044, 0.028, 16, (mx - 0.045, my, turret_z), m_silver)
    objectives = [
        (0.0, 0.068, m_coral, 0.0),          # Active 40x objective pointing straight down at slide
        (2.1, 0.052, m_specimen_gold, 0.35), # 10x objective angled away
        (4.2, 0.044, m_mint_deep, 0.35),     # 4x objective angled away
    ]
    for idx, (ang, olen, band_mat, tilt) in enumerate(objectives):
        ox = mx - 0.045 + math.cos(ang) * 0.024
        oy = my + math.sin(ang) * 0.024
        # Point straight down for idx 0, angled out for 1 & 2
        if idx == 0:
            rot = (0, 0, 0)
            cx, cy, cz = mx - 0.045, my, turret_z - olen * 0.5 - 0.01
        else:
            rot = (math.sin(ang) * tilt, -math.cos(ang) * tilt, 0)
            cx = ox + math.cos(ang) * 0.012
            cy = oy + math.sin(ang) * 0.012
            cz = turret_z - olen * 0.48 - 0.008
        create_tapered_cyl(f"Microscope_Obj_{idx}", 0.011, 0.015, olen, 12, (cx, cy, cz), m_brass, rot=rot)
        create_tapered_cyl(f"Microscope_ObjBand_{idx}", 0.0145, 0.0145, 0.010, 12, (cx, cy, cz - 0.008), band_mat, rot=rot)

    # Optical head + inclined binocular eyepiece tubes facing -X (toward player!)
    create_tapered_cyl("Microscope_OpticalHead", 0.042, 0.036, 0.062, 16, (mx - 0.045, my, mz + 0.398), m_mint)
    create_beveled_box("Microscope_HeadPrism", (0.095, 0.088, 0.062), (mx - 0.072, my, mz + 0.435), m_mint, bevel=0.014, rot=(0, -0.45, 0))
    for side in (-1, 1):
        ey = my + side * 0.028
        # Angled eyepiece barrel leaning toward -X
        create_tapered_cyl(
            f"Microscope_EyepieceTube_{side}",
            0.018,
            0.021,
            0.125,
            14,
            (mx - 0.132, ey, mz + 0.485),
            m_slate,
            rot=(0, -0.68, 0),
        )
        create_tapered_cyl(
            f"Microscope_EyepieceRing_{side}",
            0.023,
            0.022,
            0.018,
            14,
            (mx - 0.170, ey, mz + 0.528),
            m_coral,
            rot=(0, -0.68, 0),
        )

    # ── 3. GLASS SLIDE TRAY (on -Y / south side of workbench, which maps to +Z in glTF) ──
    tx, ty, tz = -0.10, -0.52, table_h
    create_beveled_box("SlideTrayBase", (0.28, 0.40, 0.022), (tx, ty, tz + 0.011), m_mint_deep, bevel=0.006)
    create_beveled_box("SlideTrayInset", (0.24, 0.36, 0.010), (tx, ty, tz + 0.020), m_cream, bevel=0.003)
    slide_colors = [m_coral, m_mint, m_specimen_gold, m_specimen_purple]
    for i, smat in enumerate(slide_colors):
        sy = ty - 0.12 + i * 0.08
        create_beveled_box(f"TraySlide_{i}", (0.19, 0.056, 0.006), (tx, sy, tz + 0.028), m_glass_slide, bevel=0.001)
        # Frosted white label end
        create_beveled_box(f"TraySlideLbl_{i}", (0.044, 0.054, 0.007), (tx - 0.068, sy, tz + 0.029), m_cream, bevel=0.001)
        # Tiny stained specimen dot
        create_tapered_cyl(f"TraySlideDot_{i}", 0.013, 0.013, 0.007, 10, (tx + 0.018, sy, tz + 0.030), smat)

    # ── 4. KOH & SALINE DROPPER BOTTLES (on +Y / north side of workbench, maps to -Z in glTF) ──
    bottle_profile = [
        (0.001, 0.000),
        (0.042, 0.000),
        (0.044, 0.010),
        (0.044, 0.105),
        (0.038, 0.128),
        (0.020, 0.145),
        (0.020, 0.165),
        (0.001, 0.165),
    ]
    pipette_profile = [
        (0.001, 0.160),
        (0.023, 0.160),
        (0.023, 0.184),
        (0.014, 0.190),
        (0.016, 0.215),
        (0.012, 0.236),
        (0.001, 0.242),
    ]
    # Bottle 1: 10% KOH (amber glass + coral-pink bulb)
    kx, ky = -0.09, 0.48
    create_lathe("KohBottle", bottle_profile, 16, (kx, ky, table_h), m_koh_amber)
    create_tapered_cyl("KohLabel", 0.0455, 0.0455, 0.052, 16, (kx, ky, table_h + 0.058), m_cream)
    create_lathe("KohBulb", pipette_profile, 14, (kx, ky, table_h), m_coral)

    # Bottle 2: 0.9% Saline (aqua glass + soft mint bulb)
    sx, sy = -0.09, 0.64
    create_lathe("SalineBottle", bottle_profile, 16, (sx, sy, table_h), m_saline_aqua)
    create_tapered_cyl("SalineLabel", 0.0455, 0.0455, 0.052, 16, (sx, sy, table_h + 0.058), m_cream)
    create_lathe("SalineBulb", pipette_profile, 14, (sx, sy, table_h), m_mint)

    # Small coverslip dispenser tin beside the dropper bottles
    create_beveled_box("CoverslipBox", (0.095, 0.095, 0.048), (0.08, 0.56, table_h + 0.024), m_mint, bevel=0.006)
    create_beveled_box("CoverslipLid", (0.100, 0.100, 0.014), (0.08, 0.56, table_h + 0.050), m_coral, bevel=0.004)

    # ── 5. WARM ARTICULATED TASK LAMP (back-south corner of bench, leaning over microscope) ──
    lx, ly, lz = 0.20, -0.68, table_h
    # Weighted circular lamp base
    create_lathe(
        "LampBase",
        [(0.001, 0.0), (0.095, 0.0), (0.092, 0.022), (0.068, 0.036), (0.024, 0.042), (0.001, 0.042)],
        18,
        (lx, ly, lz),
        m_coral,
    )
    # Articulated slender brass arm curving up and forward toward the microscope
    lamp_arm_pts = [
        (lx, ly, lz + 0.038),
        (lx + 0.04, ly - 0.02, lz + 0.28),
        (lx + 0.02, ly + 0.04, lz + 0.46),
        (lx - 0.07, ly + 0.14, lz + 0.52),
        (lx - 0.14, ly + 0.22, lz + 0.48),
    ]
    create_tube_along_points("LampArm", lamp_arm_pts, 0.011, 10, m_brass)
    # Elbow brass joint
    create_tapered_cyl("LampJoint", 0.018, 0.018, 0.024, 12, (lx + 0.02, ly + 0.04, lz + 0.46), m_brass, rot=(math.pi * 0.5, 0, 0))
    # Domed coral-pink lamp shade angled toward the microscope
    shade_pos = (lx - 0.16, ly + 0.24, lz + 0.45)
    shade_rot = (0.28, -0.34, 0.0)
    shade_profile = [
        (0.001, 0.055),
        (0.028, 0.052),
        (0.058, 0.025),
        (0.095, -0.045),
        (0.105, -0.075),
        (0.098, -0.075),
        (0.088, -0.045),
        (0.050, 0.018),
        (0.001, 0.042),
    ]
    create_lathe("LampShade", shade_profile, 20, shade_pos, m_coral, rot=shade_rot)
    # Warm glowing bulb tucked inside shade
    create_lathe(
        "LampBulb",
        [(0.001, -0.058), (0.026, -0.042), (0.030, -0.022), (0.016, 0.008), (0.001, 0.012)],
        14,
        shade_pos,
        m_lamp_bulb,
        rot=shade_rot,
    )

    finalize_and_export("lab2_workbench.glb")


def build_room2_side_console():
    """
    Slim bamboo-and-teak side console against the West wall of Room 2 with neat specimen jars & reference books.
    Front faces +X (into room center).
    """
    reset_scene()

    m_teak = make_mat("ConsoleTeak", (0.46, 0.28, 0.14), roughness=0.60)
    m_teak_dark = make_mat("ConsoleDark", (0.28, 0.16, 0.08), roughness=0.70)
    m_bamboo = make_mat("ConsoleBamboo", (0.72, 0.56, 0.30), roughness=0.66)
    m_rattan = make_mat("RattanBasket", (0.66, 0.48, 0.24), roughness=0.78)
    m_cream = make_mat("BookPages", (0.96, 0.93, 0.84), roughness=0.55)
    m_teal_book = make_mat("BookTeal", (0.18, 0.58, 0.56), roughness=0.48)
    m_coral_book = make_mat("BookCoral", (0.92, 0.44, 0.50), roughness=0.48)
    m_sand_book = make_mat("BookSand", (0.86, 0.72, 0.44), roughness=0.52)
    m_cork = make_mat("JarCork", (0.64, 0.46, 0.28), roughness=0.82)
    m_glass = make_mat("SpecJarGlass", (0.78, 0.96, 0.96), roughness=0.14, metallic=0.05, alpha=0.72)
    m_sample_mint = make_mat("SampleMint", (0.34, 0.88, 0.72), roughness=0.32, emission=(0.15, 0.55, 0.45), emission_strength=0.45)
    m_sample_amber = make_mat("SampleAmber", (0.96, 0.68, 0.22), roughness=0.35, emission=(0.65, 0.38, 0.08), emission_strength=0.35)
    m_sample_coral = make_mat("SampleCoral", (0.96, 0.42, 0.54), roughness=0.35, emission=(0.55, 0.18, 0.28), emission_strength=0.35)
    m_brass = make_mat("LoupeBrass", (0.86, 0.68, 0.26), roughness=0.28, metallic=0.78)

    table_h = 0.78
    # Slim tabletop (0.42m deep x 1.46m long)
    create_beveled_box("ConsoleTop", (0.42, 1.46, 0.048), (0.0, 0.0, table_h - 0.024), m_teak, bevel=0.010)
    create_beveled_box("ConsoleApron", (0.34, 1.32, 0.085), (0.0, 0.0, table_h - 0.086), m_teak_dark, bevel=0.006)

    # 4 legs
    leg_h = table_h - 0.048
    for lx in (-0.16, 0.16):
        for ly in (-0.64, 0.64):
            create_tapered_cyl(f"CLeg_{lx:.2f}_{ly:.2f}", 0.024, 0.032, leg_h, 10, (lx, ly, leg_h * 0.5), m_teak_dark)

    # Lower bamboo shelf at z = 0.20
    shelf_z = 0.20
    for i in range(4):
        sx = -0.12 + i * 0.08
        create_beveled_box(f"CSlat_{i}", (0.056, 1.28, 0.018), (sx, 0.0, shelf_z), m_bamboo, bevel=0.003)

    # Woven rattan basket on lower shelf
    create_beveled_box("RattanBasket", (0.28, 0.42, 0.19), (0.0, -0.26, shelf_z + 0.105), m_rattan, bevel=0.022)
    create_beveled_box("RattanRim", (0.30, 0.44, 0.026), (0.0, -0.26, shelf_z + 0.20), m_bamboo, bevel=0.008)

    # Stack of field journals on lower shelf (north side)
    create_beveled_box("LowJournal1", (0.24, 0.30, 0.042), (0.0, 0.34, shelf_z + 0.03), m_teal_book, bevel=0.005, rot=(0, 0, -0.06))
    create_beveled_box("LowJournal2", (0.22, 0.28, 0.036), (0.0, 0.33, shelf_z + 0.07), m_sand_book, bevel=0.005, rot=(0, 0, 0.05))

    # ── TOP PROPS: Open Mycology Atlas + Stacked Reference Books ──
    # Open reference book on south half
    bx, by = 0.01, -0.34
    create_beveled_box("OpenBookCover", (0.25, 0.38, 0.012), (bx, by, table_h + 0.006), m_teal_book, bevel=0.003, rot=(0, 0, 0.06))
    create_beveled_box("OpenBookPageL", (0.23, 0.175, 0.018), (bx - 0.005, by - 0.09, table_h + 0.018), m_cream, bevel=0.004, rot=(0.06, 0, 0.06))
    create_beveled_box("OpenBookPageR", (0.23, 0.175, 0.018), (bx + 0.005, by + 0.09, table_h + 0.018), m_cream, bevel=0.004, rot=(-0.06, 0, 0.06))

    # Stacked reference books in center
    create_beveled_box("TopBook1", (0.22, 0.26, 0.040), (-0.02, 0.05, table_h + 0.020), m_coral_book, bevel=0.005, rot=(0, 0, -0.08))
    create_beveled_box("TopBook2", (0.20, 0.24, 0.034), (-0.01, 0.06, table_h + 0.056), m_sand_book, bevel=0.005, rot=(0, 0, 0.04))

    # ── TOP PROPS: 3 Corked Specimen Jars (north half) ──
    jar_specs = [
        (0.02, 0.34, 0.15, 0.044, m_sample_mint),
        (-0.04, 0.46, 0.19, 0.048, m_sample_amber),
        (0.04, 0.56, 0.13, 0.038, m_sample_coral),
    ]
    for idx, (jx, jy, jh, jr, smat) in enumerate(jar_specs):
        prof = [
            (0.001, 0.0),
            (jr, 0.0),
            (jr * 1.02, jh * 0.72),
            (jr * 0.72, jh * 0.86),
            (jr * 0.76, jh),
            (0.001, jh),
        ]
        create_lathe(f"SpecJar_{idx}", prof, 14, (jx, jy, table_h), m_glass)
        # Cork stopper
        create_tapered_cyl(f"JarCork_{idx}", jr * 0.62, jr * 0.72, 0.034, 12, (jx, jy, table_h + jh + 0.012), m_cork)
        # Tiny fungal specimen inside jar
        create_tapered_cyl(f"JarSampleStem_{idx}", jr * 0.18, jr * 0.14, jh * 0.42, 8, (jx, jy, table_h + jh * 0.24), m_cream)
        create_lathe(
            f"JarSampleCap_{idx}",
            [(0.001, 0.0), (jr * 0.52, 0.0), (jr * 0.46, jr * 0.34), (0.001, jr * 0.48)],
            12,
            (jx, jy, table_h + jh * 0.44),
            smat,
        )

    # Small brass magnifying loupe resting near the open book
    create_tapered_cyl("LoupeRing", 0.036, 0.036, 0.012, 16, (0.08, -0.06, table_h + 0.008), m_brass)
    create_tapered_cyl("LoupeHandle", 0.009, 0.011, 0.085, 10, (0.08, -0.13, table_h + 0.008), m_teak_dark, rot=(math.pi * 0.5, 0, 0.25))

    finalize_and_export("room2_side_console.glb")


def build_room2_potted_fern():
    """Compact lush potted tropical fern for Room 2 corners."""
    reset_scene()

    m_pot = make_mat("TerracottaPot", (0.76, 0.42, 0.25), roughness=0.72)
    m_pot_rim = make_mat("TerracottaRim", (0.82, 0.50, 0.32), roughness=0.66)
    m_soil = make_mat("PottingSoil", (0.20, 0.13, 0.08), roughness=0.92)
    m_fern_dark = make_mat("FernDark", (0.14, 0.48, 0.20), roughness=0.58, double_sided=True)
    m_fern_bright = make_mat("FernBright", (0.24, 0.64, 0.26), roughness=0.52, double_sided=True)

    # Sculpted terracotta planter pot (height 0.28m, radius 0.16m)
    pot_profile = [
        (0.001, 0.00),
        (0.115, 0.00),
        (0.135, 0.08),
        (0.155, 0.22),
        (0.170, 0.24),
        (0.170, 0.28),
        (0.145, 0.28),
        (0.138, 0.23),
        (0.001, 0.23),
    ]
    create_lathe("PlanterPot", pot_profile, 18, (0, 0, 0), m_pot)
    create_tapered_cyl("PlanterBand", 0.164, 0.168, 0.036, 18, (0, 0, 0.258), m_pot_rim)
    create_tapered_cyl("SoilMound", 0.138, 0.125, 0.035, 16, (0, 0, 0.238), m_soil)

    # Create 14 arching tropical fern fronds in two rings (outer drooping + inner upright)
    def add_frond(name, yaw, length, height_arch, width, mat):
        mesh = bpy.data.meshes.new(name + "Mesh")
        obj = bpy.data.objects.new(name, mesh)
        bpy.context.collection.objects.link(obj)
        bm = bmesh.new()

        segs = 8
        prev_row = None
        for i in range(segs + 1):
            t = i / segs
            r = t * length
            z = 0.245 + math.sin(t * math.pi * 0.78) * height_arch - (t ** 2.4) * (height_arch * 0.35)
            # Leaf width envelope: narrow base -> wide middle -> pointed tip
            half_w = max(0.0025, width * math.sin(max(0.05, t) * math.pi) * (1.0 - 0.18 * t))
            # Slight V-fold along center rib
            v_l = bm.verts.new((r, -half_w, z + half_w * 0.18))
            v_c = bm.verts.new((r, 0.0, z))
            v_r = bm.verts.new((r, half_w, z + half_w * 0.18))
            row = (v_l, v_c, v_r)
            if prev_row is not None:
                bm.faces.new((prev_row[0], row[0], row[1], prev_row[1]))
                bm.faces.new((prev_row[1], row[1], row[2], prev_row[2]))
            prev_row = row

        bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
        bm.to_mesh(mesh)
        bm.free()
        obj.rotation_euler = (0.0, 0.0, yaw)
        obj.data.materials.append(mat)
        for p in obj.data.polygons:
            p.use_smooth = True
        return obj

    # Outer ring: 8 lush arching fronds
    for i in range(8):
        ang = (2.0 * math.pi * i / 8.0) + (i % 2) * 0.14
        add_frond(
            f"FernOuter_{i}",
            ang,
            length=0.32 + (i % 2) * 0.04,
            height_arch=0.22 + (i % 3) * 0.03,
            width=0.068,
            mat=m_fern_dark if i % 2 == 0 else m_fern_bright,
        )

    # Inner ring: 6 taller upright young fronds
    for i in range(6):
        ang = (2.0 * math.pi * i / 6.0) + 0.35
        add_frond(
            f"FernInner_{i}",
            ang,
            length=0.21 + (i % 2) * 0.03,
            height_arch=0.36 + (i % 2) * 0.05,
            width=0.052,
            mat=m_fern_bright,
        )

    finalize_and_export("room2_potted_fern.glb")


def build_room2_trash_can():
    """
    Clean pedal-style 3D laboratory trash can for Room 2: Bamboo Study.
    Front pedal faces -X (toward room center). Total height ~0.43m, radius ~0.155m.
    """
    reset_scene()

    m_body = make_mat("BinBody", (0.86, 0.92, 0.91), roughness=0.38, metallic=0.14)
    m_lid = make_mat("BinLid", (0.64, 0.86, 0.84), roughness=0.34, metallic=0.12)
    m_rim = make_mat("BinRim", (0.78, 0.82, 0.84), roughness=0.26, metallic=0.72)
    m_base = make_mat("BinBase", (0.16, 0.19, 0.22), roughness=0.52, metallic=0.18)
    m_pedal = make_mat("BinPedal", (0.74, 0.78, 0.80), roughness=0.28, metallic=0.78)
    m_accent = make_mat("BinAccent", (0.94, 0.48, 0.54), roughness=0.36, metallic=0.06)

    # Anti-slip dark slate base ring
    create_lathe(
        "TrashBase",
        [(0.001, 0.000), (0.146, 0.000), (0.148, 0.018), (0.140, 0.026), (0.001, 0.026)],
        24,
        (0, 0, 0),
        m_base,
    )

    # Main clean slightly-tapered cylindrical lab bin body
    create_lathe(
        "TrashBody",
        [
            (0.001, 0.024),
            (0.140, 0.024),
            (0.144, 0.120),
            (0.152, 0.340),
            (0.156, 0.382),
            (0.148, 0.386),
            (0.144, 0.368),
            (0.001, 0.368),
        ],
        28,
        (0, 0, 0),
        m_body,
    )

    # Brushed metal upper rim band & slim coral lab-grade stripe near top
    create_tapered_cyl("TrashTopRim", 0.157, 0.158, 0.018, 28, (0, 0, 0.378), m_rim)
    create_tapered_cyl("TrashAccentBand", 0.153, 0.154, 0.012, 28, (0, 0, 0.342), m_accent)

    # Gently domed hinged lab lid
    create_lathe(
        "TrashLid",
        [
            (0.001, 0.386),
            (0.158, 0.386),
            (0.158, 0.398),
            (0.144, 0.414),
            (0.105, 0.426),
            (0.052, 0.432),
            (0.001, 0.434),
        ],
        28,
        (0, 0, 0),
        m_lid,
    )
    # Subtle lid lift tab on front (-X)
    create_beveled_box("TrashLidTab", (0.026, 0.058, 0.009), (-0.154, 0.0, 0.394), m_rim, bevel=0.003)

    # Rear hinge block (+X)
    create_beveled_box("TrashHinge", (0.026, 0.068, 0.042), (0.158, 0.0, 0.382), m_base, bevel=0.005)
    create_tapered_cyl("TrashHingeRod", 0.007, 0.007, 0.34, 10, (0.160, 0.0, 0.21), m_rim)

    # Front foot pedal (-X) with rubberized pad
    create_beveled_box("TrashPedalArm", (0.048, 0.036, 0.012), (-0.154, 0.0, 0.022), m_pedal, bevel=0.003)
    create_beveled_box("TrashPedalPad", (0.040, 0.072, 0.014), (-0.184, 0.0, 0.024), m_base, bevel=0.004, rot=(0, 0.14, 0))

    finalize_and_export("room2_trash_can.glb")


def build_room2_lab_chair():
    """
    3D Seafoam-Blue Rolling Lab Chair for Room 2: Bamboo Study.
    Inspired by modern ergonomic seafoam-blue lab/study chair with curved slotted/ribbed
    backrest, softly cushioned seat, white/light-gray pneumatic column, and 5-star caster base.
    Front faces +X (toward the East workbench). Total height ~0.89m, seat top ~0.48m.
    """
    reset_scene()

    # Materials matching the reference seafoam-blue lab chair
    m_seafoam = make_mat("ChairSeafoam", (0.43, 0.72, 0.76), roughness=0.40, metallic=0.04)
    m_cushion = make_mat("ChairCushion", (0.56, 0.80, 0.84), roughness=0.68, metallic=0.0)
    m_base_white = make_mat("ChairBaseWhite", (0.86, 0.89, 0.91), roughness=0.34, metallic=0.14)
    m_chrome = make_mat("ChairChrome", (0.82, 0.85, 0.88), roughness=0.22, metallic=0.82)
    m_dark = make_mat("ChairDark", (0.12, 0.14, 0.17), roughness=0.48, metallic=0.15)

    # ── 1. 5-STAR CASTER BASE (grounded cleanly at z = 0) ──
    caster_r = 0.026
    hub_z = 0.105
    # Central 5-star hub collar
    create_lathe(
        "BaseHub",
        [(0.001, 0.078), (0.044, 0.078), (0.048, 0.100), (0.040, 0.128), (0.032, 0.136), (0.001, 0.136)],
        18,
        (0, 0, 0),
        m_base_white,
    )

    for i in range(5):
        ang = (2.0 * math.pi * i / 5.0) + 0.32
        ca, sa = math.cos(ang), math.sin(ang)
        leg_pts = [
            (ca * 0.036, sa * 0.036, hub_z + 0.004),
            (ca * 0.115, sa * 0.115, hub_z - 0.008),
            (ca * 0.205, sa * 0.205, 0.076),
            (ca * 0.262, sa * 0.262, 0.060),
        ]
        create_tube_along_points(f"StarLeg_{i}", leg_pts, [0.022, 0.019, 0.016, 0.014], 10, m_base_white)

        # Vertical caster stem socket
        cx, cy = ca * 0.262, sa * 0.262
        create_tapered_cyl(f"CasterStem_{i}", 0.010, 0.012, 0.032, 10, (cx, cy, 0.046), m_dark)

        # Dual-wheel rolling caster (offset slightly along tangent so wheels look authentic)
        tx, ty = -sa, ca
        for side in (-1, 1):
            wx = cx + tx * (side * 0.014)
            wy = cy + ty * (side * 0.014)
            create_tapered_cyl(
                f"CasterWheel_{i}_{side}",
                caster_r,
                caster_r,
                0.012,
                14,
                (wx, wy, caster_r),
                m_dark,
                rot=(math.pi * 0.5, 0.0, ang + math.pi * 0.5),
            )
        # Caster axle hood
        create_beveled_box(
            f"CasterHood_{i}",
            (0.036, 0.038, 0.026),
            (cx, cy, caster_r + 0.012),
            m_dark,
            bevel=0.005,
            rot=(0, 0, ang),
        )

    # ── 2. PNEUMATIC GAS-LIFT COLUMN & UNDER-SEAT MECHANISM ──
    create_tapered_cyl("GasColumnLower", 0.026, 0.025, 0.21, 18, (0, 0, 0.235), m_base_white)
    create_tapered_cyl("GasColumnPiston", 0.016, 0.016, 0.11, 16, (0, 0, 0.385), m_chrome)
    create_beveled_box("SeatMechBox", (0.17, 0.15, 0.044), (-0.01, 0.0, 0.432), m_dark, bevel=0.008)

    # Height-adjustment lever sticking out to right (-Y)
    lever_pts = [
        (0.01, -0.06, 0.432),
        (0.02, -0.15, 0.422),
        (0.03, -0.21, 0.408),
    ]
    create_tube_along_points("HeightLeverRod", lever_pts, 0.006, 8, m_dark)
    create_beveled_box("HeightLeverPaddle", (0.036, 0.056, 0.012), (0.035, -0.228, 0.404), m_dark, bevel=0.004, rot=(0.18, 0, 0.1))

    # ── 3. CONTOURED CUSHIONED SEAFOAM SEAT (top at z ~ 0.495) ──
    # Sculpted seat pan underneath
    create_beveled_box("SeatPan", (0.41, 0.43, 0.026), (0.01, 0.0, 0.452), m_seafoam, bevel=0.010)
    # Soft rounded seafoam fabric cushion on top
    mesh = bpy.data.meshes.new("SeatCushionMesh")
    obj = bpy.data.objects.new("SeatCushion", mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=list(bm.edges), cuts=3, use_grid_fill=True)
    for v in bm.verts:
        nx, ny, nz = v.co.x * 2.0, v.co.y * 2.0, v.co.z * 2.0
        # Soft pillowed rounded-rectangle profile
        rad = math.sqrt(nx * nx * 0.72 + ny * ny * 0.72)
        dome = max(0.0, 1.0 - rad * rad * 0.42)
        x = nx * 0.215
        # Slight narrower rear, slightly wider front
        y = ny * (0.218 + 0.012 * nx)
        if nz > 0:
            z = 0.464 + nz * (0.024 + 0.018 * dome) - max(0.0, nx - 0.55) * 0.014
        else:
            z = 0.464 + nz * 0.012
        v.co = Vector((x + 0.015, y, z))
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(m_cushion)
    for p in obj.data.polygons:
        p.use_smooth = True

    # ── 4. CURVED SLOTTED/RIBBED SEAFOAM BACKREST (on -X side, curving ergonomically) ──
    def back_pt(u, v):
        """
        Parametric curved backrest surface:
        u in [-1, 1] across width (Y), v in [0, 1] from lower rail (z=0.56) to top rail (z=0.89).
        """
        # Width tapers gently narrower at bottom, slightly wider toward upper shoulders
        half_w = 0.165 + 0.048 * (v ** 0.7) - 0.012 * (v ** 3)
        y = u * half_w
        # Gentle horizontal lumbar wrap (edges curve forward toward +X)
        wrap_x = 0.068 * (u * u) * (1.0 - 0.25 * v)
        # Ergonomic recline & lumbar S-curve
        recline_x = -0.195 - 0.072 * v + 0.018 * math.sin(v * math.pi)
        x = recline_x + wrap_x
        z = 0.565 + v * 0.325 - 0.012 * (u * u) * v
        return (x, y, z)

    # Outer curved U-frame (top rail, bottom rail, left & right curved rails)
    top_pts = [back_pt(u, 1.0) for u in [i / 10.0 for i in range(-10, 11)]]
    bot_pts = [back_pt(u, 0.0) for u in [i / 10.0 for i in range(-10, 11)]]
    left_pts = [back_pt(-1.0, v) for v in [i / 8.0 for i in range(0, 9)]]
    right_pts = [back_pt(1.0, v) for v in [i / 8.0 for i in range(0, 9)]]

    create_tube_along_points("BackTopRail", top_pts, 0.015, 10, m_seafoam)
    create_tube_along_points("BackBotRail", bot_pts, 0.017, 10, m_seafoam)
    create_tube_along_points("BackLeftRail", left_pts, 0.016, 10, m_seafoam)
    create_tube_along_points("BackRightRail", right_pts, 0.016, 10, m_seafoam)

    # Twin swept-down structural arms connecting lower backrest into rear underside of seat
    for side in (-1, 1):
        u_anc = side * 0.68
        p_top = back_pt(u_anc, 0.0)
        arm_pts = [
            (p_top[0], p_top[1], p_top[2]),
            (p_top[0] + 0.018, p_top[1] * 0.96, 0.515),
            (-0.155, side * 0.115, 0.456),
            (-0.075, side * 0.095, 0.445),
        ]
        create_tube_along_points(f"BackSupportArm_{side}", arm_pts, [0.016, 0.016, 0.017, 0.016], 10, m_seafoam)

    # Center vertical spine rib
    center_rib_pts = [back_pt(0.0, v) for v in [i / 8.0 for i in range(0, 9)]]
    create_tube_along_points("BackCenterRib", center_rib_pts, 0.0085, 8, m_seafoam)

    # 10 sculpted slotted/ribbed slats (5 per side) with subtle V-chevron sweep like reference!
    for side in (-1, 1):
        for k in range(1, 6):
            u_base = side * (k / 5.7)
            rib_pts = []
            for s in range(9):
                v = s / 8.0
                # Gentle outward fan from lower spine toward upper shoulders (herringbone/ribbed look)
                u = u_base * (0.86 + 0.16 * v)
                u = max(-0.96, min(0.96, u))
                rib_pts.append(back_pt(u, v))
            create_tube_along_points(f"BackRib_{side}_{k}", rib_pts, 0.0068, 7, m_seafoam)

    finalize_and_export("room2_lab_chair.glb")


if __name__ == "__main__":
    build_lab2_workbench()
    build_room2_side_console()
    build_room2_potted_fern()
    build_room2_trash_can()
    build_room2_lab_chair()
