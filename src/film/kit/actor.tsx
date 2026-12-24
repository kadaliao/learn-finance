import type { ReactNode } from 'react'
import type { FrameCtx } from '../types.ts'
import { artInfo, artLog, artUrl, useEnv } from './stage.tsx'
import { E, at, clamp, hash, ramp, step, sway, type Num } from './time.ts'

export type Who = 'aman' | 'laozhou' | 'azhou' | 'qianpo' | 'husan'
/** 路人，不说话 */
export type Folk = 'nong' | 'sao' | 'sheng' | 'lu'
type P2 = [x: number, y: number]
interface PoseArt { file: string; /** 源图里：站直时头顶的 y、脚底 y、两脚中点 x */ top: number; foot: number; cx: number; /** 脸、手的位置（源图坐标） */ head: P2; hand: P2 }
interface Person { native: 'L' | 'R'; /** 相对阿满的身高 */ tall: number; poses: Record<string, PoseArt> }
const p = (file: string, unit: number, foot: number, cx: number, head: P2, hand: P2): PoseArt => ({ file, top: foot - unit, foot, cx, head, hand })

/** 源图 1024×1536。unit 是「站直身高」的像素数，撑伞、举手不算在内，所以换姿势时人不会忽大忽小，脚不会跳 */
export const PEOPLE = {
  aman: { native: 'R', tall: 1, poses: {
    /** 撑伞叉腰，得意 */ proud: p('aman-a', 1352, 1516, 428, [555, 270], [440, 480]),
    /** 托腮看着手里一枚钱 */ think: p('aman-b', 1470, 1510, 476, [560, 235], [720, 262]),
    /** 摊手，吃惊着急 */ shock: p('aman-c', 1476, 1514, 436, [555, 215], [900, 410]),
    /** 振臂大笑 */ cheer: p('aman-d', 1470, 1514, 464, [545, 250], [905, 60]),
    /** 叉腰指点，讲给别人听 */ point: p('aman-e', 1495, 1524, 431, [530, 190], [900, 235]),
    /** 低头糊伞，做活 */ work: p('aman-f', 1500, 1514, 430, [570, 250], [700, 430]),
    /** 抱臂皱眉，不信 */ doubt: p('aman-g', 1471, 1514, 480, [560, 205], [430, 520]),
    /** 低头绞围裙，懊悔 */ regret: p('aman-h', 1512, 1523, 506, [600, 235], [560, 790]),
  } },
  laozhou: { native: 'L', tall: 1, poses: {
    /** 执笔讲账 */ write: p('laozhou-a', 1510, 1516, 462, [345, 265], [250, 560]),
    /** 拨算盘，抬眼 */ abacus: p('laozhou-b', 1510, 1516, 462, [330, 265], [250, 540]),
    /** 拢袖叹气 */ sigh: p('laozhou-c', 1510, 1516, 462, [330, 265], [400, 560]),
    /** 捋须大笑 */ laugh: p('laozhou-d', 1516, 1529, 439, [420, 200], [330, 360]),
    /** 竖起一指：且慢 */ wait: p('laozhou-e', 1522, 1524, 463, [320, 240], [225, 360]),
  } },
  azhou: { native: 'R', tall: 1.06, poses: {
    /** 搭手远望，扶桨 */ look: p('azhou-a', 1498, 1512, 498, [555, 190], [270, 520]),
    /** 抱一摞伞 */ carry: p('azhou-b', 1498, 1516, 516, [520, 190], [640, 420]),
    /** 抱臂思量 */ muse: p('azhou-c', 1498, 1516, 520, [560, 180], [590, 480]),
    /** 挥臂高声招呼 */ hail: p('azhou-d', 1455, 1524, 503, [640, 210], [190, 90]),
    /** 挠头苦笑 */ oops: p('azhou-e', 1493, 1506, 490, [610, 200], [880, 450]),
  } },
  qianpo: { native: 'L', tall: .94, poses: {
    /** 提秤眯眼 */ weigh: p('qianpo-a', 1510, 1512, 466, [440, 290], [215, 330]),
    /** 伸手「请」 */ invite: p('qianpo-b', 1510, 1512, 468, [460, 290], [90, 440]),
    /** 拢袖冷眼打量 */ stern: p('qianpo-c', 1520, 1530, 465, [420, 270], [390, 680]),
    /** 掩口偷笑，捏一枚钱 */ giggle: p('qianpo-d', 1518, 1529, 456, [440, 290], [800, 370]),
  } },
  husan: { native: 'L', tall: 1.03, poses: {
    /** 举扇嚷嚷 */ hype: p('husan-a', 1400, 1512, 476, [500, 280], [120, 170]),
    /** 抱头，帽子飞了 */ panic: p('husan-b', 1400, 1514, 446, [480, 290], [600, 200]),
    /** 抱臂斜眼：我早知道 */ smug: p('husan-c', 1505, 1524, 440, [500, 190], [440, 480]),
    /** 弯腰凑近说悄悄话 */ whisper: p('husan-d', 1540, 1508, 492, [320, 270], [210, 360]),
    /** 垂头拎着空钱袋 */ broke: p('husan-e', 1530, 1516, 488, [380, 250], [160, 490]),
  } },
  // 路人：没有名字、不说话，排队、围观、做买卖用
  nong: { native: 'R', tall: .97, poses: { /** 斗笠蓑衣的老农，拢袖看天 */ wait: p('luren-a', 1510, 1526, 489, [573, 220], [591, 604]) } },
  sao: { native: 'L', tall: .95, poses: { /** 挎菜篮的大嫂，拢着嘴议论 */ gossip: p('luren-b', 1510, 1522, 408, [353, 220], [238, 270]) } },
  sheng: { native: 'R', tall: 1.02, poses: { /** 夹着伞的书生，搭手张望 */ peer: p('luren-c', 1560, 1512, 323, [742, 190], [832, 118]) } },
  lu: { native: 'R', tall: 1, poses: { /** 打伞行人的背影 */ back: p('luren-d', 1200, 1502, 466, [458, 374], [594, 515]) } },
} satisfies Record<Who | Folk, Person>
export type PoseOf<W extends Who | Folk> = keyof (typeof PEOPLE)[W]['poses'] & string

type Face = 'L' | 'R'
export interface ActorProps<W extends Who | Folk> {
  c: FrameCtx; who: W
  /** 姿势名，或 [[秒, 姿势], …] 到点换（带一下皮影式的顿挫，脚不动） */ pose: PoseOf<W> | readonly (readonly [number, PoseOf<W>])[]
  /** 两脚中点。给关键帧就会走过去（有步态，走出画面写 -300 / 1900） */ x: Num
  /** 脚底。站在前景 780–860，中景 640–740 */ y?: Num
  /** 以阿满为准的身高，单位是舞台像素；别人按各自高矮折算。中景 480–560，近景 640–760，特写 1000+ */ h?: Num
  /** h 就是这个人画出来的高度，不再按各自高矮折算。剪影、并排比大小时用；spot 也要跟着写 */ real?: boolean
  /** 朝向，或 [[秒, 朝向], …] 到点翻面。不写就用原画朝向（阿满阿舟朝右，其余朝左） */ face?: Face | readonly (readonly [number, Face])[]
  /** 额外强调 0..1（说话时自动有） */ em?: number
  /** 向后仰、向前倾，度数 */ tilt?: Num
  o?: number; shadow?: boolean
  /** 在人物前面、跟着人物走的东西，坐标是舞台坐标 */ children?: ReactNode
}
const native = (who: Who | Folk) => PEOPLE[who].native
const pose = (who: Who | Folk, name: string) => (PEOPLE[who].poses as Record<string, PoseArt>)[name]

export function Actor<W extends Who | Folk>({ c, who, pose: ps, x, y = 830, h = 640, real, face, em = 0, tilt = 0, o = 1, shadow = true, children }: ActorProps<W>) {
  const { reduced } = useEnv(), t = c.t, X = at(t, x), Y = at(t, y), H = at(t, h) * (real ? 1 : PEOPLE[who].tall)
  const keys = typeof ps === 'string' ? null : ps, name = keys ? step(t, keys) : ps as string
  const art = pose(who, name) ?? Object.values(PEOPLE[who].poses)[0], info = artInfo('cast/' + art.file), k = H / (art.foot - art.top)
  if (artLog.on && keys) for (const [, n] of keys) { const q = pose(who, n); if (q) artUrl('cast/' + q.file) }
  // 换姿势：先蹲一下，再弹起来
  let sq = 0
  if (keys) for (const [s] of keys.slice(1)) sq = Math.max(sq, t < s ? ramp(t, s - .1, s, E.in) : 1 - ramp(t, s, s + .34, E.back))
  // 翻面：像翻一张皮影
  const f = typeof face === 'object' ? step(t, face) : face ?? native(who); let turn = 1
  if (typeof face === 'object') for (const [s] of face.slice(1)) { const d = Math.abs(t - s); if (d < .16) turn = Math.min(turn, Math.max(.04, d / .16)) }
  const flip = (f === native(who) ? 1 : -1) * turn
  // 走路：步态由走过的距离决定，不由时间决定，所以停下来脚就落地
  const v = typeof x === 'number' ? 0 : (at(t + .06, x) - at(t - .06, x)) / .12, gait = reduced ? 0 : clamp(Math.abs(v) / 120), stride = H * .13
  const step1 = Math.sin(X / stride * Math.PI), hop = gait * Math.abs(step1) * H * .018, rock = gait * step1 * 2.2
  // 站着也活着：呼吸；说话时跟着声音颤
  const seed = hash(who.length, who.charCodeAt(0)), breath = reduced ? 0 : sway(t, .0045, 3.6, seed), talk = c.who === who ? c.loud : 0
  const big = 1 + .03 * em + (reduced ? 0 : .012 * talk), rot = at(t, tilt) + rock + (reduced ? 0 : sway(t, .35, 5.2, seed + .4) + talk * 1.1 * (f === 'R' ? 1 : -1))
  return <g opacity={o < 1 ? o : undefined}>
    {shadow && <Shadow x={X} y={Y} rx={H * .21} o={.34 * (1 - hop / 40)} />}
    <g transform={`translate(${X} ${Y - hop - talk * H * .004}) rotate(${rot}) scale(${flip * big * (1 + sq * .05)} ${big * (1 + breath - sq * .06)}) scale(${k}) translate(${-art.cx} ${-art.foot})`}>
      <image href={artUrl('cast/' + art.file)} x={info.ox ?? 0} y={info.oy ?? 0} width={info.w} height={info.h} />
    </g>
    {children}
  </g>
}
/** 脚下的影子，也可以给道具用 */
export function Shadow({ x, y, rx, o = .32 }: { x: number; y: number; rx: number; o?: number }) {
  return <g opacity={o} fill="#1a1008"><ellipse cx={x} cy={y} rx={rx} ry={rx * .16} opacity=".35" /><ellipse cx={x} cy={y} rx={rx * .8} ry={rx * .12} opacity=".45" /><ellipse cx={x} cy={y} rx={rx * .56} ry={rx * .08} opacity=".5" /></g>
}
/** 人物身上某一点在舞台上的坐标：往手里塞东西、从嘴边引一条线、镜头推到脸上，都用它 */
export function spot<W extends Who | Folk>(who: W, name: PoseOf<W>, part: 'head' | 'hand', o: { x: number; y?: number; h?: number; face?: Face; real?: boolean }): P2 {
  const a = pose(who, name), k = (o.h ?? 640) * (o.real ? 1 : PEOPLE[who].tall) / (a.foot - a.top), s = (o.face ?? native(who)) === native(who) ? 1 : -1
  return [o.x + (a[part][0] - a.cx) * k * s, (o.y ?? 830) + (a[part][1] - a.foot) * k]
}
