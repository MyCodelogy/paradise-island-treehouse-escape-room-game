import bpy
import bmesh
import math
import os
import random
from PIL import Image, ImageDraw, ImageFilter

OUT_GLB = os.path.abspath("assets/models/room1_beach_lounge.glb")
TEX_DIR = "/tmp/room1_lounge_tex"


def ensure_textures():
    """Generate crisp, warm coastal textures for rattan weave, striped rug, linen cushions, and accent pillows."""
    os.makedirs(TEX_DIR, exist_ok=True)
    paths = {}

    # 1. Warm Chestnut-Walnut Woven Rattan / Wicker texture (512x512 seamless)
    rattan_path = os.path.join(TEX_DIR, "rattan_weave.png")
    w, h = 512, 512
    img = Image.new("RGB", (w, h), (96, 64, 38))
    draw = ImageDraw.Draw(img)
    rng = random.Random(42)
    cell_x = 32
    cell_y = 16
    for row in range(h // cell_y):
        y0 = row * cell_y
        offset = (cell_x // 2) if (row % 2 == 1) else 0
        for col in range(-1, w // cell_x + 2):
            x0 = col * cell_x + offset
            # Horizontal woven rattan reed with rounded highlight gradient
            for dy in range(cell_y - 2):
                t = dy / max(1, cell_y - 3)
                shade = math.sin(t * math.pi)  # bright in center, dark at top/bottom edge
                jitter = rng.randint(-6, 6)
                r = int(108 + shade * 88 + jitter)
                g = int(72 + shade * 66 + jitter)
                b = int(42 + shade * 42 + jitter)
                draw.line([(x0 + 2, y0 + 1 + dy), (x0 + cell_x - 3, y0 + 1 + dy)], fill=(r, g, b))
            # Tuck shadows at ends where reed passes under cross-strand
            draw.rectangle([x0, y0, x0 + 3, y0 + cell_y - 1], fill=(52, 32, 18))
            draw.rectangle([x0 + cell_x - 3, y0, x0 + cell_x, y0 + cell_y - 1], fill=(54, 34, 20))
            # Vertical cross-binding reed with warm highlight
            vx = x0 + cell_x // 2 - 2
            draw.rectangle([vx, y0, vx + 3, y0 + cell_y - 1], fill=(142, 98, 62))
    img = img.filter(ImageFilter.GaussianBlur(radius=0.35))
    img.save(rattan_path)
    paths["rattan"] = rattan_path

    # 2. Coastal Striped Outdoor Rug texture (1024x512) inspired by reference photo
    # Stripes run along the length (slate navy, cream, sandy tan, steel blue, oatmeal)
    rug_path = os.path.join(TEX_DIR, "coastal_rug.png")
    rw, rh = 1024, 512
    rug = Image.new("RGB", (rw, rh), (232, 224, 208))
    rdraw = ImageDraw.Draw(rug)
    # Define symmetric coastal stripe band pattern across Y (depth)
    stripe_spec = [
        (0.00, 0.055, (52, 66, 86)),     # Outer coastal slate navy border
        (0.055, 0.075, (232, 224, 206)), # Cream pinstripe
        (0.075, 0.115, (194, 174, 142)), # Warm sand tan
        (0.115, 0.145, (238, 232, 218)), # Ivory stripe
        (0.145, 0.180, (74, 92, 114)),   # Dusty coastal blue
        (0.180, 0.215, (236, 229, 214)), # Cream
        (0.215, 0.235, (60, 74, 94)),    # Thin navy accent
        (0.235, 0.295, (206, 188, 158)), # Wide warm oatmeal/sand
        (0.295, 0.340, (240, 234, 222)), # Soft cream
        (0.340, 0.425, (64, 80, 102)),   # Wide slate-blue band
        (0.425, 0.455, (236, 230, 216)), # Cream
        (0.455, 0.545, (188, 168, 138)), # Center warm driftwood tan
        (0.545, 0.575, (236, 230, 216)), # Cream
        (0.575, 0.660, (64, 80, 102)),   # Wide slate-blue band
        (0.660, 0.705, (240, 234, 222)), # Soft cream
        (0.705, 0.765, (206, 188, 158)), # Wide warm oatmeal/sand
        (0.765, 0.785, (60, 74, 94)),    # Thin navy accent
        (0.785, 0.820, (236, 229, 214)), # Cream
        (0.820, 0.855, (74, 92, 114)),   # Dusty coastal blue
        (0.855, 0.885, (238, 232, 218)), # Ivory stripe
        (0.885, 0.925, (194, 174, 142)), # Warm sand tan
        (0.925, 0.945, (232, 224, 206)), # Cream pinstripe
        (0.945, 1.000, (52, 66, 86)),    # Outer coastal slate navy border
    ]
    for f0, f1, col in stripe_spec:
        y0 = int(f0 * rh)
        y1 = int(f1 * rh)
        rdraw.rectangle([0, y0, rw, y1], fill=col)

    # Add subtle woven flatweave textile texture across the rug
    px = rug.load()
    rng_r = random.Random(101)
    for y in range(rh):
        row_shift = (y % 4) * 2
        for x in range(rw):
            r, g, b = px[x, y]
            weave = 7 if ((x + row_shift) % 6 < 3) else -7
            if y % 3 == 0:
                weave -= 4
            n = rng_r.randint(-3, 3)
            px[x, y] = (
                max(0, min(255, r + weave + n)),
                max(0, min(255, g + weave + n)),
                max(0, min(255, b + weave + n)),
            )
    # Subtle stitched end-hem along left and right edges
    rdraw.rectangle([0, 0, 14, rh], fill=(58, 70, 88))
    rdraw.rectangle([rw - 14, 0, rw, rh], fill=(58, 70, 88))
    rug.save(rug_path)
    paths["rug"] = rug_path

    # 3. Plush Warm Cream Linen Cushion texture (512x512)
    linen_path = os.path.join(TEX_DIR, "cream_linen.png")
    lw, lh = 512, 512
    linen = Image.new("RGB", (lw, lh), (242, 231, 208))
    lpx = linen.load()
    rng_l = random.Random(7)
    for y in range(lh):
        for x in range(lw):
            w1 = 4 if (x % 4 == 0) else 0
            w2 = -4 if (y % 4 == 0) else 0
            n = rng_l.randint(-3, 3)
            lpx[x, y] = (
                max(0, min(255, 242 + w1 + w2 + n)),
                max(0, min(255, 230 + w1 + w2 + n)),
                max(0, min(255, 206 + w1 + w2 + n)),
            )
    linen.save(linen_path)
    paths["linen"] = linen_path

    # 4. Accent Pillow A: Coastal Slate-Blue & Cream Stripes (512x512)
    pil_blue_path = os.path.join(TEX_DIR, "pillow_blue_stripe.png")
    pb = Image.new("RGB", (512, 512), (238, 233, 222))
    pbdraw = ImageDraw.Draw(pb)
    stripes_b = [
        (0, 48, (76, 88, 108)),
        (48, 86, (238, 233, 222)),
        (86, 102, (120, 132, 148)),
        (102, 130, (238, 233, 222)),
        (130, 198, (64, 76, 98)),
        (198, 240, (240, 235, 224)),
        (240, 254, (132, 140, 152)),
        (254, 286, (240, 235, 224)),
        (286, 354, (64, 76, 98)),
        (354, 392, (238, 233, 222)),
        (392, 412, (112, 124, 140)),
        (412, 450, (238, 233, 222)),
        (450, 512, (76, 88, 108)),
    ]
    for y0, y1, col in stripes_b:
        pbdraw.rectangle([0, y0, 512, y1], fill=col)
    pbpx = pb.load()
    for y in range(512):
        for x in range(512):
            r, g, b = pbpx[x, y]
            wv = 5 if ((x + y) % 4 < 2) else -5
            pbpx[x, y] = (max(0, min(255, r + wv)), max(0, min(255, g + wv)), max(0, min(255, b + wv)))
    pb.save(pil_blue_path)
    paths["pillow_blue"] = pil_blue_path

    # 5. Accent Pillow B: Warm Sand, Taupe & Ivory Stripes (512x512)
    pil_sand_path = os.path.join(TEX_DIR, "pillow_sand_stripe.png")
    ps = Image.new("RGB", (512, 512), (242, 236, 222))
    psdraw = ImageDraw.Draw(ps)
    stripes_s = [
        (0, 52, (186, 168, 144)),
        (52, 92, (242, 236, 224)),
        (92, 118, (132, 122, 112)),
        (118, 168, (238, 230, 214)),
        (168, 230, (198, 180, 154)),
        (230, 276, (244, 238, 226)),
        (276, 304, (124, 116, 108)),
        (304, 360, (240, 232, 218)),
        (360, 424, (188, 170, 146)),
        (424, 466, (242, 236, 224)),
        (466, 512, (152, 140, 126)),
    ]
    for y0, y1, col in stripes_s:
        psdraw.rectangle([0, y0, 512, y1], fill=col)
    pspx = ps.load()
    for y in range(512):
        for x in range(512):
            r, g, b = pspx[x, y]
            wv = 4 if ((x + y * 2) % 5 < 2) else -4
            pspx[x, y] = (max(0, min(255, r + wv)), max(0, min(255, g + wv)), max(0, min(255, b + wv)))
    ps.save(pil_sand_path)
    paths["pillow_sand"] = pil_sand_path

    # 6. Accent Pillow C: Coastal Geometric Fine-Stripe / Herringbone (512x512)
    pil_geo_path = os.path.join(TEX_DIR, "pillow_geo_weave.png")
    pg = Image.new("RGB", (512, 512), (240, 236, 228))
    pgdraw = ImageDraw.Draw(pg)
    for x in range(0, 512, 16):
        pgdraw.line([(x, 0), (x, 512)], fill=(78, 86, 98), width=4)
    # Diagonal chevron bands like the left-foreground pillow in the reference photo
    for band_y in [120, 340]:
        for i in range(-512, 1024, 14):
            pgdraw.line([(i, band_y), (i + 90, band_y + 90)], fill=(64, 72, 84), width=5)
            pgdraw.line([(i + 4, band_y), (i + 94, band_y + 90)], fill=(238, 233, 224), width=3)
    pg.save(pil_geo_path)
    paths["pillow_geo"] = pil_geo_path

    return paths


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_tex_mat(name, img_path, roughness=0.75, metallic=0.0, uv_scale=(1.0, 1.0)):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic

    tex_node = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(img_path)
    img.pack()
    tex_node.image = img

    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (uv_scale[0], uv_scale[1], 1.0)

    nt.links.new(coord.outputs["UV"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex_node.inputs["Vector"])
    nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def make_solid_mat(name, color, roughness=0.5, metallic=0.0, alpha=1.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    if alpha < 0.999:
        bsdf.inputs["Alpha"].default_value = alpha
        mat.blend_method = "BLEND"
    return mat


def cube_uv_and_mat(obj, mat, cube_size=1.0):
    if mat is not None:
        obj.data.materials.append(mat)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.cube_project(cube_size=cube_size)
    bpy.ops.object.mode_set(mode="OBJECT")
    return obj


def set_smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def add_box(name, size, loc, rot=(0, 0, 0), mat=None, bevel=0.0, bevel_segs=2, cube_uv=1.0, smooth=False):
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = size
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if bevel > 0.0:
        mod = obj.modifiers.new(name="Bevel", type="BEVEL")
        mod.width = bevel
        mod.segments = bevel_segs
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if smooth:
        set_smooth(obj)
    return cube_uv_and_mat(obj, mat, cube_size=cube_uv)


def add_pillow(name, size, loc, rot=(0, 0, 0), mat=None):
    """Create a plump, softly pinched throw pillow with planar/box UVs so stripes wrap cleanly."""
    sx, sy, sz = size
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=4, use_grid_fill=True)

    # Bulge center and gently pinch edges/corners like a real stuffed throw pillow
    for v in bm.verts:
        nx = v.co.x * 2.0  # -1..1
        ny = v.co.y * 2.0  # -1..1
        nz = v.co.z * 2.0  # -1..1
        # Pillow thickness profile (thick in middle, tapered toward seams)
        edge_x = max(0.0, 1.0 - nx * nx)
        edge_z = max(0.0, 1.0 - nz * nz)
        puff = 0.25 + 0.85 * math.sqrt(edge_x * edge_z)
        # Subtle corner ear pull
        corner = (abs(nx) * abs(nz)) * 0.06
        v.co.x = v.co.x * sx * (1.0 + corner)
        v.co.z = v.co.z * sz * (1.0 + corner)
        v.co.y = v.co.y * sy * puff

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    obj.location = loc
    obj.rotation_euler = rot
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    set_smooth(obj)

    # Clean planar UV projection along local pillow face so stripes run cleanly across the pillow
    if mat is not None:
        obj.data.materials.append(mat)
    uv_layer = obj.data.uv_layers.new(name="UVMap")
    # Compute local bounds for UV normalization
    xs = [v.co.x for v in obj.data.vertices]
    zs = [v.co.z for v in obj.data.vertices]
    min_x, max_x = min(xs), max(xs)
    min_z, max_z = min(zs), max(zs)
    span_x = max(1e-4, max_x - min_x)
    span_z = max(1e-4, max_z - min_z)
    for poly in obj.data.polygons:
        for li in poly.loop_indices:
            v = obj.data.vertices[obj.data.loops[li].vertex_index]
            u = (v.co.x - min_x) / span_x
            vv = (v.co.z - min_z) / span_z
            uv_layer.data[li].uv = (u, vv)

    obj.select_set(False)
    return obj


def add_rug(name, width, depth, thickness, loc, mat):
    """Low-profile coastal striped rug with exact 0..1 top planar UV mapping."""
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=loc)
    obj = bpy.context.active_object
    obj.name = name
    obj.scale = (width, depth, thickness)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)

    mod = obj.modifiers.new(name="Bevel", type="BEVEL")
    mod.width = 0.004
    mod.segments = 2
    bpy.ops.object.modifier_apply(modifier=mod.name)

    obj.data.materials.append(mat)
    uv_layer = obj.data.uv_layers.new(name="UVMap")
    for poly in obj.data.polygons:
        for li in poly.loop_indices:
            v = obj.data.vertices[obj.data.loops[li].vertex_index]
            u = (v.co.x / width) + 0.5
            vv = (v.co.y / depth) + 0.5
            uv_layer.data[li].uv = (u, vv)
    return obj


def add_cyl(name, radius, depth, loc, rot=(0, 0, 0), vertices=20, mat=None, smooth=True):
    bpy.ops.mesh.primitive_cylinder_add(vertices=vertices, radius=radius, depth=depth, location=loc, rotation=rot)
    obj = bpy.context.active_object
    obj.name = name
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    if smooth:
        set_smooth(obj)
    return cube_uv_and_mat(obj, mat, cube_size=0.5)


def add_sculptural_bowl(name, loc, outer_mat, inner_mat, pedestal_mat, pebble_mat, scale=1.18):
    """Sculptural flared coastal stoneware bowl on a clear/frosted glass pedestal ring."""
    bx, by, bz = loc
    s = scale
    # Short pedestal ring
    add_cyl(f"{name}_Pedestal", 0.055 * s, 0.036 * s, (bx, by, bz + 0.018 * s), vertices=24, mat=pedestal_mat)

    # Flared bowl via Lathe (spin / bmesh rings)
    bm = bmesh.new()
    segs = 28
    # Outer + inner profile (radius, z_offset)
    profile = [
        (0.035 * s, 0.030 * s),
        (0.085 * s, 0.048 * s),
        (0.145 * s, 0.090 * s),
        (0.185 * s, 0.138 * s),
        (0.192 * s, 0.156 * s),  # lip outer
        (0.180 * s, 0.158 * s),  # lip top
        (0.172 * s, 0.146 * s),  # lip inner
        (0.132 * s, 0.098 * s),
        (0.075 * s, 0.058 * s),
        (0.020 * s, 0.046 * s),
    ]
    rings = []
    for rad, zoff in profile:
        ring = []
        for seg in range(segs):
            ang = (seg / segs) * math.pi * 2.0
            v = bm.verts.new((math.cos(ang) * rad, math.sin(ang) * rad, zoff))
            ring.append(v)
        rings.append(ring)

    for r_i in range(len(rings) - 1):
        r0 = rings[r_i]
        r1 = rings[r_i + 1]
        for seg in range(segs):
            s_next = (seg + 1) % segs
            bm.faces.new((r0[seg], r0[s_next], r1[s_next], r1[seg]))

    # Cap bottom center & inner bottom center
    bot_c = bm.verts.new((0.0, 0.0, 0.030 * s))
    in_c = bm.verts.new((0.0, 0.0, 0.044 * s))
    for seg in range(segs):
        s_next = (seg + 1) % segs
        bm.faces.new((rings[0][s_next], rings[0][seg], bot_c))
        bm.faces.new((rings[-1][seg], rings[-1][s_next], in_c))

    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    obj.location = (bx, by, bz)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    set_smooth(obj)
    cube_uv_and_mat(obj, outer_mat, cube_size=0.4)
    obj.select_set(False)

    # Smooth pale coastal river pebbles / decorative spheres nestled inside the bowl
    pebbles = [
        (bx - 0.036 * s, by + 0.018 * s, bz + 0.068 * s, (0.036 * s, 0.028 * s, 0.020 * s)),
        (bx + 0.032 * s, by - 0.022 * s, bz + 0.066 * s, (0.032 * s, 0.026 * s, 0.018 * s)),
        (bx + 0.004 * s, by + 0.030 * s, bz + 0.072 * s, (0.026 * s, 0.022 * s, 0.018 * s)),
    ]
    for idx, (px, py, pz, sc) in enumerate(pebbles):
        bpy.ops.mesh.primitive_uv_sphere_add(segments=14, ring_count=10, radius=1.0, location=(px, py, pz))
        p_obj = bpy.context.active_object
        p_obj.name = f"{name}_Pebble_{idx}"
        p_obj.scale = sc
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        set_smooth(p_obj)
        cube_uv_and_mat(p_obj, pebble_mat if idx != 1 else inner_mat, cube_size=0.2)


def build_beach_lounge():
    """
    Generous, Plush Beach-Escape Lounge Set for Room 1 open wooden deck:
    - Oriented in Blender so front faces -Y (which exports to +Z in Three.js, facing into Room 1 & toward the sea!)
    - Large coastal striped flatweave rug (4.30m W x 2.64m D)
    - Wide, deep warm dark-brown woven rattan L-shaped sectional sofa (4 back seats + deep chaise return, 3.66m W x 2.08m D)
      with thick plush cream linen cushions & piped edges
    - 6 patterned & striped coastal throw pillows (slate-blue stripe, warm sand stripe, geometric weave, oatmeal plush)
    - Generous low woven rattan coffee table (1.32m W x 0.88m D) with glossy tinted glass top & sculptural coastal bowl centerpiece
    - Grounded cleanly at min_z = 0.0 (exports to minY = 0.0)
    """
    clear_scene()
    tex = ensure_textures()

    # Materials
    rattan_mat = make_tex_mat("RattanWicker", tex["rattan"], roughness=0.76, metallic=0.02, uv_scale=(2.6, 2.6))
    rattan_dark = make_solid_mat("RattanTrimDark", (0.14, 0.09, 0.06), roughness=0.80, metallic=0.04)
    rug_mat = make_tex_mat("CoastalStripedRug", tex["rug"], roughness=0.92, metallic=0.0, uv_scale=(1.0, 1.0))
    cushion_mat = make_tex_mat("CreamLinenCushion", tex["linen"], roughness=0.88, metallic=0.0, uv_scale=(2.0, 2.0))
    piping_mat = make_solid_mat("CushionPiping", (0.86, 0.80, 0.69), roughness=0.84)
    pil_blue_mat = make_tex_mat("PillowBlueStripe", tex["pillow_blue"], roughness=0.86, uv_scale=(1.0, 1.0))
    pil_sand_mat = make_tex_mat("PillowSandStripe", tex["pillow_sand"], roughness=0.86, uv_scale=(1.0, 1.0))
    pil_geo_mat = make_tex_mat("PillowGeoWeave", tex["pillow_geo"], roughness=0.86, uv_scale=(1.0, 1.0))
    pil_oat_mat = make_solid_mat("PillowOatmeal", (0.76, 0.69, 0.58), roughness=0.92)
    foot_mat = make_solid_mat("SofaFootMetal", (0.62, 0.62, 0.64), roughness=0.35, metallic=0.72)
    glass_mat = make_solid_mat("TemperedGlassTop", (0.80, 0.92, 0.98), roughness=0.06, metallic=0.12, alpha=0.22)
    bowl_outer = make_solid_mat("CoastalBowlOuter", (0.36, 0.37, 0.40), roughness=0.38, metallic=0.08)
    bowl_inner = make_solid_mat("CoastalBowlInner", (0.88, 0.85, 0.79), roughness=0.32, metallic=0.02)
    bowl_pedestal = make_solid_mat("CoastalBowlPedestal", (0.82, 0.86, 0.90), roughness=0.18, metallic=0.12, alpha=0.72)
    pebble_mat = make_solid_mat("CoastalPebble", (0.78, 0.74, 0.66), roughness=0.52)

    # ── 1. COASTAL STRIPED RUG (centered at X=0, Y=0, Z=0..0.015) ──
    rug_h = 0.015
    add_rug("Lounge_CoastalRug", 4.30, 2.64, rug_h, (0.0, 0.0, rug_h * 0.5), rug_mat)

    # ── 2. WOVEN RATTAN L-SHAPED SECTIONAL SOFA ──
    # Coordinate convention (Blender -> Three.js glTF):
    # Blender +X -> Three.js +X (East)
    # Blender +Y -> Three.js -Z (North / Back railing)
    # Blender -Y -> Three.js +Z (South / Open room front)
    # Main sofa back runs along +Y (Y: [+0.18, +1.12]), facing -Y (front),
    # and the L-return chaise extends forward toward -Y (Y: [-0.96, +0.16]) on the -X (Left) side!

    base_z0 = rug_h + 0.030  # short feet raise rattan base cleanly above rug
    base_h = 0.29
    base_mid_z = base_z0 + base_h * 0.5
    seat_top_z = base_z0 + base_h  # ~0.335m
    cush_h = 0.165
    cush_mid_z = seat_top_z + cush_h * 0.5  # plush seat height ~0.50m
    back_frame_h = 0.76
    back_frame_mid_z = base_z0 + back_frame_h * 0.5

    # Back 4 generous modular units along X, shifted -0.07 so total span with right arm is symmetric [-1.83, +1.83]
    mod_w = 0.88
    mod_d = 0.94
    back_y = 0.65  # back edge of sofa at Y = +0.65 + 0.47 = +1.12 (framed cleanly inside rug Y = +1.32)
    back_xs = [-1.39, -0.51, 0.37, 1.25]

    for idx, mx in enumerate(back_xs):
        # Rattan seat base box
        add_box(f"Sofa_BaseBack_{idx}", (mod_w, mod_d, base_h), (mx, back_y, base_mid_z), mat=rattan_mat, bevel=0.014, cube_uv=0.9)
        # Corner feet
        for fx in (-mod_w * 0.42, mod_w * 0.42):
            for fy in (-mod_d * 0.40, mod_d * 0.40):
                add_box(f"Sofa_FootBack_{idx}_{fx:.2f}_{fy:.2f}", (0.060, 0.060, 0.032), (mx + fx, back_y + fy, rug_h + 0.016), mat=foot_mat)

        # Thick plush cream seat cushion
        cush_w = mod_w - 0.024
        cush_d = mod_d - 0.14
        cush_y = back_y - 0.065
        add_box(f"Sofa_SeatCushBack_{idx}", (cush_w, cush_d, cush_h), (mx, cush_y, cush_mid_z), mat=cushion_mat, bevel=0.038, bevel_segs=3, cube_uv=0.9, smooth=True)
        # Subtle cushion piping trim
        add_box(f"Sofa_SeatPipeBack_{idx}", (cush_w + 0.008, cush_d + 0.008, 0.013), (mx, cush_y, seat_top_z + cush_h - 0.020), mat=piping_mat, bevel=0.004)

        # Plush backrest cushion (angled gently back for cozy lounging)
        bc_w = mod_w - 0.04
        bc_d = 0.19
        bc_h = 0.44
        bc_y = back_y + mod_d * 0.5 - 0.24
        bc_z = seat_top_z + cush_h + bc_h * 0.44
        add_box(
            f"Sofa_BackCush_{idx}",
            (bc_w, bc_d, bc_h),
            (mx, bc_y, bc_z),
            rot=(-0.16, 0.0, 0.0),
            mat=cushion_mat,
            bevel=0.048,
            bevel_segs=3,
            cube_uv=0.9,
            smooth=True,
        )

    # Continuous rear woven rattan backrest wall behind all 4 back modules + right arm
    add_box("Sofa_BackFrame", (3.66, 0.14, back_frame_h), (0.0, back_y + mod_d * 0.5 - 0.07, back_frame_mid_z), mat=rattan_mat, bevel=0.016, cube_uv=0.9)
    # Right-end woven rattan armrest (at X = +1.76, outer edge +1.83)
    add_box("Sofa_RightArm", (0.14, mod_d, back_frame_h - 0.08), (1.76, back_y, base_z0 + (back_frame_h - 0.08) * 0.5), mat=rattan_mat, bevel=0.016, cube_uv=0.9)

    # Left L-Return Deep Chaise Module (extends forward along -Y on the -X side, at X = -1.39)
    ret_x = -1.39
    ret_d = 1.12
    ret_y = back_y - (mod_d + ret_d) * 0.5 - 0.02  # Y = -0.40 -> front edge at Y = -0.96 (inside rug Y = -1.32)
    add_box("Sofa_BaseReturn", (mod_w, ret_d, base_h), (ret_x, ret_y, base_mid_z), mat=rattan_mat, bevel=0.014, cube_uv=0.9)
    for fx in (-mod_w * 0.42, mod_w * 0.42):
        for fy in (-ret_d * 0.40, ret_d * 0.40):
            add_box(f"Sofa_FootRet_{fx:.2f}_{fy:.2f}", (0.060, 0.060, 0.032), (ret_x + fx, ret_y + fy, rug_h + 0.016), mat=foot_mat)

    # Plush seat cushion on the L-return chaise
    add_box(
        "Sofa_SeatCushReturn",
        (mod_w - 0.14, ret_d - 0.025, cush_h),
        (ret_x + 0.065, ret_y, cush_mid_z),
        mat=cushion_mat,
        bevel=0.038,
        bevel_segs=3,
        cube_uv=0.9,
        smooth=True,
    )
    add_box(
        "Sofa_SeatPipeReturn",
        (mod_w - 0.132, ret_d - 0.017, 0.013),
        (ret_x + 0.065, ret_y, seat_top_z + cush_h - 0.020),
        mat=piping_mat,
        bevel=0.004,
    )

    # Continuous left outer woven rattan backrest/arm wall spanning corner + deep chaise return
    left_wall_d = mod_d + ret_d + 0.02
    left_wall_y = (back_y + mod_d * 0.5 + ret_y - ret_d * 0.5) * 0.5
    add_box("Sofa_LeftBackFrame", (0.14, left_wall_d, back_frame_h), (ret_x - mod_w * 0.5 + 0.05, left_wall_y, back_frame_mid_z), mat=rattan_mat, bevel=0.016, cube_uv=0.9)

    # Plush side backrest cushion on the L-return (facing +X into the coffee table)
    add_box(
        "Sofa_SideCushReturn",
        (0.19, ret_d - 0.06, 0.44),
        (ret_x - mod_w * 0.5 + 0.22, ret_y, seat_top_z + cush_h + 0.44 * 0.44),
        rot=(0.0, 0.16, 0.0),
        mat=cushion_mat,
        bevel=0.048,
        bevel_segs=3,
        cube_uv=0.9,
        smooth=True,
    )
    # Corner backrest side cushion filling the inside left corner seamlessly
    add_box(
        "Sofa_SideCushCorner",
        (0.19, mod_d - 0.26, 0.44),
        (ret_x - mod_w * 0.5 + 0.22, back_y - 0.05, seat_top_z + cush_h + 0.44 * 0.44),
        rot=(0.0, 0.16, 0.0),
        mat=cushion_mat,
        bevel=0.048,
        bevel_segs=3,
        cube_uv=0.9,
        smooth=True,
    )

    # ── 3. PATTERNED & STRIPED COASTAL ACCENT PILLOWS (6 plush pillows across the wider sectional) ──
    pil_z = seat_top_z + cush_h + 0.18
    # 1) Geometric herringbone pillow on the left chaise return
    add_pillow("Pillow_GeoLeft", (0.42, 0.15, 0.39), (-1.40, -0.34, pil_z), rot=(-0.18, 0.06, -1.26), mat=pil_geo_mat)
    # 2) Plush oatmeal textured pillow tucked cleanly into the left corner
    add_pillow("Pillow_OatCorner", (0.44, 0.16, 0.40), (-1.34, 0.52, pil_z + 0.02), rot=(-0.22, 0.08, -0.74), mat=pil_oat_mat)
    # 3) Coastal slate-blue & cream striped pillow beside the left corner
    add_pillow("Pillow_BlueMidLeft", (0.42, 0.15, 0.39), (-0.72, 0.66, pil_z), rot=(-0.20, -0.04, -0.18), mat=pil_blue_mat)
    # 4) Warm sand & taupe striped pillow near center
    add_pillow("Pillow_SandCenter", (0.41, 0.15, 0.39), (0.04, 0.67, pil_z), rot=(-0.18, 0.05, 0.08), mat=pil_sand_mat)
    # 5) Geometric coastal weave pillow on the right-center seat
    add_pillow("Pillow_GeoMidRight", (0.40, 0.15, 0.38), (0.82, 0.66, pil_z), rot=(-0.19, -0.03, 0.20), mat=pil_geo_mat)
    # 6) Coastal slate-blue striped pillow in the right corner against the armrest
    add_pillow("Pillow_BlueRight", (0.43, 0.16, 0.40), (1.42, 0.62, pil_z + 0.01), rot=(-0.18, -0.06, 0.46), mat=pil_blue_mat)

    # ── 4. GENEROUS LOW WOVEN RATTAN & TEMPERED GLASS COFFEE TABLE ──
    # Positioned neatly in the L-nook (X = +0.42, Y = -0.58) with comfortable legroom from both back sofa & chaise
    ct_x = 0.42
    ct_y = -0.58
    ct_w = 1.32
    ct_d = 0.88
    ct_h = 0.39
    ct_z0 = rug_h + 0.026

    # Table corner metallic feet
    for fx in (-ct_w * 0.44, ct_w * 0.44):
        for fy in (-ct_d * 0.42, ct_d * 0.42):
            add_box(f"CoffeeTable_Foot_{fx:.2f}_{fy:.2f}", (0.052, 0.052, 0.028), (ct_x + fx, ct_y + fy, rug_h + 0.014), mat=foot_mat)

    # Woven rattan body (its woven top surface shines right through the tempered glass!)
    add_box("CoffeeTable_Base", (ct_w, ct_d, ct_h - 0.015), (ct_x, ct_y, ct_z0 + (ct_h - 0.015) * 0.5), mat=rattan_mat, bevel=0.014, cube_uv=0.75)
    # Glossy tempered glass top resting cleanly on top of the woven rattan base
    glass_z = ct_z0 + ct_h - 0.002
    add_box("CoffeeTable_GlassTop", (ct_w + 0.016, ct_d + 0.016, 0.015), (ct_x, ct_y, glass_z), mat=glass_mat, bevel=0.004, bevel_segs=2)

    # ── 5. SCULPTURAL COASTAL BOWL CENTERPIECE ON COFFEE TABLE ──
    add_sculptural_bowl("CoffeeTable_CoastalBowl", (ct_x - 0.03, ct_y + 0.03, glass_z + 0.008), bowl_outer, bowl_inner, bowl_pedestal, pebble_mat, scale=1.18)

    # Export compact GLB with WebP textures and no Blender lights
    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_lights=False,
        export_apply=True,
        export_texcoords=True,
        export_normals=True,
        export_materials="EXPORT",
        export_image_format="WEBP",
        export_image_quality=85,
    )
    print(f"Exported Room 1 Beach Escape Lounge: {OUT_GLB}")


if __name__ == "__main__":
    build_beach_lounge()
