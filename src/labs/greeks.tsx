import { useEffect, useRef, useState } from 'react'
import type * as THREE from 'three'
import { fmt, normCdf, pct } from '../lib/fmt.ts'
import { Button, Controls, Grip, Lab, linePath, Readout, Readouts, reducedMotion, Say, scale, Segmented, Slider, Stage, useFrame } from './kit.tsx'
import { useOnScreen, useWidth } from './kit-game.ts'
import './greeks.css'

type Kind = 'C' | 'P'
const K = 100, R = 0.05, LO = 60, HI = 140, TMIN = 7 / 365, TMAX = 1.25
const pdf = (x: number) => Math.exp(-x * x / 2) * 0.3989422804014327
export function greeks(s: number, tau: number, sig: number, kind: Kind) {
  const rt = Math.sqrt(tau), d1 = (Math.log(s / K) + (R + sig * sig / 2) * tau) / (sig * rt), d2 = d1 - sig * rt, df = Math.exp(-R * tau), c = kind === 'C'
  const call = s * normCdf(d1) - K * df * normCdf(d2)
  return {
    price: Math.max(0, c ? call : call - s + K * df), delta: normCdf(d1) - (c ? 0 : 1), gamma: pdf(d1) / (s * sig * rt),
    theta: (-s * pdf(d1) * sig / (2 * rt) - (c ? 1 : -1) * R * K * df * normCdf(c ? d2 : -d2)) / 365, vega: s * pdf(d1) * rt / 100,
  }
}
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v))
const PX = (s: number) => (s - 100) / 10, PZ = (tau: number) => 3 - 6 * tau / TMAX, PY = (v: number) => v * 0.085

interface Api { shape(sig: number, kind: Kind): void; ball(s: number, tau: number, sig: number, kind: Kind): void; turn(dx: number, dy: number): void; dispose(): void }
interface Tag { id: string; x: number; y: number }
async function mount(box: HTMLElement, onMove: (s: number, tau: number) => void, onTags: (t: Tag[]) => void): Promise<Api> {
  const T = await import('three')
  const gl = new T.WebGLRenderer({ antialias: true, alpha: true }), cs = getComputedStyle(document.documentElement), col = (n: string) => new T.Color(cs.getPropertyValue(n).trim())
  gl.setPixelRatio(Math.min(2, devicePixelRatio)); box.prepend(gl.domElement)
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(32, 1, .1, 80)
  scene.add(new T.HemisphereLight(0xfff4dc, 0x35525c, 2.1)); const sun = new T.DirectionalLight(0xffe9bd, 2.4); sun.position.set(-6, 8, 5); scene.add(sun)
  const NX = 80, NZ = 48, ramp: [number, THREE.Color][] = [[0, col('--zheshi')], [.07, col('--juan')], [.2, col('--silv')], [.45, col('--shilv')], [.8, col('--shiqing')], [1, col('--touqing')]]
  const tint = (h: number) => { for (let i = 1; i < ramp.length; i++) if (h <= ramp[i][0]) return ramp[i - 1][1].clone().lerp(ramp[i][1], (h - ramp[i - 1][0]) / (ramp[i][0] - ramp[i - 1][0])); return ramp.at(-1)![1] }
  const rock = new T.MeshStandardMaterial({ vertexColors: true, roughness: .85, side: T.DoubleSide }), wallMat = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1, side: T.DoubleSide })
  const gold = new T.LineBasicMaterial({ color: col('--nijin'), transparent: true, opacity: .8 })
  const hill = new T.Mesh(new T.BufferGeometry(), rock), wall = new T.Mesh(new T.BufferGeometry(), wallMat), lines = new T.LineSegments(new T.BufferGeometry(), gold)
  scene.add(hill, wall, lines)
  const mat = (n: string) => new T.MeshStandardMaterial({ color: col(n), roughness: .4, emissive: col(n), emissiveIntensity: .35 })
  const slice = new T.Mesh(new T.BufferGeometry(), mat('--touqing')), path = new T.Mesh(new T.BufferGeometry(), mat('--yuebai-hi')), tan = new T.Mesh(new T.CylinderGeometry(.045, .045, 1, 8), mat('--zhusha')), ball = new T.Mesh(new T.SphereGeometry(.2, 28, 20), mat('--nijin'))
  scene.add(slice, path, tan, ball)
  let az = -.62, el = .5, w = 1, h = 1, dead = false
  const put = (m: THREE.Mesh | THREE.LineSegments, pos: number[], idx?: number[], c?: number[]) => { m.geometry.dispose(); const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); if (c) g.setAttribute('color', new T.Float32BufferAttribute(c, 3)); if (idx) { g.setIndex(idx); g.computeVertexNormals() } m.geometry = g }
  const tube = (m: THREE.Mesh, pts: THREE.Vector3[], r: number) => { m.geometry.dispose(); m.geometry = new T.TubeGeometry(new T.CatmullRomCurve3(pts), pts.length * 2, r, 6) }
  let queued = 0
  const draw = () => { queued ||= requestAnimationFrame(() => { queued = 0; if (dead) return
    const d = 15.6 * Math.max(1, 1.62 / (w / h)); cam.position.set(Math.sin(az) * Math.cos(el) * d, 1.3 + Math.sin(el) * d, Math.cos(az) * Math.cos(el) * d); cam.lookAt(0, .7, 0); cam.updateMatrixWorld(); gl.render(scene, cam)
    const at = (id: string, x: number, y: number, z: number): Tag => { const v = new T.Vector3(x, y, z).project(cam); return { id, x: (v.x + 1) / 2 * w, y: (1 - v.y) / 2 * h } }
    onTags([at('lo', -4, -.3, 3.2), at('hi', 4, -.3, 3.2), at('year', -5.1, -.3, -3), at('ball', ball.position.x, ball.position.y, ball.position.z)]) }) }
  const size = () => { w = box.clientWidth || 1; h = box.clientHeight || 1; gl.setSize(w, h, false); cam.aspect = w / h; cam.updateProjectionMatrix(); draw() }
  const ro = new ResizeObserver(size); ro.observe(box)
  // 指针：摸到球就拖球，否则转山；轻点山面把球放过去
  const ray = new T.Raycaster(); let mode: '' | 'ball' | 'turn' = '', lx = 0, ly = 0, moved = 0
  const near = (cx: number, cy: number) => { const r = box.getBoundingClientRect(), v = ball.position.clone().project(cam); return Math.hypot(r.left + (v.x + 1) / 2 * w - cx, r.top + (1 - v.y) / 2 * h - cy) < 34 }
  const cast = (e: PointerEvent) => { const r = box.getBoundingClientRect(); ray.setFromCamera(new T.Vector2((e.clientX - r.left) / w * 2 - 1, 1 - (e.clientY - r.top) / h * 2), cam); const p = ray.intersectObject(hill)[0]?.point; if (p) onMove(clamp(Math.round((p.x * 10 + 100) * 2) / 2, 65, 135), clamp((3 - p.z) / 6 * TMAX, TMIN, TMAX)) }
  const cv = gl.domElement, off = new AbortController(), o = { signal: off.signal }
  cv.addEventListener('touchstart', e => { if (near(e.touches[0].clientX, e.touches[0].clientY)) e.preventDefault() }, { ...o, passive: false })
  cv.addEventListener('pointerdown', e => { mode = near(e.clientX, e.clientY) ? 'ball' : 'turn'; lx = e.clientX; ly = e.clientY; moved = 0; cv.setPointerCapture(e.pointerId) }, o)
  cv.addEventListener('pointermove', e => { cv.style.cursor = mode ? 'grabbing' : near(e.clientX, e.clientY) ? 'grab' : 'move'; if (!mode) return; const dx = e.clientX - lx, dy = e.clientY - ly; moved += Math.abs(dx) + Math.abs(dy); lx = e.clientX; ly = e.clientY; if (mode === 'ball') cast(e); else api.turn(dx, e.pointerType === 'touch' ? 0 : dy) }, o)
  cv.addEventListener('pointerup', e => { if (mode === 'turn' && moved < 5) cast(e); mode = '' }, o); cv.addEventListener('pointercancel', () => { mode = '' }, o)
  const api: Api = {
    shape(sig, kind) {
      const pos: number[] = [], c: number[] = [], idx: number[] = [], seg: number[] = [], wp: number[] = [], wc: number[] = [], wi: number[] = []
      const y = (s: number, tau: number) => PY(greeks(s, tau, sig, kind).price), S = (i: number) => LO + (HI - LO) * i / NX, TT = (j: number) => TMAX + (TMIN - TMAX) * j / NZ
      for (let j = 0; j <= NZ; j++) for (let i = 0; i <= NX; i++) { const v = y(S(i), TT(j)), q = tint(clamp(v / 3.7, 0, 1)); pos.push(PX(S(i)), v, PZ(TT(j))); c.push(q.r, q.g, q.b); if (i < NX && j < NZ) { const a = j * (NX + 1) + i, b = a + NX + 1; idx.push(a, b, a + 1, b, b + 1, a + 1) } }
      put(hill, pos, idx, c)
      const P = (i: number, j: number) => { const a = (j * (NX + 1) + i) * 3; return [pos[a], pos[a + 1] + .012, pos[a + 2]] }
      for (let j = 0; j <= NZ; j += 8) for (let i = 0; i < NX; i++) seg.push(...P(i, j), ...P(i + 1, j))
      for (let i = 0; i <= NX; i += 10) for (let j = 0; j < NZ; j++) seg.push(...P(i, j), ...P(i, j + 1))
      put(lines, seg)
      const foot = col('--zheshi'), top = col('--juan'), edge = (pts: number[][]) => pts.forEach((p, i) => { const a = wp.length / 3; wp.push(p[0], p[1] - .012, p[2], p[0], -.35, p[2]); wc.push(top.r, top.g, top.b, foot.r, foot.g, foot.b); if (i) wi.push(a - 2, a - 1, a, a - 1, a + 1, a) })
      const I = Array.from({ length: NX + 1 }, (_, i) => i), J = Array.from({ length: NZ + 1 }, (_, j) => j)
      edge(I.map(i => P(i, NZ))); edge(I.map(i => P(i, 0))); edge(J.map(j => P(0, j))); edge(J.map(j => P(NX, j))); put(wall, wp, wi, wc); draw()
    },
    ball(s, tau, sig, kind) {
      const g = greeks(s, tau, sig, kind), z = PZ(tau); ball.position.set(PX(s), PY(g.price) + .16, z)
      tube(slice, Array.from({ length: 41 }, (_, i) => { const a = LO + i * 2; return new T.Vector3(PX(a), PY(greeks(a, tau, sig, kind).price) + .02, z) }), .035)
      const steps = Math.max(2, Math.ceil(tau * 24)); tube(path, Array.from({ length: steps + 1 }, (_, i) => { const a = tau + (TMIN - tau) * i / steps; return new T.Vector3(PX(s), PY(greeks(s, Math.max(TMIN, a), sig, kind).price) + .02, PZ(a) + i * 1e-4) }), .035)
      const slope = PY(g.delta) * 10, dir = new T.Vector3(1, slope, 0), len = 3.4; tan.scale.y = len; tan.position.set(PX(s), PY(g.price) + .06, z); tan.quaternion.setFromUnitVectors(new T.Vector3(0, 1, 0), dir.normalize()); draw()
    },
    turn(dx, dy) { az = clamp(az - dx * .008, -1.5, 1.5); el = clamp(el + dy * .006, .12, 1.35); draw() },
    dispose() { dead = true; cancelAnimationFrame(queued); ro.disconnect(); off.abort(); scene.traverse(x => { const m = x as THREE.Mesh; m.geometry?.dispose(); if (m.material) (m.material as THREE.Material).dispose() }); gl.dispose(); gl.forceContextLoss(); cv.remove() },
  }
  size(); return api
}

const days = (tau: number) => Math.round(tau * 365)
const sg = (x: number, d: number) => (x < 0 ? '−' : '') + fmt(Math.abs(x), d)
export default function Greeks() {
  const box = useRef<HTMLDivElement>(null), svg = useRef<SVGSVGElement>(null), api = useRef<Api | null>(null), W = useWidth(svg), seen = useOnScreen(box)
  const [s, setS] = useState(100), [tau, setTau] = useState(1), [sig, setSig] = useState(.2), [kind, setKind] = useState<Kind>('C')
  const [flat, setFlat] = useState(false), [ready, setReady] = useState(false), [tags, setTags] = useState<Tag[]>([]), [run, setRun] = useState<number | null>(null), [gone, setGone] = useState<number | null>(null)
  const now = useRef({ s, tau, sig, kind }); now.current = { s, tau, sig, kind }
  const move = (a: number, b: number) => { setS(a); setTau(b); setRun(null); setGone(null) }
  useEffect(() => { let off = false; if (!box.current) return
    mount(box.current, move, setTags).then(a => { if (off) return a.dispose(); api.current = a; const c = now.current; a.shape(c.sig, c.kind); a.ball(c.s, c.tau, c.sig, c.kind); setReady(true) }).catch(() => { if (!off) setFlat(true) })
    return () => { off = true; api.current?.dispose(); api.current = null } }, [])
  useEffect(() => { api.current?.shape(sig, kind) }, [sig, kind])
  useEffect(() => { api.current?.ball(s, tau, sig, kind) }, [s, tau, sig, kind])
  const live = useRef(tau); live.current = tau
  useFrame(dt => { const v = Math.max(TMIN, live.current - dt * .16); live.current = v; setTau(v); if (v <= TMIN) { setGone(run! - greeks(s, v, sig, kind).price); setRun(null) } }, run !== null && seen)
  const go = () => { const p = greeks(s, tau, sig, kind).price; if (run !== null) return setRun(null); if (tau <= TMIN + .001) { setTau(1); setGone(null); return } if (reducedMotion()) { setTau(TMIN); setGone(p - greeks(s, TMIN, sig, kind).price) } else { setGone(null); setRun(p) } }
  const nudge = (e: React.KeyboardEvent) => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, 14 / 365], ArrowDown: [0, -14 / 365] }[e.key]; if (!d) return; e.preventDefault(); if (e.shiftKey) api.current?.turn(d[0] * -12, d[1] * -300); else move(clamp(s + d[0], 65, 135), clamp(tau + d[1], TMIN, TMAX)) }

  const g = greeks(s, tau, sig, kind), H = 230, x = scale(LO, HI, 40, W - 12), y = scale(0, 45, H - 28, 14), tanAt = (a: number) => g.price + g.delta * (a - s)
  const xs = Array.from({ length: 41 }, (_, i) => LO + i * 2), curve = xs.map(a => [x(a), y(greeks(a, tau, sig, kind).price)] as const), up = kind === 'C'
  const jump = s + 10, miss = greeks(jump, tau, sig, kind).price - tanAt(jump), near = Math.abs(s - K) < 6, d = days(tau)
  const say = gone !== null ? <>股价停在 {fmt(s, 1)} 没动，只是日子过完了，价格就少了 {fmt(Math.abs(gone), 2)} 元{gone < 0 && '……不对，是多了：深度实值的看跌期权等着收行权价，越早越好'}。这段白色的下坡路就是 theta。</>
    : run !== null ? <>股价没动，时间在走，球沿着白线往到期那头滑。{near ? '离行权价近，越到最后滑得越快。' : ''}</>
    : d <= 30 && near ? <>只剩 {d} 天，又正好在行权价边上，山坡在这里几乎折成一道棱：股价动 1 元，delta 就变 {fmt(g.gamma, 3)}。对冲的人刚调好仓位，又得再调。</>
    : Math.abs(g.delta) > .85 ? <>这里坡陡得接近 45 度，delta 是 {sg(g.delta, 2)}：期权几乎跟着股票一元对一元地{up ? '走' : '反着走'}。面很平，gamma 只有 {fmt(g.gamma, 3)}，不太用调仓。</>
    : Math.abs(g.delta) < .15 ? <>这是山脚的平地，delta 只有 {sg(g.delta, 2)}。股价动 1 元，期权只动几分钱，它多半要作废，剩下的 {fmt(g.price, 2)} 元买的是翻盘的机会。</>
    : <>红线贴着山坡，它的斜度是 delta：股价涨 1 元，期权大约{up ? '涨' : '跌'} {fmt(Math.abs(g.delta), 2)} 元。要是一口气涨 10 元，红线会少算 {fmt(miss, 2)} 元，这段差来自山坡的弯，也就是 gamma。</>
  const tag = (id: string) => tags.find(t => t.id === id)
  const put = (id: string, text: string) => { const t = tag(id); return t && <span className={`greeks-tag ${id}`} style={{ left: clamp(t.x, 46, W - 34), top: `min(${t.y}px, calc(100% - 26px))` }}>{text}</span> }

  return <Lab>
    {!flat && <Stage>
      <div ref={box} className="greeks-3d" tabIndex={0} role="application" aria-label={`期权价格的山形。左右键改股价，上下键改剩余时间，按住 Shift 转动。现在股价 ${s}，剩 ${d} 天，价格 ${fmt(g.price, 2)}`} onKeyDown={nudge}>
        {!ready && <p>山正在升起来……</p>}
        {put('lo', '股价 60')}{put('hi', '股价 140')}{put('year', '还剩 15 个月')}{ready && <span className="greeks-tip">拖金球走，拖空处转山</span>}
      </div></Stage>}
    <Say>{say}</Say>
    <Readouts>
      <Readout label={`期权价格（股价 ${fmt(s, 1)}，剩 ${d} 天）`} value={fmt(g.price, 2)} />
      <Readout label="delta：坡度" value={sg(g.delta, 3)} /><Readout label="gamma：弯曲" value={fmt(g.gamma, 4)} />
      <Readout label="theta：过一天" value={sg(g.theta, 4)} /><Readout label="vega：波动率加 1 个百分点" value={fmt(g.vega, 3)} />
    </Readouts>
    <Stage>
      <svg ref={svg} viewBox={`0 0 ${W} ${H}`} role="group" aria-label="在当前剩余时间切一刀的剖面">
        {[0, 20, 40].map(v => <g key={v}><line x1="40" x2={W - 12} y1={y(v)} y2={y(v)} stroke="var(--line)" /><text x="34" y={y(v) + 4} textAnchor="end">{v}</text></g>)}
        {[60, 80, 100, 120, 140].map(v => <text key={v} x={x(v)} y={H - 8} textAnchor={v === 140 ? 'end' : 'middle'}>{v}</text>)}
        <clipPath id="greeks-clip"><rect x="40" y="6" width={W - 52} height={H - 34} /></clipPath>
        <g clipPath="url(#greeks-clip)">
          <path d={`${linePath(curve)}${linePath([[x(HI), y(tanAt(HI))], [x(LO), y(tanAt(LO))]]).replace('M', 'L')}Z`} fill="var(--nijin)" opacity=".38" />
          <path d={linePath([LO, K, HI].map(a => [x(a), y(Math.max(0, up ? a - K : K - a))] as const))} fill="none" stroke="var(--zheshi)" strokeWidth="1.5" strokeDasharray="4 4" />
          <path d={linePath([[x(LO), y(tanAt(LO))], [x(HI), y(tanAt(HI))]])} stroke="var(--zhusha)" strokeWidth="2" />
          <path d={linePath(curve)} fill="none" stroke="var(--touqing)" strokeWidth="3" />
        </g>
        <text x={up ? 52 : W - 20} y="26" textAnchor={up ? 'start' : 'end'}>在剩 {d} 天处切一刀</text><text x={up ? 52 : W - 20} y="46" textAnchor={up ? 'start' : 'end'}>金色缝隙 = gamma 的功劳</text>
        <text x={x(up ? 108 : 92)} y={y(0) - 6} textAnchor={up ? 'start' : 'end'} style={{ fill: 'var(--zheshi)' }}>虚线：到期时的价值</text>
        <Grip x={x(s)} y={y(g.price)} axis="x" label="股价" text={`${s} 元`} value={s} min={65} max={135} onDrag={p => move(clamp(Math.round(x.invert(p.x) * 2) / 2, 65, 135), tau)} onNudge={dx => move(clamp(s + dx, 65, 135), tau)} />
      </svg>
    </Stage>
    <div className="greeks-acts"><Button onClick={go}>{run !== null ? '停一停' : tau <= TMIN + .001 ? '回到一年前' : '让时间走'}</Button>
      <Segmented<Kind> label="期权种类" value={kind} onChange={v => { setKind(v); setGone(null); setRun(null) }} options={[{ id: 'C', text: '看涨' }, { id: 'P', text: '看跌' }]} /></div>
    <Controls>
      <Slider label="剩余时间" value={d} min={7} max={456} onChange={v => move(s, v / 365)} show={v => `${v} 天`} />
      <Slider label="年波动率（整座山抬高或压低）" value={sig} min={.1} max={.6} step={.01} onChange={v => { setSig(v); setGone(null) }} show={v => pct(v, 0)} />
    </Controls>
    <small className="greeks-note">布莱克–斯科尔斯公式，行权价 100 元，无风险利率 5%（连续复利），不派息。山画到到期前 7 天为止。{flat && '这台设备画不了立体的山，只留下剖面。'}</small>
  </Lab>
}
