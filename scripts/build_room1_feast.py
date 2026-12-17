import bpy
import math
import os

TABLE_OUT = os.path.abspath("assets/models/room1_feast_table.glb")
FEAST_OUT = os.path.abspath("assets/models/room1_mookata_feast.glb")


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_mat(name, base_color, roughness=0.5, metallic=0.04, emission=None, emission_strength=0.0):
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


def apply_uv_and_mat(obj, mat=None):
    if mat is not None:
        obj.data.materials.append(mat)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.cube_project(cube_size=1.0)
    bpy.ops.object.mode_set(mode="OBJECT")
    return obj


def add_box(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.0):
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
    return apply_uv_and_mat(obj, mat)


def add_cyl(name, radius, depth, loc, rot=(0, 0, 0), vertices=16, mat=None):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return apply_uv_and_mat(obj, mat)


def add_cone(name, r1, r2, depth, loc, rot=(0, 0, 0), vertices=20, mat=None):
    bpy.ops.mesh.primitive_cone_add(vertices=vertices, radius1=r1, radius2=r2, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return apply_uv_and_mat(obj, mat)


def add_sphere(name, radius, loc, scale=(1, 1, 1), rot=(0, 0, 0), segments=14, rings=10, mat=None):
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments, ring_count=rings, radius=radius, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = scale
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return apply_uv_and_mat(obj, mat)


def add_torus(name, major_r, minor_r, loc, rot=(0, 0, 0), major_seg=24, minor_seg=10, mat=None):
    bpy.ops.mesh.primitive_torus_add(
        major_radius=major_r,
        minor_radius=minor_r,
        major_segments=major_seg,
        minor_segments=minor_seg,
        location=loc,
        rotation=rot,
    )
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    return apply_uv_and_mat(obj, mat)


def export_glb(filepath):
    os.makedirs(os.path.dirname(filepath), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=filepath,
        export_format="GLB",
        export_lights=False,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
    )
    print(f"Exported: {filepath}")


def build_empty_dining_table():
    """
    Coastal bamboo & warm teak dining table (1.56m W x 0.90m D x 0.78m H).
    Starts EMPTY with NO food: only woven placemats, empty small bowls, chopstick rests,
    chopsticks, a woven trivet coaster in the center, and two tucked bamboo stools.
    """
    clear_scene()

    bamboo_light = make_mat("BambooLight", (0.76, 0.58, 0.34), roughness=0.58)
    bamboo_warm = make_mat("BambooWarm", (0.62, 0.43, 0.22), roughness=0.62)
    teak_dark = make_mat("TeakDark", (0.36, 0.21, 0.10), roughness=0.68)
    rattan_weave = make_mat("RattanWeave", (0.84, 0.71, 0.46), roughness=0.78)
    placemat_teal = make_mat("PlacematTeal", (0.14, 0.56, 0.54), roughness=0.82)
    ceramic_cream = make_mat("CeramicCream", (0.94, 0.90, 0.82), roughness=0.28)
    ceramic_coral = make_mat("CeramicCoral", (0.86, 0.40, 0.28), roughness=0.30)
    chopstick_wood = make_mat("ChopstickWood", (0.72, 0.52, 0.28), roughness=0.52)

    table_w = 1.56
    table_d = 0.90
    table_h = 0.78
    top_thick = 0.055

    # Slatted coastal teak/bamboo tabletop (7 planks with subtle gaps)
    plank_count = 7
    plank_d = (table_d - 0.10) / plank_count
    for i in range(plank_count):
        py = -((table_d - 0.10) * 0.5) + plank_d * (i + 0.5)
        mat = bamboo_warm if i % 2 == 0 else bamboo_light
        add_box(
            f"FeastTable_Plank_{i}",
            (table_w - 0.08, plank_d - 0.012, top_thick),
            (0.0, py, table_h - top_thick * 0.5),
            mat=mat,
            bevel=0.006,
        )

    # Thick bamboo edge framing poles around tabletop perimeter
    add_cyl("FeastTable_RimFront", 0.036, table_w + 0.02, (0.0, table_d * 0.5 - 0.02, table_h - 0.028), rot=(0, math.pi / 2, 0), mat=bamboo_light)
    add_cyl("FeastTable_RimBack", 0.036, table_w + 0.02, (0.0, -table_d * 0.5 + 0.02, table_h - 0.028), rot=(0, math.pi / 2, 0), mat=bamboo_light)
    add_cyl("FeastTable_RimLeft", 0.036, table_d + 0.02, (-table_w * 0.5 + 0.02, 0.0, table_h - 0.028), rot=(math.pi / 2, 0, 0), mat=bamboo_light)
    add_cyl("FeastTable_RimRight", 0.036, table_d + 0.02, (table_w * 0.5 - 0.02, 0.0, table_h - 0.028), rot=(math.pi / 2, 0, 0), mat=bamboo_light)

    # Under-frame apron rails
    add_box("FeastTable_ApronF", (table_w - 0.22, 0.045, 0.09), (0.0, table_d * 0.5 - 0.10, table_h - 0.095), mat=teak_dark)
    add_box("FeastTable_ApronB", (table_w - 0.22, 0.045, 0.09), (0.0, -table_d * 0.5 + 0.10, table_h - 0.095), mat=teak_dark)
    add_box("FeastTable_ApronL", (0.045, table_d - 0.22, 0.09), (-table_w * 0.5 + 0.10, 0.0, table_h - 0.095), mat=teak_dark)
    add_box("FeastTable_ApronR", (0.045, table_d - 0.22, 0.09), (table_w * 0.5 - 0.10, 0.0, table_h - 0.095), mat=teak_dark)

    # Four sturdy bamboo legs with subtle node rings (min_z = 0.0)
    leg_x = table_w * 0.5 - 0.12
    leg_y = table_d * 0.5 - 0.11
    leg_h = table_h - 0.04
    for idx, (lx, ly) in enumerate([(-leg_x, -leg_y), (leg_x, -leg_y), (-leg_x, leg_y), (leg_x, leg_y)]):
        add_cyl(f"FeastTable_Leg_{idx}", 0.042, leg_h, (lx, ly, leg_h * 0.5), vertices=14, mat=bamboo_warm)
        # Bamboo node rings along each leg
        for nz in [0.18, 0.42, 0.62]:
            add_torus(f"FeastTable_LegNode_{idx}_{nz:.2f}", 0.044, 0.008, (lx, ly, nz), major_seg=14, minor_seg=6, mat=teak_dark)

    # Lower bamboo cross-stretchers for authentic coastal carpentry
    add_cyl("FeastTable_StretcherL", 0.026, leg_y * 2, (-leg_x, 0.0, 0.22), rot=(math.pi / 2, 0, 0), mat=bamboo_light)
    add_cyl("FeastTable_StretcherR", 0.026, leg_y * 2, (leg_x, 0.0, 0.22), rot=(math.pi / 2, 0, 0), mat=bamboo_light)
    add_cyl("FeastTable_StretcherMid", 0.028, leg_x * 2, (0.0, 0.0, 0.22), rot=(0, math.pi / 2, 0), mat=bamboo_light)

    # Two coastal bamboo stools tucked neatly on the -Y (room-facing) side so table feels inviting
    for s_idx, sx in enumerate([-0.38, 0.38]):
        sy = -0.60
        sh = 0.44
        # Woven rattan stool seat
        add_cyl(f"FeastTable_StoolSeat_{s_idx}", 0.18, 0.055, (sx, sy, sh - 0.028), vertices=18, mat=rattan_weave)
        add_torus(f"FeastTable_StoolRim_{s_idx}", 0.178, 0.016, (sx, sy, sh - 0.03), major_seg=18, minor_seg=8, mat=bamboo_warm)
        for l_i in range(4):
            ang = l_i * (math.pi * 0.5) + math.pi * 0.25
            lx = sx + math.cos(ang) * 0.12
            ly = sy + math.sin(ang) * 0.12
            add_cyl(f"FeastTable_StoolLeg_{s_idx}_{l_i}", 0.022, sh - 0.03, (lx, ly, (sh - 0.03) * 0.5), vertices=10, mat=bamboo_warm)
        add_torus(f"FeastTable_StoolRing_{s_idx}", 0.12, 0.014, (sx, sy, 0.15), major_seg=16, minor_seg=6, mat=bamboo_light)

    # ── EMPTY TABLE SETTING (NO FOOD YET!) ──
    # Center woven bamboo heat trivet waiting for the Mookata grill
    add_cyl("FeastTable_CenterTrivet", 0.175, 0.016, (0.0, 0.02, table_h + 0.008), vertices=24, mat=rattan_weave)
    add_torus("FeastTable_TrivetRim", 0.175, 0.010, (0.0, 0.02, table_h + 0.010), major_seg=24, minor_seg=8, mat=teak_dark)

    # Two woven coastal placemats (left and right of center) with empty small bowls & resting chopsticks
    for p_idx, px in enumerate([-0.48, 0.48]):
        py = -0.14
        # Woven placemat with teal coastal trim
        add_box(f"FeastTable_Placemat_{p_idx}", (0.38, 0.28, 0.008), (px, py, table_h + 0.004), mat=rattan_weave, bevel=0.003)
        add_box(f"FeastTable_PlacematTrim_{p_idx}", (0.34, 0.24, 0.009), (px, py, table_h + 0.0045), mat=placemat_teal)

        # Empty small ceramic plate
        add_cyl(f"FeastTable_EmptyPlate_{p_idx}", 0.088, 0.016, (px, py + 0.01, table_h + 0.016), vertices=20, mat=ceramic_cream)
        add_torus(f"FeastTable_EmptyPlateRim_{p_idx}", 0.084, 0.008, (px, py + 0.01, table_h + 0.023), major_seg=20, minor_seg=8, mat=ceramic_coral)

        # Small ceramic chopstick rest + pair of bamboo chopsticks
        add_box(f"FeastTable_ChopRest_{p_idx}", (0.045, 0.018, 0.014), (px + 0.12, py - 0.04, table_h + 0.015), mat=ceramic_coral, bevel=0.003)
        add_cyl(f"FeastTable_ChopA_{p_idx}", 0.0045, 0.21, (px + 0.112, py + 0.01, table_h + 0.023), rot=(math.pi / 2, 0, 0.04), vertices=8, mat=chopstick_wood)
        add_cyl(f"FeastTable_ChopB_{p_idx}", 0.0045, 0.21, (px + 0.128, py + 0.01, table_h + 0.023), rot=(math.pi / 2, 0, -0.02), vertices=8, mat=chopstick_wood)

    export_glb(TABLE_OUT)


def build_mookata_feast():
    """
    Full 3D Thai Mookata Beach Feast placed on top of the dining table (local Z=0 sits on tabletop y=0.78):
    - Terracotta clay Thai charcoal brazier (tao) with glowing orange embers
    - Iconic domed brass/aluminum Mookata grill pan with radial ridges, pork lard cube,
      sizzling pork slices & pink-orange prawns, and simmering golden broth moat with veggies
    - Wooden boat platter of raw marinated pork belly, tiger prawns, and egg cup
    - Fresh greens & veggies platter (morning glory, Napa cabbage, sweet corn wheels, lime wedges)
    - Small ceramic Thai nam jim dipping sauce bowls (spicy red chili-garlic & green seafood)
    - Two steaming white ceramic broth/rice bowls
    """
    clear_scene()

    # Materials
    clay_tao = make_mat("ClayTao", (0.58, 0.29, 0.16), roughness=0.86)
    clay_dark = make_mat("ClayTaoDark", (0.34, 0.17, 0.10), roughness=0.90)
    ember_glow = make_mat("CharcoalEmber", (0.98, 0.30, 0.04), roughness=0.45, emission=(1.0, 0.34, 0.05), emission_strength=2.2)
    brass_pan = make_mat("MookataBrass", (0.85, 0.68, 0.30), roughness=0.26, metallic=0.84)
    pan_handle = make_mat("PanHandleDark", (0.14, 0.14, 0.16), roughness=0.45, metallic=0.3)
    broth_gold = make_mat("BrothGold", (0.88, 0.68, 0.24), roughness=0.14, metallic=0.05, emission=(0.55, 0.38, 0.08), emission_strength=0.18)
    lard_white = make_mat("PorkLard", (0.97, 0.94, 0.88), roughness=0.25)
    pork_grilled = make_mat("PorkGrilled", (0.64, 0.26, 0.14), roughness=0.32)
    pork_raw = make_mat("PorkMarinated", (0.88, 0.46, 0.42), roughness=0.35)
    prawn_orange = make_mat("PrawnGrilled", (0.96, 0.42, 0.16), roughness=0.28)
    prawn_raw = make_mat("PrawnRaw", (0.76, 0.72, 0.64), roughness=0.32)
    leaf_green = make_mat("ThaiGreens", (0.20, 0.62, 0.18), roughness=0.55)
    cabbage_pale = make_mat("NapaCabbage", (0.74, 0.88, 0.42), roughness=0.52)
    corn_yellow = make_mat("SweetCorn", (0.96, 0.80, 0.16), roughness=0.38)
    lime_green = make_mat("LimeGreen", (0.36, 0.76, 0.18), roughness=0.42)
    egg_shell = make_mat("EggShell", (0.90, 0.66, 0.44), roughness=0.35)
    sauce_red = make_mat("NamJimRed", (0.86, 0.14, 0.08), roughness=0.18, emission=(0.45, 0.04, 0.02), emission_strength=0.15)
    sauce_green = make_mat("NamJimGreen", (0.24, 0.72, 0.16), roughness=0.18)
    ceramic_white = make_mat("CeramicWhite", (0.96, 0.95, 0.92), roughness=0.22)
    boat_wood = make_mat("PlatterWood", (0.74, 0.56, 0.34), roughness=0.55)
    fishball_cream = make_mat("FishballCream", (0.95, 0.88, 0.72), roughness=0.32)

    # ── 1. CENTERPIECE MOOKATA CHARCOAL BRAZIER (TAO) + DOMED GRILL PAN ──
    gx, gy = 0.0, 0.02
    # Clay charcoal stove base (tao)
    add_cone("Mookata_TaoBase", 0.135, 0.175, 0.17, (gx, gy, 0.085), vertices=24, mat=clay_tao)
    add_torus("Mookata_TaoRim", 0.176, 0.016, (gx, gy, 0.168), major_seg=24, minor_seg=8, mat=clay_dark)
    # Air vent notch & glowing embers inside brazier
    add_box("Mookata_TaoVent", (0.075, 0.04, 0.055), (gx, gy - 0.145, 0.055), mat=clay_dark)
    add_cyl("Mookata_EmberBed", 0.132, 0.032, (gx, gy, 0.158), vertices=18, mat=ember_glow)
    for e_i in range(6):
        ea = e_i * (math.pi / 3.0)
        add_sphere(f"Mookata_Ember_{e_i}", 0.024, (gx + math.cos(ea) * 0.075, gy + math.sin(ea) * 0.075, 0.172), scale=(1.2, 0.9, 0.6), mat=ember_glow)

    # Mookata pan outer rim & broth moat (sits at z = 0.18..0.24)
    pan_z = 0.195
    add_cone("Mookata_PanOuter", 0.178, 0.215, 0.058, (gx, gy, pan_z + 0.022), vertices=28, mat=brass_pan)
    # Two dark heat-resistant side handles
    for side in [-1, 1]:
        add_torus(f"Mookata_Handle_{side}", 0.038, 0.009, (gx + side * 0.218, gy, pan_z + 0.046), rot=(math.pi / 2, 0, math.pi / 2), major_seg=14, minor_seg=6, mat=pan_handle)

    # Golden simmering broth ring in the moat
    add_cyl("Mookata_BrothMoat", 0.196, 0.018, (gx, gy, pan_z + 0.038), vertices=28, mat=broth_gold)

    # Domed center grill with radial sear ridges
    add_sphere("Mookata_Dome", 0.125, (gx, gy, pan_z + 0.032), scale=(1.0, 1.0, 0.72), segments=24, rings=14, mat=brass_pan)
    for r_i in range(10):
        ra = r_i * (math.pi * 2.0 / 10.0)
        rx = gx + math.cos(ra) * 0.072
        ry = gy + math.sin(ra) * 0.072
        add_box(f"Mookata_Ridge_{r_i}", (0.082, 0.007, 0.008), (rx, ry, pan_z + 0.088), rot=(0.0, 0.52, ra), mat=brass_pan)

    # White pork lard cube melting on the top of the dome (classic Thai Mookata signature!)
    add_box("Mookata_LardCube", (0.032, 0.032, 0.024), (gx, gy, pan_z + 0.128), rot=(0.1, 0.2, 0.35), mat=lard_white, bevel=0.005)

    # Sizzling marinated pork slices & grilled prawns arranged around the dome
    for p_i in range(5):
        pa = p_i * (math.pi * 2.0 / 5.0) + 0.2
        px = gx + math.cos(pa) * 0.082
        py = gy + math.sin(pa) * 0.082
        add_box(
            f"Mookata_SizzlePork_{p_i}",
            (0.052, 0.034, 0.010),
            (px, py, pan_z + 0.095),
            rot=(0.0, 0.56, pa),
            mat=pork_grilled if p_i % 2 == 0 else pork_raw,
            bevel=0.003,
        )
    for s_i in range(3):
        sa = s_i * (math.pi * 2.0 / 3.0) + 0.7
        sx = gx + math.cos(sa) * 0.092
        sy = gy + math.sin(sa) * 0.092
        add_torus(
            f"Mookata_GrillPrawn_{s_i}",
            0.022,
            0.009,
            (sx, sy, pan_z + 0.084),
            rot=(0.45, 0.35, sa),
            major_seg=12,
            minor_seg=6,
            mat=prawn_orange,
        )

    # Floating cabbage leaves, morning glory greens & fishballs inside the broth moat
    for v_i in range(8):
        va = v_i * (math.pi * 2.0 / 8.0) + 0.15
        vx = gx + math.cos(va) * 0.158
        vy = gy + math.sin(va) * 0.158
        if v_i % 3 == 0:
            add_sphere(f"Mookata_Fishball_{v_i}", 0.017, (vx, vy, pan_z + 0.049), mat=fishball_cream)
        else:
            add_box(
                f"Mookata_BrothLeaf_{v_i}",
                (0.044, 0.032, 0.008),
                (vx, vy, pan_z + 0.048),
                rot=(0.12, -0.08, va),
                mat=leaf_green if v_i % 2 == 0 else cabbage_pale,
                bevel=0.002,
            )

    # ── 2. WOODEN BOAT PLATTER OF MEATS, PRAWNS & EGG (Back-Right / +Y side, inspired by reference photo) ──
    bx, by = 0.34, 0.24
    add_box("Mookata_BoatBase", (0.42, 0.18, 0.045), (bx, by, 0.024), rot=(0, 0, -0.18), mat=boat_wood, bevel=0.008)
    add_cone("Mookata_BoatBow", 0.092, 0.015, 0.12, (bx - 0.24, by + 0.045, 0.032), rot=(0, -math.pi / 2, -0.18), vertices=4, mat=boat_wood)
    # Sliced pork belly rows
    for m_i in range(6):
        mx = bx - 0.10 + m_i * 0.038
        my = by - 0.015 - m_i * 0.006
        add_box(f"Mookata_RawPork_{m_i}", (0.034, 0.095, 0.016), (mx, my, 0.056), rot=(0.18, 0.12, -0.18), mat=pork_raw, bevel=0.004)
    # Plump tiger prawns on the platter
    for pr_i in range(3):
        add_torus(
            f"Mookata_RawPrawn_{pr_i}",
            0.026,
            0.010,
            (bx + 0.13, by - 0.045 + pr_i * 0.038, 0.058),
            rot=(0.15, 0.0, 0.4 + pr_i * 0.25),
            major_seg=12,
            minor_seg=6,
            mat=prawn_orange if pr_i == 1 else prawn_raw,
        )
    # Fresh egg in ceramic cup
    add_cyl("Mookata_EggCup", 0.032, 0.024, (bx - 0.16, by + 0.02, 0.054), vertices=14, mat=ceramic_white)
    add_sphere("Mookata_Egg", 0.023, (bx - 0.16, by + 0.02, 0.074), scale=(1.0, 1.0, 1.25), mat=egg_shell)

    # ── 3. FRESH GREENS & VEGGIES PLATTER (Back-Left / -X,+Y side) ──
    vx0, vy0 = -0.44, 0.20
    add_cyl("Mookata_VeggiePlate", 0.145, 0.020, (vx0, vy0, 0.012), vertices=22, mat=ceramic_white)
    # Morning glory & Napa cabbage leaves piled fresh
    for l_i in range(7):
        la = l_i * (math.pi * 2.0 / 7.0)
        lx = vx0 + math.cos(la) * 0.055
        ly = vy0 + math.sin(la) * 0.055
        add_box(
            f"Mookata_VegLeaf_{l_i}",
            (0.095, 0.046, 0.012),
            (lx, ly, 0.036 + (l_i % 3) * 0.010),
            rot=(0.24, -0.18, la + 0.4),
            mat=leaf_green if l_i % 2 == 0 else cabbage_pale,
            bevel=0.003,
        )
    # Sweet corn wheels & lime wedges
    add_cyl("Mookata_Corn1", 0.028, 0.028, (vx0 + 0.045, vy0 - 0.04, 0.036), rot=(0.2, 0.1, 0), vertices=14, mat=corn_yellow)
    add_cyl("Mookata_Corn2", 0.028, 0.026, (vx0 - 0.025, vy0 - 0.06, 0.035), rot=(-0.15, 0.25, 0), vertices=14, mat=corn_yellow)
    add_sphere("Mookata_Lime1", 0.022, (vx0 + 0.072, vy0 + 0.03, 0.034), scale=(1.0, 0.7, 0.6), mat=lime_green)

    # ── 4. THAI NAM JIM DIPPING SAUCES (Front-Left & Front-Right) ──
    sauce_spots = [
        (-0.24, -0.25, sauce_red),
        (-0.14, -0.28, sauce_green),
        (0.24, -0.25, sauce_red),
        (0.14, -0.28, sauce_green),
    ]
    for s_idx, (sx, sy, smat) in enumerate(sauce_spots):
        add_cone(f"Mookata_SauceDish_{s_idx}", 0.028, 0.040, 0.024, (sx, sy, 0.012), vertices=16, mat=ceramic_white)
        add_cyl(f"Mookata_SauceFill_{s_idx}", 0.033, 0.008, (sx, sy, 0.021), vertices=16, mat=smat)

    # ── 5. TWO STEAMING PERSONAL BOWLS (Over the left & right placemats) ──
    for b_idx, bx_p in enumerate([-0.48, 0.48]):
        by_p = -0.13
        add_cone(f"Mookata_Bowl_{b_idx}", 0.042, 0.068, 0.056, (bx_p, by_p, 0.052), vertices=18, mat=ceramic_white)
        add_cyl(f"Mookata_BowlBroth_{b_idx}", 0.058, 0.008, (bx_p, by_p, 0.072), vertices=18, mat=broth_gold)
        add_box(f"Mookata_BowlLeaf_{b_idx}", (0.034, 0.024, 0.007), (bx_p + 0.01, by_p, 0.078), rot=(0.1, 0.1, 0.5), mat=leaf_green)

    export_glb(FEAST_OUT)


if __name__ == "__main__":
    build_empty_dining_table()
    build_mookata_feast()
