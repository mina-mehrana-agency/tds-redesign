"""Normal + roughness maps for the key: engraved logo, brushing, small scratches."""
import sys, numpy as np, cv2
src, out = sys.argv[1], sys.argv[2]
a = cv2.imread(src, 0)[:904, :2048].astype(np.float32)/255
H, W = a.shape
rng = np.random.default_rng(7)
eng = cv2.GaussianBlur(a, (0, 0), 1.5)
height = -2.6*eng                                       # engraved depth, px units
def streaks(sx, sy, amp, seed):
    n = np.random.default_rng(seed).normal(size=(H, W)).astype(np.float32)
    n = cv2.GaussianBlur(n, (0, 0), sigmaX=sx, sigmaY=sy); return amp*n/n.std()
height += streaks(70, .8, .014, 1) + streaks(24, .7, .010, 2)
scr = np.zeros((H, W), np.float32)
for _ in range(150):                                    # pocket scratches
    x, y = rng.uniform(0, W), rng.uniform(0, H); ang = rng.uniform(0, np.pi); L = rng.uniform(20, 170)
    p = np.array([[x, y], [x+np.cos(ang)*L/2+rng.normal()*6, y+np.sin(ang)*L/2+rng.normal()*6], [x+np.cos(ang)*L, y+np.sin(ang)*L]], np.float32)
    cv2.polylines(scr, [(p*8).astype(np.int32)], False, float(rng.uniform(.25, 1)), 1, cv2.LINE_AA, 3)
height -= .30*cv2.GaussianBlur(scr, (0, 0), .7)
# slow waviness of a hand-polished blank: lets reflections roll across the flat face
low = cv2.GaussianBlur(np.random.default_rng(21).normal(size=(H//16, W//16)).astype(np.float32), (0, 0), 8); low /= low.std()
low = cv2.resize(low, (W, H), interpolation=cv2.INTER_CUBIC)
height += 9.0*cv2.GaussianBlur(low, (0, 0), 30)
gx, gy = cv2.Sobel(height, cv2.CV_32F, 1, 0, ksize=3)/8, cv2.Sobel(height, cv2.CV_32F, 0, 1, ksize=3)/8
k = 1.6
nx, ny, nz = -gx*k, gy*k, np.ones_like(gx)             # image y is down, v is up
l = np.sqrt(nx**2+ny**2+nz**2)
n = np.stack([nz/l, ny/l, nx/l], 2)*.5+.5              # BGR
cv2.imwrite(out+'/key-n.webp', (n*255).round().astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 88])
big = cv2.resize(rng.normal(size=(12, 26)).astype(np.float32), (W, H), interpolation=cv2.INTER_CUBIC)
rough = .27+.035*big+.02*streaks(40, .8, 1, 5)+.30*eng+.12*cv2.GaussianBlur(scr, (0, 0), 1)
cav = 1-.62*cv2.GaussianBlur(a, (0, 0), 2.2)
m = np.stack([np.zeros_like(rough), np.clip(rough, .12, .8), np.clip(cav, 0, 1)], 2)   # R=ao G=rough
m = cv2.resize(m, (1024, 452), interpolation=cv2.INTER_AREA)
cv2.imwrite(out+'/key-r.webp', (m*255).astype(np.uint8), [cv2.IMWRITE_WEBP_QUALITY, 80])
