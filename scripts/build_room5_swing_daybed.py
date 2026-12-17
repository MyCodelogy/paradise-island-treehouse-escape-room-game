"""
Generates the purely decorative coastal hanging porch-swing daybed
for Room 5: Canopy Lookout (assets/models/room5_swing_daybed.glb).

Styled after the coastal porch-swing daybed reference photo:
- Crisp coastal white painted wood-slat frame, slatted armrests & backrest
- Three plush blue-and-white vertical-striped seat cushions with crisp piping
- Three matching plush blue-and-white striped back cushions
- Two navy-blue windowpane-plaid accent throw pillows tucked into the corners
- Draped dark navy knitted throw blanket cascading over the center-left cushion
- Four bronze armrest rope eyelets & coiled manila rope hitch knots at
  local (X = +-0.355, Z = +-0.745, Y = 0.585) in glTF space so the 4 ceiling
  suspension ropes connect cleanly in Three.js.

Blender axes: X = Front(+X into Room 5), Y = North(+Y), Z = Up(+Z).
Exported to glTF: (X, Z, -Y), minY = 0.
Dimensions: length 1.56m (along Z in glTF), depth 0.80m (along X), height ~0.78m.
"""
import math
import os
import random
import bpy
import bmesh
from PIL import Image, ImageDraw, ImageFilter

OUT_GLB = os.path.abspath("assets/models/room5_swing_daybed.glb")
TEX_DIR = "/tmp/room5_swing_tex"


def ensure_textures():
    os.makedirs(TEX_DIR, exist_ok=True)
    paths = {}

    # 1. Coastal White Painted Wood Grain (512x512)
    wood_path = os.path.join(TEX_DIR, "white_wood.png")
    w, h = 512, 512
    img = Image.new("RGB", (w, h), (244, 245, 242))
    draw = ImageDraw.Draw(img)
    rng = random.Random(511)
    for x in range(0, w, 3):
        delta = rng.randint(-6, 4)
        col = (242 + delta, 244 + delta, 241 + delta)
        draw.line([(x, 0), (x, h)], fill=col, width=2)
    for _ in range(42):
        x0 = rng.randint(0, w - 1)
        y0 = rng.randint(0, h - 1)
        length = rng.randint(40, 180)
        draw.line([(x0, y0), (x0 + rng.randint(-2, 2), min(h - 1, y0 + length))], fill=(228, 231, 226), width=1)
    img = img.filter(ImageFilter.GaussianBlur(radius=0.45))
    img.save(wood_path)
    paths["white_wood"] = wood_path

    # 2. Coastal Blue & White Striped Upholstery Fabric (512x512 seamless)
    stripe_path = os.path.join(TEX_DIR, "blue_white_stripe.png")
    sw, sh = 512, 512
    simg = Image.new("RGB", (sw, sh), (246, 248, 246))
    sdraw = ImageDraw.Draw(simg)
    # 4 bold coastal slate-blue stripes & 4 crisp white stripes across 512px
    stripe_w = 64
    for i in range(0, sw, stripe_w * 2):
        # Coastal sky/slate blue band
        sdraw.rectangle([i, 0, i + stripe_w - 1, sh], fill=(88, 146, 182))
        # Subtle darker edge weave along stripe border
        sdraw.line([(i, 0), (i, sh)], fill=(76, 130, 166), width=2)
        sdraw.line([(i + stripe_w - 1, 0), (i + stripe_w - 1, sh)], fill=(76, 130, 166), width=2)
    # Soft woven canvas micro-slub texture
    px = simg.load()
    rng_s = random.Random(522)
    for y in range(sh):
        row_j = 3 if (y % 4 == 0) else (-2 if (y % 4 == 2) else 0)
        for x in range(sw):
            r, g, b = px[x, y]
            weave = (4 if ((x + y) % 4 < 2) else -3) + row_j + rng_s.randint(-2, 2)
            px[x, y] = (
                max(0, min(255, r + weave)),
                max(0, min(255, g + weave)),
                max(0, min(255, b + weave)),
            )
    simg = simg.filter(ImageFilter.GaussianBlur(radius=0.25))
    simg.save(stripe_path)
    paths["blue_white_stripe"] = stripe_path

    # 3. Navy Blue Windowpane Plaid Accent Pillow Fabric (512x512)
    plaid_path = os.path.join(TEX_DIR, "navy_plaid.png")
    pw, ph = 512, 512
    pimg = Image.new("RGB", (pw, ph), (26, 52, 86))
    pdraw = ImageDraw.Draw(pimg)
    # Subtle tonal navy-slate bands
    for band in range(0, pw, 64):
        pdraw.rectangle([band, 0, band + 28, ph], fill=(33, 62, 100))
        pdraw.rectangle([0, band, pw, band + 28], fill=(31, 59, 95))
    # Crisp fine coastal white & pale-blue windowpane check lines
    for line in range(16, pw, 64):
        pdraw.line([(line, 0), (line, ph)], fill=(214, 226, 236), width=3)
        pdraw.line([(0, line), (pw, line)], fill=(214, 226, 236), width=3)
    for sub in range(48, pw, 64):
        pdraw.line([(sub, 0), (sub, ph)], fill=(86, 122, 158), width=2)
        pdraw.line([(0, sub), (pw, sub)], fill=(86, 122, 158), width=2)
    ppx = pimg.load()
    rng_p = random.Random(533)
    for y in range(ph):
        for x in range(pw):
            r, g, b = ppx[x, y]
            w_val = (4 if ((x + y * 2) % 6 < 3) else -3) + rng_p.randint(-2, 2)
            ppx[x, y] = (
                max(0, min(255, r + w_val)),
                max(0, min(255, g + w_val)),
                max(0, min(255, b + w_val)),
            )
    pimg = pimg.filter(ImageFilter.GaussianBlur(radius=0.25))
    pimg.save(plaid_path)
    paths["navy_plaid"] = plaid_path

    # 4. Deep Navy Chunky Knit Throw Blanket (256x256)
    throw_path = os.path.join(TEX_DIR, "navy_throw.png")
    tw, th = 256, 256
    timg = Image.new("RGB", (tw, th), (16, 28, 50))
    tdraw = ImageDraw.Draw(timg)
    rng_t = random.Random(544)
    for y in range(0, th, 8):
        tdraw.line([(0, y), (tw, y)], fill=(24, 42, 72), width=3)
        tdraw.line([(0, y + 4), (tw, y + 4)], fill=(10, 18, 34), width=2)
    for x in range(0, tw, 12):
        for y in range(0, th, 8):
            j = rng_t.randint(-3, 4)
            tdraw.line([(x, y), (x + 5, y + 4)], fill=(26 + j, 45 + j, 76 + j), width=2)
    timg = timg.filter(ImageFilter.GaussianBlur(radius=0.35))
    timg.save(throw_path)
    paths["navy_throw"] = throw_path

    # 5. Twisted Natural Manila Rope (256x256)
    rope_path = os.path.join(TEX_DIR, "manila_rope.png")
    rw, rh = 256, 256
    rimg = Image.new("RGB", (rw, rh), (196, 162, 108))
    rdraw = ImageDraw.Draw(rimg)
    for k in range(-rh, rw + rh, 18):
        rdraw.line([(k, 0), (k + rh, rh)], fill=(142, 110, 68), width=4)
        rdraw.line([(k + 7, 0), (k + 7 + rh, rh)], fill=(220, 190, 134), width=5)
    rimg = rimg.filter(ImageFilter.GaussianBlur(radius=0.4))
    rimg.save(rope_path)
    paths["manila_rope"] = rope_path

    return paths


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_tex_mat(name, img_path, roughness=0.75, metallic=0.0, uv_scale=(1.0, 1.0), uv_rot=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    nt = mat.node_tree
    bsdf = nt.nodes.get("Principled BSDF")
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic

    tex_node = nt.nodes.new("ShaderNodeTexImage")
    img = bpy.data.images.load(img_path, check_existing=True)
    img.pack()
    tex_node.image = img

    coord = nt.nodes.new("ShaderNodeTexCoord")
    mapping = nt.nodes.new("ShaderNodeMapping")
    mapping.inputs["Scale"].default_value = (uv_scale[0], uv_scale[1], 1.0)
    mapping.inputs["Rotation"].default_value = (0.0, 0.0, uv_rot)

    nt.links.new(coord.outputs["UV"], mapping.inputs["Vector"])
    nt.links.new(mapping.outputs["Vector"], tex_node.inputs["Vector"])
    nt.links.new(tex_node.outputs["Color"], bsdf.inputs["Base Color"])
    return mat


def make_solid_mat(name, rgb, roughness=0.6, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (rgb[0], rgb[1], rgb[2], 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def box_uv_project(bm, scale=1.0):
    uv_layer = bm.loops.layers.uv.verify()
    for face in bm.faces:
        n = face.normal
        ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
        for loop in face.loops:
            co = loop.vert.co
            if az >= ax and az >= ay:
                u, v = co.x * scale, co.y * scale
            elif ax >= ay and ax >= az:
                u, v = co.y * scale, co.z * scale
            else:
                u, v = co.x * scale, co.z * scale
            loop[uv_layer].uv = (u, v)


def add_box(name, size_xyz, loc_xyz, mat, bevel_w=0.004, rot_xyz=(0.0, 0.0, 0.0), uv_scale=1.0):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts:
        v.co.x *= size_xyz[0]
        v.co.y *= size_xyz[1]
        v.co.z *= size_xyz[2]
    if bevel_w > 0:
        bmesh.ops.bevel(
            bm,
            geom=bm.edges[:],
            offset=min(bevel_w, min(size_xyz) * 0.25),
            segments=2,
            affect="EDGES",
        )
    box_uv_project(bm, scale=uv_scale)
    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc_xyz
    obj.rotation_euler = rot_xyz
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def add_cylinder(name, radius, depth, loc_xyz, mat, segs=16, rot_xyz=(0.0, 0.0, 0.0)):
    mesh = bpy.data.meshes.new(name + "_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    bm = bmesh.new()
    bmesh.ops.create_cone(
        bm,
        cap_ends=True,
        cap_tris=False,
        segments=segs,
        radius1=radius,
        radius2=radius,
        depth=depth,
    )
    box_uv_project(bm, scale=2.5)
    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc_xyz
    obj.rotation_euler = rot_xyz
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def add_plush_cushion(name, dx, dy, dz, loc_xyz, mat, rot_xyz=(0.0, 0.0, 0.0), crown=0.022, stripe_axis="Y"):
    """Creates a plump, softly rounded rectangular cushion with clean stripe UVs."""
    mesh = bpy.data.meshes.new(name + "_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    nx, ny, nz = 8, 8, 4
    # Build subdivided box grid via cube + subdivide
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=5, use_grid_fill=True)

    hx, hy, hz = dx * 0.5, dy * 0.5, dz * 0.5
    for v in bm.verts:
        # Normalized [-1, 1] coords
        ux = v.co.x * 2.0
        uy = v.co.y * 2.0
        uz = v.co.z * 2.0

        # Smooth superellipsoid corner rounding
        r_xy = math.pow(abs(ux) ** 5 + abs(uy) ** 5, 0.2)
        if r_xy > 1.0:
            ux /= r_xy
            uy /= r_xy

        edge_taper_z = 1.0 - 0.22 * (ux * ux * 0.5 + uy * uy * 0.5)
        puff = crown * (1.0 - ux * ux) * (1.0 - uy * uy)

        v.co.x = ux * hx
        v.co.y = uy * hy
        v.co.z = uz * hz * edge_taper_z + (puff if uz > 0 else -puff * 0.45)

    # Clean planar UVs so stripes wrap seamlessly around the cushion
    uv_layer = bm.loops.layers.uv.verify()
    for face in bm.faces:
        for loop in face.loops:
            co = loop.vert.co
            if stripe_axis == "Y":
                # Stripes run along X (front-to-back on seat, or top-to-bottom on back cushion)
                u = (co.y / max(0.01, dy) + 0.5) * 1.15
                v_coord = (co.x / max(0.01, dx) + 0.5) + (co.z / max(0.01, dx)) * 0.5
            else:
                u = (co.y / max(0.01, dy) + 0.5) * 1.15
                v_coord = (co.z / max(0.01, dz) + 0.5) + (co.x / max(0.01, dz)) * 0.5
            loop[uv_layer].uv = (u, v_coord)

    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc_xyz
    obj.rotation_euler = rot_xyz
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def add_throw_pillow(name, width, height, thickness, loc_xyz, rot_xyz, mat):
    """Creates a plump square decorative throw pillow with pinched corners."""
    mesh = bpy.data.meshes.new(name + "_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=6, use_grid_fill=True)

    hx, hy, hz = thickness * 0.5, width * 0.5, height * 0.5
    for v in bm.verts:
        ux = v.co.x * 2.0  # thickness axis
        uy = v.co.y * 2.0  # width axis
        uz = v.co.z * 2.0  # height axis

        # Pinched pillow profile: plump in center, thin at perimeter seams
        pinch = max(0.14, (1.0 - 0.72 * uy * uy) * (1.0 - 0.72 * uz * uz))
        # Subtle corner ear flare
        ear = 1.0 + 0.05 * (uy * uy * uz * uz)
        v.co.x = ux * hx * (0.28 + 1.05 * pinch)
        v.co.y = uy * hy * ear
        v.co.z = uz * hz * ear

    uv_layer = bm.loops.layers.uv.verify()
    for face in bm.faces:
        for loop in face.loops:
            co = loop.vert.co
            u = (co.y / max(0.01, width) + 0.5) * 1.25
            v_coord = (co.z / max(0.01, height) + 0.5) * 1.25
            loop[uv_layer].uv = (u, v_coord)

    bm.to_mesh(mesh)
    bm.free()
    obj.location = loc_xyz
    obj.rotation_euler = rot_xyz
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def add_draped_throw(name, mat):
    """Creates a soft dark-navy knit throw blanket draped over the back & seat cushion."""
    mesh = bpy.data.meshes.new(name + "_Mesh")
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)

    bm = bmesh.new()
    nu = 14  # across width (along Y, centered around y = +0.16)
    nv = 22  # along drape path (from behind top of back cushion -> over top -> down front -> across seat)

    # Profile control path in (x, z)
    # Back cushion front face sits around x ~ -0.13..-0.24, top at z ~ 0.68, seat top at z ~ 0.275
    path_pts = [
        (-0.34, 0.56),  # tucked slightly behind top of back cushion
        (-0.31, 0.65),
        (-0.24, 0.705), # cresting over top of back cushion
        (-0.16, 0.685),
        (-0.12, 0.60),  # cascading down front of back cushion
        (-0.10, 0.48),
        (-0.08, 0.36),
        (-0.04, 0.295), # transition onto seat cushion
        (0.06, 0.282),  # pooling across seat cushion
        (0.18, 0.285),
        (0.28, 0.278),
        (0.35, 0.255),  # slight soft fold near front edge of seat
    ]

    def sample_path(t):
        f = t * (len(path_pts) - 1)
        i = min(len(path_pts) - 2, int(f))
        a = f - i
        x0, z0 = path_pts[i]
        x1, z1 = path_pts[i + 1]
        return x0 + (x1 - x0) * a, z0 + (z1 - z0) * a

    verts_grid = []
    for iv in range(nv):
        tv = iv / (nv - 1)
        px, pz = sample_path(tv)
        # Throw widens slightly as it pools onto the seat
        half_w = 0.13 + 0.085 * math.sin(tv * math.pi * 0.82)
        y_center = 0.17 - 0.04 * tv + 0.025 * math.sin(tv * math.pi * 2.0)
        row = []
        for iu in range(nu):
            tu = iu / (nu - 1)  # 0..1
            su = (tu - 0.5) * 2.0  # -1..1
            # Natural soft fabric pleats/folds
            fold = 0.011 * math.sin(tu * math.pi * 4.5 + tv * 3.0) * (1.0 - 0.25 * su * su)
            y = y_center + su * half_w
            x = px + fold * (0.9 if tv < 0.65 else 0.3)
            z = pz + abs(fold) * (0.3 if tv < 0.65 else 1.1)
            row.append(bm.verts.new((x, y, z)))
        verts_grid.append(row)

    uv_layer = bm.loops.layers.uv.verify()
    for iv in range(nv - 1):
        for iu in range(nu - 1):
            v00 = verts_grid[iv][iu]
            v10 = verts_grid[iv][iu + 1]
            v11 = verts_grid[iv + 1][iu + 1]
            v01 = verts_grid[iv + 1][iu]
            f = bm.faces.new((v00, v10, v11, v01))
            for loop, (u_val, v_val) in zip(
                f.loops,
                [
                    (iu / (nu - 1), iv / (nv - 1)),
                    ((iu + 1) / (nu - 1), iv / (nv - 1)),
                    ((iu + 1) / (nu - 1), (iv + 1) / (nv - 1)),
                    (iu / (nu - 1), (iv + 1) / (nv - 1)),
                ],
            ):
                loop[uv_layer].uv = (u_val * 2.0, v_val * 3.0)

    # Recalculate normals cleanly before solidify and dissolve any degenerate slivers
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces[:])
    bmesh.ops.solidify(bm, geom=bm.faces[:], thickness=0.014)
    bmesh.ops.dissolve_degenerate(bm, dist=1e-4, edges=bm.edges[:])
    bm.to_mesh(mesh)
    bm.free()
    obj.data.materials.append(mat)
    for poly in obj.data.polygons:
        poly.use_smooth = True
    return obj


def build_room5_swing_daybed():
    clear_scene()
    tex = ensure_textures()

    mats = {
        "white_wood": make_tex_mat("R5Swing_WhiteWood", tex["white_wood"], roughness=0.40, uv_scale=(1.5, 1.5)),
        "stripe": make_tex_mat("R5Swing_BlueWhiteStripe", tex["blue_white_stripe"], roughness=0.84, uv_scale=(1.0, 1.0)),
        "plaid": make_tex_mat("R5Swing_NavyPlaid", tex["navy_plaid"], roughness=0.86, uv_scale=(1.0, 1.0)),
        "throw": make_tex_mat("R5Swing_NavyThrow", tex["navy_throw"], roughness=0.90, uv_scale=(1.5, 1.5)),
        "rope": make_tex_mat("R5Swing_ManilaRope", tex["manila_rope"], roughness=0.88, uv_scale=(1.5, 1.5)),
        "piping": make_solid_mat("R5Swing_WhitePiping", (0.95, 0.96, 0.96), roughness=0.72),
        "bronze": make_solid_mat("R5Swing_BronzeHardware", (0.28, 0.22, 0.16), roughness=0.38, metallic=0.68),
    }

    # Overall frame envelope:
    # X (depth): [-0.40, +0.40] (0.80m), front faces +X
    # Y (length): [-0.78, +0.78] (1.56m)
    # Z (height): base at 0.0, armrests at 0.565, backrest top at 0.62

    # 1. White Wood Base Apron & Support Slats
    add_box("SwingFrame_BaseFront", (0.044, 1.54, 0.115), (0.375, 0.0, 0.058), mats["white_wood"])
    add_box("SwingFrame_BaseBack", (0.044, 1.54, 0.115), (-0.375, 0.0, 0.058), mats["white_wood"])
    add_box("SwingFrame_BaseSideN", (0.79, 0.048, 0.115), (0.0, 0.745, 0.058), mats["white_wood"])
    add_box("SwingFrame_BaseSideS", (0.79, 0.048, 0.115), (0.0, -0.745, 0.058), mats["white_wood"])
    # Recessed wooden seat deck
    add_box("SwingFrame_SeatDeck", (0.72, 1.46, 0.032), (0.0, 0.0, 0.095), mats["white_wood"])

    # 2. Four Sturdy Square Corner Posts
    for sx, h_post in [(0.362, 0.555), (-0.362, 0.625)]:
        for sy in (-0.745, 0.745):
            side_tag = ("F" if sx > 0 else "B") + ("N" if sy > 0 else "S")
            add_box(
                f"SwingFrame_Post_{side_tag}",
                (0.062, 0.062, h_post),
                (sx, sy, h_post * 0.5),
                mats["white_wood"],
            )

    # 3. Slatted Armrests (North +Y and South -Y)
    for sy, tag in [(0.745, "N"), (-0.745, "S")]:
        # Wide coastal armrest cap rail
        add_box(f"SwingFrame_ArmTop_{tag}", (0.82, 0.078, 0.044), (0.0, sy, 0.562), mats["white_wood"])
        # Lower armrest stretcher rail
        add_box(f"SwingFrame_ArmLow_{tag}", (0.70, 0.040, 0.036), (0.0, sy, 0.132), mats["white_wood"])
        # 6 crisp vertical armrest slats
        for i in range(6):
            tx = -0.255 + i * (0.51 / 5.0)
            add_box(f"SwingFrame_ArmSlat_{tag}_{i}", (0.036, 0.024, 0.415), (tx, sy, 0.345), mats["white_wood"])

    # 4. Slatted Backrest (along X = -0.362)
    add_box("SwingFrame_BackTop", (0.064, 1.56, 0.052), (-0.362, 0.0, 0.625), mats["white_wood"])
    add_box("SwingFrame_BackLow", (0.044, 1.44, 0.042), (-0.362, 0.0, 0.135), mats["white_wood"])
    for i in range(15):
        ty = -0.66 + i * (1.32 / 14.0)
        add_box(f"SwingFrame_BackSlat_{i}", (0.024, 0.038, 0.465), (-0.362, ty, 0.382), mats["white_wood"])

    # 5. Four Bronze Rope Grommets & Coiled Manila Rope Hitch Knots on Armrest Corners
    # Exact anchor XY in Blender: (x = +-0.355, y = +-0.745, z = 0.585)
    # In glTF (X, Z, -Y): (x = +-0.355, y = 0.585, z = -+0.745)
    for sx in (-0.355, 0.355):
        for sy in (-0.745, 0.745):
            tag = ("F" if sx > 0 else "B") + ("N" if sy > 0 else "S")
            # Bronze washer plate flush on top of armrest
            add_cylinder(f"SwingHardware_Plate_{tag}", 0.026, 0.012, (sx, sy, 0.588), mats["bronze"], segs=12)
            # Coiled hemp rope knot collar just above the eyelet
            add_cylinder(f"SwingHardware_Knot_{tag}", 0.025, 0.055, (sx, sy, 0.620), mats["rope"], segs=12)

    # 6. Three Plush Blue-and-White Striped Seat Cushions (y = -0.47, 0.0, +0.47)
    for idx, cy in enumerate((-0.47, 0.0, 0.47)):
        add_plush_cushion(
            f"SwingCushion_Seat_{idx}",
            dx=0.69,
            dy=0.462,
            dz=0.156,
            loc_xyz=(0.02, cy, 0.192),
            mat=mats["stripe"],
            crown=0.024,
            stripe_axis="Y",
        )
        # Subtle crisp white front piping bar
        add_box(
            f"SwingCushion_SeatPipe_{idx}",
            (0.014, 0.445, 0.014),
            (0.362, cy, 0.258),
            mats["piping"],
            bevel_w=0.005,
        )

    # 7. Three Plush Blue-and-White Striped Back Cushions (tilted gently against backrest)
    for idx, cy in enumerate((-0.468, 0.0, 0.468)):
        add_plush_cushion(
            f"SwingCushion_Back_{idx}",
            dx=0.175,
            dy=0.456,
            dz=0.415,
            loc_xyz=(-0.225, cy, 0.470),
            mat=mats["stripe"],
            rot_xyz=(0.0, math.radians(-14.0), 0.0),
            crown=0.022,
            stripe_axis="Z",
        )

    # 8. Two Navy Windowpane-Plaid Accent Throw Pillows tucked into North & South corners
    add_throw_pillow(
        "SwingPillow_PlaidN",
        width=0.31,
        height=0.31,
        thickness=0.115,
        loc_xyz=(-0.06, 0.53, 0.415),
        rot_xyz=(math.radians(-8.0), math.radians(-16.0), math.radians(-34.0)),
        mat=mats["plaid"],
    )
    add_throw_pillow(
        "SwingPillow_PlaidS",
        width=0.31,
        height=0.31,
        thickness=0.115,
        loc_xyz=(-0.06, -0.53, 0.415),
        rot_xyz=(math.radians(8.0), math.radians(-16.0), math.radians(34.0)),
        mat=mats["plaid"],
    )

    # 9. Cozy Draped Dark Navy Knit Throw Blanket
    add_draped_throw("SwingThrow_NavyBlanket", mats["throw"])

    # Evaluate world matrices before computing min Z so minY == 0.0 exactly
    bpy.context.view_layer.update()
    min_z = min(
        min((obj.matrix_world @ v.co).z for v in obj.data.vertices)
        for obj in bpy.data.objects
        if obj.type == "MESH"
    )
    if abs(min_z) > 1e-5:
        for obj in bpy.data.objects:
            if obj.type == "MESH":
                obj.location.z -= min_z
    bpy.context.view_layer.update()

    # Recenter each mesh origin to its geometry bounds so glTF has zero offset-origin warnings
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.data.objects:
        if obj.type == "MESH":
            obj.select_set(True)
    bpy.ops.object.origin_set(type="ORIGIN_GEOMETRY", center="BOUNDS")
    bpy.ops.object.select_all(action="DESELECT")

    os.makedirs(os.path.dirname(OUT_GLB), exist_ok=True)
    bpy.ops.export_scene.gltf(
        filepath=OUT_GLB,
        export_format="GLB",
        export_lights=False,
        export_image_format="WEBP",
        export_image_quality=85,
    )
    print(f"Exported {OUT_GLB}")


if __name__ == "__main__":
    build_room5_swing_daybed()
