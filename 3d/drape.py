"""Stage 1: cut the pattern (size M), sew it on an invisible mannequin and let Blender's cloth solver drape it.
Result: 3d/build/drape.npz, one grid of points per panel. Called by build_jacket.py."""
import bpy
import numpy as np

# Size M from web/lib/designer-model.js, in metres. Only the values marked * are measured by the store; the rest are estimates.
CHEST = 0.305        # * a quarter of the chest: 61 cm laid flat / 2
SHOULDER = 0.24      # * half of across-shoulder 48 cm
BACK = 0.67          # * back length
SLEEVE = 0.65        # * sleeve length with cuff
RIB = 0.068          # waistband and cuff height
NECK_W, NECK_F, NECK_B = 0.088, 0.088, 0.02
DROP = 0.045         # shoulder slope
UNDERARM = -0.315
HEM = -(BACK - RIB)
BAND_Q = 0.262       # a quarter of the relaxed waistband
CUFF_R = 0.035
NS, NA = 26, 30      # rows below and above the underarm
CN, CS = 9, 16       # columns under the neck and under the shoulder
NT, NC, NW = 46, 6, 6  # sleeve, cuff and waistband rows
K = 2 * NA
FRAMES = 90
LIFT = 0.055         # the cuffs ride up this far while the cloth settles, which stacks folds in the sleeve


def smooth(a, b, v):
    t = np.clip((v - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def curve(pts, n):
    """Catmull-Rom through pts, n+1 points equally spaced by length."""
    p = np.array(pts, float)
    p = np.vstack([2 * p[0] - p[1], p, 2 * p[-1] - p[-2]])
    out = []
    for i in range(1, len(p) - 2):
        t = np.linspace(0, 1, 40, endpoint=False)[:, None]
        a, b, c, d = p[i - 1:i + 3]
        out.append(0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3))
    q = np.vstack(out + [p[-2:-1]])
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(q, axis=0), axis=1))]
    w = np.linspace(0, s[-1], n + 1)
    return np.c_[np.interp(w, s, q[:, 0]), np.interp(w, s, q[:, 1])]


def panel(front):
    """Half a body panel as a flat pattern: rows from hem to top, columns from centre to side. x across, z up."""
    nz = -NECK_F if front else -NECK_B
    neck = [(0, nz), (0.03, nz + 0.003), (0.062, nz * 0.62), (0.081, nz * 0.25), (NECK_W, 0)] if front else [(0, nz), (0.04, nz * 0.92), (0.07, nz * 0.55), (NECK_W, 0)]
    top = np.vstack([curve(neck, CN), curve([(NECK_W, 0), (SHOULDER, -DROP)], CS)[1:]])
    inset = 0.212 if front else 0.222
    arm = curve([(CHEST, UNDERARM), (CHEST - 0.045, UNDERARM + 0.016), (inset + 0.008, -0.235), (inset, -0.165), (inset + 0.008, -0.10), (SHOULDER, -DROP)], NA)
    right = np.vstack([np.c_[np.full(NS + 1, CHEST), np.linspace(HEM, UNDERARM, NS + 1)], arm[1:]])
    left = np.c_[np.zeros(NS + NA + 1), np.r_[np.linspace(HEM, UNDERARM, NS + 1), np.linspace(UNDERARM, nz, NA + 1)[1:]]]
    f = np.r_[np.linspace(0, NECK_W / SHOULDER, CN + 1), np.linspace(NECK_W / SHOULDER, 1, CS + 1)[1:]]
    bottom = np.c_[f * CHEST, np.full(len(f), HEM)]
    v = np.linspace(0, 1, NS + NA + 1)[:, None, None]
    u = f[None, :, None]
    return ((1 - v) * bottom[None] + v * top[None] + (1 - u) * left[:, None] + u * right[:, None]
            - ((1 - u) * (1 - v) * bottom[0] + u * (1 - v) * bottom[-1] + (1 - u) * v * top[0] + u * v * top[-1]))


th = np.linspace(0, np.pi / 2, 400)
OVAL = np.c_[0.228 * np.sin(th) ** (2 / 2.5), 0.140 * np.cos(th) ** (2 / 2.5)]
ARC = np.r_[0, np.cumsum(np.linalg.norm(np.diff(OVAL, axis=0), axis=1))]
OVAL *= CHEST / ARC[-1]
ARC *= CHEST / ARC[-1]


def wrap(p, side, taper):
    """Bends a flat panel round the chest. side: -1 front, 1 back. taper: pull the hem in to the waistband."""
    x, z = p[..., 0], p[..., 1]
    X, Y = np.interp(x, ARC, OVAL[:, 0]), np.interp(x, ARC, OVAL[:, 1])
    line = np.where(x < NECK_W, 0, -DROP * (x - NECK_W) / (SHOULDER - NECK_W))
    h = np.interp(x, [0, SHOULDER], [0.29, 0.15])
    f = np.sqrt(1 - (1 - np.clip((line - z) / h, 0, 1)) ** 2)
    k = 1 - (1 - BAND_Q / CHEST) * smooth(HEM + 0.05, HEM, z) if taper else 1
    return np.stack([(x * (1 - f) + X * f) * k, side * Y * f * k, z], -1)


def arm(t):
    """Centre line of the arm: out from the shoulder, then hanging, elbow slightly forward. Offset from the armhole centre, direction."""
    ts = np.linspace(0, 1, 201)
    a = np.radians(36 - 30 * smooth(0.05, 0.75, ts))
    d = np.stack([np.sin(a), -0.20 * smooth(0.3, 1, ts), -np.cos(a)], -1)
    d /= np.linalg.norm(d, axis=1)[:, None]
    p = np.vstack([[0, 0, 0], np.cumsum((d[1:] + d[:-1]) / 2, axis=0) / 200])
    f = lambda q: np.array([np.interp(t, ts, q[:, i]) for i in range(3)])
    return f(p), f(d) / np.linalg.norm(f(d))


def sleeve(loop, rest):
    """Tube from the armhole loop (K+1 points, starting at the underarm, up the front) to the wrist."""
    c0 = loop[:-1].mean(0)
    length = 0.485 + LIFT
    a = 2 * np.pi * np.arange(K + 1) / K
    rows = []
    for t in np.linspace(0, 1, NT + 1):
        r = np.interp(t, [0, 0.35, 0.65, 1], [0.082, 0.078, 0.071, 0.060])
        if not rest:
            r = r + (CUFF_R - r) * smooth(0.93, 1, t)
        p, d = arm(t)
        y1 = np.cross(d, [1, 0, 0])
        y1 /= -np.linalg.norm(y1) * np.sign(y1[1])
        x1 = np.cross(y1, d)
        x1 *= np.sign(x1[0])
        ring = c0 + p * length - r * np.cos(a)[:, None] * x1 + r * np.sin(a)[:, None] * y1
        w = smooth(0, 0.36, t)
        rows.append((1 - w) * (loop + p * length) + w * ring)
    rows[0] = loop.copy()
    return np.array(rows)


def shapes(rest):
    f2, b2 = panel(True), panel(False)
    f, b = wrap(f2, -1, not rest), wrap(b2, 1, not rest)
    if rest:  # extra length below the underarm makes the body blouse over the waistband
        for g in (f, b):
            g[..., 2] = np.where(g[..., 2] < UNDERARM, UNDERARM + (g[..., 2] - UNDERARM) * 1.06, g[..., 2])
    s = sleeve(np.vstack([f[NS:, -1], b[NS:-1, -1][::-1]]), rest)
    out = {}
    for n, m in (('L', 1), ('R', -1)):  # wearer's left is +x
        M = np.array([m, 1, 1])
        out['front' + n], out['back' + n], out['sleeve' + n] = f * M, b * M, s * M
        end, ax = s[-1], arm(1)[1]
        out['cuff' + n] = np.array([end + ax * RIB * t + (end - end[:-1].mean(0)) * 0.06 * np.sin(np.pi * t) for t in np.linspace(0, 1, NC + 1)]) * M
        for side, g in (('F', f), ('B', b)):
            h = g[0]
            out['band' + side + n] = np.array([h * (1 + 0.012 * np.sin(np.pi * t)) * [1, 1, 0] + [0, 0, h[0, 2] - RIB * t] for t in np.linspace(0, 1, NW + 1)]) * M
    return out


def tube(name, rows, n=48):
    """Mannequin part: rows of (centre, half width, half depth)."""
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    c, s = np.cos(a), np.sin(a)
    e = 2 / 2.3
    v = np.concatenate([np.array(p) + np.c_[w * np.sign(c) * abs(c) ** e, q * np.sign(s) * abs(s) ** e, 0 * a] for p, w, q in rows])
    f = [(i * n + j, i * n + (j + 1) % n, (i + 1) * n + (j + 1) % n, (i + 1) * n + j) for i in range(len(rows) - 1) for j in range(n)]
    f += [tuple(range(n))[::-1], tuple(range((len(rows) - 1) * n, len(rows) * n))]
    me = bpy.data.meshes.new(name)
    me.from_pydata(v.tolist(), [], f)
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    ob.modifiers.new('hit', 'COLLISION')
    ob.collision.thickness_outer = 0.004
    ob.collision.cloth_friction = 12
    return ob


def drape(path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    start, rest = shapes(False), shapes(True)
    names = list(start)
    pts = np.concatenate([start[n].reshape(-1, 3) for n in names])
    rpts = np.concatenate([rest[n].reshape(-1, 3) for n in names])
    _, first, inv = np.unique(np.round(pts, 5), axis=0, return_index=True, return_inverse=True)
    inv = inv.ravel()
    ids, at = {}, 0
    for n in names:
        r, c = start[n].shape[:2]
        ids[n] = inv[at:at + r * c].reshape(r, c)
        at += r * c
    V, R = pts[first], rpts[first]
    faces = []
    for n in names:
        g = ids[n]
        q = np.stack([g[:-1, :-1], g[:-1, 1:], g[1:, 1:], g[1:, :-1]], -1).reshape(-1, 4)
        if (n[-1] == 'R') ^ n.startswith(('back', 'bandB', 'sleeve', 'cuff')) ^ n.startswith('band'):
            q = q[:, ::-1]
        faces += q.tolist()
    faces = [f for f in faces if len(set(f)) == 4]
    rng = np.random.default_rng(7)  # a little unevenness, so the two sides do not fold alike
    pin = np.zeros(len(V))
    for n in names:
        if n.startswith(('band', 'cuff')):
            pin[ids[n]] = 1
        if n.startswith(('front', 'back')):
            pin[ids[n][-1, :CN + 1]] = 1
    V = V + rng.normal(0, 0.0012, V.shape) * (pin == 0)[:, None]
    me = bpy.data.meshes.new('drape')
    me.from_pydata(V.tolist(), [], faces)
    ob = bpy.data.objects.new('drape', me)
    bpy.context.collection.objects.link(ob)
    ob.shape_key_add(name='Basis')
    key = ob.shape_key_add(name='rest')
    key.data.foreach_set('co', R.astype(np.float32).ravel())
    key.value = 0
    move = np.zeros_like(V)
    up = arm(1)[1] * -LIFT
    for n in names:
        if n.startswith('cuff'):
            move[ids[n]] = up * [1 if n[-1] == 'L' else -1, 1, 1]
        if n.startswith('band'):
            move[ids[n]] = [0, 0, 0.012]
    lift = ob.shape_key_add(name='lift')
    lift.data.foreach_set('co', (V + move).astype(np.float32).ravel())
    for fr, val in ((1, 0), (45, 1)):
        lift.value = val
        lift.keyframe_insert('value', frame=fr)
    ob.vertex_groups.new(name='pin').add([int(i) for i in np.nonzero(pin)[0]], 1, 'REPLACE')

    tube('torso', [((0, 0, -0.80), .150, .095), ((0, 0, -0.63), .166, .100), ((0, 0, -0.56), .172, .108), ((0, 0, -0.45), .176, .108), ((0, -0.004, -0.28), .204, .128),
                   ((0, 0, -0.17), .204, .116), ((0, 0.002, -0.10), .204, .088), ((0, 0.003, -0.064), .190, .062), ((0, 0.003, -0.037), .145, .048), ((0, 0.0, -0.016), .098, .046), ((0, 0, 0.02), .060, .050), ((0, 0, 0.12), .055, .052)])
    for m in (1, -1):
        c = start['sleeve' + ('L' if m > 0 else 'R')][:, :-1].mean(1)
        rows = [((c[i][0], c[i][1], c[i][2]), q, q) for i, q in ((13, .066), (18, .060), (26, .051), (34, .046), (40, .041), (43, .037), (46, .030))]
        rows = [((m * .170, 0, -.060), .02, .02), ((m * .188, 0, -.070), .042, .042), ((m * .205, 0, -.092), .058, .060), ((m * .225, 0, -.130), .064, .070), ((m * .248, 0, -.18), .066, .072)] + rows
        tube('arm%d' % m, rows[::-1], 32)  # bottom to top, or the faces point inwards and suck the sleeve in

    cl = ob.modifiers.new('cloth', 'CLOTH')
    s, col = cl.settings, cl.collision_settings
    s.quality, s.mass, s.time_scale = 7, 0.5, 1.0
    s.tension_stiffness = s.compression_stiffness = 35
    s.shear_stiffness, s.bending_stiffness = 12, 6
    s.tension_damping = s.compression_damping = 12
    s.shear_damping, s.bending_damping, s.air_damping = 8, 1.5, 3
    s.vertex_group_mass = 'pin'
    s.rest_shape_key = key
    col.collision_quality, col.distance_min = 3, 0.004
    col.use_self_collision = False
    cl.point_cache.frame_end = FRAMES
    sc = bpy.context.scene
    sc.frame_end = FRAMES
    sc.gravity = (0, 0, -9.81)
    out = np.empty(len(V) * 3, np.float32)
    old = V
    for f in range(1, FRAMES + 1):
        sc.frame_set(f)
        ev = ob.evaluated_get(bpy.context.evaluated_depsgraph_get())
        ev.data.vertices.foreach_get('co', out)
        new = out.reshape(-1, 3).copy()
        if f % 10 == 0:
            print('drape frame', f, 'moved max %.1f mm' % (np.linalg.norm(new - old, axis=1).max() * 1000), flush=True)
        old = new
    # one pass of welded smoothing takes out solver jitter, not folds
    e = np.array([k.vertices[:] for k in me.edges])
    for _ in range(2):
        acc, cnt = np.zeros_like(new), np.zeros(len(new))
        for a, b in ((0, 1), (1, 0)):
            np.add.at(acc, e[:, a], new[e[:, b]])
            np.add.at(cnt, e[:, a], 1)
        new = np.where((pin == 1)[:, None], new, 0.5 * new + 0.5 * acc / cnt[:, None])
    np.savez(path, **{n: new[ids[n]] for n in names})
