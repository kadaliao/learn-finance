import * as T from 'three'
import { NODES, NODE_BY_ID, CHILDREN, EDGES, ancestors, type RiverId } from '../content/graph.ts'
import type { Water } from '../state/store.ts'
import { ATLAS_W, ATLAS_H, CROSSINGS, DEPTH, GRID, INDEX, INNER, N, STRIDE, WIDE, buildChains, buildWorld, cardData, cellUv, linkOf, links, plantCards, routes, springs, type Card, type ChainGeo, type World } from './world.ts'
import { CARD, MAST, RIVER, SEA, SKY, SPLASH, SPRING, TERRAIN } from './shaders.ts'
import { Labels, neighbor } from './labels.ts'
import { clamp, lerp, mulberry, smooth } from './math.ts'

export interface EngineCb { select(id?: string): void; open(id: string): void; hover(id?: string): void; introEnd(): void; say(s: string): void }
interface Pose { x: number; z: number; dist: number; yaw: number; pitch: number }
interface Tween { t0: number; dur: number; fn(k: number): void; end?(): void }
const FOV = 26, TV = Math.tan(FOV * Math.PI / 360), D2R = Math.PI / 180
const DMIN = 26, DMAX = 330
const FULLY = 999
const easeIO = (t: number) => t < .5 ? 4 * t * t * t : 1 - (-2 * t + 2) ** 3 / 2
const easeO = (t: number) => 1 - (1 - t) ** 3
const lod = (w?: Water) => w === 'flowing' ? 1 : w === 'trickle' ? .5 : 0

export class Engine {
  private r: T.WebGLRenderer; private scene = new T.Scene(); private cam = new T.PerspectiveCamera(FOV, 1, 2, 900)
  private W = 1; private H = 1; private dpr = 1; private low: boolean; private reduced: boolean
  private world: World; private chains: ChainGeo[]; private cards: Card[]; private labels: Labels
  private u: Record<string, T.IUniform>; private mats: T.RawShaderMaterial[] = []; private trash: { dispose(): void }[] = []
  // 掌握度
  private mastRT: T.WebGLRenderTarget; private mastScene = new T.Scene(); private mastCam = new T.Camera(); private mastDirty = true
  private uA = Array.from({ length: N }, () => new T.Vector4()); private uB = Array.from({ length: N }, () => new T.Vector4(FULLY, 1, 0, 0))
  // 河与泉的状态
  private cd: Float32Array; private ctex: T.DataTexture; private hlC: Float32Array; private hlCt: Float32Array
  private sState: T.InstancedBufferAttribute; private sMark: T.InstancedBufferAttribute; private pool = new Float32Array(N); private seep = new Float32Array(N); private seepT = new Float32Array(N); private hlN = new Float32Array(N).fill(1); private hlNt = new Float32Array(N).fill(1); private ripple = new Float32Array(N)
  private dim = 0; private dimT = 0
  private cardBuf: T.InstancedInterleavedBuffer; private cardSrc: Float32Array; private cardMesh: T.Mesh; private fade: Float32Array; private fadeT: Float32Array; private order: number[]; private cranes: { i: number; t0: number; a: number; r: number; o: T.Vector3 }[] = []; private craneBase: number
  private splash: T.Points
  // 时间
  private raf = 0; private last = 0; private clock = 0; private water = 0; private active = false; private dead = false; private lost = false; private ready = false; private tweens: Tween[] = []
  // 镜头
  private cur: Pose; private goal: Pose; private flight?: { a: Pose; b: Pose; t: number; dur: number; hop: number }; private vel = { x: 0, z: 0 }; private yawU = 0; private pitchU = 0
  private intro: 'hold' | 'fly' | 'done' = 'done'; private fly?: { t: number; path: T.CatmullRomCurve3 }; private glory = 0; private showLabels = 1
  // 输入
  private ptr = new Map<number, { x: number; y: number }>(); private moved = 0; private pinch?: { d: number; a: number }; private downAt = 0; private lastTap = { t: 0, i: -1 }; private hoverI = -1
  private state: Record<string, Water> = {}; private pending?: Record<string, Water>; private busyUntil = 0
  private selected = -1; private river?: RiverId; private route?: string[]; private ro: ResizeObserver; private off: (() => void)[] = []
  private camMoved = true; private fpsN = 0; private fpsT = 0; private proj = new T.Matrix4(); private lastPM = new T.Matrix4()
  stats = { ms: [] as number[], calls: 0, tris: 0 }

  private host: HTMLElement; private cb: EngineCb
  constructor(host: HTMLElement, cb: EngineCb) {
    this.host = host; this.cb = cb
    this.reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
    this.low = matchMedia('(pointer: coarse)').matches || Math.min(innerWidth, innerHeight) < 560
    this.dpr = Math.min(devicePixelRatio || 1, this.low ? 1.75 : 2)
    const r = this.r = new T.WebGLRenderer({ antialias: true, powerPreference: 'high-performance', alpha: false, stencil: false })
    r.outputColorSpace = T.LinearSRGBColorSpace; r.autoClear = false; r.info.autoReset = false; r.domElement.setAttribute('aria-hidden', 'true'); host.prepend(r.domElement)
    this.world = buildWorld(); this.chains = buildChains(this.world); this.cards = plantCards(this.world, this.low ? .5 : 1)

    // 公用 uniform
    const rect = new T.Vector4(GRID.x0, GRID.z0, 1 / (GRID.w - 1), 1 / (GRID.h - 1))
    this.mastRT = this.keep(new T.WebGLRenderTarget(this.low ? 256 : 384, this.low ? 192 : 288, { depthBuffer: false }))
    this.u = { uMast: { value: this.mastRT.texture }, uSilk: { value: this.silkTex() }, uRect: { value: rect }, uRes: { value: new T.Vector2() }, uFog: { value: new T.Vector3(200, 600, .6) }, uTime: { value: 0 }, uDim: { value: 0 }, uDpr: { value: 1 }, uPx: { value: 0 }, uNear: { value: 8 }, uMinS: { value: 5.6 } }
    const mf = MAST(N), mm = this.mat(mf, { uA: { value: this.uA }, uB: { value: this.uB } }); mm.depthTest = mm.depthWrite = false
    this.mastScene.add(this.quad(mm)); springs.forEach((s, i) => this.uA[i].set(s.x, s.z, 0, 0))

    const bounds = new T.Vector4(-WIDE + 3, GRID.z0 + 2, WIDE - 3, 162)
    const sky = this.quad(this.mat(SKY)); sky.renderOrder = 2.5; /* 放在山和海之后画，被挡住的就不必上色 */ (sky.material as T.Material).depthWrite = false; this.scene.add(sky)
    this.scene.add(this.terrain(bounds), this.sea(bounds))
    // 河
    this.cd = new Float32Array(this.chains.length * 8); this.hlC = new Float32Array(this.chains.length); this.hlCt = new Float32Array(this.chains.length)
    this.chains.forEach((c, i) => { this.cd[i * 4 + 2] = FULLY; const o = (this.chains.length + i) * 4; this.cd[o + 1] = c.sea && c.pts[c.pts.length - 2] < .06 ? 1 : 0; this.cd[o + 2] = c.len; this.cd[o + 3] = clamp(c.slope * 6, 0, 3) })
    this.ctex = this.keep(new T.DataTexture(this.cd, this.chains.length, 2, T.RGBAFormat, T.FloatType)); this.ctex.needsUpdate = true
    this.buildRivers()
    // 泉
    const sp = this.springMesh(); this.sState = sp.state; this.sMark = sp.mark; this.scene.add(sp.mesh)
    // 立牌
    this.craneBase = this.cards.length; for (let i = 0; i < 5; i++) this.cards.push({ x: 0, y: -50, z: 0, w: .001, cell: i % 2 ? 'crane0' : 'crane1', kind: 4, a: 0, tint: 0, k: 0, h: 1 })
    this.cardSrc = cardData(this.cards); this.fade = new Float32Array(this.cards.length).fill(1); this.fadeT = new Float32Array(this.cards.length).fill(1); this.order = this.cards.map((_, i) => i)
    const cg = this.keep(new T.InstancedBufferGeometry()); cg.setAttribute('position', new T.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2)); cg.setIndex([0, 1, 2, 2, 1, 3])
    this.cardBuf = new T.InstancedInterleavedBuffer(new Float32Array(this.cardSrc), STRIDE); this.cardBuf.setUsage(T.DynamicDrawUsage)
    ;['iPos', 'iUv', 'iK'].forEach((n, k) => cg.setAttribute(n, new T.InterleavedBufferAttribute(this.cardBuf, 4, k * 4))); cg.instanceCount = this.cards.length
    const cm = this.mat(CARD, { uMap: { value: null }, uRight: { value: new T.Vector3(1, 0, 0) }, uUp: { value: new T.Vector3(0, 1, 0) }, uAtlas: { value: new T.Vector2(ATLAS_W, ATLAS_H) }, uBiasMip: { value: -.6 } }, true); cm.side = T.DoubleSide
    this.cardMesh = new T.Mesh(cg, cm); this.cardMesh.frustumCulled = false; this.cardMesh.renderOrder = 6; this.cardMesh.visible = false; this.scene.add(this.cardMesh)
    // 水花
    const pg = this.keep(new T.BufferGeometry()), R = mulberry(5), pp = new Float32Array(170 * 4); for (let i = 0; i < pp.length; i++) pp[i] = R(); pg.setAttribute('position', new T.BufferAttribute(pp, 4))
    this.splash = new T.Points(pg, this.mat(SPLASH, { uO: { value: new T.Vector3() }, uT: { value: 0 }, uPxS: { value: 1 } }, true)); this.splash.frustumCulled = false; this.splash.renderOrder = 8; this.splash.visible = false; this.scene.add(this.splash)

    this.labels = new Labels(host, { click: i => { if (this.moved < 6) this.cb.select(NODES[i].id) }, dbl: i => this.cb.open(NODES[i].id), hover: i => this.setHover(i), river: id => this.flyToRiver(id) })
    this.cur = { ...this.home() }; this.goal = { ...this.cur }
    this.ro = new ResizeObserver(() => this.resize()); this.ro.observe(host); this.resize(); this.cur = { ...this.home() }; this.goal = { ...this.cur }
    this.bind(); this.load()
  }
  // ---------- 搭建 ----------
  private keep<X extends { dispose(): void }>(x: X) { this.trash.push(x); if (x instanceof T.BufferGeometry) x.boundingSphere = new T.Sphere(new T.Vector3(), 1e4); return x }
  private mat(s: { v: string; f: string }, extra: Record<string, T.IUniform> = {}, blend = false) {
    const m = new T.RawShaderMaterial({ glslVersion: T.GLSL3, vertexShader: s.v, fragmentShader: s.f, uniforms: { ...this.u, ...extra }, transparent: blend, depthWrite: !blend, premultipliedAlpha: true }); this.mats.push(m); return this.keep(m)
  }
  private quad(m: T.Material) { const g = this.keep(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const q = new T.Mesh(g, m); q.frustumCulled = false; return q }
  /** 绢：经纬粗细不匀的线，偶尔有断头 */
  private silkTex() {
    const S = 512, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d')!, R = mulberry(99); g.fillStyle = '#808080'; g.fillRect(0, 0, S, S)
    for (let y = 0; y < S; y += 2) { const v = 128 + (R() - .5) * 96; g.fillStyle = `rgba(${v},${v},${v},.62)`; g.fillRect(0, y, S, 1 + (R() < .3 ? 1 : 0)) }
    for (let x = 0; x < S; x += 2) { const v = 128 + (R() - .5) * 88; g.fillStyle = `rgba(${v},${v},${v},.42)`; g.fillRect(x, 0, 1 + (R() < .3 ? 1 : 0), S) }
    for (let i = 0; i < 1500; i++) { const v = R() < .5 ? 60 : 205, l = 6 + R() * 40; g.fillStyle = `rgba(${v},${v},${v},.17)`; if (R() < .6) g.fillRect(R() * S, R() * S, l, 1); else g.fillRect(R() * S, R() * S, 1, l) }
    const t = this.keep(new T.CanvasTexture(c)); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.NoColorSpace; return t
  }
  private terrain(bounds: T.Vector4) {
    const st = this.low ? .9 : .55, xs: number[] = [], w = this.world; for (let x = -WIDE; x < -INNER - 2; x += 2.4) xs.push(x); for (let x = -INNER - 1; x < INNER + 1; x += st) xs.push(x); for (let x = INNER + 1; x <= WIDE; x += 2.4) xs.push(x)
    const nx = xs.length, nz = Math.floor((GRID.h - 3) / st) + 1
    const p = new Float32Array(nx * nz * 3), n = new Float32Array(nx * nz * 3), d = new Float32Array(nx * nz), ix: number[] = []
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) { const x = xs[i], z = GRID.z0 + 1 + j * st; p[k * 3] = x; p[k * 3 + 1] = w.height(x, z); p[k * 3 + 2] = z; d[k] = w.dist(x, z) }
    for (let j = 0, k = 0; j < nz; j++) for (let i = 0; i < nx; i++, k++) {
      const a = i ? 1 : 0, c = i < nx - 1 ? 1 : 0, e = j ? nx : 0, f = j < nz - 1 ? nx : 0, gx = (p[(k - a) * 3 + 1] - p[(k + c) * 3 + 1]) / (xs[i + c] - xs[i - a]), gz = (p[(k - e) * 3 + 1] - p[(k + f) * 3 + 1]) / (st * ((e ? 1 : 0) + (f ? 1 : 0))), L = Math.hypot(gx, 1, gz)
      n[k * 3] = gx / L; n[k * 3 + 1] = 1 / L; n[k * 3 + 2] = gz / L
      if (i < nx - 1 && j < nz - 1 && Math.max(p[k * 3 + 1], p[(k + 1) * 3 + 1], p[(k + nx) * 3 + 1], p[(k + nx + 1) * 3 + 1]) > -.6) ix.push(k, k + nx, k + 1, k + 1, k + nx, k + nx + 1)
    }
    const g = this.keep(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('aN', new T.BufferAttribute(n, 3)); g.setAttribute('aD', new T.BufferAttribute(d, 1)); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1))
    const m = new T.Mesh(g, this.mat(TERRAIN, { uCun: { value: null }, uBounds: { value: bounds } })); m.frustumCulled = false; m.renderOrder = 1; return m
  }
  private sea(bounds: T.Vector4) {
    const q = 1.5, hw = Math.ceil(2 * WIDE / q) + 1, hh = Math.ceil((GRID.h - 1) / q) + 1, h = new Uint8Array(hw * hh * 4); for (let j = 0; j < hh; j++) for (let i = 0; i < hw; i++) { const k = (j * hw + i) * 4; h[k] = clamp((this.world.height(-WIDE + i * q, GRID.z0 + j * q) + 12) / 16) * 255; h[k + 3] = 255 }
    const t = this.keep(new T.DataTexture(h, hw, hh, T.RGBAFormat)); t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true
    const x0 = -WIDE, x1 = WIDE, z0 = 50, z1 = 420, g = this.keep(new T.BufferGeometry()); g.setAttribute('position', new T.BufferAttribute(new Float32Array([x0, 0, z0, x0, 0, z1, x1, 0, z0, x1, 0, z1]), 3)); g.setIndex([0, 1, 2, 2, 1, 3])
    const m = new T.Mesh(g, this.mat(SEA, { uH: { value: t }, uHR: { value: new T.Vector2(-12, 16) }, uHRect: { value: new T.Vector4(-WIDE, GRID.z0, 1 / (hw * q), 1 / (hh * q)) }, uBounds: { value: new T.Vector4(bounds.x, -100, bounds.z, 405) } })); m.frustumCulled = false; m.renderOrder = 2; return m
  }
  private buildRivers() {
    const pos: number[] = [], side: number[] = [], info: number[] = [], ix: number[] = [], bix: number[] = []
    this.chains.forEach((c, ci) => { const m = c.s.length, b = pos.length / 3
      for (let i = 0; i < m; i++) { const nx = -c.tan[i * 2 + 1], nz = c.tan[i * 2], x = c.pts[i * 3], y = c.pts[i * 3 + 1], z = c.pts[i * 3 + 2]
        for (const s of [-1, 1]) { pos.push(x, y, z); side.push(nx * s, 0, nz * s); info.push(s, ci, c.half, c.s[i]) }
        if (i < m - 1) { const k = b + i * 2; ix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) } } })
    // 渡槽：上面那条河在交叉处再画一遍
    for (const [x, z, , , e] of CROSSINGS) for (const ci of routes[e]) { const c = this.chains[ci]; let b = 0; for (let k = 0; k < ci; k++) b += this.chains[k].s.length * 2; for (let i = 0; i < c.s.length - 1; i++) if (Math.hypot(c.pts[i * 3] - x, c.pts[i * 3 + 2] - z) < 1.7) { const k = b + i * 2; bix.push(k, k + 2, k + 1, k + 1, k + 2, k + 3) } }
    const at = (g: T.BufferGeometry) => { g.setAttribute('position', P); g.setAttribute('aSide', S); g.setAttribute('aInfo', I) }
    const P = new T.BufferAttribute(new Float32Array(pos), 3), S = new T.BufferAttribute(new Float32Array(side), 3), I = new T.BufferAttribute(new Float32Array(info), 4)
    const g = this.keep(new T.BufferGeometry()), h = this.keep(new T.BufferGeometry()); at(g); at(h); g.setIndex(new T.BufferAttribute(new Uint32Array(ix), 1)); h.setIndex(new T.BufferAttribute(new Uint32Array(bix), 1))
    ;[[g, 1, .0011, 3], [g, 0, .0013, 4], [h, 1, .0015, 5], [h, 0, .0017, 5.5]].forEach(([geo, grow, bias, ord]) => { const m = this.mat(RIVER, { uChain: { value: this.ctex }, uGrow: { value: grow }, uBias: { value: bias } }, true); m.side = T.DoubleSide; const q = new T.Mesh(geo as T.BufferGeometry, m); q.frustumCulled = false; q.renderOrder = ord as number; this.scene.add(q) })
  }
  private springMesh() {
    // 池边一圈卵石：每块一个小拱面；再加一张水面
    const M = 48, p: number[] = [], k: number[] = [], ix: number[] = [], R = mulberry(31)
    const ST = 13; let a0 = 0; const cut = Array.from({ length: ST }, () => .7 + R() * .6), sum = cut.reduce((a, b) => a + b, 0)
    cut.forEach((c, id) => { const a1 = a0 + c / sum * Math.PI * 2, w = .30 + R() * .14, hh = .26 + R() * .2, mid = 1.24 + R() * .1, A = 6, B = 5, v0 = p.length / 3
      for (let i = 0; i <= A; i++) for (let j = 0; j <= B; j++) { const f = i / A * 2 - 1, e = j / B * 2 - 1, t = lerp(a0, a1, i / A), bulge = Math.sqrt(Math.max(0, 1 - Math.abs(f) ** 2.6)), y = hh * Math.sqrt(Math.max(0, 1 - e * e)) * (.35 + .65 * bulge), r = mid + e * w * (.72 + .28 * bulge); p.push(Math.cos(t) * r, Math.abs(e) > .99 ? -.35 : y, Math.sin(t) * r); k.push(0, id, f); if (i < A && j < B) { const v = v0 + i * (B + 1) + j; ix.push(v, v + 1, v + B + 1, v + B + 1, v + 1, v + B + 2) } }
      a0 = a1 })
    const c = p.length / 3; p.push(0, 0, 0); k.push(1, 0, 0); for (let i = 0; i <= M; i++) { const t = i / M * Math.PI * 2; p.push(Math.cos(t) * 1.13, 0, Math.sin(t) * 1.13); k.push(1, 0, 0); if (i < M) ix.push(c, c + 1 + i, c + 2 + i) }
    const g = this.keep(new T.InstancedBufferGeometry()); g.setAttribute('position', new T.BufferAttribute(new Float32Array(p), 3)); g.setAttribute('aK', new T.BufferAttribute(new Float32Array(k), 3)); g.setIndex(ix); g.instanceCount = N
    const ip = new Float32Array(N * 3); springs.forEach((s, i) => ip.set([s.x, Math.max(this.world.height(s.x, s.z), .1), s.z], i * 3)); g.setAttribute('iPos', new T.InstancedBufferAttribute(ip, 3))
    const state = new T.InstancedBufferAttribute(new Float32Array(N * 4), 4), mark = new T.InstancedBufferAttribute(new Float32Array(N * 2), 2); state.setUsage(T.DynamicDrawUsage); mark.setUsage(T.DynamicDrawUsage); g.setAttribute('iState', state); g.setAttribute('iMark', mark)
    const m = this.mat(SPRING); m.side = T.DoubleSide; const mesh = new T.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5.8; return { mesh, state, mark }
  }
  private async load() {
    const base = (import.meta.env.BASE_URL ?? './') + 'art/map/'
    const img = async (f: string) => { const i = new Image(); i.decoding = 'async'; i.src = base + f; await i.decode(); return i }
    const tex = (i: HTMLImageElement, wrap = false) => { const t = this.keep(new T.Texture(i)); t.colorSpace = T.NoColorSpace; t.premultiplyAlpha = !wrap; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; t.anisotropy = Math.min(8, this.r.capabilities.getMaxAnisotropy()); if (wrap) t.wrapS = t.wrapT = T.RepeatWrapping; t.needsUpdate = true; return t }
    const grey = this.keep(new T.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1)); grey.needsUpdate = true
    const set = (n: string, t: T.Texture) => this.mats.forEach(m => { if (n in m.uniforms) m.uniforms[n].value = t }); set('uCun', grey)
    try {
      const [a, c] = await Promise.all([img(this.low ? 'atlas-m.webp' : 'atlas.webp'), img('cun.webp')]); if (this.dead) return
      set('uMap', tex(a)); set('uCun', tex(c, true)); this.cardMesh.visible = true
    } catch { /* 图没到：只有地形、河和泉，照样能用 */ }
    // 水花平时藏着，头一回通水才编译着色器会卡一下：趁还盖着绢，先画一帧
    this.splash.visible = true; this.r.render(this.scene, this.cam); this.splash.visible = false; this.camMoved = true
    this.ready = true; this.host.dispatchEvent(new Event('wm-ready')); this.kick()
  }

  // ---------- 外部状态 ----------
  setActive(on: boolean) { if (on === this.active) return; this.active = on; if (on) { this.last = 0; this.kick(); if (this.pending) { const p = this.pending; this.pending = undefined; this.applyWater(p) } } else cancelAnimationFrame(this.raf), this.raf = 0 }
  private kick() { if (!this.raf && this.active && !this.dead && !this.lost && this.ready) this.raf = requestAnimationFrame(this.frame) }
  setWater(w: Record<string, Water>) {
    const first = !Object.keys(this.state).length; if (!first && NODES.every(n => this.state[n.id] === w[n.id])) { this.pending = undefined; return }
    this.labels.setWater(w)
    if (first) { this.state = { ...w }; this.snapWater(); return }
    if (!this.active || this.intro !== 'done') { this.pending = { ...w }; return }
    this.applyWater(w)
  }
  private linkLv(l: number, w = this.state) { const a = NODES[links[l].from].id, t = links[l].to; if (w[a] !== 'flowing') return 0; if (t < 0) return .5; const b = w[NODES[t].id]; return b === 'flowing' ? 1 : b === 'trickle' ? .5 : .2 }
  private chainLv(c: number, w = this.state) { let m = 0; for (const e of this.chains[c].edges) m = Math.max(m, this.linkLv(e, w)); return m }
  private snapWater() {
    this.chains.forEach((_, c) => { const o = c * 4, v = this.glory ? (this.chains[c].sea ? .5 : 1) : this.chainLv(c); this.cd[o] = this.cd[o + 1] = v; this.cd[o + 2] = FULLY; this.cd[o + 3] = 0 })
    NODES.forEach((n, i) => { const w = this.state[n.id], v = this.glory ? 1 : lod(w); this.uA[i].z = this.uA[i].w = v ? v === 1 ? 1 : .3 : 0; this.uB[i].x = FULLY; this.uB[i].z = 0; this.pool[i] = v; this.seep[i] = this.seepT[i] = !this.glory && w === 'ready' ? 1 : 0 })
    this.ctex.needsUpdate = true; this.mastDirty = true
  }
  private tween(delay: number, dur: number, fn: (k: number) => void, end?: () => void) { this.tweens.push({ t0: this.clock + delay, dur: Math.max(.001, dur), fn, end }) }
  /** 一段河换水位：水头从上游推到下游 */
  private fill(c: number, lv: number, delay: number, dur: number, foam = 1) { const o = c * 4, len = this.chains[c].len; let on = false
    this.tween(delay, dur, k => { if (!on) { on = true; this.cd[o] = this.cd[o + 2] > len + 1 ? this.cd[o + 1] : this.cd[o]; this.cd[o + 1] = lv } this.cd[o + 2] = k * (len + 3); this.cd[o + 3] = foam * (k < 1 ? 1 : 0); this.ctex.needsUpdate = true }, () => { this.cd[o] = lv; this.cd[o + 1] = lv; this.cd[o + 2] = FULLY; this.cd[o + 3] = 0; this.ctex.needsUpdate = true }) }
  private bloom(i: number, m: number, delay: number, dur: number, glow = 1) { let on = false
    this.tween(delay, dur, k => { if (!on) { on = true; this.uA[i].z = this.uA[i].w; this.uA[i].w = m } this.uB[i].x = k * 58; this.uB[i].z = glow * smooth(0, .05, k) * smooth(1, .6, k); this.mastDirty = true }, () => { this.uA[i].z = this.uA[i].w = m; this.uB[i].x = FULLY; this.uB[i].z = 0; this.mastDirty = true }) }
  private fillPool(i: number, v: number, delay: number, dur: number) { let a = -1; this.tween(delay, dur, k => { if (a < 0) a = this.pool[i]; this.pool[i] = lerp(a, v, easeO(k)) + Math.sin(k * Math.PI) * .12 * (v > .9 ? 1 : 0) }) }
  private applyWater(w: Record<string, Water>) {
    const old = this.state; this.state = { ...w }; const fresh = NODES.filter(n => w[n.id] === 'flowing' && old[n.id] !== 'flowing').map(n => INDEX[n.id])
    const cer = !this.reduced && fresh.length && fresh.length <= 3
    if (this.reduced) { this.tweens = []; this.snapWater(); return }
    const handled = new Set<number>()
    if (cer) fresh.sort((a, b) => DEPTH[a] - DEPTH[b]).forEach((i, k) => this.ceremony(i, k * 2.4, handled, k === 0))
    // 其余变化：一起变时按深浅次第推开，像一整个春天从源头走到海边
    const wave = fresh.length > 3, d0 = (i: number) => wave ? DEPTH[i] * .24 : 0
    this.chains.forEach((c, ci) => { if (handled.has(ci)) return; const v = this.chainLv(ci); if (Math.abs(v - this.cd[ci * 4 + 1]) > .01) this.fill(ci, v, d0(Math.min(...c.edges.map(e => links[e].from).sort((a, b) => DEPTH[a] - DEPTH[b]).slice(0, 1))) + (cer ? 2.2 : 0), wave ? .9 : 1.1, wave ? .5 : .2) })
    NODES.forEach((n, i) => { const s = w[n.id]; if (cer && fresh.includes(i)) return; this.tween(cer ? 2.9 : d0(i), .6, () => { this.seepT[i] = s === 'ready' ? 1 : 0 }); if (s === old[n.id]) return
      this.fillPool(i, lod(s), d0(i) + .3, .7); this.bloom(i, s === 'flowing' ? 1 : s === 'trickle' ? .3 : 0, d0(i) + .25, 1.5, wave ? .55 : 0) })
  }
  /** 漫过头再慢慢收回来：那一下整片山都绿了 */
  private flush(i: number, delay: number) { this.tween(delay, 3.4, k => { this.uB[i].w = smooth(0, .1, k) * smooth(1, .45, k); this.mastDirty = true }, () => { this.uB[i].w = 0; this.mastDirty = true }) }
  /** 通水：上游奔来 → 灌满 → 青绿漫开 → 水头奔向下游。约三秒 */
  ceremony(i: number, at = 0, handled = new Set<number>(), lead = true) {
    const id = NODES[i].id, s = springs[i]; this.busyUntil = Math.max(this.busyUntil, this.clock + at + 4.2)
    if (lead) this.flyTo(this.frame3(i, this.selected === i ? this.sx() : .5, this.selected === i ? this.sy() : .58, this.near(i) * .9), .95)
    let arrive = .35
    for (const p of NODE_BY_ID[id].prereqs) {
      if (this.state[p] !== 'flowing') continue
      const r = routes[linkOf.get(INDEX[p] + '>' + i)!], tot = r.reduce((q, c) => q + this.chains[c].len, 0), dur = clamp(tot / 46, .8, 1.35); let run = 0
      for (const c of r) { const L = this.chains[c].len, a = Math.sqrt(run / tot), b = Math.sqrt((run + L) / tot); run += L; if (handled.has(c)) continue; handled.add(c); this.fill(c, this.chainLv(c), at + .3 + a * dur, Math.max(.05, (b - a) * dur), 1.3) }
      arrive = Math.max(arrive, .3 + dur)
    }
    const t = at + arrive; this.tween(t - .15, .1, () => { this.seepT[i] = 0 }); this.fillPool(i, 1, t - .05, .55)
    this.tween(t, 1.6, k => { this.ripple[i] = (1 - k) ** 1.5 })
    const u = (this.splash.material as T.RawShaderMaterial).uniforms, y = this.world.height(s.x, s.z) + .6
    this.tween(t + .02, 2.1, k => { this.splash.visible = k < 1; u.uO.value.set(s.x, y, s.z); u.uT.value = k * 2.1 }, () => { this.splash.visible = false })
    this.bloom(i, 1, t + .12, 1.75); this.flush(i, t + .12); this.crane(i, t + .3)
    let k = 0
    for (const c of CHILDREN[id]) { const r = routes[linkOf.get(i + '>' + INDEX[c])!], tot = r.reduce((q, e) => q + this.chains[e].len, 0), dur = clamp(tot / 34, .7, 1.5); let run = 0
      for (const e of r) { const L = this.chains[e].len; const a = run / tot, b = (run + L) / tot; run += L; if (handled.has(e)) continue; handled.add(e); this.fill(e, Math.max(this.chainLv(e), .2), t + .55 + a * dur + k * .06, Math.max(.05, (b - a) * dur), 1.3) }
      const ci = INDEX[c]; this.tween(t + .55 + dur, 1.1, q => { this.ripple[ci] = (1 - q) * .8 }); k++ }
    const li = links.findIndex(l => l.from === i && l.to < 0); if (li >= 0) for (const e of routes[li]) { if (handled.has(e)) continue; handled.add(e); this.fill(e, .5, t + .5, 1.6, .8) }
    this.cb.say(`${NODES[i].title}通了，水流向${CHILDREN[id].map(c => NODE_BY_ID[c].title).join('、') || '大海'}`)
  }
  private crane(i: number, delay: number) { const s = springs[i], base = new T.Vector3(s.x, this.world.height(s.x, s.z) + 2, s.z); for (let k = 0; k < 3; k++) { const c = this.craneBase + (k + (this.cranes.length ? 2 : 0)) % 5; this.cranes.push({ i: c, t0: this.clock + delay + k * .22, a: k * 1.3, r: 3 + k * 1.5, o: base }) } }

  setSelected(id?: string) {
    const i = id ? INDEX[id] ?? -1 : -1; if (i === this.selected) return; this.selected = i; this.labels.setSelected(i); this.labels.measure(); this.relight()
    if (i >= 0 && this.intro === 'done') this.flyTo(this.frame3(i, this.sx(), this.sy(), this.near(i)), 1.15)
  }
  setRoute(r?: string[]) { if (r === this.route || (r && this.route && r.join() === this.route.join())) return; this.route = r?.length ? r : undefined; this.labels.setRoute(this.route); this.labels.measure(); this.relight(); if (this.route && this.selected < 0 && this.intro === 'done') this.flyTo(this.fit(this.route.map(x => INDEX[x])), 1.4) }
  setRiver(r?: RiverId) { if (r === this.river) return; this.river = r; this.relight(); if (this.intro === 'done') { if (r) this.flyTo(this.fit(NODES.flatMap((n, i) => n.river === r ? [i] : [])), 1.3); else if (this.selected < 0) this.flyTo(this.home(), 1.3) } }
  private flyToRiver(r: RiverId) { this.flyTo(this.fit(NODES.flatMap((n, i) => n.river === r ? [i] : [])), 1.3) }
  /** 谁亮、谁退进雾里 */
  private relight() {
    const L = this.labels, on = new Set<number>(), lk = new Set<number>(); L.force.clear(); L.soft.clear()
    if (this.selected >= 0) {
      const id = NODES[this.selected].id, up = ancestors(id); on.add(this.selected); L.force.add(this.selected)
      for (const a of up) { on.add(INDEX[a]); L.soft.add(INDEX[a]) }
      EDGES.forEach((e, i) => { if ((up.has(e.from) || e.from === id) && (up.has(e.to) || e.to === id)) lk.add(i) })
      for (const p of NODE_BY_ID[id].prereqs) L.force.add(INDEX[p]); for (const c of CHILDREN[id]) L.force.add(INDEX[c])
    } else if (this.route) { this.route.forEach((x, k) => { on.add(INDEX[x]); L.force.add(INDEX[x]); for (let q = 0; q < k; q++) { const e = linkOf.get(INDEX[this.route![q]] + '>' + INDEX[x]); if (e !== undefined) lk.add(e) } }) }
    else if (this.river) { NODES.forEach((n, i) => { if (n.river === this.river) { on.add(i); L.soft.add(i) } }); links.forEach((l, i) => { if (on.has(l.from) && on.has(l.to)) lk.add(i) }) }
    const any = on.size > 0; this.dimT = any ? 1 : 0; L.dimmed = any
    this.hlNt.fill(any ? 0 : 1); for (const i of on) this.hlNt[i] = 1; this.hlCt.fill(0); for (const e of lk) for (const c of routes[e]) this.hlCt[c] = 1
    if (this.selected >= 0) for (const c of CHILDREN[NODES[this.selected].id]) { this.hlNt[INDEX[c]] = .6; for (const e of routes[linkOf.get(this.selected + '>' + INDEX[c])!]) this.hlCt[e] = Math.max(this.hlCt[e], .4) }
    // 挡在亮起的河前面的山，淡成一层薄影
    const pts: [number, number, number][] = []; if (this.dimT) this.chains.forEach((c, k) => { if (this.hlCt[k]) for (let i = 0; i < c.s.length; i += 4) pts.push([c.pts[i * 3], c.pts[i * 3 + 1], c.pts[i * 3 + 2]]) }); for (const i of L.force) pts.push([springs[i].x, springs[i].y + 1, springs[i].z])
    const ty = Math.tan((this.pitchOf(70) - 3 * D2R)), sy = Math.sin(this.cur.yaw), cy = Math.cos(this.cur.yaw)
    this.cards.forEach((c, i) => { let hit = 0; if (this.dimT && (c.kind < 1.5 || c.kind === 5)) for (const p of pts) { const ex = p[0] - c.x, ez = p[2] - c.z, dx = ex * cy - ez * sy, back = -(ex * sy + ez * cy); if (back > -.2 && Math.abs(dx) < Math.abs(c.w) * .46 && p[1] < c.y + (c.kind === 5 ? 4 : c.h * (1 - (Math.abs(dx) / Math.abs(c.w) * 2) ** 2 * .7)) - back * ty) hit++ } this.fadeT[i] = hit ? c.kind === 5 ? 0 : hit > 1 ? .2 : .45 : 1 })
  }
  setIntro(m: 'hold' | 'fly' | 'done') {
    if (m === this.intro) return; const was = this.intro; this.intro = m
    if (m === 'hold') { this.glory = 1; this.showLabels = 0; this.tweens = []; this.snapWater(); this.fly = undefined }
    else if (m === 'fly') { this.glory = 1; this.showLabels = 0; this.snapWater(); if (this.reduced) return this.endFly(true); this.fly = { t: 0, path: this.flyPath() } }
    else if (was !== 'done' && this.glory) this.endFly(true)
    this.camMoved = true
  }
  private endFly(cut: boolean) {
    this.fly = undefined; this.cur = { ...this.home() }; this.goal = { ...this.cur }; const was = this.intro; this.intro = 'done'; this.wither(cut ? .7 : 1.9)
    if (was === 'fly' || cut) this.cb.introEnd()
    if (this.selected >= 0) this.flyTo(this.frame3(this.selected, this.sx(), this.sy(), this.near(this.selected)), 1.2)
  }
  /** 一路飞过的是全盛的江山；落定后颜色退去，剩下真实的进度，等人去通水 */
  private wither(dur: number) {
    if (!this.glory) return; this.glory = 0; if (this.pending) { this.state = this.pending; this.pending = undefined }
    if (this.reduced) { this.snapWater(); return }
    NODES.forEach((n, i) => { const w = this.state[n.id], v = lod(w), d = (11 - DEPTH[i]) / 11 * dur * .55; if (v < 1) { this.fillPool(i, v, d, dur * .4); this.bloom(i, v ? .3 : 0, d, dur * .7, 0) } this.tween(d, .1, () => { this.seepT[i] = w === 'ready' ? 1 : 0 }) })
    this.chains.forEach((c, ci) => { const v = this.chainLv(ci); if (Math.abs(v - this.cd[ci * 4 + 1]) > .01) this.fill(ci, v, (11 - Math.max(...c.edges.map(e => DEPTH[links[e].from]))) / 11 * dur * .5, dur * .5, 0) })
  }

  // ---------- 镜头 ----------
  private pitchOf(d: number) { return clamp(lerp(23, 28, smooth(40, 260, d)) * D2R + this.pitchU, 15 * D2R, 58 * D2R) }
  private home(): Pose { const a = this.W / this.H, dist = clamp(118 / (TV * a), 150, a < 1 ? 270 : DMAX - 20); return { x: 0, z: a < 1 ? 64 : 62, dist, yaw: 0, pitch: this.pitchOf(dist) } }
  /** 界面占掉的地方（见 app.css）：桌面右侧信息卡 384+20，手机底部抽屉 54%，顶上是工具栏 */
  private free() { const n = this.W <= 760, card = this.selected >= 0; return { l: 4, t: n ? 82 : 86, r: !n && card ? this.W - 412 : this.W - 4, b: n && card ? this.H * .46 - 4 : this.H - 4 } }
  /** 选中的泉落在没被挡住的那块正中；题签在泉的上方，所以再往下让一点 */
  private sx() { return this.W <= 760 ? .5 : (this.W - 412) / 2 / this.W } private sy() { return this.W <= 760 ? .39 : .6 }
  /** 选中时的远近：直接上下游要一起进画 */
  private near(i: number) { const s = springs[i], id = NODES[i].id; let m = 0; for (const o of [...NODE_BY_ID[id].prereqs, ...CHILDREN[id]]) { const p = springs[INDEX[o]]; m = Math.max(m, Math.min(60, Math.hypot(p.x - s.x, (p.z - s.z) * .8))) } return clamp(m * 2.3 + 26, 58, this.W < 760 ? 120 : 138) }
  private basis(p: Pose) { const sy = Math.sin(p.yaw), cy = Math.cos(p.yaw), sp = Math.sin(p.pitch), cp = Math.cos(p.pitch); return { r: [cy, 0, -sy], u: [-sy * sp, cp, -cy * sp], f: [-sy * cp, -sp, -cy * cp] } }
  /** 求一个机位，让某点落在画面的 (sx,sy) 处 */
  private frameAt(P: [number, number, number], sx: number, sy: number, dist: number, yaw = this.goal.yaw): Pose {
    const pose: Pose = { x: 0, z: 0, dist, yaw, pitch: this.pitchOf(dist) }, { r, u, f } = this.basis(pose), a = this.W / this.H, nx = (sx * 2 - 1) * TV * a, ny = (1 - sy * 2) * TV
    const d = [0, 1, 2].map(k => r[k] * nx + u[k] * ny + f[k]); let t = dist
    for (let i = 0; i < 12; i++) { const X = [0, 1, 2].map(k => P[k] - d[k] * t + f[k] * dist); pose.x = X[0]; pose.z = X[2]; t += clamp((X[1] - this.world.broad(X[0], X[2])) / d[1], -30, 30) * .8 }
    return pose
  }
  private frame3(i: number, sx: number, sy: number, dist: number) { const s = springs[i]; return this.frameAt([s.x, this.world.height(s.x, s.z), s.z], sx, sy, dist) }
  private fit(ids: number[]): Pose { const xs = ids.map(i => springs[i].x), zs = ids.map(i => springs[i].z), x0 = Math.min(...xs), x1 = Math.max(...xs), z0 = Math.min(...zs), z1 = Math.max(...zs), a = this.W / this.H, dist = clamp(Math.max((x1 - x0 + 34) / (2 * TV * a), (z1 - z0 + 34) * .86 / (2 * TV)), 60, DMAX - 20), cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; return this.frameAt([cx, this.world.broad(cx, cz), cz], .5, .54, dist, 0) }
  private flyTo(b: Pose, dur: number) {
    this.vel.x = this.vel.z = 0; b = this.bound(b); this.yawU = b.yaw; if (this.reduced) { this.cur = { ...b }; this.goal = { ...b }; this.camMoved = true; return }
    const far = Math.hypot(b.x - this.cur.x, b.z - this.cur.z) / Math.max(this.cur.dist, b.dist); this.flight = { a: { ...this.cur }, b, t: 0, dur: dur * clamp(.75 + far * .7, .7, 1.5), hop: clamp(far - .35, 0, .8) * .35 }
  }
  private bound(p: Pose) { const hw = p.dist * TV * this.W / this.H, free = this.selected >= 0 || !!this.route || !!this.river, lx = free ? 112 + hw * .45 : Math.max(4, 130 - hw * .9), hz = p.dist * TV; if (free) { p.dist = clamp(p.dist, DMIN, DMAX); p.x = clamp(p.x, -lx, lx); p.z = clamp(p.z, -12 - hz * .3, 142 + hz * .3); p.yaw = clamp(p.yaw, -.6, .6); return p } p.dist = clamp(p.dist, DMIN, DMAX); p.x = clamp(p.x, -lx, lx); p.z = clamp(p.z, Math.min(60, 2 + hz * .55), Math.max(76, 146 - hz * .55)); p.yaw = clamp(p.yaw, -.6, .6); return p }
  private flyPath() {
    // 从海口沿「资产配置 ← 经济周期 ← … ← 货币」一路逆流
    const via = ['asset-allocation', 'business-cycle', 'central-bank', 'inflation', 'real-rate', 'interest', 'money'].map(x => springs[INDEX[x]]), p = [new T.Vector3(3, 6, 214), new T.Vector3(2, 5.5, 176), new T.Vector3(1, 6.5, 146), new T.Vector3(0, 9, 122)]
    for (let k = 0; k < via.length; k++) { const a = via[k], b = via[Math.min(k + 1, via.length - 1)]; for (const q of [0, .5]) { const x = lerp(a.x, b.x, q), z = lerp(a.z, b.z, q) + 4; p.push(new T.Vector3(x, Math.max(this.world.height(x, z), this.world.broad(x, z - 8)) + 8.5 + Math.max(0, k - 3) * 2.6, z)) } }
    // 走几遍平滑，免得镜头左右急摆
    for (let it = 0; it < 5; it++) for (let i = 2; i < p.length - 1; i++) { p[i].x = lerp(p[i].x, (p[i - 1].x + p[i + 1].x) / 2, .5); p[i].z = lerp(p[i].z, (p[i - 1].z + p[i + 1].z) / 2, .3); p[i].y = Math.max(p[i].y, (p[i - 1].y + p[i + 1].y) / 2) }
    return new T.CatmullRomCurve3(p, false, 'centripetal')
  }
  private poseCam(p: Pose, pos: T.Vector3, look: T.Vector3) { const { f } = this.basis(p), y = this.world.broad(p.x, p.z); look.set(p.x, y, p.z); pos.set(p.x - f[0] * p.dist, y - f[1] * p.dist, p.z - f[2] * p.dist) }
  private va = new T.Vector3(); private vb = new T.Vector3(); private vc = new T.Vector3(); private vd = new T.Vector3()
  private moveCamera(dt: number): void {
    const c = this.cam, { va, vb, vc, vd } = this; let fogA = 0, fogB = 0, near = 7
    if (this.intro === 'hold') { va.set(4, 8.5, 226); vb.set(2, 21, 100); fogA = 95; fogB = 330; near = 5 }
    else if (this.fly) {
      const f = this.fly; f.t += dt; const T1 = 5.3, T2 = 7.1, k = clamp(f.t / T1), e = k < .12 ? k * k / .12 * .56 : lerp(.0672, 1, 1 - (1 - (k - .12) / .88) ** 1.28)
      f.path.getPointAt(clamp(e), va); f.path.getPointAt(clamp(e + .115), vb); const over = clamp((e + .115 - 1) / .115); vb.y += -3.2 + over * 1; vb.z -= over * 26; vb.y = lerp(vb.y, va.y - 1.5, .35)
      if (f.t < .9) { const s = easeIO(f.t / .9); vb.lerp(this.vc.set(2, 21, 100), 1 - s); va.lerp(vd.set(4, 8.5, 226), (1 - s)) }
      if (f.t > T1 - .5) { const s = easeIO(clamp((f.t - T1 + .5) / (T2 - T1 + .5))); this.poseCam(this.home(), vc, vd); va.lerp(vc, s); vb.lerp(vd, s) }
      fogA = lerp(50, 290, smooth(T1 - .5, T2, f.t)); fogB = lerp(230, 720, smooth(T1 - .5, T2, f.t)); near = lerp(11, 26, smooth(3.3, 4.5, f.t)) * lerp(1, 1.6, smooth(T1 - .4, T2, f.t))
      if (f.t >= T2) { this.endFly(false); return this.moveCamera(0) }
    } else {
      const g = this.goal, p = this.cur
      if (this.flight) { const f = this.flight; f.t += dt / f.dur; const k = easeIO(clamp(f.t)), h = Math.sin(clamp(f.t) * Math.PI) * f.hop; p.x = lerp(f.a.x, f.b.x, k); p.z = lerp(f.a.z, f.b.z, k); p.dist = Math.exp(lerp(Math.log(f.a.dist), Math.log(f.b.dist), k)) * (1 + h); p.yaw = lerp(f.a.yaw, f.b.yaw, k); Object.assign(g, p); if (f.t >= 1) this.flight = undefined }
      else {
        if (!this.ptr.size) { g.x += this.vel.x * dt; g.z += this.vel.z * dt; const q = Math.exp(-dt * 4.2); this.vel.x *= q; this.vel.z *= q; if (Math.abs(this.vel.x) + Math.abs(this.vel.z) < .02) this.vel.x = this.vel.z = 0 }
        this.bound(g); const k = this.reduced ? 1 : 1 - Math.exp(-dt * 13); for (const n of ['x', 'z', 'yaw'] as const) p[n] = Math.abs(g[n] - p[n]) < 1e-4 ? g[n] : lerp(p[n], g[n], k); p.dist = Math.abs(g.dist / p.dist - 1) < 1e-4 ? g.dist : Math.exp(lerp(Math.log(p.dist), Math.log(g.dist), k))
      }
      p.pitch = this.pitchOf(p.dist); this.poseCam(p, va, vb); fogA = p.dist * .98; fogB = p.dist * 2.35; near = Math.max(7, p.dist * .22) /* 贴着镜头的山淡掉，别挡住要看的泉 */
    }
    c.position.copy(va); c.up.set(0, 1, 0); c.lookAt(vb); c.near = this.fly || this.intro === 'hold' ? 1 : Math.max(2, this.cur.dist * .12); c.far = 1000; c.updateProjectionMatrix(); c.updateMatrixWorld()
    this.u.uFog.value.set(fogA, fogB, this.fly || this.intro === 'hold' ? .86 : .6); this.u.uNear.value = near; const low = this.intro === 'hold' ? 1 : this.fly ? 1 - smooth(4.6, 6.8, this.fly.t) : 0; this.u.uMinS.value = lerp(5.6, 1.7, low)
    this.proj.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse); this.camMoved = this.camMoved || !this.proj.equals(this.lastPM); this.lastPM.copy(this.proj)
  }
  private project = (x: number, y: number, z: number, o: number[]) => { const e = this.proj.elements, w = e[3] * x + e[7] * y + e[11] * z + e[15]; if (w < 1) return false; o[0] = ((e[0] * x + e[4] * y + e[8] * z + e[12]) / w * .5 + .5) * this.W; o[1] = (.5 - (e[1] * x + e[5] * y + e[9] * z + e[13]) / w * .5) * this.H; o[2] = w; return true }

  // ---------- 每帧 ----------
  private frame = (now: number) => {
    this.raf = 0; if (!this.active || this.dead || this.lost) return; this.raf = requestAnimationFrame(this.frame)
    const raw = this.last ? now - this.last : 16.7, dt = Math.min(raw, 50) / 1000; this.last = now; this.clock += dt; this.water += dt * (this.reduced ? .12 : 1); if (this.stats.ms.length < 2000) this.stats.ms.push(raw)
    for (const w of [...this.tweens]) { const k = (this.clock - w.t0) / w.dur; if (k < 0) continue; w.fn(clamp(k)); if (k >= 1) { w.end?.(); this.tweens.splice(this.tweens.indexOf(w), 1) } }
    this.moveCamera(dt)
    // 亮与暗的过渡
    const q = this.reduced ? 1 : 1 - Math.exp(-dt * 5.5); const dimT = this.dimT * (this.clock < this.busyUntil ? .22 : 1); this.dim = lerp(this.dim, dimT, this.reduced ? 1 : q * .6); if (Math.abs(this.dim - dimT) < .002) this.dim = dimT; this.u.uDim.value = this.dim
    let ch = false; for (let i = 0; i < this.hlC.length; i++) { const a = this.hlC[i], b = this.hlCt[i]; if (a !== b) { this.hlC[i] = Math.abs(a - b) < .004 ? b : lerp(a, b, q); this.cd[(this.hlC.length + i) * 4] = this.hlC[i]; ch = true } } if (ch) this.ctex.needsUpdate = true
    const S = this.sState.array as Float32Array, M = this.sMark.array as Float32Array
    for (let i = 0; i < N; i++) { const a = this.hlN[i], b = this.hlNt[i]; if (a !== b) { this.hlN[i] = Math.abs(a - b) < .004 ? b : lerp(a, b, q); this.uB[i].y = this.hlN[i]; this.mastDirty = true } this.seep[i] = lerp(this.seep[i], this.seepT[i], q); S[i * 4] = this.pool[i]; S[i * 4 + 1] = this.seep[i]; S[i * 4 + 2] = this.hlN[i]; S[i * 4 + 3] = this.ripple[i]; M[i * 2] = lerp(M[i * 2], i === this.selected ? 1 : 0, q); M[i * 2 + 1] = lerp(M[i * 2 + 1], i === this.hoverI ? 1 : 0, q) }
    this.sState.needsUpdate = this.sMark.needsUpdate = true
    this.u.uTime.value = this.water
    this.sortCards(q)
    if (this.camMoved || this.tweens.length || this.showLabels !== +(this.intro === 'done') || this.labelT > 0) this.drawLabels(dt)
    const r = this.r; r.info.reset()
    if (this.mastDirty) { r.setRenderTarget(this.mastRT); r.render(this.mastScene, this.mastCam); r.setRenderTarget(null); this.mastDirty = false }
    r.render(this.scene, this.cam); this.stats.calls = r.info.render.calls; this.stats.tris = r.info.render.triangles; this.camMoved = false
    this.adapt(raw)
  }
  private labelT = 1; private slow = 0
  private drawLabels(dt: number) { this.showLabels = clamp(this.showLabels + (this.intro === 'done' ? dt * 2 : -dt * 5)); this.labelT = Math.max(0, this.labelT - dt); const px = this.u.uPx.value; const n = this.W <= 760, H = this.H, ob = [n ? [0, 0, 64, 122] : [0, 0, 98, 172]]; if (this.selected < 0) ob.push(n ? [0, H - 160, this.W, H] : [0, H - 112, 590, H])
    this.labels.update(this.project, this.W, this.H, this.free(), ob, this.cur.dist, this.clock, this.intro === 'done' ? 1 : this.showLabels > .5 && this.intro !== 'hold' && !this.fly ? 1 : 0, d => Math.max(6, 1.5 / (d * px)) + 6) }
  private sortCards(q: number) {
    const m = this.cardMesh.material as T.RawShaderMaterial, e = this.cam.matrixWorld.elements; let dirty = this.camMoved
    for (let i = 0; i < this.fade.length; i++) if (this.fade[i] !== this.fadeT[i]) { this.fade[i] = Math.abs(this.fade[i] - this.fadeT[i]) < .005 ? this.fadeT[i] : lerp(this.fade[i], this.fadeT[i], q); dirty = true }
    if (this.cranes.length) { dirty = true; this.flyCranes() } if (!dirty) return
    const rx = e[0], rz = e[2], l = Math.hypot(rx, rz) || 1; m.uniforms.uRight.value.set(rx / l, 0, rz / l); m.uniforms.uUp.value.set(e[4] * .3, .7 + e[5] * .3, e[6] * .3).normalize()
    const fx = -e[8], fz = -e[10], s = this.cardSrc, key = this.order; const dep = (i: number) => s[i * STRIDE] * fx + s[i * STRIDE + 2] * fz - (this.cards[i].kind === 4 ? 40 : 0)
    // 近乎有序，插入排序最快
    for (let a = 1; a < key.length; a++) { const v = key[a], d = dep(v); let b = a - 1; while (b >= 0 && dep(key[b]) < d) { key[b + 1] = key[b]; b-- } key[b + 1] = v }
    const o = this.cardBuf.array as Float32Array; for (let k = 0; k < key.length; k++) { const i = key[k], a = i * STRIDE, b = k * STRIDE; for (let n = 0; n < STRIDE; n++) o[b + n] = s[a + n]; o[b + 9] *= this.fade[i] } this.cardBuf.needsUpdate = true
  }
  private flyCranes() {
    this.cranes = this.cranes.filter(c => { const t = this.clock - c.t0, a = c.i * STRIDE, s = this.cardSrc; if (t < 0) return true; if (t > 4.6) { s[a + 9] = 0; s[a + 1] = -50; return false }
      const g = c.a + t * .75, R = c.r + t * 2.6; s[a] = c.o.x + Math.cos(g) * R + t * 1.4; s[a + 1] = c.o.y + 1.5 + t * 3.1; s[a + 2] = c.o.z + Math.sin(g) * R * .5; const up = Math.sin(t * 8.5 + c.a * 3) > 0, uv = cellUv(up ? 'crane0' : 'crane1'); for (let k = 0; k < 4; k++) s[a + 4 + k] = uv[k]; const dir = -Math.sin(g) * R + 1.4 > 0 ? 1 : -1; s[a + 3] = 2.9 * dir; s[a + 9] = smooth(0, .3, t) * smooth(4.6, 3.4, t); return true })
  }
  private adapt(ms: number) { // 连续掉帧就降分辨率，不降画面内容
    if (ms > 200 || document.hidden || this.tweens.length || this.flight || this.intro !== 'done' || this.ptr.size) return; // 换分辨率本身要卡一下，只在闲着时换
    this.fpsT += ms; if (++this.fpsN < 75) return; const avg = this.fpsT / this.fpsN; this.fpsN = this.fpsT = 0; if (avg > 18.6 && this.dpr > 1.1) { if (++this.slow > 1) { this.slow = 0; this.dpr = Math.max(1.1, this.dpr * .86); this.resize() } } else this.slow = 0
  }
  resize() {
    const W = this.host.clientWidth, H = this.host.clientHeight; if (!W || !H) return; const was = this.W / this.H; this.W = W; this.H = H
    this.r.setPixelRatio(this.dpr); this.r.setSize(W, H, false); this.cam.aspect = W / H; this.u.uRes.value.set(W * this.dpr, H * this.dpr); this.u.uDpr.value = this.dpr; this.u.uPx.value = 2 * TV / H
    ;(this.splash.material as T.RawShaderMaterial).uniforms.uPxS.value = H * this.dpr / (2 * TV); this.camMoved = true; this.labelT = .5; this.labels?.measure()
    if (this.goal && Math.abs(was - W / H) > .15 && this.selected < 0 && !this.river && !this.route) { this.cur = { ...this.home() }; this.goal = { ...this.cur } }
  }

  // ---------- 输入 ----------
  private setHover(i: number) { if (i === this.hoverI) return; if (this.hoverI >= 0) this.labels.nodes[this.hoverI].el.classList.remove('hov'); this.hoverI = this.labels.hover = i; if (i >= 0) this.labels.nodes[i].el.classList.add('hov'); this.host.classList.toggle('hit', i >= 0); this.labelT = .4; this.cb.hover(i >= 0 ? NODES[i].id : undefined) }
  private pick(x: number, y: number, R: number) { let b = -1, bd = R; const o = [0, 0, 0]; springs.forEach((s, i) => { if (!this.project(s.x, s.y, s.z, o)) return; const r = Math.max(0, 1.4 / (o[2] * this.u.uPx.value) - 8), d = Math.hypot(o[0] - x, (o[1] - y) * 1.2) - r; if (d < bd) { bd = d; b = i } }); return b }
  private skip() { if (this.fly) { this.endFly(true); return true } return this.intro !== 'done' }
  private wpp() { return 2 * this.cur.dist * TV / this.H }
  private pan(dx: number, dy: number, v?: number) { const k = this.wpp(), s = Math.sin(this.cur.yaw), c = Math.cos(this.cur.yaw), a = -dx * k, b = -dy * k / Math.sin(this.cur.pitch + .22), x = a * c + b * s, z = -a * s + b * c; this.flight = undefined; if (v) { this.vel.x = lerp(this.vel.x, x / v, .35); this.vel.z = lerp(this.vel.z, z / v, .35) } this.goal.x += x; this.goal.z += z; if (this.ptr.size) { this.cur.x = this.goal.x; this.cur.z = this.goal.z } }
  private zoom(f: number, x = this.W / 2, y = this.H / 2) { this.flight = undefined; const g = this.goal, d = clamp(g.dist * f, DMIN, DMAX), k = 2 * TV / this.H * (g.dist - d), s = Math.sin(g.yaw), c = Math.cos(g.yaw), a = (x - this.W / 2) * k, b = (y - this.H / 2) * k / Math.sin(this.cur.pitch + .22); g.x += a * c + b * s; g.z += -a * s + b * c; g.dist = d }
  private bind() {
    const h = this.host, on = <K extends keyof HTMLElementEventMap>(el: EventTarget, k: K | string, f: (e: never) => void, o?: AddEventListenerOptions) => { el.addEventListener(k, f as EventListener, o); this.off.push(() => el.removeEventListener(k, f as EventListener, o)) }
    const loc = (e: PointerEvent | WheelEvent) => { const r = h.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top] }
    on(h, 'pointerdown', (e: PointerEvent) => { if (this.skip()) return; this.moved = 0; if ((e.target as Element).closest('.wm-l,.wm-r')) { return } h.focus({ preventScroll: true }); const [x, y] = loc(e); this.ptr.set(e.pointerId, { x, y }); h.setPointerCapture(e.pointerId); this.downAt = performance.now(); this.vel.x = this.vel.z = 0; this.pinch = undefined })
    let lt = 0
    on(h, 'pointermove', (e: PointerEvent) => {
      const [x, y] = loc(e), p = this.ptr.get(e.pointerId); if (!p) { if (e.pointerType === 'mouse' && this.intro === 'done' && !(e.target as Element).closest('.wm-l')) this.setHover(this.pick(x, y, 20)); return }
      const dx = x - p.x, dy = y - p.y; this.moved += Math.abs(dx) + Math.abs(dy); p.x = x; p.y = y; if (this.moved < 5) return; h.classList.add('drag'); this.camMoved = true
      const now = performance.now(), dt = clamp((now - lt) / 1000, .004, .05); lt = now
      if (this.ptr.size === 1) { if (e.buttons & 2 || e.shiftKey) { this.flight = undefined; this.goal.yaw = clamp(this.goal.yaw - dx * .004, -.6, .6); this.pitchU = clamp(this.pitchU + dy * .003, -.17, .42) } else this.pan(dx, dy, dt) }
      else { const [a, b] = [...this.ptr.values()], d = Math.hypot(a.x - b.x, a.y - b.y), an = Math.atan2(b.y - a.y, b.x - a.x); if (this.pinch) { this.zoom(this.pinch.d / d, (a.x + b.x) / 2, (a.y + b.y) / 2); let w = an - this.pinch.a; if (w > Math.PI) w -= 2 * Math.PI; if (w < -Math.PI) w += 2 * Math.PI; this.goal.yaw = clamp(this.goal.yaw + w * .7, -.6, .6); this.pan(dx / 2, dy / 2) } this.pinch = { d, a: an } }
    })
    const up = (e: PointerEvent) => { if (!this.ptr.delete(e.pointerId)) return; this.pinch = undefined; h.classList.remove('drag'); if (performance.now() - lt > 60) this.vel.x = this.vel.z = 0
      if (e.type === 'pointercancel' || this.moved > (e.pointerType === 'mouse' ? 5 : 12) || this.ptr.size || performance.now() - this.downAt > 600) return; this.vel.x = this.vel.z = 0; const [x, y] = loc(e), i = this.pick(x, y, e.pointerType === 'mouse' ? 22 : 34), t = performance.now()
      if (i >= 0 && this.lastTap.i === i && t - this.lastTap.t < 380) this.cb.open(NODES[i].id); else if (i >= 0) this.cb.select(NODES[i].id); else if (this.selected >= 0) this.cb.select(undefined); this.lastTap = { t, i } }
    on(h, 'pointerup', up); on(h, 'pointercancel', up); on(h, 'pointerleave', () => this.setHover(-1)); on(h, 'contextmenu', (e: Event) => e.preventDefault())
    on(h, 'wheel', (e: WheelEvent) => { e.preventDefault(); if (this.skip()) return; const [x, y] = loc(e), k = e.deltaMode === 1 ? 18 : 1; this.zoom(Math.exp(clamp(e.deltaY * k, -160, 160) * (e.ctrlKey ? .011 : .0021)), x, y) }, { passive: false })
    on(window, 'keydown', (e: KeyboardEvent) => this.key(e))
    on(this.r.domElement, 'webglcontextlost', (e: Event) => { e.preventDefault(); this.lost = true; cancelAnimationFrame(this.raf); this.raf = 0 }); on(this.r.domElement, 'webglcontextrestored', () => { this.lost = false; this.mastDirty = true; this.ctex.needsUpdate = true; this.camMoved = true; this.last = 0; this.kick() })
    const mq = matchMedia('(prefers-reduced-motion: reduce)'); on(mq, 'change', () => { this.reduced = mq.matches })
  }
  private key(e: KeyboardEvent) {
    if (!this.active || e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey) return; const t = e.target as Element; if (t !== document.body && !this.host.contains(t)) return
    if (this.intro !== 'done') { if (this.fly) { e.preventDefault(); this.skip() } return }
    const dir = ({ ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' } as const)[e.key as 'ArrowUp']
    if (dir) { e.preventDefault(); if (this.selected < 0) { const i = this.pick(this.W / 2, this.H / 2, 1e6); this.cb.select(NODES[i].id); return } const n = neighbor(NODES[this.selected].id, dir); if (n) this.cb.select(n); else this.cb.say(dir === 'up' ? '这里就是源头' : dir === 'down' ? '再往下是海' : '这边没有泉了') }
    else if (e.key === 'Enter' && this.selected >= 0) { e.preventDefault(); this.cb.open(NODES[this.selected].id) } else if (e.key === 'Escape' && this.selected >= 0) this.cb.select(undefined)
    else if (e.key === '+' || e.key === '=') this.zoom(.72); else if (e.key === '-') this.zoom(1.39); else if (e.key === '0') this.flyTo(this.home(), 1.1)
  }
  dispose() {
    this.dead = true; cancelAnimationFrame(this.raf); this.ro.disconnect(); this.off.forEach(f => f()); this.labels.dispose(); this.trash.forEach(x => x.dispose()); this.r.dispose(); this.r.forceContextLoss(); this.r.domElement.remove()
  }
}
