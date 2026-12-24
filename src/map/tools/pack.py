# /// script
# dependencies = ["numpy", "pillow", "scipy"]
# ///
"""把 art-src/sprites 切开、压掉发白的山脚、往透明处扩色防白边，拼成 public/art/map/ 下的图集。
运行：uv run --script src/map/tools/pack.py（在项目根目录）。同时写出 src/map/atlas.gen.ts。"""
import json, numpy as np
from pathlib import Path
from PIL import Image
from scipy import ndimage as nd
SRC, OUT = Path('art-src/sprites'), Path('public/art/map'); OUT.mkdir(parents=True, exist_ok=True)
load = lambda n: np.asarray(Image.open(SRC / f'{n}.png').convert('RGBA')).astype(np.float32) / 255
def trim(a, t=.08):
    m = a[..., 3] > t; ys, xs = np.where(m.any(1))[0], np.where(m.any(0))[0]; return a[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1].copy()
def foot(a, name):
    """每一列找到山脚，往上淡出；发白的底色拉回赭石"""
    h, w = a.shape[:2]; al = a[..., 3]
    bot = np.where((al > .5).any(0), h - 1 - np.argmax(al[::-1] > .5, axis=0), 0).astype(np.float32)
    env = nd.minimum_filter1d(nd.gaussian_filter1d(nd.median_filter(bot, 41), 22), 31)
    rng = np.random.default_rng(3); wob = nd.gaussian_filter1d(rng.standard_normal(w), 26, mode='wrap'); wob = wob / abs(wob).max()
    y = np.arange(h)[:, None]; H = h
    d = env[None] - y  # 离山脚多高
    lum, sat = a[..., :3].mean(-1), a[..., :3].max(-1) - a[..., :3].min(-1)
    pale = np.clip((lum - .52) / .16, 0, 1) * np.clip((.42 - sat) / .16, 0, 1) * np.clip(1 - d / (H * .22), 0, 1)
    pale = nd.gaussian_filter(pale, 3)
    och = np.array([.66, .47, .25], np.float32); a[..., :3] = a[..., :3] * (1 - pale[..., None] * .9) + och * (.8 + .35 * (lum[..., None] - .5)) * pale[..., None] * .9
    lo, hi = H * (.035 + .02 * wob), H * (.15 + .05 * wob); lo = np.maximum(lo, 9); hi = np.minimum(np.maximum(hi, lo + 26), 120)
    t = np.clip((d - lo) / (hi - lo), 0, 1); a[..., 3] = al * t * t * (3 - 2 * t)
    return a
def bleed(a):
    m = a[..., 3] > .35; i = nd.distance_transform_edt(~m, return_distances=False, return_indices=True); rgb = a[..., :3][i[0], i[1]]
    # 半透明的边缘也用里面的颜色，避免发白的一圈
    k = np.clip(a[..., 3:] * 1.6 - .5, 0, 1); a[..., :3] = a[..., :3] * k + rgb * (1 - k); return a
def split(a, n):
    lab, c = nd.label(nd.binary_dilation(a[..., 3] > .25, iterations=5)); box = nd.find_objects(lab); area = nd.sum(a[..., 3] > .25, lab, range(1, c + 1))
    keep = sorted(np.argsort(-area)[:n], key=lambda i: box[i][1].start); out = []
    for i in keep: b = a[box[i]].copy(); b[..., 3] *= lab[box[i]] == i + 1; out.append(trim(b))
    return out
def resize(a, s):
    p = a.copy(); p[..., :3] *= p[..., 3:]; h, w = a.shape[:2]; W, H = round(w * s), round(h * s)
    ch = [np.asarray(Image.fromarray(p[..., i], 'F').resize((W, H), Image.LANCZOS)) for i in range(4)]; q = np.stack(ch, -1); al = np.clip(q[..., 3:], 0, 1)
    q[..., :3] = np.clip(q[..., :3] / np.maximum(al, 1e-3), 0, 1); q[..., 3:] = al; return q
items = []
for n in range(1, 9): items.append((f'm{n}', resize(foot(trim(load(f'm{n}')), n), .88)))
for f, names, s in [('pines', ['pine0', 'pine1', 'grove', 'leafy'], .8), ('houses', ['pavilion', 'village', 'tower', 'bridge'], .78), ('boats', ['punt', 'junk', 'skiff', 'crane0', 'crane1'], .7)]:
    for nm, a in zip(names, split(load(f), len(names))): items.append((nm, resize(a, s)))
W, G = 4096, 18; placed, sky = {}, [(0, 0, W)]  # 天际线装箱
def put(w, h):
    best = None
    for i, (x, y, _) in enumerate(sky):
        if x + w > W: continue
        top = max(sy for sx, sy, sw in sky if sx < x + w and sx + sw > x)
        if best is None or (top + h, x) < best[:2]: best = (top + h, x, top)
    b, x, y = best; new = []
    for sx, sy, sw in sky:
        if sx < x: new.append((sx, sy, min(sw, x - sx)))
        if sx + sw > x + w: q = max(sx, x + w); new.append((q, sy, sx + sw - q))
    new.append((x, b, w)); sky[:] = sorted(new); return x, y
for nm, a in sorted(items, key=lambda t: -t[1].shape[0]): h, w = a.shape[:2]; placed[nm] = put(w + G, h + G)
H = max(y for _, y, _ in sky); H = (H + 15) // 16 * 16; atlas = np.zeros((H, W, 4), np.float32); cells = {}
for nm, a in items:
    x, y = placed[nm]; h, w = a.shape[:2]; pad = np.pad(a, ((G // 2, G // 2), (G // 2, G // 2), (0, 0)))
    atlas[y:y + h + G, x:x + w + G] = bleed(pad); cells[nm] = [x + G // 2, y + G // 2, w, h]
img = Image.fromarray((atlas * 255 + .5).astype(np.uint8), 'RGBA'); img.save(OUT / 'atlas.webp', quality=80, alpha_quality=88, method=6, exact=True)
half = resize(atlas, .5); half = Image.fromarray((half * 255 + .5).astype(np.uint8), 'RGBA'); half.save(OUT / 'atlas-m.webp', quality=80, alpha_quality=88, method=6)

# 地皮：从画里的石绿坡上取一块块笔触，缝成可以无缝平铺的明暗纹理
rng = np.random.default_rng(11); T, P, O = 768, 128, 40; pool = []
for nm in ('m5', 'm1', 'm4', 'm6'):
    a = load(nm); L = a[..., :3].mean(-1); hp = L - nd.gaussian_filter(L, 26); g = a[..., 1] - a[..., 0]; gold = (a[..., 0] - a[..., 2] > .42) & (a[..., 0] > .7)
    for _ in range(9000):
        y, x = rng.integers(0, a.shape[0] - P), rng.integers(0, a.shape[1] - P); s = np.s_[y:y + P, x:x + P]
        if a[s][..., 3].min() > .97 and g[s].mean() > .06 and gold[s].mean() < .004 and hp[s].std() < .075 and abs(nd.gaussian_filter(hp[s], 12)).max() < .05 and (nd.gaussian_filter(L[s], 1.5) < .2).mean() < .004: pool.append(hp[s] / hp[s].std())
print('地皮候选', len(pool)); pool = np.array(pool[:1400]); S = P - O; N = T // S; T = N * S; tile = np.zeros((T, T), np.float32); done = np.zeros((T, T), bool)
for j in range(N):
    for i in range(N):
        ys, xs = (np.arange(P) + j * S) % T, (np.arange(P) + i * S) % T; cur, m = tile[np.ix_(ys, xs)], done[np.ix_(ys, xs)]
        err = ((pool - cur) ** 2 * m).sum((1, 2)); p = pool[rng.choice(np.argsort(err)[:6])]
        ramp = np.minimum(np.minimum(np.arange(P) + 1, P - np.arange(P)) / O, 1); k = np.minimum.outer(ramp, ramp); e = nd.gaussian_filter((p - cur) ** 2, 2); k = np.clip((k - .5) * 3 + .5 , 0, 1)
        b = np.where(m, k, 1); mix = cur * (1 - b) + p * b; mix = np.where(m & (b < 1) & (b > 0), mix / np.sqrt(b * b + (1 - b) ** 2), mix); tile[np.ix_(ys, xs)] = mix; done[np.ix_(ys, xs)] = True
tile = np.clip(tile / 3.2 * .5 + .5, 0, 1); Image.fromarray((tile * 255).astype(np.uint8), 'L').convert('RGB').save(OUT / 'cun.webp', quality=78, method=6)
prof = {}  # 每座山的剪影：24 列，各列的顶在多高（0 底 1 顶），摆山时用来判断会不会挡住泉
for nm, a in items:
    if nm[0] == 'm':
        h, w = a.shape[:2]; m = a[..., 3] > .4; top = np.where(m.any(0), 1 - m.argmax(0) / h, 0); prof[nm] = [round(float(top[int(i * w / 24):int((i + 1) * w / 24)].max()), 2) for i in range(24)]
Path('src/map/atlas.gen.ts').write_text('// 由 src/map/tools/pack.py 生成，不要手改。\n' + f'export const ATLAS_W = {W}, ATLAS_H = {H}\n/** [x, y, 宽, 高]，像素 */\nexport const CELLS: Record<string, [number, number, number, number]> = ' + json.dumps(cells) + '\nexport const PROFILE: Record<string, number[]> = ' + json.dumps(prof) + '\n')
for f in OUT.iterdir(): print(f, f.stat().st_size // 1024, 'KB')
print(W, H, cells)
