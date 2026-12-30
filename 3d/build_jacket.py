"""Builds the Seam & Crest varsity jacket. Run through build.ps1, or:
  blender -b --factory-startup -P build_jacket.py -- [--drape] [--bake] [--quick]
--drape repeats the cloth simulation, --bake the ambient occlusion map, --quick draft pictures in build/. On the saved .blend, --render N makes studio picture N.
Everything is in metres, size M, front facing -Y; wearer's left is +X."""
import math
import os
import sys
import bpy
import numpy as np
from mathutils import Vector
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import drape as D  # noqa: E402
from drape import smooth  # noqa: E402

BUILD, WEB = os.path.join(HERE, 'build'), os.path.join(HERE, '..', 'web', 'public', '3d')
DRAPE = os.path.join(BUILD, 'drape.npz')
ATLAS = 2.0  # one UV unit is 2 m of cloth on every panel, so a fabric tile has the same size everywhere
ARGS = sys.argv[sys.argv.index('--') + 1:] if '--' in sys.argv else []


# ---------- surfaces ----------
def cubic(G, x, axis):
    """Catmull-Rom along one axis of a grid at fractional indices x (1D); ends run on straight."""
    G = np.moveaxis(G, axis, 0)
    G = np.concatenate([2 * G[:1] - G[1:2], G, 2 * G[-1:] - G[-2:-1]])
    i = np.clip(np.floor(x).astype(int), 0, len(G) - 4)
    t = (x - i).reshape((-1,) + (1,) * (G.ndim - 1))
    a, b, c, d = G[i], G[i + 1], G[i + 2], G[i + 3]
    r = 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t ** 2 + (3 * b - a - 3 * c + d) * t ** 3)
    return np.moveaxis(r, 0, axis)


class Patch:
    """A draped panel: 3D grid G and its flat pattern F (metres in the UV chart), both rows x columns."""
    def __init__(self, G, F, centre):
        self.G, self.F = G, F
        r, c = G.shape[:2]
        n = self.raw(np.arange(r), np.arange(c))
        self.sign = np.sign((n * (G - centre)).sum())
        self.N = n * self.sign

    def raw(self, v, u):
        h = 0.35
        a = cubic(cubic(self.G, v, 0), u + h, 1) - cubic(cubic(self.G, v, 0), u - h, 1)
        b = cubic(cubic(self.G, v + h, 0), u, 1) - cubic(cubic(self.G, v - h, 0), u, 1)
        n = np.cross(a, b)
        return n / np.maximum(np.linalg.norm(n, axis=-1, keepdims=True), 1e-12)

    def grid(self, v, u):
        v, u = np.asarray(v, float), np.asarray(u, float)
        return cubic(cubic(self.G, v, 0), u, 1), self.raw(v, u) * self.sign, cubic(cubic(self.F, v, 0), u, 1)

    def points(self, v, u):
        """Same for a list of single points."""
        o = [self.grid([a], [b]) for a, b in zip(v, u)]
        return tuple(np.array([x[k][0, 0] for x in o]) for k in range(3))


def spread(total, step, near, far, fine=(0, .0012, .0026, .0045, .0060, .0075, .011)):
    """Distances along an edge-to-edge line, dense near the ends that are seams."""
    a = list(fine) if near else [0]
    b = [total - x for x in fine][::-1] if far else [total]
    n = max(1, round((b[0] - a[-1]) / step))
    return np.array(a + list(np.linspace(a[-1], b[0], n + 1)[1:-1]) + b)


def arc(P, axis):
    d = np.linalg.norm(np.diff(P, axis=axis), axis=-1)
    z = np.zeros_like(np.take(d, [0], axis))
    s = np.concatenate([z, np.cumsum(d, axis)], axis)
    return s, np.take(s, [-1], axis) - s


def roll(e, r):
    return np.sqrt(1 - (1 - np.clip(e / r, 0, 1)) ** 2)


# ---------- objects ----------
MATS = {}
ATTR = {}


def quads(r, c, flip=False):
    i = np.arange(r * c).reshape(r, c)
    q = np.stack([i[:-1, :-1], i[:-1, 1:], i[1:, 1:], i[1:, :-1]], -1).reshape(-1, 4)
    return q[:, ::-1] if flip else q


def emit(name, parts, mat, band=None):
    """parts: list of (points, chart metres, faces). One named object, one material slot, one UV map."""
    P = np.concatenate([p[0].reshape(-1, 3) for p in parts])
    U = np.concatenate([p[1].reshape(-1, 2) for p in parts]) / ATLAS
    faces, at = [], 0
    for p in parts:
        faces += [tuple(int(k) + at for k in f) for f in p[2]]
        at += p[0].reshape(-1, 3).shape[0]
    me = bpy.data.meshes.new(name)
    me.from_pydata(P.tolist(), [], faces)
    uv = me.uv_layers.new(name='UVMap')
    li = np.empty(len(me.loops), int)
    me.loops.foreach_get('vertex_index', li)
    uv.data.foreach_set('uv', U[li].astype(np.float32).ravel())
    if band is not None:
        a = me.attributes.new('_BAND', 'FLOAT', 'POINT')
        a.data.foreach_set('value', np.concatenate([b.ravel() for b in band]).astype(np.float32))
    me.shade_smooth()
    ob = bpy.data.objects.new(name, me)
    bpy.context.collection.objects.link(ob)
    me.materials.append(MATS[mat])
    return ob


def outward(P, N, r, c):
    """Do quads(r, c) already face along N?"""
    a, b = P[:-1, 1:] - P[:-1, :-1], P[1:, :-1] - P[:-1, :-1]
    return (np.cross(a, b) * N[:-1, :-1]).sum() > 0


def shell(p, v, u, th, seams, base=0, edge=.0045, stitch=(), origin=(0, 0), tuck=False):
    """Outer face of a panel: cloth of thickness th that rolls into its seams. seams: bottom, top, left, right."""
    P, N, F = p.grid(v, u)
    sv, tv = arc(P, 0)
    su, tu = arc(P, 1)
    off = np.ones(P.shape[:2])
    for on, e in zip(seams, (sv, tv, su, tu)):
        if on:
            off = np.minimum(off, roll(e, edge))
    off = off * th
    for k, d in stitch:
        off = off - .0007 * np.exp(-(((sv, tv, su, tu)[k] - d) / .0013) ** 2)
    off = off + (base(F) if callable(base) else base)
    if tuck:  # the free edge folds back under itself
        off[:, 0] -= .0022
    r, c = P.shape[:2]
    return P + N * off[..., None], F + origin, quads(r, c, not outward(P, N, r, c))


def conform(p, find, A, B, off, origin, back=None):
    """Lays a small piece on a panel. A, B: pattern position of its grid points; find: pattern to grid index."""
    v, u = find(A.ravel(), B.ravel())
    P, N, F = p.points(v, u)
    P = (P + N * off.ravel()[:, None]).reshape(A.shape + (3,))
    N = N.reshape(P.shape)
    r, c = A.shape
    return P, F.reshape(A.shape + (2,)) * 0 + np.stack([A, B], -1) + origin, quads(r, c, not outward(P, N, r, c))


def stitches(P, N, pitch=.0043, length=.0031, w=.00034, h=.0004):
    """Runs a seam of real thread along a line: one small spindle per stitch."""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    n = max(1, int(s[-1] / pitch))
    at = (np.arange(n) + .5) * s[-1] / n
    f = lambda X, q: np.stack([np.interp(q, s, X[:, i]) for i in range(3)], -1)
    a, b, m, k = f(P, at - length / 2), f(P, at + length / 2), f(P, at), f(N, at)
    k /= np.linalg.norm(k, axis=1)[:, None]
    t = np.cross(b - a, k)
    t /= np.linalg.norm(t, axis=1)[:, None]
    V = np.stack([a - k * .0004, m + t * w, m + k * h, m - t * w, b - k * .0004], 1)
    i = np.arange(n)[:, None] * 5
    q = np.concatenate([i + np.array(x) for x in ((0, 1, 2), (0, 2, 3), (4, 2, 1), (4, 3, 2))])
    return V, np.tile([[1.93, .10]], (n * 5, 1)).reshape(n, 5, 2), q


def along(p, edge, d, a, b, off, n=160):
    """Line on a panel at distance d inside an edge (0 bottom, 1 top, 2 left, 3 right) from index a to b."""
    r, c = p.G.shape[:2]
    k = np.linspace(a, b, n)
    Q = []
    for x in k:
        if edge > 1:
            u0, s = (0, 1) if edge == 2 else (c - 1, -1)
            g = p.grid([x], [u0, u0 + s])[0][0]
            Q.append((x, u0 + s * d / np.linalg.norm(g[1] - g[0])))
        else:
            v0, s = (0, 1) if edge == 0 else (r - 1, -1)
            g = p.grid([v0, v0 + s], [x])[0][:, 0]
            Q.append((v0 + s * d / np.linalg.norm(g[1] - g[0]), x))
    P, N, _ = p.points(*np.array(Q).T)
    return P + N * off, N


def sweep(line, up, prof, name_uv, ends=(True, True)):
    """Folded rib: carries a profile [(height 0..1, side offset)] along a line."""
    P, T, H, N, S = line
    pts = np.stack([P + up[:, None] * 0 + H * (S[:, None] * h) + N * o for h, o in prof])
    return pts


# ---------- panels from the drape ----------
def load():
    d = dict(np.load(DRAPE))
    for k in d:
        d[k] = d[k].astype(float)
    f2, b2 = D.panel(True), D.panel(False)
    flip = lambda g: g[:, :0:-1]
    neg = f2 * [-1, 1], b2 * [-1, 1]
    front = Patch(np.concatenate([flip(d['frontR']), d['frontL']], 1), np.concatenate([flip(neg[0]), f2], 1), np.array([0, 0, -.3]))
    back = Patch(np.concatenate([flip(d['backR']), d['backL']], 1), np.concatenate([flip(neg[1]), b2], 1) * [-1, 1], np.array([0, 0, -.3]))
    out = {'front': front, 'back': back}
    rest = D.shapes(True)
    for s, m in (('L', 1), ('R', -1)):
        G, R = d['sleeve' + s], rest['sleeveL']
        t = np.linspace(0, 1, D.NT + 1)
        rad = np.interp(t, [0, .35, .65, 1], [.082, .078, .071, .060])
        y = -arc(R, 0)[0][-1:] + arc(R, 0)[0]
        F = np.stack([m * (np.arange(D.K + 1) / D.K - .5)[None] * (2 * np.pi * rad[:, None]) * np.ones_like(y), -y - y[:, D.K // 2].min() * -1 * 0], -1)
        F[..., 1] = -(y - y[0, D.K // 2])
        out['sleeve' + s] = Patch(G, F, G[:, :-1].mean(1, keepdims=True))
        C = d['cuff' + s]
        out['cuff' + s] = C
    out['band'] = np.concatenate([d['bandFL'], d['bandBL'][:, -2::-1], d['bandBR'][:, 1:], d['bandFR'][:, -2:0:-1]], 1)
    return out


COLS = np.r_[np.linspace(0, D.NECK_W / D.SHOULDER, D.CN + 1), np.linspace(D.NECK_W / D.SHOULDER, 1, D.CS + 1)[1:]] * D.CHEST
MID = D.CN + D.CS  # column of the centre line in the joined front and back grids


def col(x):
    """Pattern x to column, below the underarm."""
    x = np.asarray(x, float)
    return MID + np.sign(x) * np.interp(abs(x), COLS, np.arange(len(COLS)))


def low(x, z):
    """Pattern to grid index for the straight part of a body panel, below the underarm."""
    return (np.asarray(z) - D.HEM) / (D.UNDERARM - D.HEM) * D.NS, col(x)


ORIGIN = {'front': (.33, 1.96), 'back': (.98, 1.96), 'sleeveL': (1.57, 1.96), 'sleeveR': (1.57, 1.30), 'liningF': (.33, 1.31), 'liningB': (.98, 1.31),
          'band': (.56, .66), 'cuffL': (.16, .47), 'cuffR': (.42, .47), 'collar': (.86, .47), 'pocketL': (.10 - .205, .27 + .455), 'pocketR': (.30 + .205, .27 + .455),
          'sleeveLiningL': (1.57, .66), 'sleeveLiningR': (1.02, .30)}
LAP, LIFT = .015, .0024  # how far the left front laps over the right, and how much it stands up
TH, THS = .0026, .0024


def lapped(side):
    s = 1 if side == 'L' else -1
    return lambda F: (LIFT if s > 0 else -.0012) * (1 - smooth(.022, .055, s * F[..., 0]))


def rows_of(p, c, step, fine=True):
    s = arc(p.G[:, c][:, None], 0)[0][:, 0]
    return np.interp(spread(s[-1], step, fine, fine), s, np.arange(len(s)))


def body(p, step, detail=True):
    parts = {}
    v = rows_of(p['front'], MID + 6, step, detail)
    x0 = lambda a, b: np.interp(a + spread(b - a, step, detail, detail), COLS, np.arange(len(COLS)))
    e = spread(D.CHEST + LAP, step, detail, detail) - LAP
    parts['L'] = v, col(np.where(abs(e) < 1e-9, 1e-9, e))
    e = spread(D.CHEST + .012, step, False, detail) - .012
    parts['R'] = v, col(-np.where(abs(e) < 1e-9, 1e-9, e))[::-1]
    e = spread(2 * D.CHEST, step, detail, detail) - D.CHEST
    parts['B'] = rows_of(p['back'], MID + 6, step, detail), col(np.where(abs(e) < 1e-9, 1e-9, e))
    return parts


def rib_loop(G, n_per_m, a0, a1):
    """Closed rib band (waistband, cuff). G: rows x columns without the repeated column. a0, a1: start and end in metres past the seam."""
    r, c = G.shape[:2]
    W = np.concatenate([G, G, G], 1)
    s = arc(W[r // 2][None], 1)[0][0]
    L = s[2 * c] - s[c]
    x = np.linspace(s[c] + a0, s[c] + L + a1, int((L + a1 - a0) * n_per_m) + 1)
    u = np.interp(x, s, np.arange(3 * c))
    p = Patch(W, np.zeros(W.shape[:2] + (2,)), W.mean((0, 1)))
    return p, u, x - s[c], L


def rib(p, u, x, L, h, th, lap, origin):
    r = p.G.shape[0] - 1
    seq = [(0, -1), (.012, 0), (.03, .6), (.06, .9)] + [(k, 1) for k in np.linspace(.14, .93, 9)] + [(.975, .8), (1, .25), (1, -.35), (.97, -.9)] + [(k, -1) for k in np.linspace(.85, 0, 4)]
    pos, uv, bnd = [], [], []
    run = 0
    for i, (k, o) in enumerate(seq):
        P, N, _ = p.grid([k * r], u)
        lift = LIFT * (1 - smooth(.02, .055, x)) - .0014 * smooth(L - .055, L - .02, x) if lap else 0 * x
        pos.append(P[0] + N[0] * ((th * o + th) / 1 * .5 + lift + (.0012 * math.sin(math.pi * k) if o > 0 else 0))[:, None])
        if i:
            run += abs(k - seq[i - 1][0]) * h + abs(o - seq[i - 1][1]) * th * .5
        uv.append(np.stack([x - L / 2, np.full(len(x), -run)], -1))
        bnd.append(np.full(len(x), k))
    P = np.array(pos)
    N = p.grid([r / 2], u)[1].repeat(len(seq), 0)
    return (P, np.array(uv) + origin, quads(*P.shape[:2], not outward(P[:8], N[:8], 8, len(u)))), np.array(bnd)


def neckline(p, n=150):
    """Smoothed neck seam from centre front over the wearer's left shoulder, round the back, to centre front again."""
    f, b = p['front'].G[-1], p['back'].G[-1]
    c = D.CN
    P = np.concatenate([f[MID:MID + c + 1], b[MID - c:MID + c][::-1][:0], b[MID + c - 1:MID - c:-1], f[MID - c:MID + 1]])
    s = arc(P[None], 1)[0][0]
    q = np.linspace(0, s[-1], n)
    P = np.stack([np.interp(q, s, P[:, i]) for i in range(3)], -1)
    for _ in range(14):
        P[1:-1] = .5 * P[1:-1] + .25 * (P[:-2] + P[2:])
    return P, q


def frame(P, lean):
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    c = np.array([0, -.03, 0])
    inward = (c - P) * [1, 1, 0]
    inward /= np.linalg.norm(inward, axis=1)[:, None]
    H = np.array([0, 0, 1.]) + inward * lean[:, None]
    H -= T * (H * T).sum(1)[:, None]
    H /= np.linalg.norm(H, axis=1)[:, None]
    N = np.cross(T, H)
    N *= np.sign((N * -inward).sum())
    return T, H, N


def standup(p, h=.064, end=.30, reach=.085, th=.0055, origin=ORIGIN['collar'], shift=0):
    P, s = neckline(p)
    L = s[-1]
    q = np.minimum(s, L - s)
    T, H, N = frame(P, np.interp(q, [0, .10, L / 2], [-.22, .10, .30]))
    H = np.array([np.convolve(np.pad(H[:, i], 6, 'edge'), np.ones(13) / 13, 'valid') for i in range(3)]).T
    height = h * (end + (1 - end) * smooth(0, reach, q)) * (.72 + .28 * roll(q, .008))
    top = P + H * height[:, None]  # the free edge of a knitted collar runs smoother than the seam under it
    k = np.hanning(43) / np.hanning(43).sum()
    soft = np.stack([np.convolve(np.pad(top[:, i], 21, 'reflect', reflect_type='odd'), k, 'valid') for i in range(3)], -1)
    H = (top + (soft - top) * smooth(.03, .09, q)[:, None] - P) / height[:, None]
    lift = np.where(s < L / 2, 1, -1) * .0016 * (1 - smooth(.01, .05, q))
    seq = [(-.05, .3), (.03, .85)] + [(k, 1) for k in np.linspace(.12, .90, 9)] + [(.965, .78), (1, 0), (.965, -.78)] + [(k, -1) for k in np.linspace(.88, .12, 6)] + [(-.10, -.8)]
    pos, uv, bnd, run = [], [], [], 0
    for i, (k, o) in enumerate(seq):
        bow = .0035 * math.sin(math.pi * np.clip(k, 0, 1))
        pos.append(P + H * (height * k)[:, None] + N * (o * th / 2 * (.35 + .65 * roll(q, .006)) + bow + lift + .0015 + shift)[:, None])
        if i:
            run += abs(k - seq[i - 1][0]) * h + abs(o - seq[i - 1][1]) * th / 2
        uv.append(np.stack([s - L / 2, np.full(len(s), -run)], -1))
        bnd.append(np.full(len(s), np.clip(k, 0, 1)))
    A = np.array(pos)
    M = np.broadcast_to(N, A.shape)
    return (A, np.array(uv) + origin, quads(*A.shape[:2], not outward(A[:8], M[:8], 8, len(s)))), np.array(bnd)


PROFILE = ((0, .0044), (.0026, .0042), (.0046, .0035), (.0057, .0025), (.0063, .0027), (.0073, .0026), (.0080, .0017), (.0083, -.0006))


def snap(P, N, n=20, k=1.0):
    """Press-stud cap."""
    N = N / np.linalg.norm(N)
    x = np.cross([0, 0, 1.], N)
    x /= np.linalg.norm(x)
    y = np.cross(N, x)
    a = np.linspace(0, 2 * np.pi, n, endpoint=False)
    V = [P + N * PROFILE[0][1] * k]
    for r, h in PROFILE[1:]:
        V += list(P + N * h * k + r * k * (np.cos(a)[:, None] * x + np.sin(a)[:, None] * y))
    f = [(0, 1 + i, 1 + (i + 1) % n) for i in range(n)]
    for j in range(len(PROFILE) - 2):
        f += [(1 + j * n + i, 1 + (j + 1) * n + i, 1 + (j + 1) * n + (i + 1) % n, 1 + j * n + (i + 1) % n) for i in range(n)]
    V = np.array(V)
    uv = np.stack([(V - P) @ x, (V - P) @ y], -1) + [1.93, .20]
    return V, uv, f


def spots(p):
    """Where the snaps sit: six on the body, one on the waistband."""
    z = np.linspace(-.118, D.HEM + .045, 6)
    f = p['front']
    zc = f.F[:, MID, 1]
    P, N, _ = f.points(np.interp(z, zc, np.arange(len(zc))), np.full(6, MID + .02))
    return P + N * (TH + LIFT - .0004), N


def slash(p, m, origin):
    """Slanted welt pocket: a raised leather strip, and its row of stitches on the body."""
    ln, w = .165, .024
    a = spread(ln, .007, True, True, (0, .0008, .002, .0035))
    b = spread(w, .003, True, True, (0, .0008, .002, .0035))
    A, B = np.meshgrid(a - ln / 2, b - w / 2)
    e = np.minimum(np.minimum(a, ln - a)[None], np.minimum(b, w - b)[:, None])
    off = .0014 + .0040 * roll(e, .0032) - .0005 * np.exp(-((e - .0045) / .0012) ** 2)
    t = math.radians(20)
    turn = lambda q, r: (m * (.205 - q * math.sin(t) + r * math.cos(t)), -.455 + q * math.cos(t) + r * math.sin(t))
    strip = conform(p, low, *turn(A, B), off, origin)
    q, r = ln / 2 + .006, w / 2 + .006
    ring = np.array([(-q, -r), (q, -r), (q, r), (-q, r), (-q, -r)])
    c = np.concatenate([np.linspace(ring[i], ring[i + 1], 40) for i in range(4)])
    P, N, _ = p.points(*low(*turn(c[:, 0], c[:, 1])))
    return strip, stitches(P + N * (TH + .0001), N)


def core(p, step=.0085):
    s = body(p, step)
    fr, bk = p['front'], p['back']
    out = {}
    out['body_front_L'] = emit('body_front_L', [shell(fr, *s['L'], TH, (1, 1, 1, 1), lapped('L'), stitch=((0, .006), (2, .006), (3, .006)), origin=ORIGIN['front'], tuck=True)], 'body')
    out['body_front_R'] = emit('body_front_R', [shell(fr, *s['R'], TH, (1, 1, 1, 0), lapped('R'), stitch=((0, .006), (2, .006)), origin=ORIGIN['front'])], 'body')
    out['body_back'] = emit('body_back', [shell(bk, *s['B'], TH, (1, 1, 1, 1), stitch=((0, .006), (2, .006), (3, .006)), origin=ORIGIN['back'])], 'body')
    for m in 'LR':
        q = p['sleeve' + m]
        v = np.interp(spread(1, .0085 / .58, False, False), [0, 1], [0, D.NT])
        ln = arc(q.G[:, D.K // 2][:, None], 0)[0][:, 0]
        v = np.interp(spread(ln[-1], step, True, True), ln, np.arange(len(ln)))
        u = spread(.47, step, True, True) / .47 * D.K
        emit('sleeve_' + m, [shell(q, v, u, THS, (1, 1, 1, 1), stitch=((1, .006),), origin=ORIGIN['sleeve' + m])], 'sleeve')
        v2 = np.linspace(0, D.NT * .8, 18)  # stops short of the cuff, where the folds are too tight for a second layer
        emit('lining_sleeve_' + m, [flipf(shell(q, v2, np.linspace(0, D.K, 25), 0, (0, 0, 0, 0), -.006, origin=ORIGIN['sleeveLining' + m]))], 'lining')
        C = p['cuff' + m][:, :-1]
        g, uu, x, L = rib_loop(C, 260, 0, 0)
        part, b = rib(g, uu, x, L, D.RIB, .0042, False, ORIGIN['cuff' + m])
        emit('cuff_' + m, [part], 'knit', [b])
    g, uu, x, L = rib_loop(p['band'], 190, -LAP, .012)
    part, b = rib(g, uu, x + 0, L, D.RIB, .0046, True, ORIGIN['band'])
    emit('waistband', [part], 'knit', [b])
    part, b = standup(p)
    emit('collar_standup', [part], 'knit', [b])
    t = body(p, .017, False)
    emit('lining_front_L', [flipf(shell(fr, *t['L'], 0, (0, 0, 0, 0), lambda F: lapped('L')(F) - .0042, origin=ORIGIN['liningF']))], 'lining')
    emit('lining_front_R', [flipf(shell(fr, *t['R'], 0, (0, 0, 0, 0), lambda F: lapped('R')(F) - .0042, origin=ORIGIN['liningF']))], 'lining')
    emit('lining_back', [flipf(shell(bk, *t['B'], 0, (0, 0, 0, 0), -.0042, origin=ORIGIN['liningB']))], 'lining')
    P, N = spots(p)
    bandp = g.grid([D.NW * .5], [np.interp(0, x, uu)])
    P, N = np.vstack([P, bandp[0][0] + bandp[1][0] * (.0046 + LIFT + .0004)]), np.vstack([N, bandp[1][0]])
    emit('buttons', [snap(a, b) for a, b in zip(P, N)], 'button')
    thread = {'front_L': [], 'front_R': [], 'back': [], 'hem': [], 'placket': []}
    for m, k in (('L', 1), ('R', -1)):
        strip, st = slash(fr, k, ORIGIN['pocket' + m])
        emit('pocket_slash_' + m, [strip], 'pocket')
        thread['pocket_slash_' + m] = [st]
        r, c = fr.G.shape[:2]
        side = 3 if m == 'L' else 2
        neck = MID + k * (D.CN + .6), MID + k * (MID - .4)
        thread['front_' + m] += [stitches(*along(fr, side, .006, D.NS + 1, r - 1.6, TH)), stitches(*along(fr, 1, .006, *neck, TH))]
        thread['hem'].append(stitches(*along(fr, 0, .006, MID + k * .9, MID + k * MID, TH)))
        thread['back'] += [stitches(*along(bk, side, .006, D.NS + 1, r - 1.6, TH)), stitches(*along(bk, 1, .006, *neck, TH))]
        thread['sleeve_' + m] = [stitches(*along(p['sleeve' + m], 1, .006, .2, D.K - .2, THS, 220))]
    thread['hem'].append(stitches(*along(bk, 0, .006, .2, 2 * MID - .2, TH, 260)))
    v = np.linspace(.6, fr.G.shape[0] - 1.4, 200)
    P, N, F = fr.points(v, np.full(200, col(-LAP + .006)))
    thread['placket'].append(stitches(P + N * (TH + LIFT), N))
    for k, parts in thread.items():
        emit('stitching_' + k, parts, 'thread')


def flipf(part):
    return part[0], part[1], [tuple(f)[::-1] for f in part[2]]


# ---------- materials ----------
LOOK = {  # surface, tile in metres, colour, bump
    'body': ('melton', .16, '#152347', 1.0), 'sleeve': ('cowhide', .075, '#f2efe6', .55), 'knit': ('rib', .021, '#152347', 1.0), 'pocket': ('cowhide', .075, '#f2efe6', .55),
    'lining': ('quilt', .12, '#0b0b0c', 1.0), 'button': (None, 1, '#f2efe6', 0), 'thread': (None, 1, '#31457c', 0), 'metal': (None, 1, '#c4c6c6', 0),
}
KNIT = {'line': '#f2efe6', 'bands': ((.24, .38), (.56, .70))}  # Two Lines Knit, as KNIT_BANDS in designer-model.js


def lin(h):
    return tuple((c / 12.92 if c <= .04045 else ((c + .055) / 1.055) ** 2.4) for c in (int(h[i:i + 2], 16) / 255 for i in (1, 3, 5))) + (1,)


def materials():
    for name, (tex, tile, colour, bump) in LOOK.items():
        m = MATS[name] = bpy.data.materials.new(name)
        m.use_nodes = True
        m.diffuse_color = lin(colour)
        nt = m.node_tree
        L, b = nt.links.new, nt.nodes['Principled BSDF']
        base = nt.nodes.new('ShaderNodeRGB')
        base.outputs[0].default_value = lin(colour)
        base.label = 'Colour'
        out = base.outputs[0]
        b.inputs['Roughness'].default_value = .35
        if name == 'metal':
            b.inputs['Metallic'].default_value = 1
        if tex:
            co = nt.nodes.new('ShaderNodeUVMap')
            mp = nt.nodes.new('ShaderNodeMapping')
            mp.inputs['Scale'].default_value = (ATLAS / tile,) * 3
            L(co.outputs[0], mp.inputs[0])
            im = {}
            for k in ('c', 'n', 'orm'):
                im[k] = nt.nodes.new('ShaderNodeTexImage')
                im[k].image = bpy.data.images.load(os.path.join(WEB, 'tex', f'{tex}-{k}.webp'), check_existing=True)
                if k != 'c':
                    im[k].image.colorspace_settings.name = 'Non-Color'
                L(mp.outputs[0], im[k].inputs[0])
            if name == 'knit':
                at = nt.nodes.new('ShaderNodeAttribute')
                at.attribute_name = '_BAND'
                tot = None
                for lo, hi in KNIT['bands']:
                    c = nt.nodes.new('ShaderNodeMath'); c.operation = 'COMPARE'
                    c.inputs[1].default_value, c.inputs[2].default_value = (lo + hi) / 2, (hi - lo) / 2
                    L(at.outputs['Fac'], c.inputs[0])
                    if tot:
                        s = nt.nodes.new('ShaderNodeMath')
                        L(tot, s.inputs[0]); L(c.outputs[0], s.inputs[1])
                        tot = s.outputs[0]
                    else:
                        tot = c.outputs[0]
                mx = nt.nodes.new('ShaderNodeMix'); mx.data_type = 'RGBA'
                L(tot, mx.inputs[0]); L(out, mx.inputs[6])
                mx.inputs[7].default_value = lin(KNIT['line'])
                out = mx.outputs[2]
            mul = nt.nodes.new('ShaderNodeMix'); mul.data_type, mul.blend_type = 'RGBA', 'MULTIPLY'
            mul.inputs[0].default_value = 1
            L(out, mul.inputs[6]); L(im['c'].outputs[0], mul.inputs[7])
            out = mul.outputs[2]
            sp = nt.nodes.new('ShaderNodeSeparateColor')
            L(im['orm'].outputs[0], sp.inputs[0]); L(sp.outputs[1], b.inputs['Roughness'])
            nm = nt.nodes.new('ShaderNodeNormalMap')
            nm.inputs['Strength'].default_value = bump
            L(im['n'].outputs[0], nm.inputs['Color']); L(nm.outputs[0], b.inputs['Normal'])
        L(out, b.inputs['Base Color'])
        if tex in ('melton', 'rib', 'fleece'):
            b.inputs['Sheen Weight'].default_value = .16
            b.inputs['Sheen Roughness'].default_value = .5
            b.inputs['Sheen Tint'].default_value = lin(colour)
            b.inputs['Specular IOR Level'].default_value = .2


# ---------- studio ----------
def studio(res):
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples, sc.cycles.use_denoising, sc.cycles.max_bounces = res[2], True, 5
    sc.cycles.use_auto_tile, sc.cycles.tile_size = True, 512
    sc.render.resolution_x, sc.render.resolution_y = res[:2]
    sc.view_settings.view_transform = 'AgX'
    sc.view_settings.look = 'AgX - Medium High Contrast'
    w = sc.world = bpy.data.worlds.new('studio')
    w.use_nodes = True
    w.node_tree.nodes['Background'].inputs[0].default_value = (.80, .82, .85, 1)
    w.node_tree.nodes['Background'].inputs[1].default_value = .28
    rig = bpy.data.objects.new('studio', None)
    sc.collection.objects.link(rig)

    def lamp(name, at, size, watts):
        o = bpy.data.objects.new(name, bpy.data.lights.new(name, 'AREA'))
        o.data.energy, o.data.size = watts, size
        o.location = at
        o.rotation_euler = (Vector((0, 0, -.33)) - Vector(at)).to_track_quat('-Z', 'Y').to_euler()
        o.parent = rig
        sc.collection.objects.link(o)
    lamp('key', (-1.9, -1.1, .9), .7, 58)
    lamp('fill', (1.7, -1.6, .1), 1.6, 11)
    lamp('rim_L', (-1.2, 1.5, .8), .6, 34)
    lamp('rim_R', (1.4, 1.4, .7), .6, 30)
    cam = bpy.data.objects.new('camera', bpy.data.cameras.new('camera'))
    cam.data.lens = 85
    sc.collection.objects.link(cam)
    cam.parent = rig
    sc.camera = cam
    return rig, cam


def shoot(rig, cam, views, folder, target=(0, -.01, -.325), dist=2.55, high=.02):
    for name, a in views:
        rig.rotation_euler = (0, 0, math.radians(a))
        cam.location = (0, -dist, target[2] + high)
        cam.rotation_euler = (Vector(target) - cam.location).to_track_quat('-Z', 'Y').to_euler()
        bpy.context.scene.render.filepath = os.path.join(folder, name + '.png')
        bpy.ops.render.render(write_still=True)
        print('rendered', name, flush=True)


def bake_ao(obs):
    """Soft contact shadows of the closed jacket, on the shared atlas."""
    sc = bpy.context.scene
    sc.render.engine = 'CYCLES'
    sc.cycles.samples = 96
    w = sc.world = bpy.data.worlds.new('ao')
    w.light_settings.distance = .10
    img = bpy.data.images.new('jacket-ao', 1024, 1024)
    img.generated_color = (1, 1, 1, 1)
    img.colorspace_settings.name = 'Non-Color'
    nodes = []
    for m in MATS.values():
        n = m.node_tree.nodes.new('ShaderNodeTexImage')
        n.image = img
        m.node_tree.nodes.active = n
        nodes.append((m, n))
    loose = [o for o in obs if o.name.startswith(('pocket', 'button', 'stitching'))]  # these change with the design, so they must not leave a shadow
    for o in loose:
        o.hide_render = True
    sc.render.bake.margin = 6
    left = [o for o in obs if o.name == 'body_front_L']  # last: the two fronts share a chart, and the visible one must win where they lap
    for group in ([o for o in obs if o not in loose and o not in left], left):
        bpy.ops.object.select_all(action='DESELECT')
        for o in group:
            o.select_set(True)
            bpy.context.view_layer.objects.active = o
        bpy.ops.object.bake(type='AO', use_clear=False)
    img.filepath_raw = os.path.join(BUILD, 'jacket-ao.png')
    img.file_format = 'PNG'
    img.save()
    for m, n in nodes:
        m.node_tree.nodes.remove(n)
    for o in loose:
        o.hide_render = False


VIEWS = [('front', 0), ('three-quarter', 35), ('side-left', 90), ('back', 180), ('side-right', -90)]


def tris(obs):
    return sum(len(p.vertices) - 2 for o in obs for p in o.data.polygons)


def export(path, obs):
    bpy.ops.object.select_all(action='DESELECT')
    for o in obs:
        o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=path, export_format='GLB', use_selection=True, export_materials='PLACEHOLDER', export_attributes=True, export_yup=True, export_apply=False, export_animations=False)


def main():
    sys.modules['build_jacket'] = sys.modules['__main__']  # options.py shares this module's materials
    import options
    if '--drape' in ARGS or not os.path.exists(DRAPE):
        D.drape(DRAPE)
    bpy.ops.wm.read_factory_settings(use_empty=True)
    materials()
    P = load()
    core(P)
    obs = [o for o in bpy.data.objects if o.type == 'MESH']
    for o in obs:
        print('%-22s %7d triangles  %s' % (o.name, tris([o]), o.data.materials[0].name))
    print('total', tris(obs), flush=True)
    export(os.path.join(BUILD, 'jacket.raw.glb'), obs)
    if '--bake' in ARGS:
        bake_ao(obs)
    main_objects = set(obs)
    for group, make in options.GROUPS.items():
        make(P)
        new = [o for o in bpy.data.objects if o.type == 'MESH' and o not in main_objects]
        main_objects |= set(new)
        c = bpy.data.collections.new('option ' + group)
        bpy.context.scene.collection.children.link(c)
        for o in new:
            c.objects.link(o)
            bpy.context.scene.collection.objects.unlink(o)
        export(os.path.join(BUILD, 'opt-%s.raw.glb' % group), new)
        print('option %-14s %7d triangles  %s' % (group, tris(new), ', '.join(o.name for o in new)), flush=True)
        for o in new:
            o.hide_render = True
            o.hide_set(True)
    quick = '--quick' in ARGS
    rig, cam = studio((700, 760, 28) if quick else (1200, 1320, 72))
    bpy.ops.file.pack_all()
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(HERE, 'varsity-jacket.blend'), compress=True)
    if quick:
        out = BUILD
        shoot(rig, cam, [VIEWS[0], VIEWS[1], VIEWS[3]], out)
        if '--options' in ARGS:
            sets = {'a': ('raglan_', 'raglan_yoke', 'hood', 'pocket_flap', 'cuff_pro'), 'b': ('collar_shirt', 'pocket_welt', 'inserts_double', 'sleeve_stripe', 'piping_shoulder', 'piping_pocket_flat'),
                    'c': ('zip_', 'collar_band', 'pocket_zip', 'inserts_single', 'pocket_chest'), 'd': ('flap_', 'collar_overlap', 'pocket_snap', 'pocket_stitching_flat')}
            for k, on in sets.items():
                off = ['collar_standup', 'pocket_slash', 'stitching_pocket'] + {'a': ['body_', 'stitching_front', 'stitching_back'], 'c': ['body_front', 'waistband', 'buttons', 'stitching_placket'], 'd': ['buttons']}.get(k, [])
                for o in bpy.data.objects:
                    if o.type == 'MESH':
                        opt = o not in obs
                        show = (o.name.startswith(on) and 'raglan_zip' not in o.name) if opt else not o.name.startswith(tuple(off))
                        o.hide_render = not show
                shoot(rig, cam, [('opt_' + k, 20), ('optb_' + k, 200)] if k in 'ab' else [('opt_' + k, 20)], out)
        else:
            shoot(rig, cam, [('zoom1', 10)], out, (.08, -.1, -.12), .9, .05)
            shoot(rig, cam, [('zoom2', 25)], out, (.2, -.1, -.52), .9, .05)


if __name__ == '__main__':
    if '--render' in ARGS:  # opened on the saved project, one view per run: 8 GB computers run out of memory otherwise
        shoot(bpy.data.objects['studio'], bpy.data.objects['camera'], [VIEWS[int(ARGS[-1])]], os.path.join(HERE, 'renders'))
    else:
        main()
