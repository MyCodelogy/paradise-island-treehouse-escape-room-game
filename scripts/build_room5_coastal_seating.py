"""
Generates the cozy decorative coastal rattan/wicker seating ensemble
for Room 5: Canopy Lookout (assets/models/room5_coastal_seating.glb).

Styled after the coastal porch reference photo:
- Coastal powder-aqua & crisp white woven flatweave rug with white border stripes
- Pair of angled natural honey-tan woven rattan armchairs with arched backrests,
  curved armrests, tapered splayed legs, and soft turquoise/aqua piped seat cushions
- Layered patterned & fringed accent pillows (coastal botanical aqua-on-white,
  dashed woven stripe white with aqua fringe, and soft solid aqua back pillows)
- Creamy woven throw blanket draped casually over one armrest
- Round bulbous woven seagrass/rattan basket side table with braided rope rim,
  two arched handles, and a small coastal succulent planter in the recessed top

Blender axes: X = East(+), Y = North(+), Z = Up(+).
Exported to glTF: (X, Z, -Y), minY = 0.
"""
import math
import os
import random
import bpy
import bmesh
from PIL import Image, ImageDraw, ImageFilter

OUT_GLB = os.path.abspath("assets/models/room5_coastal_seating.glb")
TEX_DIR = "/tmp/room5_seating_tex"


def ensure_textures():
    os.makedirs(TEX_DIR, exist_ok=True)
    paths = {}

    # 1. Warm Honey-Tan Natural Woven Rattan / Wicker (512x512 seamless)
    rattan_path = os.path.join(TEX_DIR, "rattan_honey.png")
    w, h = 512, 512
    img = Image.new("RGB", (w, h), (168, 128, 82))
    draw = ImageDraw.Draw(img)
    rng = random.Random(505)
    cell_x = 32
    cell_y = 16
    for row in range(h // cell_y):
        y0 = row * cell_y
        offset = (cell_x // 2) if (row % 2 == 1) else 0
        for col in range(-1, w // cell_x + 2):
            x0 = col * cell_x + offset
            for dy in range(cell_y - 2):
                t = dy / max(1, cell_y - 3)
                shade = math.sin(t * math.pi)
                jitter = rng.randint(-6, 6)
                r = int(162 + shade * 68 + jitter)
                g = int(124 + shade * 62 + jitter)
                b = int(76 + shade * 46 + jitter)
                draw.line(
                    [(x0 + 2, y0 + 1 + dy), (x0 + cell_x - 3, y0 + 1 + dy)],
                    fill=(min(255, r), min(255, g), min(255, b)),
                )
            # Subtle shadow where reed tucks under cross-binding
            draw.rectangle([x0, y0, x0 + 3, y0 + cell_y - 1], fill=(104, 74, 42))
            draw.rectangle([x0 + cell_x - 3, y0, x0 + cell_x, y0 + cell_y - 1], fill=(108, 78, 46))
            # Vertical binding cane
            vx = x0 + cell_x // 2 - 2
            draw.rectangle([vx, y0, vx + 3, y0 + cell_y - 1], fill=(208, 172, 120))
    img = img.filter(ImageFilter.GaussianBlur(radius=0.35))
    img.save(rattan_path)
    paths["rattan"] = rattan_path

    # 2. Horizontal Seagrass / Rattan Basket Weave (512x512)
    basket_path = os.path.join(TEX_DIR, "basket_weave.png")
    bw, bh = 512, 512
    bimg = Image.new("RGB", (bw, bh), (156, 118, 72))
    bdraw = ImageDraw.Draw(bimg)
    rng_b = random.Random(606)
    band_h = 18
    for row in range(bh // band_h + 1):
        y0 = row * band_h
        for dy in range(band_h - 3):
            t = dy / max(1, band_h - 4)
            sh = math.sin(t * math.pi)
            j = rng_b.randint(-5, 5)
            col = (
                min(255, int(152 + sh * 68 + j)),
                min(255, int(118 + sh * 58 + j)),
                min(255, int(72 + sh * 42 + j)),
            )
            bdraw.line([(0, y0 + 1 + dy), (bw, y0 + 1 + dy)], fill=col)
        # Dark horizontal gap between reed coils
        bdraw.rectangle([0, y0 + band_h - 3, bw, y0 + band_h], fill=(92, 66, 38))
    # Vertical structural ribs
    for rx in range(0, bw, 42):
        bdraw.rectangle([rx, 0, rx + 5, bh], fill=(198, 162, 112))
        bdraw.line([(rx, 0), (rx, bh)], fill=(112, 82, 48), width=1)
        bdraw.line([(rx + 5, 0), (rx + 5, bh)], fill=(112, 82, 48), width=1)
    bimg = bimg.filter(ImageFilter.GaussianBlur(radius=0.35))
    bimg.save(basket_path)
    paths["basket"] = basket_path

    # 3. Coastal Powder-Aqua & Crisp White Flatweave Rug (1024x1024)
    rug_path = os.path.join(TEX_DIR, "coastal_aqua_rug.png")
    rw, rh = 1024, 1024
    rug = Image.new("RGB", (rw, rh), (168, 214, 224))
    rdraw = ImageDraw.Draw(rug)
    # Soft pale aqua inner field
    rdraw.rectangle([0, 0, rw, rh], fill=(166, 214, 224))
    # Crisp white coastal border frame (double inset border like reference photo)
    rdraw.rectangle([28, 28, rw - 28, rh - 28], outline=(244, 249, 250), width=18)
    rdraw.rectangle([62, 62, rw - 62, rh - 62], outline=(234, 245, 248), width=8)
    rdraw.rectangle([86, 86, rw - 86, rh - 86], outline=(136, 194, 208), width=6)
    # Subtle coastal horizontal pinstripe bands near top/bottom ends
    for y_band in [114, 134, 152, rh - 152, rh - 134, rh - 114]:
        rdraw.rectangle([92, y_band, rw - 92, y_band + 8], fill=(238, 247, 249))
    # Subtle woven flatweave texture with gentle geometric diamond slub
    px = rug.load()
    rng_r = random.Random(707)
    for y in range(rh):
        shift = (y % 4) * 2
        for x in range(rw):
            r, g, b = px[x, y]
            weave = 7 if ((x + shift) % 6 < 3) else -6
            if y % 3 == 0:
                weave -= 3
            # Very soft subtle coastal lattice in center field
            if 170 < x < rw - 170 and 170 < y < rh - 170:
                if abs(((x + y) % 48) - 24) < 2 or abs(((x - y) % 48) - 24) < 2:
                    weave += 10
            n = rng_r.randint(-3, 3)
            px[x, y] = (
                max(0, min(255, r + weave + n)),
                max(0, min(255, g + weave + n)),
                max(0, min(255, b + weave + n)),
            )
    rug.save(rug_path)
    paths["rug"] = rug_path

    # 4. Soft Pastel Turquoise / Aqua Linen Cushion (512x512)
    aqua_path = os.path.join(TEX_DIR, "aqua_cushion.png")
    aq = Image.new("RGB", (512, 512), (176, 226, 232))
    apx = aq.load()
    rng_a = random.Random(808)
    for y in range(512):
        for x in range(512):
            w1 = 4 if (x % 4 == 0) else 0
            w2 = -4 if (y % 4 == 0) else 0
            n = rng_a.randint(-3, 3)
            apx[x, y] = (
                max(0, min(255, 174 + w1 + w2 + n)),
                max(0, min(255, 226 + w1 + w2 + n)),
                max(0, min(255, 232 + w1 + w2 + n)),
            )
    aq.save(aqua_path)
    paths["aqua_linen"] = aqua_path

    # 5. Accent Pillow A: Crisp White with Turquoise Coastal Botanical Embroidery (512x512)
    bot_path = os.path.join(TEX_DIR, "pillow_botanical.png")
    pb = Image.new("RGB", (512, 512), (248, 250, 250))
    pbdraw = ImageDraw.Draw(pb)
    # Soft turquoise edge piping border
    pbdraw.rectangle([0, 0, 511, 511], outline=(112, 198, 206), width=16)
    # Central coastal botanical coral/fern pyramid motif (inspired by center chair pillow in photo)
    cx = 256
    teal_dark = (72, 168, 174)
    teal_mid = (122, 204, 208)
    teal_soft = (176, 228, 230)
    # Two symmetrical arching fern stems forming a delicate triangle
    for side in (-1, 1):
        pts = [(cx + side * 6, 118), (cx + side * 44, 210), (cx + side * 88, 305), (cx + side * 124, 386)]
        pbdraw.line(pts, fill=teal_dark, width=5)
        for t_i in range(1, 10):
            f = t_i / 10.0
            px_s = int(cx + side * (8 + f * 114))
            py_s = int(124 + f * 256)
            leaf_len = int(14 + f * 22)
            # Outward & inward tiny fronds
            pbdraw.ellipse([px_s - 6, py_s - 5, px_s + 6, py_s + 5], fill=teal_mid)
            pbdraw.line([(px_s, py_s), (px_s + side * leaf_len, py_s - 8)], fill=teal_dark, width=3)
            pbdraw.line([(px_s, py_s), (px_s - side * int(leaf_len * 0.7), py_s + 10)], fill=teal_mid, width=3)
    # Soft watercolor coastal floral cluster near lower center
    for ox, oy, rad, col in [
        (0, 340, 36, teal_soft),
        (-48, 360, 28, teal_soft),
        (48, 360, 28, teal_soft),
        (-22, 314, 24, teal_mid),
        (22, 314, 24, teal_mid),
        (0, 355, 18, teal_mid),
    ]:
        pbdraw.ellipse([cx + ox - rad, oy - rad, cx + ox + rad, oy + rad], fill=col)
    # Subtle white linen weave
    pbpx = pb.load()
    for y in range(512):
        for x in range(512):
            r, g, b = pbpx[x, y]
            wv = 3 if ((x + y) % 4 < 2) else -3
            pbpx[x, y] = (max(0, min(255, r + wv)), max(0, min(255, g + wv)), max(0, min(255, b + wv)))
    pb.save(bot_path)
    paths["pillow_botanical"] = bot_path

    # 6. Accent Pillow B: Crisp White with Woven Coastal Dashed Stripes & Aqua Trim (512x512)
    str_path = os.path.join(TEX_DIR, "pillow_woven_stripe.png")
    ps = Image.new("RGB", (512, 512), (246, 248, 248))
    psdraw = ImageDraw.Draw(ps)
    psdraw.rectangle([0, 0, 511, 511], outline=(116, 202, 210), width=18)
    # Subtle stitched vertical coastal charcoal-slate & aqua dashed stripes (matches left pillow in photo)
    for x in range(36, 480, 28):
        is_accent = ((x // 28) % 3 == 0)
        col = (128, 178, 188) if is_accent else (136, 148, 158)
        for y in range(24, 488, 14):
            psdraw.rectangle([x, y, x + (6 if is_accent else 4), y + 8], fill=col)
    pspx = ps.load()
    for y in range(512):
        for x in range(512):
            r, g, b = pspx[x, y]
            wv = 4 if ((x * 2 + y) % 5 < 2) else -3
            pspx[x, y] = (max(0, min(255, r + wv)), max(0, min(255, g + wv)), max(0, min(255, b + wv)))
    ps.save(str_path)
    paths["pillow_stripe"] = str_path

    # 7. Creamy Woven Throw Blanket (256x256)
    throw_path = os.path.join(TEX_DIR, "cream_throw.png")
    th = Image.new("RGB", (256, 256), (244, 238, 224))
    thdraw = ImageDraw.Draw(th)
    for y in [34, 48, 198, 212]:
        thdraw.rectangle([0, y, 256, y + 6], fill=(214, 202, 182))
    thpx = th.load()
    for y in range(256):
        for x in range(256):
            r, g, b = thpx[x, y]
            wv = 5 if ((x + y) % 4 < 2) else -5
            thpx[x, y] = (max(0, min(255, r + wv)), max(0, min(255, g + wv)), max(0, min(255, b + wv)))
    th.save(throw_path)
    paths["throw"] = throw_path

    return paths


def clear_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)


def make_tex_mat(name, img_path, roughness=0.78, metallic=0.0, uv_scale=(1.0, 1.0)):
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


def make_solid_mat(name, color, roughness=0.58, metallic=0.0):
    mat = bpy.data.materials.new(name=name)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get("Principled BSDF")
    bsdf.inputs["Base Color"].default_value = (*color, 1.0)
    bsdf.inputs["Roughness"].default_value = roughness
    bsdf.inputs["Metallic"].default_value = metallic
    return mat


def set_smooth(obj):
    for p in obj.data.polygons:
        p.use_smooth = True


def cube_uv_and_mat(obj, mat, cube_size=0.6):
    if mat is not None:
        obj.data.materials.append(mat)
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.mode_set(mode="EDIT")
    bpy.ops.mesh.select_all(action="SELECT")
    bpy.ops.uv.cube_project(cube_size=cube_size)
    bpy.ops.object.mode_set(mode="OBJECT")
    obj.select_set(False)
    return obj


def add_tube_along_points(name, points, radius, mat, segs=10, closed=False):
    """Build a smooth UV-mapped tubular rattan cane/rim along a list of 3D points."""
    bm = bmesh.new()
    n = len(points)
    rings = []
    for i, p in enumerate(points):
        p_vec = p
        if i == 0:
            t_vec = (points[1] - points[0]) if not closed else (points[1] - points[-1])
        elif i == n - 1:
            t_vec = (points[-1] - points[-2]) if not closed else (points[0] - points[-2])
        else:
            t_vec = points[i + 1] - points[i - 1]
        t_len = math.sqrt(t_vec[0] ** 2 + t_vec[1] ** 2 + t_vec[2] ** 2) or 1.0
        tx, ty, tz = t_vec[0] / t_len, t_vec[1] / t_len, t_vec[2] / t_len

        # Pick stable up vector
        up = (0.0, 0.0, 1.0) if abs(tz) < 0.9 else (1.0, 0.0, 0.0)
        # side = normalize(cross(t, up))
        sx = ty * up[2] - tz * up[1]
        sy = tz * up[0] - tx * up[2]
        sz = tx * up[1] - ty * up[0]
        sl = math.sqrt(sx * sx + sy * sy + sz * sz) or 1.0
        sx, sy, sz = sx / sl, sy / sl, sz / sl
        # binormal = cross(side, t)
        bx = sy * tz - sz * ty
        by = sz * tx - sx * tz
        bz = sx * ty - sy * tx

        ring = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2.0
            ca, sa = math.cos(ang) * radius, math.sin(ang) * radius
            vx = p_vec[0] + sx * ca + bx * sa
            vy = p_vec[1] + sy * ca + by * sa
            vz = p_vec[2] + sz * ca + bz * sa
            ring.append(bm.verts.new((vx, vy, vz)))
        rings.append(ring)

    ring_count = len(rings)
    limit = ring_count if closed else ring_count - 1
    for i in range(limit):
        r0 = rings[i]
        r1 = rings[(i + 1) % ring_count]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()
    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    set_smooth(obj)
    cube_uv_and_mat(obj, mat, cube_size=0.35)
    return obj


class Vec3(tuple):
    def __sub__(self, o):
        return Vec3((self[0] - o[0], self[1] - o[1], self[2] - o[2]))


def add_rug(name, width, depth, thickness, loc, mat):
    """Low-profile coastal flatweave rug with exact 0..1 planar top UVs."""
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
    obj.select_set(False)
    return obj


def add_plush_cushion(name, sx, sy, sz, loc, mat, piping_mat):
    """Plump rounded seat cushion with soft crowned top and crisp seam piping."""
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=4, use_grid_fill=True)

    for v in bm.verts:
        nx = v.co.x * 2.0
        ny = v.co.y * 2.0
        nz = v.co.z * 2.0
        # Soft pillowed crown on top and gently rounded corners
        r_edge = max(0.0, 1.0 - 0.16 * (nx * nx * ny * ny))
        crown = 1.0 + 0.18 * max(0.0, 1.0 - (nx * nx + ny * ny) * 0.45)
        v.co.x = v.co.x * sx * r_edge
        v.co.y = v.co.y * sy * r_edge
        v.co.z = v.co.z * sz * (crown if nz > 0 else 0.96)

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    set_smooth(obj)
    cube_uv_and_mat(obj, mat, cube_size=0.45)

    # Crisp top-seam piping welt around perimeter
    piping_pts = []
    segs = 28
    hx, hy = sx * 0.475, sy * 0.475
    pz = loc[2] + sz * 0.46
    for i in range(segs):
        ang = (i / segs) * math.pi * 2.0
        ca, sa = math.cos(ang), math.sin(ang)
        # Superellipse rounded rectangle
        rx = math.copysign(abs(ca) ** 0.42, ca) * hx
        ry = math.copysign(abs(sa) ** 0.42, sa) * hy
        piping_pts.append(Vec3((loc[0] + rx, loc[1] + ry, pz)))
    pipe = add_tube_along_points(f"{name}_Piping", piping_pts, 0.009, piping_mat, segs=8, closed=True)
    return [obj, pipe]


def add_pillow(name, size, loc, rot, mat, fringe_mat=None):
    """Plump pinched throw pillow with clean planar face UVs and optional aqua fringe edges."""
    sx, sy, sz = size  # sx = width, sy = thickness, sz = height
    bm = bmesh.new()
    bmesh.ops.create_cube(bm, size=1.0)
    bmesh.ops.subdivide_edges(bm, edges=bm.edges[:], cuts=4, use_grid_fill=True)

    for v in bm.verts:
        nx = v.co.x * 2.0
        nz = v.co.z * 2.0
        edge_x = max(0.0, 1.0 - nx * nx)
        edge_z = max(0.0, 1.0 - nz * nz)
        puff = 0.22 + 0.88 * math.sqrt(edge_x * edge_z)
        corner = (abs(nx) * abs(nz)) * 0.07
        v.co.x = v.co.x * sx * (1.0 + corner)
        v.co.z = v.co.z * sz * (1.0 + corner)
        v.co.y = v.co.y * sy * puff

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    bpy.context.collection.objects.link(obj)
    obj.location = loc
    obj.rotation_euler = rot
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    set_smooth(obj)

    obj.data.materials.append(mat)
    uv_layer = obj.data.uv_layers.new(name="UVMap")
    # Planar projection in pre-transform local space is easiest if we map using local X/Z before rotation,
    # so let's map by bounding box along principal axes of the mesh:
    xs = [v.co.x for v in obj.data.vertices]
    ys = [v.co.y for v in obj.data.vertices]
    zs = [v.co.z for v in obj.data.vertices]
    span_x = max(xs) - min(xs)
    span_y = max(ys) - min(ys)
    use_y = span_y > span_x
    u_vals = ys if use_y else xs
    min_u, max_u = min(u_vals), max(u_vals)
    min_z, max_z = min(zs), max(zs)
    du = max(1e-4, max_u - min_u)
    dz = max(1e-4, max_z - min_z)
    for poly in obj.data.polygons:
        for li in poly.loop_indices:
            v = obj.data.vertices[obj.data.loops[li].vertex_index]
            u = ((v.co.y if use_y else v.co.x) - min_u) / du
            vv = (v.co.z - min_z) / dz
            uv_layer.data[li].uv = (u, vv)
    obj.select_set(False)
    parts = [obj]

    # Optional soft aqua coastal fringe beading along pillow border
    if fringe_mat is not None:
        # Place small fringe tufts along the 4 edges in pillow's local frame
        import mathutils
        eul = mathutils.Euler(rot, 'XYZ')
        mat_r = eul.to_matrix()
        tuft_bm = bmesh.new()
        edge_pts = []
        for sgn in (-1, 1):
            for k in range(7):
                f = -0.44 + (k / 6.0) * 0.88
                edge_pts.append((sgn * sx * 0.51, 0.0, f * sz))
                edge_pts.append((f * sx, 0.0, sgn * sz * 0.51))
        for lx, ly, lz in edge_pts:
            p_rot = mat_r @ mathutils.Vector((lx, ly, lz))
            bmesh.ops.create_icosphere(
                tuft_bm,
                subdivisions=1,
                radius=0.014,
                matrix=mathutils.Matrix.Translation((loc[0] + p_rot.x, loc[1] + p_rot.y, loc[2] + p_rot.z)),
            )
        tmesh = bpy.data.meshes.new(f"{name}_Fringe")
        tuft_bm.to_mesh(tmesh)
        tuft_bm.free()
        tobj = bpy.data.objects.new(f"{name}_Fringe", tmesh)
        bpy.context.collection.objects.link(tobj)
        set_smooth(tobj)
        cube_uv_and_mat(tobj, fringe_mat, cube_size=0.2)
        parts.append(tobj)

    return parts


def build_rattan_armchair(
    prefix,
    world_loc,
    yaw_rad,
    mats,
    pillow_style="botanical",
    has_throw=False,
):
    """
    Build a graceful woven honey-tan rattan armchair inspired by the coastal porch photo:
    - Arched wrap-around wicker backrest with braided outer hoop & open vertical reed spindles
    - Gently curved rattan armrests & woven side panels
    - Splayed tapered legs with woven apron & cross-stretchers
    - Plush soft-aqua seat cushion with piping
    - Layered coastal accent pillows (plus optional draped cream throw blanket)

    Local chair coordinates before rotation:
    - Front faces -X (West into Room 5), Back is at +X, Width along Y.
    - Base rests at Z = 0.014 (top of coastal rug).
    """
    parts = []
    base_z = 0.014
    seat_z = base_z + 0.36
    seat_w = 0.62   # Y span
    seat_d = 0.58   # X span

    # 1. Four gently splayed tapered rattan legs
    leg_specs = [
        (-0.25, -0.27, -0.29, -0.30),  # Front-Right
        (-0.25,  0.27, -0.29,  0.30),  # Front-Left
        ( 0.25, -0.26,  0.30, -0.29),  # Back-Right
        ( 0.25,  0.26,  0.30,  0.29),  # Back-Left
    ]
    for idx, (tx, ty, bx, by) in enumerate(leg_specs):
        pts = [
            Vec3((bx, by, base_z)),
            Vec3(((bx + tx) * 0.5, (by + ty) * 0.5, base_z + 0.18)),
            Vec3((tx, ty, seat_z)),
        ]
        parts.append(add_tube_along_points(f"{prefix}_Leg_{idx}", pts, 0.022, mats["rattan_cane"], segs=10))

    # Cross stretchers between legs for sturdy wicker porch chair silhouette
    parts.append(add_tube_along_points(
        f"{prefix}_StretcherF",
        [Vec3((-0.275, -0.285, base_z + 0.13)), Vec3((-0.275, 0.285, base_z + 0.13))],
        0.015, mats["rattan_cane"], segs=8,
    ))
    parts.append(add_tube_along_points(
        f"{prefix}_StretcherB",
        [Vec3((0.28, -0.275, base_z + 0.13)), Vec3((0.28, 0.275, base_z + 0.13))],
        0.015, mats["rattan_cane"], segs=8,
    ))
    for sgn in (-1, 1):
        parts.append(add_tube_along_points(
            f"{prefix}_StretcherSide_{sgn}",
            [Vec3((-0.275, sgn * 0.285, base_z + 0.13)), Vec3((0.28, sgn * 0.275, base_z + 0.13))],
            0.014, mats["rattan_cane"], segs=8,
        ))

    # 2. Woven rattan seat frame / apron box
    bpy.ops.mesh.primitive_cube_add(size=1.0, location=(0.0, 0.0, seat_z - 0.035))
    apron = bpy.context.active_object
    apron.name = f"{prefix}_SeatApron"
    apron.scale = (seat_d, seat_w, 0.095)
    bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
    mod = apron.modifiers.new("Bevel", "BEVEL")
    mod.width = 0.022
    mod.segments = 2
    bpy.ops.object.modifier_apply(modifier=mod.name)
    set_smooth(apron)
    cube_uv_and_mat(apron, mats["rattan"], cube_size=0.4)
    parts.append(apron)

    # 3. Arched wrap-around rattan backrest (braided outer arch + woven curved shell + spindle ribs)
    arch_pts = []
    arch_segs = 20
    for i in range(arch_segs + 1):
        t = i / arch_segs  # 0 (right arm junction) -> 0.5 (top center) -> 1 (left arm junction)
        ang = (t - 0.5) * math.pi  # -pi/2 .. +pi/2
        ay = math.sin(ang) * 0.34
        # Curves gently backward at center and rises to a soft arch peak
        ax = 0.20 + math.cos(ang) * 0.13
        az = seat_z + 0.24 + math.cos(ang) * 0.34
        arch_pts.append(Vec3((ax, ay, az)))
    parts.append(add_tube_along_points(f"{prefix}_BackArchOuter", arch_pts, 0.024, mats["rattan_cane"], segs=10))

    # Inner secondary arch hoop slightly inset
    inner_arch_pts = []
    for i in range(arch_segs + 1):
        t = i / arch_segs
        ang = (t - 0.5) * math.pi
        ay = math.sin(ang) * 0.305
        ax = 0.19 + math.cos(ang) * 0.12
        az = seat_z + 0.22 + math.cos(ang) * 0.295
        inner_arch_pts.append(Vec3((ax, ay, az)))
    parts.append(add_tube_along_points(f"{prefix}_BackArchInner", inner_arch_pts, 0.015, mats["rattan_cane"], segs=8))

    # Curved woven rattan backrest panel (thin curved shell between seat and inner arch)
    bm = bmesh.new()
    u_steps = 16
    v_steps = 6
    grid = []
    for vi in range(v_steps + 1):
        vf = vi / v_steps
        row_v = []
        for ui in range(u_steps + 1):
            uf = ui / u_steps
            ang = (uf - 0.5) * math.pi * 0.96
            top_y = math.sin(ang) * 0.315
            bot_y = math.sin(ang) * 0.295
            y_pos = bot_y + (top_y - bot_y) * vf
            top_x = 0.20 + math.cos(ang) * 0.125
            bot_x = 0.16 + math.cos(ang) * 0.115
            x_pos = bot_x + (top_x - bot_x) * vf
            top_z = seat_z + 0.23 + math.cos(ang) * 0.315
            bot_z = seat_z + 0.01
            z_pos = bot_z + (top_z - bot_z) * vf
            row_v.append(bm.verts.new((x_pos, y_pos, z_pos)))
        grid.append(row_v)
    for vi in range(v_steps):
        for ui in range(u_steps):
            bm.faces.new((grid[vi][ui], grid[vi][ui + 1], grid[vi + 1][ui + 1], grid[vi + 1][ui]))
    back_mesh = bpy.data.meshes.new(f"{prefix}_BackWicker")
    bm.to_mesh(back_mesh)
    bm.free()
    back_obj = bpy.data.objects.new(f"{prefix}_BackWicker", back_mesh)
    bpy.context.collection.objects.link(back_obj)
    solid = back_obj.modifiers.new("Solidify", "SOLIDIFY")
    solid.thickness = 0.026
    solid.offset = 0.0
    bpy.ops.object.modifier_apply(modifier=solid.name)
    set_smooth(back_obj)
    cube_uv_and_mat(back_obj, mats["rattan"], cube_size=0.35)
    parts.append(back_obj)

    # 4. Curved Swept Rattan Armrests (left & right) + woven side skirts
    for sgn in (-1, 1):
        arm_pts = [
            Vec3((0.20, sgn * 0.34, seat_z + 0.24)),
            Vec3((0.06, sgn * 0.345, seat_z + 0.245)),
            Vec3((-0.12, sgn * 0.335, seat_z + 0.225)),
            Vec3((-0.24, sgn * 0.315, seat_z + 0.165)),
            Vec3((-0.27, sgn * 0.295, seat_z + 0.01)),
        ]
        parts.append(add_tube_along_points(f"{prefix}_ArmRim_{sgn}", arm_pts, 0.022, mats["rattan_cane"], segs=10))

        # Woven side panel under armrest
        sbm = bmesh.new()
        s_top = [
            (0.20, sgn * 0.325, seat_z + 0.22),
            (0.04, sgn * 0.330, seat_z + 0.225),
            (-0.12, sgn * 0.320, seat_z + 0.205),
            (-0.23, sgn * 0.305, seat_z + 0.145),
        ]
        s_bot = [
            (0.20, sgn * 0.295, seat_z + 0.01),
            (0.04, sgn * 0.295, seat_z + 0.01),
            (-0.12, sgn * 0.290, seat_z + 0.01),
            (-0.24, sgn * 0.285, seat_z + 0.01),
        ]
        tvs = [sbm.verts.new(p) for p in s_top]
        bvs = [sbm.verts.new(p) for p in s_bot]
        for k in range(3):
            sbm.faces.new((bvs[k], bvs[k + 1], tvs[k + 1], tvs[k]))
        smesh = bpy.data.meshes.new(f"{prefix}_ArmPanel_{sgn}")
        sbm.to_mesh(smesh)
        sbm.free()
        sobj = bpy.data.objects.new(f"{prefix}_ArmPanel_{sgn}", smesh)
        bpy.context.collection.objects.link(sobj)
        smod = sobj.modifiers.new("Solidify", "SOLIDIFY")
        smod.thickness = 0.022
        smod.offset = 0.0
        bpy.ops.object.modifier_apply(modifier=smod.name)
        set_smooth(sobj)
        cube_uv_and_mat(sobj, mats["rattan"], cube_size=0.35)
        parts.append(sobj)

    # 5. Soft Turquoise / Aqua Plush Seat Cushion with crisp piping
    cushion_parts = add_plush_cushion(
        f"{prefix}_SeatCushion",
        sx=0.55,
        sy=0.56,
        sz=0.105,
        loc=(-0.02, 0.0, seat_z + 0.062),
        mat=mats["aqua_linen"],
        piping_mat=mats["white_piping"],
    )
    parts.extend(cushion_parts)

    # 6. Layered Coastal Accent Pillows
    cushion_top = seat_z + 0.115
    if pillow_style == "botanical":
        # Back solid soft-aqua pillow leaning slightly left
        parts.extend(add_pillow(
            f"{prefix}_BackPillow",
            size=(0.36, 0.11, 0.33),
            loc=(0.17, -0.09, cushion_top + 0.16),
            rot=(math.radians(14), 0.0, math.radians(-82)),
            mat=mats["aqua_linen"],
        ))
        # Front white coastal botanical print pillow with aqua fringe
        parts.extend(add_pillow(
            f"{prefix}_AccentPillow",
            size=(0.38, 0.12, 0.36),
            loc=(0.11, 0.04, cushion_top + 0.17),
            rot=(math.radians(18), 0.0, math.radians(-98)),
            mat=mats["pillow_botanical"],
            fringe_mat=mats["aqua_fringe"],
        ))
    else:
        # Back crisp white linen pillow
        parts.extend(add_pillow(
            f"{prefix}_BackPillow",
            size=(0.36, 0.11, 0.33),
            loc=(0.17, 0.08, cushion_top + 0.16),
            rot=(math.radians(14), 0.0, math.radians(-96)),
            mat=mats["white_linen"],
        ))
        # Front stitched-stripe coastal white pillow with aqua fringe
        parts.extend(add_pillow(
            f"{prefix}_AccentPillow",
            size=(0.38, 0.12, 0.36),
            loc=(0.11, -0.04, cushion_top + 0.17),
            rot=(math.radians(18), 0.0, math.radians(-82)),
            mat=mats["pillow_stripe"],
            fringe_mat=mats["aqua_fringe"],
        ))

    # 7. Optional softly draped cream coastal throw blanket over the outer armrest
    if has_throw:
        tbm = bmesh.new()
        u_cnt = 10
        v_cnt = 14
        t_grid = []
        for vi in range(v_cnt + 1):
            vf = vi / v_cnt  # drapes from inside armrest, over top, down outside
            # Cross-section curve over the -Y armrest (y ~ -0.33)
            if vf < 0.25:
                k = vf / 0.25
                yy = -0.20 - k * 0.10
                zz = seat_z + 0.12 + k * 0.145
            elif vf < 0.50:
                k = (vf - 0.25) / 0.25
                yy = -0.30 - k * 0.085
                zz = seat_z + 0.265 + math.sin(k * math.pi) * 0.018 - k * 0.015
            else:
                k = (vf - 0.50) / 0.50
                yy = -0.385 - k * 0.025
                zz = seat_z + 0.25 - k * 0.34
            row_t = []
            for ui in range(u_cnt + 1):
                uf = ui / u_cnt
                xx = -0.17 + uf * 0.30 + math.sin(vf * 7.0 + uf * 5.0) * 0.008
                wave = math.sin(uf * math.pi * 3.0) * 0.009 * (0.3 + vf)
                row_t.append(tbm.verts.new((xx, yy + wave, zz)))
            t_grid.append(row_t)
        for vi in range(v_cnt):
            for ui in range(u_cnt):
                tbm.faces.new((t_grid[vi][ui], t_grid[vi][ui + 1], t_grid[vi + 1][ui + 1], t_grid[vi + 1][ui]))
        tmesh = bpy.data.meshes.new(f"{prefix}_ThrowBlanket")
        tbm.to_mesh(tmesh)
        tbm.free()
        tobj = bpy.data.objects.new(f"{prefix}_ThrowBlanket", tmesh)
        bpy.context.collection.objects.link(tobj)
        tmod = tobj.modifiers.new("Solidify", "SOLIDIFY")
        tmod.thickness = 0.014
        tmod.offset = 0.0
        bpy.ops.object.modifier_apply(modifier=tmod.name)
        set_smooth(tobj)
        cube_uv_and_mat(tobj, mats["throw"], cube_size=0.45)
        parts.append(tobj)

    # Rotate & translate all chair parts cleanly into world_loc with yaw_rad
    # Apply transforms so every mesh is baked in final world position
    bpy.ops.object.select_all(action="DESELECT")
    parent = bpy.data.objects.new(f"{prefix}_Pivot", None)
    bpy.context.collection.objects.link(parent)
    for p in parts:
        p.parent = parent
    parent.rotation_euler = (0.0, 0.0, yaw_rad)
    parent.location = world_loc
    bpy.context.view_layer.update()

    for p in parts:
        world_mat = p.matrix_world.copy()
        p.parent = None
        p.matrix_world = world_mat
        bpy.context.view_layer.objects.active = p
        p.select_set(True)
        bpy.ops.object.transform_apply(location=False, rotation=True, scale=True)
        p.select_set(False)
    bpy.data.objects.remove(parent, do_unlink=True)
    return parts


def build_woven_basket_table(loc, mats):
    """
    Round bulbous woven seagrass/rattan basket side table matching the reference photo:
    - Rounded barrel/urn body with horizontal woven ribs
    - Thick braided rope-coil collar around the top opening
    - Two arched braided handles
    - Recessed woven top tray holding a cute coastal succulent rosette in a white ceramic pot
    """
    bx, by, bz = loc
    parts = []

    # 1. Bulbous basket body via lathe rings
    bm = bmesh.new()
    segs = 32
    # (radius, z_offset) from bottom base up to recessed inner tray
    profile = [
        (0.01, 0.000),
        (0.145, 0.002),
        (0.195, 0.045),
        (0.232, 0.115),
        (0.242, 0.185),
        (0.230, 0.255),
        (0.200, 0.315),
        (0.172, 0.355),  # shoulder
        (0.155, 0.362),  # inner lip
        (0.145, 0.332),  # recessed top floor edge
        (0.01,  0.330),  # center of recessed top
    ]
    rings = []
    for rad, zoff in profile:
        ring = []
        for s in range(segs):
            ang = (s / segs) * math.pi * 2.0
            ring.append(bm.verts.new((bx + math.cos(ang) * rad, by + math.sin(ang) * rad, bz + zoff)))
        rings.append(ring)

    for r_i in range(len(rings) - 1):
        r0 = rings[r_i]
        r1 = rings[r_i + 1]
        for s in range(segs):
            sn = (s + 1) % segs
            bm.faces.new((r0[s], r0[sn], r1[sn], r1[s]))

    bmesh_data = bpy.data.meshes.new("BasketTable_Body")
    bm.to_mesh(bmesh_data)
    bm.free()
    body = bpy.data.objects.new("BasketTable_Body", bmesh_data)
    bpy.context.collection.objects.link(body)
    set_smooth(body)

    # Cylindrical UV mapping so horizontal woven bands wrap seamlessly around the barrel
    body.data.materials.append(mats["basket"])
    uv_layer = body.data.uv_layers.new(name="UVMap")
    for poly in body.data.polygons:
        for li in poly.loop_indices:
            v = body.data.vertices[body.data.loops[li].vertex_index]
            ang = math.atan2(v.co.y - by, v.co.x - bx)
            u = (ang / (math.pi * 2.0)) + 0.5
            vv = (v.co.z - bz) / 0.38
            uv_layer.data[li].uv = (u * 2.0, vv * 1.4)
    parts.append(body)

    # 2. Stacked braided rope-coil rim collar (2 torus rings)
    for idx, (rad, zoff, minor) in enumerate([(0.174, 0.348, 0.018), (0.160, 0.366, 0.016)]):
        bpy.ops.mesh.primitive_torus_add(
            major_radius=rad,
            minor_radius=minor,
            major_segments=32,
            minor_segments=10,
            location=(bx, by, bz + zoff),
        )
        rim = bpy.context.active_object
        rim.name = f"BasketTable_RopeRim_{idx}"
        set_smooth(rim)
        cube_uv_and_mat(rim, mats["rattan_cane"], cube_size=0.25)
        parts.append(rim)

    # 3. Two arched woven handles on opposite sides of the basket rim
    for sgn in (-1, 1):
        h_pts = []
        for k in range(11):
            t = k / 10.0
            ang = (t - 0.5) * 0.95  # arc span around rim
            base_ang = (0.0 if sgn > 0 else math.pi) + ang
            hr = 0.162
            hx = bx + math.cos(base_ang) * hr
            hy = by + math.sin(base_ang) * hr
            hz = bz + 0.362 + math.sin(t * math.pi) * 0.068
            h_pts.append(Vec3((hx, hy, hz)))
        parts.append(add_tube_along_points(f"BasketTable_Handle_{sgn}", h_pts, 0.012, mats["rattan_cane"], segs=8))

    # 4. Small white coastal ceramic dish & succulent rosette nestled in the recessed top
    bpy.ops.mesh.primitive_cylinder_add(vertices=20, radius=0.068, depth=0.055, location=(bx, by, bz + 0.358))
    pot = bpy.context.active_object
    pot.name = "BasketTable_SucculentPot"
    set_smooth(pot)
    cube_uv_and_mat(pot, mats["white_ceramic"], cube_size=0.2)
    parts.append(pot)

    # Layered succulent rosette petals (2 concentric tiers of soft sage-aqua leaves)
    sbm = bmesh.new()
    import mathutils
    tiers = [
        (8, 0.036, 0.055, 0.022, 0.58, 0.392),
        (6, 0.020, 0.044, 0.018, 0.34, 0.405),
        (4, 0.008, 0.030, 0.014, 0.16, 0.415),
    ]
    for count, rad_off, l_len, l_wid, tilt, z_off in tiers:
        for i in range(count):
            ang = (i / count) * math.pi * 2.0 + (0.35 if count == 6 else 0.0)
            lx = bx + math.cos(ang) * rad_off
            ly = by + math.sin(ang) * rad_off
            lz = bz + z_off
            rot_m = (
                mathutils.Matrix.Translation((lx, ly, lz))
                @ mathutils.Matrix.Rotation(ang, 4, 'Z')
                @ mathutils.Matrix.Rotation(tilt, 4, 'Y')
                @ mathutils.Matrix.Diagonal((l_wid, l_wid * 0.85, l_len, 1.0))
            )
            bmesh.ops.create_icosphere(sbm, subdivisions=2, radius=0.5, matrix=rot_m)
    smesh = bpy.data.meshes.new("BasketTable_Succulent")
    sbm.to_mesh(smesh)
    sbm.free()
    sobj = bpy.data.objects.new("BasketTable_Succulent", smesh)
    bpy.context.collection.objects.link(sobj)
    set_smooth(sobj)
    cube_uv_and_mat(sobj, mats["succulent"], cube_size=0.15)
    parts.append(sobj)

    return parts


def build_room5_coastal_seating():
    clear_scene()
    tex = ensure_textures()

    mats = {
        "rattan": make_tex_mat("R5Seat_RattanWeave", tex["rattan"], roughness=0.76, uv_scale=(1.6, 1.6)),
        "rattan_cane": make_solid_mat("R5Seat_RattanCane", (0.76, 0.58, 0.36), roughness=0.68),
        "basket": make_tex_mat("R5Seat_BasketWeave", tex["basket"], roughness=0.80, uv_scale=(1.0, 1.0)),
        "rug": make_tex_mat("R5Seat_CoastalRug", tex["rug"], roughness=0.92, uv_scale=(1.0, 1.0)),
        "aqua_linen": make_tex_mat("R5Seat_AquaLinen", tex["aqua_linen"], roughness=0.86, uv_scale=(2.0, 2.0)),
        "white_linen": make_solid_mat("R5Seat_WhiteLinen", (0.96, 0.97, 0.97), roughness=0.88),
        "white_piping": make_solid_mat("R5Seat_WhitePiping", (0.92, 0.97, 0.98), roughness=0.72),
        "aqua_fringe": make_solid_mat("R5Seat_AquaFringe", (0.44, 0.80, 0.84), roughness=0.85),
        "pillow_botanical": make_tex_mat("R5Seat_PillowBotanical", tex["pillow_botanical"], roughness=0.86, uv_scale=(1.0, 1.0)),
        "pillow_stripe": make_tex_mat("R5Seat_PillowStripe", tex["pillow_stripe"], roughness=0.86, uv_scale=(1.0, 1.0)),
        "throw": make_tex_mat("R5Seat_CreamThrow", tex["throw"], roughness=0.90, uv_scale=(1.2, 1.2)),
        "white_ceramic": make_solid_mat("R5Seat_WhiteCeramic", (0.95, 0.96, 0.95), roughness=0.35),
        "succulent": make_solid_mat("R5Seat_Succulent", (0.46, 0.68, 0.54), roughness=0.52),
    }

    # 1. Coastal Powder-Aqua & White Flatweave Rug (1.62m wide X by 2.36m deep Y, z in [0, 0.014])
    add_rug("Room5Seating_CoastalRug", width=1.62, depth=2.36, thickness=0.014, loc=(0.0, 0.0, 0.007), mat=mats["rug"])

    # 2. Angled Rattan Armchair Pair along East side (+X), facing West (-X) into Room 5
    # Chair 1 (North-East): angled slightly South-West (+22 deg) toward the basket table & conversation partner
    build_rattan_armchair(
        "Room5Seating_ChairN",
        world_loc=(0.24, 0.58, 0.0),
        yaw_rad=math.radians(22),
        mats=mats,
        pillow_style="botanical",
        has_throw=False,
    )

    # Chair 2 (South-East): angled slightly North-West (-22 deg), with cozy cream throw draped on outer arm
    build_rattan_armchair(
        "Room5Seating_ChairS",
        world_loc=(0.24, -0.58, 0.0),
        yaw_rad=math.radians(-22),
        mats=mats,
        pillow_style="stripe",
        has_throw=True,
    )

    # 3. Round Bulbous Woven Basket Side Table centered slightly in front & between the two chairs
    build_woven_basket_table(loc=(-0.28, 0.0, 0.014), mats=mats)

    # Ground entire scene so min Z == 0.0 exactly
    min_z = min(
        min((obj.matrix_world @ v.co).z for v in obj.data.vertices)
        for obj in bpy.data.objects
        if obj.type == "MESH"
    )
    if abs(min_z) > 1e-5:
        for obj in bpy.data.objects:
            if obj.type == "MESH":
                obj.location.z -= min_z

    # Recenter each mesh origin to its geometry bounds so glTF nodes have zero offset-origin warnings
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
    build_room5_coastal_seating()
