"""The designer's optional parts, each group in its own GLB so the page loads only what a design uses."""
import math
import numpy as np
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import drape as D
from drape import smooth
import build_jacket as B



def finder(p):
    """Pattern position to grid index anywhere on a panel, by Newton steps."""
    r, c = p.G.shape[:2]
    P = p.F.reshape(-1, 2)

    def find(x, z):
        q = np.stack([np.asarray(x, float).ravel(), np.asarray(z, float).ravel()], -1)
        i = np.array([np.argmin(((P - a) ** 2).sum(1)) for a in q])
        v, u = (i // c).astype(float), (i % c).astype(float)
        for _ in range(6):
            f = lambda a, b: np.array([B.cubic(B.cubic(p.F, np.array([m]), 0), np.array([n]), 1)[0, 0] for m, n in zip(a, b)])
            F, dv, du = f(v, u), f(v + .1, u), f(v, u + .1)
            a, b, e = (dv - F) / .1, (du - F) / .1, q - F
            det = a[:, 0] * b[:, 1] - a[:, 1] * b[:, 0]
            v = np.clip(v + (e[:, 0] * b[:, 1] - e[:, 1] * b[:, 0]) / det, 0, r - 1)
            u = np.clip(u + (a[:, 0] * e[:, 1] - a[:, 1] * e[:, 0]) / det, 0, c - 1)
        return v, u
    return find


def pad(p, find, x, z, ln, wd, deg, h, origin=(0, 0), shape=None, lift=.0012, rolls=.003, step=.006):
    """Raised appliqué ln by wd at pattern point (x, z). shape(a, b) may bend its outline."""
    fine = (0, .0008, .002, .0035)
    a, b = B.spread(ln, step, True, True, fine), B.spread(wd, step, True, True, fine)
    A, Q = np.meshgrid(a - ln / 2, b - wd / 2)
    e = np.minimum(np.minimum(a, ln - a)[None], np.minimum(b, wd - b)[:, None])
    off = lift + h * B.roll(e, rolls)
    if shape:
        A, Q = shape(A, Q)
    t = math.radians(deg)
    X, Z = x + A * math.cos(t) - Q * math.sin(t), z + A * math.sin(t) + Q * math.cos(t)
    return B.conform(p, find, X, Z, off, origin)


def outline(p, find, x, z, ln, wd, deg, off, closed=True, n=30):
    q, r, t = ln / 2, wd / 2, math.radians(deg)
    ring = np.array([(-q, r), (-q, -r), (q, -r), (q, r)] + ([(-q, r)] if closed else []))
    c = np.concatenate([np.linspace(ring[i], ring[i + 1], n) for i in range(len(ring) - 1)])
    X, Z = x + c[:, 0] * math.cos(t) - c[:, 1] * math.sin(t), z + c[:, 0] * math.sin(t) + c[:, 1] * math.cos(t)
    P, N, _ = p.points(*find(X, Z))
    return P + N * off, N


def cord(P, N, r=.0016, n=7, step=.004):
    """Round piping or drawcord along a line."""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    q = np.linspace(0, s[-1], max(2, int(s[-1] / step)))
    P, N = (np.stack([np.interp(q, s, X[:, i]) for i in range(3)], -1) for X in (P, N))
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    S = np.cross(T, N)
    S /= np.linalg.norm(S, axis=1)[:, None]
    M = np.cross(S, T)
    a = np.linspace(0, 2 * np.pi, n + 1)
    G = P[:, None] + r * (np.cos(a)[None, :, None] * S[:, None] + np.sin(a)[None, :, None] * M[:, None])
    uv = np.stack(np.broadcast_arrays(a[None] / (2 * np.pi) * r * 6, q[:, None]), -1)
    return G, uv, B.quads(len(q), n + 1, not B.outward(G, G - P[:, None], len(q), n + 1))


def teeth(P, N, pitch=.0032):
    """Zip chain: two interlocking rows of small blocks."""
    s = np.r_[0, np.cumsum(np.linalg.norm(np.diff(P, axis=0), axis=1))]
    at = np.arange(pitch, s[-1], pitch / 2)
    P, K = (np.stack([np.interp(at, s, X[:, i]) for i in range(3)], -1) for X in (P, N))
    T = np.gradient(P, axis=0)
    T /= np.linalg.norm(T, axis=1)[:, None]
    S = np.cross(T, K)
    V, F = [], []
    box = [(0, 1, 2, 3), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    for i in range(len(at)):
        k = 1 if i % 2 else -1
        o = len(V)
        top = [P[i] + S[i] * k * x + T[i] * y + K[i] * .0021 for x, y in ((-.0006, -.0006), (.0024, -.0007), (.0024, .0007), (-.0006, .0006))]
        V += top + [q - K[i] * .0018 for q in top]
        F += [tuple(o + j for j in (f if k > 0 else f[::-1])) for f in box]
    V = np.array(V)
    return V, np.zeros((len(V), 2)), F


def pull(P, N, T, w=.0072, ln=.030):
    """Zip slider and its tab hanging along -T."""
    N, T = N / np.linalg.norm(N), T / np.linalg.norm(T)
    S = np.cross(T, N)
    out = []
    for c, a, b, h, z in ((0, .0045, .006, .0042, .0010), (-ln / 2 - .004, w / 2, ln / 2, .0016, .0032)):
        x = np.array([-1, -.8, .8, 1])
        A, Q = np.meshgrid(x * a, np.array([-1, -.92, .92, 1]) * b + c)
        e = np.zeros((4, 4)); e[1:3, 1:3] = 1
        G = P + S * A[..., None] + T * Q[..., None] + N * (z + h * e)[..., None]
        out.append((G, np.zeros((4, 4, 2)), B.quads(4, 4, not B.outward(G, np.broadcast_to(N, G.shape), 4, 4))))
    return out


def bvh(names):
    import bpy
    V, F = [], []
    for n in names:
        me = bpy.data.objects[n].data
        o = len(V)
        V += [v.co[:] for v in me.vertices]
        F += [tuple(o + i for i in q.vertices) for q in me.polygons]
    return BVHTree.FromPolygons(V, F)


def clear(G, tree, gap):
    """Pushes points out of the jacket until they stand `gap` above it."""
    S = G.reshape(-1, 3).copy()
    gap = np.broadcast_to(gap, G.shape[:-1]).ravel()
    for i, q in enumerate(S):
        co, n, _, d = tree.find_nearest(Vector(q))
        h = (Vector(q) - co).dot(n)
        if h < gap[i]:
            S[i] = np.array(co + n * gap[i]) if d < .03 else q + np.array(n) * (gap[i] - h)
    return S.reshape(G.shape)


def shirt_collar(p):
    """Pro collar: a stand, and a leaf folded over it with points at the front."""
    P, s = B.neckline(p, 120)
    L = s[-1]
    q = np.minimum(s, L - s)
    T, H, N = B.frame(P, np.interp(q, [0, .1, L / 2], [-.1, .12, .3]))
    H = np.array([np.convolve(np.pad(H[:, i], 6, 'edge'), np.ones(13) / 13, 'valid') for i in range(3)]).T
    tree = bvh(['body_front_L', 'body_front_R', 'body_back', 'sleeve_L', 'sleeve_R'])
    stand = .030 * (.35 + .65 * smooth(0, .06, q))
    out = N * [1, 1, 0]
    out /= np.linalg.norm(out, axis=1)[:, None]
    down = np.array([0, 0, -1.])
    fall = out * .55 + down * .85
    # towards the front the leaf swings forward and down into its point
    sx = np.where(s < L / 2, 1., -1.)[:, None]
    front = np.stack([sx[:, 0] * .78, np.full(len(P), -.16), np.full(len(P), -.60)], -1)
    k = smooth(.17, .01, q)[:, None]
    fall = fall * (1 - k) + front * k
    fall /= np.linalg.norm(fall, axis=1)[:, None]
    size = np.interp(q, [0, .03, .09, L / 2], [.074, .076, .068, .062])
    top = P + H * stand[:, None]
    rows = [P + H * (stand * j)[:, None] + N * .001 for j in (-.05, .3, .6, .9)]
    leaf = []
    for j in np.linspace(0, 1, 16):
        g = top + fall * (size * j)[:, None] + out * .009 * math.sin(min(1, j * 5) * math.pi / 2)
        g = g + H * .003 * math.sin(math.pi * min(1, j * 4))
        leaf.append(g)
    leaf = np.array(leaf)
    leaf = clear(leaf, tree, np.linspace(.004, .0048, 16)[:, None])
    for _ in range(4):
        leaf[1:-1] = .5 * leaf[1:-1] + .25 * (leaf[:-2] + leaf[2:])
        leaf[:, 1:-1] = .5 * leaf[:, 1:-1] + .25 * (leaf[:, :-2] + leaf[:, 2:])
    leaf = clear(leaf, tree, .004)
    a, b = np.gradient(leaf, axis=0), np.gradient(leaf, axis=1)
    n = np.cross(a, b)
    n /= np.linalg.norm(n, axis=-1, keepdims=True)
    n *= np.sign((n * out[None]).sum())
    e = np.minimum(np.linspace(1, 0, 16)[:, None] * size, q[None])
    outer = leaf + n * (.0032 * B.roll(e, .005))[..., None]
    uv = lambda r, x0, y0: np.stack(np.broadcast_arrays((s - L / 2)[None] + x0, y0 - np.linspace(0, .066, r)[:, None]), -1)
    r, c = outer.shape[:2]
    B.emit('collar_shirt_out', [(outer, uv(r, .86, .47), B.quads(r, c, not B.outward(outer, n, r, c)))], 'sleeve')
    inner = np.concatenate([np.array(rows)[::1] - N * .004, leaf[:1] - N * .002, leaf[1:] * 1.0])
    # the underside: stand (seen inside the neck) and the back of the leaf
    st = np.array(rows + [leaf[0]])
    m = np.broadcast_to(-N, st.shape)
    B.emit('collar_shirt_in', [(st - N * .002, uv(5, .86, .38), B.quads(5, c, not B.outward(st, m, 5, c))), (leaf, uv(r, .86, .30), B.quads(r, c, B.outward(leaf, n, r, c)))], 'lining')
    P2 = outer[:, :]
    line = np.concatenate([[outer[i, 2] for i in range(1, r - 1)], [outer[-2, j] for j in range(2, c - 2)], [outer[i, -3] for i in range(r - 2, 0, -1)]])
    nn = np.concatenate([[n[i, 2] for i in range(1, r - 1)], [n[-2, j] for j in range(2, c - 2)], [n[i, -3] for i in range(r - 2, 0, -1)]])
    B.emit('collar_shirt_stitching', [B.stitches(line + nn * .0002, nn)], 'thread')


def hood(p):
    """Hood worn down: a padded roll round the neck that falls into a bag on the back."""
    P, s = B.neckline(p, 120)
    L = s[-1]
    q = np.minimum(s, L - s) / (L / 2)
    tree = bvh(['body_front_L', 'body_front_R', 'body_back', 'sleeve_L', 'sleeve_R'])
    T, H, N = B.frame(P, np.interp(q, [0, .4, 1], [-.35, -.2, 0]))
    H = np.array([np.convolve(np.pad(H[:, i], 6, 'edge'), np.ones(13) / 13, 'valid') for i in range(3)]).T
    out = N * [1, 1, 0]
    out /= np.linalg.norm(out, axis=1)[:, None]
    up = np.array([0, 0, 1.])
    back = smooth(.45, 1, q)
    high = .034 + .034 * smooth(0, .5, q) + .010 * back
    wide = .020 + .034 * smooth(0, .55, q) + .030 * back
    drop = .012 + .050 * smooth(.15, .6, q) + .175 * back ** 1.5
    rng = np.random.default_rng(3)
    ph = rng.uniform(0, 6.28, 6)

    def ripple(j):
        x = s * 2 * np.pi
        return .0035 * back * (np.sin(x * 9 + ph[0] + j * 5) + .6 * np.sin(x * 15 + ph[1] - j * 7))
    # profile from the seam: up the inside, over the roll, down the outside to the tip, and back under to the neck seam
    prof = [(.0, .0), (.02, .45), (.10, .85), (.28, 1.0), (.52, .97), (.74, .78), (.90, .45), (1.0, .05)]
    rows = [P + out * (wide * a)[:, None] + H * (high * b)[:, None] for a, b in prof]
    for j in np.linspace(.12, 1, 14):
        rows.append(P + out * (wide * (1 - .30 * j ** 2) + ripple(j))[:, None] + up * (-drop * j)[:, None])
    for j in np.linspace(.92, .05, 9):
        rows.append(P + out * (wide * .30 * j)[:, None] + up * (-drop * j)[:, None])
    G = np.array(rows)
    r, c = G.shape[:2]
    # round the bag's lower edge: columns near the back draw together towards the tip
    fall = np.clip(-(G - P[None])[..., 2] / .24, 0, 1)
    G[..., 0] *= 1 - .38 * fall ** 1.6
    G[8:] = clear(G[8:], tree, np.concatenate([np.full(14, .010), np.linspace(.004, .002, 9)])[:, None])
    for _ in range(10):
        G[1:-1] = .5 * G[1:-1] + .25 * (G[:-2] + G[2:])
        G[1:, 1:-1] = .5 * G[1:, 1:-1] + .25 * (G[1:, :-2] + G[1:, 2:])
    G[8:22] = clear(G[8:22], tree, .006)
    y = B.arc(G, 0)[0]
    uv = np.stack([np.broadcast_to((s - L / 2)[None], y.shape), -y], -1)
    n = np.cross(np.gradient(G, axis=0), np.gradient(G, axis=1))
    n *= np.sign((n[4:18] * out[None]).sum())
    cut = 3
    flip = not B.outward(G[cut:20], n[cut:20], 17, c)
    B.emit('hood_out', [(G[cut:], uv[cut:] + (.33, .9), B.quads(r - cut, c, flip))], 'body')
    B.emit('hood_in', [(G[:cut + 1], uv[:cut + 1] + (.98, .9), B.quads(cut + 1, c, flip))], 'lining')
    mid = c // 2
    seam, sn = G[5:21, mid], n[5:21, mid]
    sn = sn / np.linalg.norm(sn, axis=1)[:, None]
    side = np.array([1., 0, 0])
    B.emit('hood_stitching', [B.stitches(seam + side * k * .006 + sn * .0004, sn) for k in (1, -1)], 'thread')
    B.emit('hood_zip', [teeth((P + out * .004 + H * .002)[3:-3], out[3:-3])], 'metal')
    # drawcords from the roll, resting on the front
    cords = []
    fr, find = p['front'], finder(p['front'])
    for k in (1, -1):
        z = np.linspace(-.100, -.265, 40)
        x = k * (.030 + .006 * np.sin((z + .1) * 26) + .004)
        A, M, _ = fr.points(*find(x, z))
        A = A + M * (.0050 + B.TH + B.LIFT * (1 if k > 0 else 0))
        i = 10 if k > 0 else c - 11
        eye = G[5, i]
        lead = np.linspace(eye, A[0], 14) + (np.sin(np.linspace(0, np.pi, 14)) * .006)[:, None] * M[0]
        line, nn = np.vstack([lead[:-1], A]), np.vstack([np.repeat(M[:1], 13, 0), M])
        cords.append(cord(line, nn, .0024, 8, .005))
        cords.append(cord(A[-6:] + (A[-1] - A[-6]) * .8, M[-6:], .0034, 10, .004))
    B.emit('hood_cords', cords, 'thread')


def raglan(p, step=.0085):
    """Body panels cut along the raglan line; the pieces beside the neck take the sleeve's material."""
    fr, bk = p['front'], p['back']
    r = fr.G.shape[0] - 1

    def panel(patch, kind, u0, u1, v, base, tuck, origin, name, mat, th, m):
        """Grid whose left or right edge follows a curve u0(v)..u1(v)."""
        n = max(4, int(round((abs(np.mean(u1(v) - u0(v)))) * .0125 / step)))
        w = B.spread(1, 1 / n, True, True, (0, .008, .02, .045))
        P, N, F = [], [], []
        for a in v:
            x = patch.grid([a], u0(np.array([a])) + (u1(np.array([a])) - u0(np.array([a]))) * w)
            P.append(x[0][0]); N.append(x[1][0]); F.append(x[2][0])
        P, N, F = np.array(P), np.array(N), np.array(F)
        sv, tv = B.arc(P, 0); su, tu = B.arc(P, 1)
        off = th * np.minimum(np.minimum(B.roll(sv, .0045), B.roll(tv, .0045)), np.minimum(B.roll(su, .0045), B.roll(tu, .0045))) + base(F)
        a, b = P.shape[:2]
        return B.emit(name, [(P + N * off[..., None], F + origin, B.quads(a, b, not B.outward(P, N, a, b)))], mat)

    M = B.MID
    top = r
    cut = lambda v: np.interp(v, [0, D.NS, top], [M - .001, M - .001, D.CN + .35]) - 1.6 * np.sin(np.pi * np.clip((v - D.NS) / (top - D.NS), 0, 1))
    ln = B.arc(fr.G[:, M + 6][:, None], 0)[0][:, 0]
    v = np.interp(B.spread(ln[-1], step, True, True), ln, np.arange(len(ln)))
    v = np.unique(np.r_[v, D.NS])
    hi = v[v >= D.NS]
    for lap, tag in ((B.LAP, ''), (-.0035, '_zip')):
        x0 = B.col(-lap) if lap > 0 else B.col(.0035)
        bL = B.lapped('L') if lap > 0 else (lambda F: 0 * F[..., 0])
        bR = B.lapped('R') if lap > 0 else (lambda F: 0 * F[..., 0])
        y0 = B.col(.012) if lap > 0 else B.col(-.0035)
        panel(fr, 0, lambda q: np.full(len(q), float(x0)), lambda q: M + cut(q), v, bL, True, B.ORIGIN['front'], 'raglan%s_front_L' % tag, 'body', B.TH, 1)
        panel(fr, 0, lambda q: M - cut(q), lambda q: np.full(len(q), float(y0)), v, bR, False, B.ORIGIN['front'], 'raglan%s_front_R' % tag, 'body', B.TH, -1)
    panel(bk, 0, lambda q: M - cut(q), lambda q: M + cut(q), v, lambda F: 0 * F[..., 0], False, B.ORIGIN['back'], 'raglan_back', 'body', B.TH, 1)
    edge = lambda q: np.full(len(q), 2.0 * M)
    zero = lambda q: np.zeros(len(q))
    for patch, o, side in ((fr, 'front', 1), (bk, 'back', 1)):
        hh = hi.copy(); hh[0] += .02
        panel(patch, 0, lambda q: M + cut(q), edge, hh, lambda F: 0 * F[..., 0], False, B.ORIGIN[o], 'raglan_yoke_%s_L' % o, 'sleeve', B.TH, 1)
        panel(patch, 0, zero, lambda q: M - cut(q), hh, lambda F: 0 * F[..., 0], False, B.ORIGIN[o], 'raglan_yoke_%s_R' % o, 'sleeve', B.TH, 1)
    for k, m in ((1, 'L'), (-1, 'R')):
        lines, pip = [], []
        for patch in (fr, bk):
            q = np.linspace(D.NS + .8, top - .4, 90)
            P, N, _ = patch.points(q, M + k * (cut(q) - .55))
            lines.append(B.stitches(P + N * B.TH, N))
            P, N, _ = patch.points(q, M + k * cut(q))
            pip.append(cord(P + N * .0016, N))
        B.emit('raglan_stitching_' + m, lines, 'thread')
        B.emit('piping_raglan_' + m, pip, 'pocket')


def zip_front(p, step=.0085):
    fr = p['front']
    s = B.body(p, step)
    v = s['L'][0]
    e = B.spread(D.CHEST - .0035, step, True, True) + .0035
    for m, k in (('L', 1), ('R', -1)):
        u = B.col(k * e)
        u = u if k > 0 else u[::-1]
        B.emit('zip_body_front_' + m, [B.shell(fr, v, u, B.TH, (1, 1, 1, 1), stitch=((0, .006), (2 if k > 0 else 3, .006), (3 if k > 0 else 2, .006)), origin=B.ORIGIN['front'])], 'body')
        r = fr.G.shape[0]
        neck = B.MID + k * (D.CN + .6), B.MID + k * (B.MID - .4)
        q = np.linspace(.6, r - 1.4, 200)
        P, N, _ = fr.points(q, np.full(200, float(B.col(k * .0095))))
        B.emit('zip_stitching_' + m, [B.stitches(P + N * B.TH, N)], 'thread')
    g, uu, x, L = B.rib_loop(p['band'], 190, .0035, -.0035)
    part, b = B.rib(g, uu, x, L, D.RIB, .0046, False, B.ORIGIN['band'])
    B.emit('zip_waistband', [part], 'knit', [b])
    q = np.linspace(.15, r - 1.15, 160)
    P, N, _ = fr.points(q, np.full(160, float(B.MID)))
    W = g.grid(np.linspace(D.NW, 0, 24), [np.interp(0, x, uu)])
    line, nn = np.vstack([W[0][:, 0] + W[1][:, 0] * .0030, P]), np.vstack([W[1][:, 0], N])
    B.emit('zip_teeth', [teeth(line, nn)] + pull(line[-1] + nn[-1] * .001, nn[-1], line[-1] - line[-6]), 'metal')
    t = np.linspace(-.0075, .0075, 5)
    side = np.cross(np.gradient(line, axis=0), nn)
    side /= np.linalg.norm(side, axis=1)[:, None]
    G = line[:, None] + side[:, None] * t[None, :, None] - nn[:, None] * .0006
    B.emit('zip_tape', [(G, np.zeros(G.shape[:2] + (2,)), B.quads(*G.shape[:2], not B.outward(G, np.broadcast_to(nn[:, None], G.shape), *G.shape[:2])))], 'thread')


def pockets(p):
    fr, low = p['front'], B.low
    for k, m in ((1, 'L'), (-1, 'R')):
        x, z = k * .165, -.470
        t = .0034
        base = B.TH * .3
        slant = (k * .205, -.455, .165, .024, 90 + k * 20)
        # flap: straight with rounded corners, snap; pointed for the snap pocket
        def flap(pt):
            def f(A, Q):
                w, d = .066, .024
                n = Q / d  # 1 at the top, -1 at the lower edge
                lo = np.clip(-n, 0, 1)
                drop = (.020 * (1 - abs(A) / w) if pt else -.009 * np.clip(abs(A) / w - .72, 0, 1) / .28) * lo
                return A, Q - drop
            return f
        for name, pt in (('flap', False), ('snap', True)):
            out = [pad(fr, low, x, z, .132, .048, 0, t, shape=flap(pt), lift=base + .001)]
            B.emit('pocket_%s_%s' % (name, m), out, 'pocket')
            P, N, _ = fr.points(*low([x], [z - (.018 if pt else .012)]))
            B.emit('pocket_%s_button_%s' % (name, m), [B.snap(P[0] + N[0] * .0052, N[0], 18, .8)], 'button')
        B.emit('pocket_straight_' + m, [pad(fr, low, x, z, .135, .026, 0, .004, lift=base)], 'pocket')
        B.emit('pocket_welt_' + m, [pad(fr, low, x, z + j * .0072, .138, .0125, 0, .0035, lift=base) for j in (1, -1)], 'pocket')
        L = np.linspace(-.5, .5, 60) * .150
        a = math.radians(slant[4])
        P, N, _ = fr.points(*low(slant[0] + L * math.cos(a), slant[1] + L * math.sin(a)))
        B.emit('pocket_zip_' + m, [teeth(P + N * (B.TH + .0006), N)] + pull(P[-1] + N[-1] * (B.TH + .001), N[-1], P[-1] - P[-4]), 'metal')
        B.emit('pocket_zip_lips_' + m, [pad(fr, low, slant[0] + j * .0062 * math.sin(a), slant[1] - j * .0062 * math.cos(a), .162, .0065, slant[4], .0032, lift=base) for j in (1, -1)], 'body')
        for name, spec in (('slant', slant), ('flat', (x, z, .140, .034, 0)), ('flapped', (x, z + .026, .136, .003, 0))):
            sp = list(spec); sp[2] += .006; sp[3] += .005
            B.emit('piping_pocket_%s_%s' % (name, m), [cord(*outline(fr, low, *sp, B.TH + .0004), .0015)], 'pocket')
        for name, sp in (('flat', (x, z, .150, .040, 0)), ('slant', (slant[0], slant[1], .177, .036, slant[4]))):
            if name == 'flat':
                P, N = outline(fr, low, *sp, B.TH)
                B.emit('pocket_stitching_%s_%s' % (name, m), [B.stitches(P, N)], 'thread')
    find = finder(fr)
    B.emit('pocket_chest', [pad(fr, find, -.130, -.215, .098, .022, 7, .0038, lift=base)], 'pocket')
    P, N = outline(fr, find, -.130, -.215, .110, .034, 7, B.TH)
    B.emit('pocket_chest_stitching', [B.stitches(P, N)], 'thread')
    B.emit('piping_pocket_chest', [cord(*outline(fr, find, -.130, -.215, .103, .026, 7, B.TH + .0004), .0015)], 'pocket')


def trims(p):
    fr, bk = p['front'], p['back']
    r = fr.G.shape[0] - 1
    # shoulder inserts: leather strips either side of the shoulder seam
    for name, bands in (('single', ((.001, .032),)), ('double', ((.001, .015), (.023, .037)))):
        parts = []
        for patch in (fr, bk):
            for k in (1, -1):
                u = B.MID + k * np.linspace(D.CN + .35, B.MID - .12, 24)
                g = patch.grid([r, r - 1], u)[0]
                per = 1 / np.linalg.norm(g[0] - g[1], axis=1)
                for a, b in bands:
                    w = B.spread(b - a, .006, True, True, (0, .0008, .002, .0035))
                    P, N, F = [], [], []
                    for x, d in zip(u, per):
                        q = patch.grid(r - (a + w) * d, [x])
                        P.append(q[0][:, 0]); N.append(q[1][:, 0]); F.append(q[2][:, 0])
                    P, N, F = np.array(P), np.array(N), np.array(F)
                    e = np.minimum(np.minimum(w, w[-1] - w)[None], np.minimum(np.arange(24), 23 - np.arange(24))[:, None] * .006)
                    parts.append((P + N * (.0016 + .0032 * B.roll(e, .003))[..., None], F + (.33, 1.96), B.quads(24, len(w), not B.outward(P, N, 24, len(w)))))
        B.emit('inserts_' + name, parts, 'sleeve')
    out = []
    for k in (1, -1):
        u = B.MID + k * np.linspace(D.CN + .3, B.MID, 60)
        P, N, _ = fr.points(np.full(60, float(r)), u)
        out.append(cord(P + N * .0016, N))
    B.emit('piping_shoulder', out, 'pocket')
    for m in 'LR':
        q = p['sleeve' + m]
        u = np.linspace(0, D.K, 57)
        parts = []
        for a, b in ((.590, .622), (.648, .680)):
            v = B.spread((b - a) * .54, .006, True, True, (0, .0008, .002, .0035)) / .54 + a
            parts.append(B.shell(q, v * D.NT, u, .0026, (1, 1, 0, 0), .0012, edge=.003, origin=B.ORIGIN['sleeve' + m]))
        B.emit('sleeve_stripe_' + m, parts, 'sleeve')
        g, uu, x, L = B.rib_loop(p['cuff' + m][:, :-1], 260, 0, 0)
        v = np.array([-.02, .0, .02, .05, .1, .2, .3, .4, .47, .50, .515, .52]) * D.NC
        P, N, _ = g.grid(v, uu)
        h = np.array([0, .6, .9, 1, 1, 1, 1, 1, 1, .85, .45, 0])[:, None] * .0036 + .0036
        F = np.stack(np.broadcast_arrays((x - L / 2)[None], -v[:, None] / D.NC * D.RIB), -1)
        B.emit('cuff_pro_' + m, [(P + N * h[..., None], F + B.ORIGIN['cuff' + m], B.quads(len(v), len(uu), not B.outward(P, N, len(v), len(uu))))], 'sleeve')
        A, M, _ = g.points(np.full(len(uu), .45 * D.NC), uu)
        B.emit('cuff_pro_stitching_' + m, [B.stitches(A + M * .0073, M)], 'thread')


def closures(p):
    """The flap: a placket strip that covers the zip and carries the snaps."""
    fr = p['front']
    v = B.body(p, .0085)['L'][0]
    e = B.spread(.062, .007, True, True) - .024
    B.emit('flap_front', [B.shell(fr, v, B.col(np.where(abs(e) < 1e-9, 1e-9, e)), .0026, (1, 1, 1, 1), lambda F: B.lapped('L')(F) + .0024, stitch=((2, .006), (3, .006)), origin=B.ORIGIN['front'])], 'body')
    P, N = B.spots(p)
    B.emit('flap_buttons', [B.snap(a + n * .0046, n) for a, n in zip(P, N)], 'button')
    q = np.linspace(.6, fr.G.shape[0] - 1.4, 200)
    out = []
    for x in (-.018, .032):
        A, M, F = fr.points(q, np.full(200, float(B.col(x))))
        out.append(B.stitches(A + M * (B.TH + .0024 + B.lapped('L')(F))[:, None], M))
    B.emit('flap_stitching', out, 'thread')


def collars(p):
    part, b = B.standup(p, h=.046, end=.45, reach=.05)
    B.emit('collar_band', [part], 'knit', [b])
    part, b = B.standup(p, h=.066, end=.62, reach=.05)
    B.emit('collar_overlap', [part], 'knit', [b])
    P, N, _ = p['front'].points(*finder(p['front'])([.0], [-.098]))
    B.emit('collar_overlap_button', [B.snap(P[0] + N[0] * .0085 + np.array([0, 0, .030]), N[0], 18, .85)], 'button')


GROUPS = {'collars': collars, 'shirt-collar': shirt_collar, 'hood': hood, 'zip': zip_front, 'flap': closures, 'raglan': raglan, 'pockets': pockets, 'trims': trims}
