# 灯影工具箱

先读 `docs/FILM.md`（怎么讲故事），再读这一份（怎么写出来）。不用看引擎代码。
范本：`src/film/films/shi/compound.tsx`（完整一部）、`src/film/films/prologue.tsx`（长卷、河流）。
每个组件的活例子：`src/film/films/_kit.tsx`，先跑 `node scripts/film-check.ts _kit --board` 看图，再去文件里抄。

## 从写稿到交活

```sh
export FILM_URL=http://localhost:<你的 dev 端口>   # 可选。指向自己开的 vite，出图快几秒；不设就每次临时起一个
```
脚本遇到不认识的参数、不存在的片名、写错的拍名或 `--vars`，会当场报错退出。`--help` 看说明；要跑全部影片，得写 `--all`。

1. **读课文** `src/content/lessons/<river>/<id>.ts`，定下全片只用的那几个数，写成文件顶部的常量和函数。画面和台词都从它们来。
2. **写台词**，建 `src/film/films/<river>/<id>.tsx`，每拍先放 `<Backdrop>` 加人物。文件放进去就自动注册，不用改别处。自己开的 dev server 要是没认到新文件，重启它。
3. `node scripts/film-check.ts <id> --fast`：契约、分支、字数、念法。先把「错」清空。
4. `node scripts/voice.ts <id>`：配音，约 40 句 2–4 分钟。每句录完自动听写一遍，念成外语、念错数字、差太远的会自己重录；最后还标着「留着，要人听」「要人听一下」的，去听一遍，念错就改台词或写 `read`。**先配音再细调画面**：真实时长跟估算能差四成。只重录改过的句子。
5. `node scripts/film-check.ts <id> --board` 看全片，`--strip <拍>` 看一拍的 12 个连续帧，`--frame <拍> --t 80%` 看大图。图在 `.shots/film/`，用 Read 看。**至少改三轮。**
6. `--vars guess:9000,line:wait` 接在上面任何一条后面，看别的分支，互动拍也会用这个值。每条分支都要看。几帧 × 几条分支拼一张：`--grid open:80%,after:50% --vars 'line:rate|line:wait'`，一条分支一行。
7. `node scripts/film-check.ts <id>`：全查，含「字被切、被盖、叠在一起」（约 10 秒）。提醒逐条处理，处理不了的说明理由。「封面可能剧透」：封面那一拍在第一个猜数之后，或者画面上写着答案，换一拍。
8. `node scripts/voice.ts <id> --review`：只读核对全部录音，不重录。同音字放过；数字不一致算错；八字以内的短句和带数字的句子，增、漏、改一个字都列出来。听写自己也会听错（尤其「哎」「嘿」和句尾的啊、呢），列出来的先用耳朵听，再决定改不改。只听几句：`--listen snow.low#2,read`（key 里含这些字的）。念错就写 `read`；念得怪用 `--redo <拍id#行号>`。早先录的用 `--check` 补核对，不像的会重录。
9. `node scripts/film-play.mjs <id> --all-branches`：真开播放器从头播到尾，自动点完互动，用尽量少的遍数走到每个选项、每一档。列出报错、404、空底帧、等图、漏声（一句没响够）、音画差和字幕时间，有毛病退出码是 1。按真实时长放，三遍同时，约两分钟。只走一条：`film-play.mjs <id> bet:late day:0`。`--shots` 顺便截图（`.shots/film/play/`），`--net 1600` 限速，`--cpu 6` 放慢处理器，`--size 375x812` 竖屏。跑完再自己打开 `/film.html?id=<id>` 看一遍：好不好看，脚本不知道。
10. 要 mp4：`node scripts/film-render.mjs <id>` → `dist-video/<id>.mp4`。编剧不用跑，最后统一渲。
11. 封面：`node scripts/film-poster.mjs --all` 把缺的和改过的一次做完，`--force` 没改过也重做（`public/film/<id>/poster.webp` 和片名清单 `public/film/cards.json`）。也是最后统一跑。取自影片的 `poster: { beat, t }`。

## 最短的一部

```tsx
import { Actor, Backdrop, BigNum, Cam, E, Pile, fmt, track, type Film } from '../../kit/index.ts'

const P = 100, R = .05, owe = (y: number) => P * (1 + R * y)
const film: Film = {
  id: 'interest', title: '借伞钱', logline: '借一百，还多少？', music: 'xing',
  beats: [
    { kind: 'shot', id: 'open', enter: 'cut',
      lines: [{ who: 'aman', text: '钱婆婆，借我一百块！' }, { who: 'qianpo', text: '行。明年还我多少？', style: 'sly' }],
      scene: c => <Cam c={c} path={[[0, 800, 450, 1], [c.at(1), 800, 450, 1.05], [c.at(1) + 1, 1080, 430, 1.4]]}>
        <Backdrop set="bank" />
        <Actor c={c} who="aman" pose={[[0, 'cheer'], [c.at(1), 'think']]} x={480} y={840} h={690} />
        <Actor c={c} who="qianpo" pose="weigh" x={1130} y={840} h={690} />
      </Cam> },
    { kind: 'dial', id: 'years', min: 1, max: 20, step: 1, start: 1, auto: 10, show: '{} 年', bands: [{ max: 9, id: 'short' }, { max: 20, id: 'long' }],
      lines: [{ who: 'narrator', text: '年数你来拨。' }], prompt: '借几年？看要还多少',
      scene: c => { const v = owe(+c.vars.years); return <g><Backdrop set="bank" dim={.2} />
        <Pile x={800} y={650} n={v / 10} w={92} per={10} cols={3} /><BigNum v={v} x={800} y={200} unit="元" /></g> } },
    { kind: 'shot', id: 'after',
      lines: { by: 'years', cases: { short: [{ who: 'laozhou', text: '借得短，还得少。' }], long: [{ who: 'laozhou', text: '拖得越久，还得越多。' }] }, fallback: [] },
      scene: c => <g><Backdrop set="study" /><Actor c={c} who="laozhou" pose="write" x={1150} y={1210} h={1080} shadow={false} />
        <BigNum v={track(c.t, [[.4, P], [2, owe(+c.vars.years), E.out]])} x={560} y={330} fmt={v => fmt(v, 0)} unit="元" /></g> },
  ],
}
export default film
```

## 骨架

- **一拍** = `shot`（演）或 `choose` / `dial` / `guess`（停下来等人）。每拍有 `id`（字母数字）、`lines`、`scene(c)`。
- 可选：`enter` 转场 `cut` `fade`（默认）`scroll` 手卷横移 `ink` 墨晕 `fan` 开扇；`pad` 说完多停几秒（默认 .45，没有动作要演完就别加）；`lead` 开口前空几秒；`cues` 音效；`min` 最短秒数。
- **scene 是纯函数**：同一个 `c` 永远画出同一帧。不许 `Math.random`、`useState` 动画、计时器；要随机用 `hash(i)`。
- `c.t` 本镜秒数，`c.dur` 总长，`c.vars.<互动点id>` 选了什么（互动点里是正在拨的实时值；`choose` 没选时是 `''`）。
- **卡台词用 `c.at(i, f)`**：第 i 句念到 f 成（0..1）是第几秒。不要写死「第 3.4 秒」，配音一换就错位。`c.said(i)`、`c.since(i)`、`c.who` 也有。
- **动画**：`ramp(c.t, 起, 止, E.out)` 得 0→1；`track(c.t, [[秒, 值, 缓动?], …])` 走关键帧。缓动 `E.lin in out io back drop`。`sway` 晃，`pulse` 闪一下。
- **分支台词**：`lines: { by: '互动点id', cases: {…}, fallback: [] }`。choose 的键是选项 id；guess 自动有 `low / near / high`；dial 要自己写 `bands`。
- **音效** `cues: [{ at: 1.2, sfx: 'coin' }, { at: { line: 0, f: .6 }, sfx: 'gong', gain: .4 }]`。有 coin coins page stamp drum pluck sweep gong water wood whoosh drop。撞上句首句尾会自动挪开一点，压在话里会自动轻一些；`water`（5 秒）和 `sweep`、`gong` 自带淡入淡出。一镜一两个就够。
- **垫乐** `music`：`yuan` 舒缓，`xing` 有脚步，`you` 幽暗。有人说话时自动压低，说完慢慢抬回，不用管音量。规矩在 `src/film/mix.ts`，网页和 mp4 用同一份。
- **量声音**：`node scripts/film-mix.ts <id>` 列出每句比垫乐响多少（要 ≥18 LU）、哪里空了超过 1.5 秒。互动点后面的空白是等人，正常。

### 台词
`{ who, text, read?, style?, rest? }`。`text` 是字幕，**不能有数字、字母、% 和运算符**，有就在 `read` 里写念法：`text: '年利 8%'`, `read: '年利百分之八'`。
`style` 是一小段英文语气，接在角色基调后面，写情绪（`sinking feeling`），别写 `slow`、`whisper`、`conspiratorial`，会拖到两倍长。各人语速在 `cast.ts` 的 `pace`（每秒几个字），录慢了会自动加快，不用在 `style` 里催。`rest` 是说完多停几秒，`-.2` 是抢话。
多音字、生僻词先换个说法，换不了再用 `read` 写同音字。

## 人物

`<Actor c who pose x y h face? />`：`x` 两脚中点，`y` 脚底，`h` 身高（以阿满为准，别人自动按高矮折算；加 `real` 就按 `h` 原样画，剪影、比大小时用，`spot` 也要传）。
`x`、`y`、`h` 都能给关键帧 `[[0, -200], [1.8, 500, E.out]]`，会自己迈步。`pose` 和 `face` 给 `[[0, 'think'], [c.at(1), 'shock']]` 到点换，脚不会跳。说话时自己会颤，不用管。

| 人 | 天生朝向 | 姿势（手在哪） |
|---|---|---|
| aman 阿满 | 右 | `proud` 撑伞叉腰（握伞柄）　`think` 托腮看一枚钱（捏钱的手）　`shock` 摊手（前伸的手）　`cheer` 振臂（举高的拳）　`point` 叉腰指点（指尖）　`work` 低头糊伞（伞骨）　`doubt` 抱臂皱眉（臂弯）　`regret` 低头绞围裙（手） |
| laozhou 老周 | 左 | `write` 执笔持账本（笔）　`abacus` 拨算盘（算盘）　`sigh` 拢袖（袖口）　`laugh` 捋须大笑（胡子）　`wait` 竖一指「且慢」（指尖） |
| azhou 阿舟 | 右 | `look` 远望扶桨（桨）　`carry` 抱一摞伞（伞）　`muse` 抱臂（臂弯）　`hail` 挥臂招呼（举高的手）　`oops` 挠头苦笑（摊开的手） |
| qianpo 钱婆婆 | 左 | `weigh` 提秤（秤）　`invite` 伸手请（掌心）　`stern` 拢袖冷眼（袖口）　`giggle` 掩口偷笑（捏的钱） |
| husan 胡三 | 左 | `hype` 举扇嚷嚷（扇）　`panic` 抱头掉帽（头顶）　`smug` 抱臂斜眼（臂弯）　`whisper` 弯腰凑近（扇）　`broke` 拎空钱袋（钱袋） |

路人（不说话，排队、围观、做买卖用，写法和主角一样，每人一个姿势）：`nong` 斗笠老农 `wait`　`sao` 挎篮大嫂 `gossip`　`sheng` 夹伞书生 `peer`　`lu` 打伞的背影 `back`。人群用它们错开大小、朝向叠几个，不要再手画小人。

- 面对面站：左边的人朝右，右边的人朝左。朝向不对写 `face="L"`。
- 往手里塞东西：`const [hx, hy] = spot('qianpo', 'invite', 'hand', { x, y, h })`，和 Actor 用同一组 x y h；翻了面也要传 `face`。`'head'` 是脸，推镜头用。
- 阿满撑伞时伞会伸到头的左上方，占宽约 `h × .55`，旁边别放字。

**大小**：远景 h 480–560；两人对戏 h 640–760（占画面高 70–85%）；特写 h 1000–1130，`y` 1080–1250 让下半身出画，`shadow={false}`，配 `soft={1}`。

**站哪儿**（没推镜头时的坐标）

| 布景 | 脚底 y | x 范围 | 注意 |
|---|---|---|---|
| `shop` 伞铺前 | 720–860 | 200–1350 | 招牌在 (1050, 310)；右下角是山石；左下是水 |
| `bank` 钱庄 | 730–860 | 120–1480 | 柜台前沿 y≈680；桌面 y≈470，可摆小钱堆 |
| `tea` 茶楼 | 720–860 | 480–1250 | 两边有桌凳，挡脚；梁上七块木牌是空的 |
| `market` 码头集市 | 640–860 | 450–1150 | 越往里越小：y 640 时 h≈330 |
| `study` 书房 | 不站人 | — | 前面是书桌，桌面 y 640–740。人只用特写，东西放桌上 |
| `river` 江面 | 不站人 | — | 水面 y 610 以下，放 Boat；天空 y<400 很空，适合写字 |
| `silk` 素绢 | 随意 | 随意 | 画图表、写公式用 |

`scene=` 是长卷，用 `pan` 0..1 横移，只有它有 `dry`（1 荒山，0 青绿）：`cover`、`sea` 和八条河 `shi zhang heng zhai gu si yan hai`。要把东西钉在画上某点：`onScene('sea', .43, .37, { pan })`，Backdrop 同时写 `depth={1}`。

## 组件

坐标默认是**底边中点**（东西放在地上）；写「中心」的除外。

| 组件 | 用处 |
|---|---|
| `<Cam c path={[[秒, x, y, 放大]]}>` | 镜头。x y 是看向哪一点。画边不会露出来 |
| `<Backdrop set\|scene soft dim />` | 布景。`soft` 虚焦，`dim` 压暗 |
| `<Layer depth>` | 视差：<1 远，>1 近 |
| `<Fade c from to dy>` | 淡入淡出 |
| `<T x y size halo color>` `<VT text chars>` | 横字、竖字。压在画上要 `halo` |
| `<BigNum v fmt unit>` | 大数字，v 直接给动画中的值 |
| `<Stack n>` `<Pile n per cols>` | 一摞、一堆钱。**n 必须来自公式**，同一部片一枚代表多少不变。只在数目一直涨时加 `drop` |
| `<Coin turn>` `<CoinRain c from x y>` | 单枚正面（中心）、撒钱 |
| `<Slip cols chars>` | 旧纸条，竖写，右起（中心） |
| `<Scroll x y w h open>` | 横轴，图和公式的底（中心）。**字和刻度只写在 `scrollInner({ x, y, w, h })` 给的 x0 x1 y0 y1 里** |
| `<Ledger rows>` `<Board lines>` | 账本（中心）、告示牌 |
| `<Tag to>` `<Seal at text>` | 小纸签（中心）、朱砂印（中心） |
| `<Face who pose r ring name>` | 圆框头像（圆心），画谁欠谁、谁给谁钱 |
| `<Axes f>` `<Curve f fn to>` `<Area>` `<Bar>` | 图表。共用 `f = { x, y, w, h, x0, x1, y0?, y1 }`，点的位置用 `fx(f, 值)` `fy(f, 值)` |
| `<Timeline from to now ticks>` | 时间轴 |
| `<Stroke>` `<Arrow>` `<Ring>` `<Underline>` | 毛笔线、箭头、圈、下划线，`p` 0→1 画出来 |
| `<Formula c tex parts>` | 公式（中心），见下 |
| `<Scale l r keen left right>` | 天平，按重量自己歪。宽约 `h × 1.8`。两边只差几个百分点也要看出歪，写 `keen={10}` 到 `25`。数字要跟着盘子走：`scalePans({ x, y, h, l, r, keen })` 给两个盘心 `{ l, r }` |
| `<Umbrella open stand>` `<Pool level inflow outflow>` | 伞、水池（左下角）。伞写了 `stand={130}` 就是立在地上的大伞，`(x, y)` 是地面 |
| `<Rain c slant x w h>` `<Drip>` `<Splash p>` | 风雨；带方孔的一滴钱（中心）、落地溅开的一圈 |
| `<Flow d p>` `<Spring water label>` `<Boat kind>` | 河、泉眼、船。`through(点)` 把点连成 `d`。船上站人、装货写在 `<Boat>` 里面，用舞台坐标，跟着船晃，船舷会挡住腿；`ship` 的船头约在 `(x + w × .33, y − w × .12)` |
| `<Prop name>` | 其余画好的器物和山石树桥，名字看样张第二格 |
| `<Clip x y w h>` | 只露出一块，做「揭开」 |

颜色只用 `C.`：mo 墨、zhusha 朱砂（强调）、shiqing 石青、shilv 石绿（好）、zheshi 赭石、nijin 泥金、touqing 头青。

**公式**：用 `\k{名}{内容}` 给符号起名，`parts` 说它何时出现、什么颜色、连到画面哪里。不受镜头影响，坐标就是屏幕坐标，永远在最上层。
```tsx
<Formula c={c} x={800} y={200} size={72} at={c.at(0)} tex={String.raw`\k{p}{100}\times(1+\k{r}{r})^{\k{n}{60}}`}
  parts={{ p: { color: C.zheshi }, r: { at: c.at(0, .4), color: C.shiqing, to: [600, 520], say: '每年涨几成' }, n: { at: c.at(0, .7), color: C.zhusha } }} />
```

## 图和声音怎么到

不用管，知道规矩就行：
- **图自动预载**。播放器在台下把这一拍和后两拍先演一遍，看用到哪些图，提前取回来；后面有互动点，每条分支都算上。图没到就停在上一帧等，不露空底，半秒多还没到会写「画还在路上」。所以图片路径要在 scene 里画出来，别藏在 `useEffect` 里。
- **画面追声音**。掉帧时少画几张，不拖慢；音效按时间补响。
- **`voice.json` 在却没读到会报错**：播放器下面一条红字，出图脚本直接失败。多半是 dev server 不看 `public/` 的变化，重启它。

## 常见错误

- **字被切**：字放在 x 80–1520、y 60–780。推镜头后可见范围变小：放大 z 倍时只剩 `1600/z × 900/z`。
- **字被人盖**：后写的盖住先写的。重要的字写在 Actor 后面，或者挪开人。
- **互动点上半截字没了**：操作台盖住 y 720 以下，手机上也一样。重点放 y<700。
- **拨到头就撑爆**：钱堆、柱子按 `max` 算一遍大小。检查会替你试 min、start、auto、max。
- **数字对不上**：不要在画面里写死 `10,126`，用同一个函数算。台词里的数对着课文核。
- **小字**：≥34px。镜头推近了可以更小，检查的提醒忽略即可。
- **人飘着**：脚底 y 按上表；特写要让下半身出画。
- **镜头一直动**：一镜一个动作。推完停住，让人看清。
- **一镜太长**：超过 14 秒就拆，或中途换姿势、换景别。
- **故意遮字**（折起来的纸）：外面包 `<g data-loose="">`，检查就不报。

## 多人一起写

- 只改自己的 `src/film/films/<river>/<id>.tsx`。要新组件先写在自己文件里，工具箱由一个人合。`FILM_URL` 指着会热更新的 dev server 时，别人一存文件页面就刷新，`film-check` 会自动重来一次；还不行就去掉 `FILM_URL`。
- `public/film/<id>/`、`.shots/film/<id>*.jpg` 按影片分开，不会互相覆盖。**同一部片别两个人同时配音。**
- 配音：全机共用 3 个名额（`.shots/film/.slots`），自动排队，每分钟不超过 20 次。多开几个进程不会更快，也不会超。不要绕过 `voice.ts` 直接调 `tts.py`。
- 旁白是「知性女声」（Qwen3-TTS serena，`cast.ts` 里标了 `local`）：用本机模型录、本机 Whisper 听写，不花钱，一次一句；旁白的 `Line.style` 不起作用，整季保持一个语气。角色仍用各自的声音。
- 端口和缓存：脚本自己挑空闲端口，缓存按进程分开。自己开 dev server 要另选端口、另设 `cacheDir`。
- 渲 mp4 一次只跑一部，它自己会开 4 路。
