"""Builds the house key as a signed distance field and meshes it.
Units are cm. X = length (shoulder at 0, tip at +), Y = blade height, Z = thickness.
Cut spacing, flat width and depths follow a real 5-pin residential blank."""
import sys, json, numpy as np
from skimage.measure import marching_cubes

T = 0.10                      # half thickness of the blank
BOT, TOP = -0.42, 0.42
IN = 2.54
CUT_X = [0.247*IN + i*0.150*IN for i in range(5)]
DEPTH = [3, 6, 2, 5, 4]
ROOT = [BOT + (0.329 - 0.023*(d-1))*IN - 0.02 for d in DEPTH]
FLAT = 0.084*IN/2
TIP = 2.93

def bitting(x):
    y = np.full_like(x, TOP)
    for cx, r in zip(CUT_X, ROOT):
        y = np.minimum(y, r + np.maximum(0, np.abs(x-cx) - FLAT)*1.08)
    return y

def poly():
    xs = sorted(set([0.0, CUT_X[0]-FLAT-(TOP-ROOT[0])/1.08] +
                    [v for c in CUT_X for v in (c-FLAT, c+FLAT)]))
    for i in range(4):        # ridge between two cuts
        a, b = CUT_X[i]+FLAT, CUT_X[i+1]-FLAT
        x = (a+b)/2 + (ROOT[i+1]-ROOT[i])/(2*1.08)
        xs.append(min(max(x, a), b))
    xs = sorted(xs)
    last = CUT_X[4]+FLAT
    top = [(x, float(bitting(np.array([x]))[0])) for x in xs if x <= last]
    up = last + (0.24-ROOT[4])/1.08
    pts = [(-0.75, BOT), (2.60, BOT), (TIP-0.03, -0.17), (TIP, -0.10), (TIP-0.03, -0.03), (up+0.06, 0.24), (up, 0.24)]
    pts += top[::-1] + [(-0.75, TOP)]
    return np.array(pts)
P = poly()

def sd_poly(x, y, P=P):
    d = np.full(x.shape, 1e9); s = np.ones(x.shape)
    n = len(P)
    for i in range(n):
        ax, ay = P[i]; bx, by = P[i-1]
        ex, ey = bx-ax, by-ay
        wx, wy = x-ax, y-ay
        t = np.clip((wx*ex+wy*ey)/(ex*ex+ey*ey+1e-12), 0, 1)
        d = np.minimum(d, (wx-ex*t)**2+(wy-ey*t)**2)
        c1, c2, c3 = y >= ay, y < by, ex*wy > ey*wx
        s = np.where((c1 & c2 & c3) | (~c1 & ~c2 & ~c3), -s, s)
    return s*np.sqrt(d)

def rbox(x, y, cx, cy, hx, hy, r):
    qx, qy = np.abs(x-cx)-hx+r, np.abs(y-cy)-hy+r
    return np.hypot(np.maximum(qx, 0), np.maximum(qy, 0))+np.minimum(np.maximum(qx, qy), 0)-r
def smin(a, b, k):
    h = np.maximum(k-np.abs(a-b), 0)/k; return np.minimum(a, b)-h*h*k*0.25
def smax(a, b, k): return -smin(-a, -b, k)

def bow2(x, y):
    # rounded shield: a wide head easing into the neck
    head = rbox(x, y, -1.76, 0, 1.02, 1.22, 0.70)
    neck = rbox(x, y, -0.62, 0, 0.62, 0.60, 0.10)
    return smin(head, neck, 0.55)
def hole2(x, y): return rbox(x, y, -2.36, 0, 0.17, 0.36, 0.17)

def sdf2(x, y):
    blade, bow = sd_poly(x, y), bow2(x, y)
    return smax(smin(blade, bow, 0.07), -hole2(x, y), 0.02)

def sdf(x, y, z, d2=None, bw=None, hl=None):
    if d2 is None: d2 = sdf2(x, y)
    if bw is None: bw = bow2(x, y)
    if hl is None: hl = hole2(x, y)
    r = 0.022
    qx, qz = d2+r, np.abs(z)-T+r
    d = np.hypot(np.maximum(qx, 0), np.maximum(qz, 0))+np.minimum(np.maximum(qx, qz), 0)-r
    # coined field on both sides of the bow, leaving a raised rim and a collar round the hole
    field = smax(bw+0.15, 0.13-hl, 0.06)
    field = smax(field, x+0.62, 0.12)
    coin = smax(field, (T-0.026)-np.abs(z), 0.03)
    d = smax(d, -coin, 0.025)
    # milled warding; the cutter (R 1.7) lifts out past the shoulder
    R = 1.7
    run = np.where(x < 0.02, R-np.sqrt(np.maximum(R*R-np.minimum(0.02-x, R)**2, 0)), 0)
    def groove(side, yc, w, dep):
        a = np.abs(y-yc)-w/2
        b = (T-dep+run)-side*z
        return smax(a, b, 0.03)
    for g in ((+1, 0.07, 0.20, 0.075), (-1, -0.17, 0.17, 0.085), (+1, -0.36, 0.17, 0.045), (-1, 0.27, 0.17, 0.05)):
        d = smax(d, -groove(*g), 0.018)
    return d

if __name__ == '__main__':
    out = sys.argv[1]; h = float(sys.argv[2]) if len(sys.argv) > 2 else 0.0125
    gx = np.arange(-2.86, TIP+0.08, h); gy = np.arange(-1.3, 1.3+h, h); gz = np.arange(-0.13, 0.13+0.009, 0.0100)
    X, Y = np.meshgrid(gx, gy, indexing='ij')
    d2, bw, hl = sdf2(X, Y), bow2(X, Y), hole2(X, Y)
    vol = np.stack([sdf(X, Y, np.full_like(X, z), d2, bw, hl) for z in gz], axis=2).astype(np.float32)
    v, f, _, _ = marching_cubes(vol, 0.0, spacing=(h, h, 0.0100))
    v += np.array([gx[0], gy[0], gz[0]])
    def grad(p, e=0.003):
        g = np.stack([sdf(*(p+o).T)-sdf(*(p-o).T) for o in np.eye(3)*e], axis=1)
        return g/np.maximum(np.linalg.norm(g, axis=1, keepdims=True), 1e-9)
    for _ in range(3):
        v = v-grad(v)*np.clip(sdf(*v.T), -h, h)[:, None]
    n = grad(v)
    a, b, c = v[f[:, 0]], v[f[:, 1]], v[f[:, 2]]
    fn = np.cross(b-a, c-a)
    if np.mean(np.sum(fn*n[f[:, 0]], axis=1)) < 0: f = f[:, ::-1]
    v.astype('<f4').tofile(out+'.pos'); n.astype('<f4').tofile(out+'.nrm'); f.astype('<u4').tofile(out+'.idx')
    json.dump({'cutX': CUT_X, 'root': ROOT, 'flat': FLAT, 'bot': BOT, 'top': TOP, 'tip': TIP, 'T': T}, open(out+'.json', 'w'))
    print('verts', len(v), 'tris', len(f), 'roots', np.round(ROOT, 3))
