# 泉脉：设计文档

> 古人管钱叫「泉」。它从高处来，往低处去。

## 一、想法
金融学的 72 个知识点，是一幅《千里江山图》里的七十二眼泉，分属八条水系。先修关系就是水往低处流：上游学通了，水才淌得到下游。没学的地方是赭色荒山和干河床；学通一处，那片山转成青绿，泉水沿着河道泛着泥金光往下走。学完七十二泉，整幅山水由枯转荣。

这不是装饰，而是编码：**海拔 = 先修深度，河 = 依赖，颜色 = 掌握程度**。别处的视觉都要让位给这幅山水。

## 二、看和读
- 地图：绢色的天，青绿的山，泥金的水。中间调，浓郁；不是黑底霓虹，也不是米白报纸。
- 阅读页：月白底、墨色字，安静，清楚。顶上一条水系画卷。
- 颜色、字号只用 `src/styles/tokens.css` 里的变量。朱砂留给印章和错误。
- 字体：标题、题签、大数字用朱雀仿宋（`--font-display`，只有 400 一个字重，靠字号和留白出层级，不要加粗）；正文用 `--font-body`。
- 竖排（`writing-mode: vertical-rl`）只用在题签上：地图上的泉名、水系名、画卷落款。正文一律横排。
- 禁止：每个标题上面挂小标签、用「·」串一行信息、按钮文字后面加箭头、满屏同款圆角卡片、灰色软阴影、紫蓝渐变、emoji 当图标、01/02/03 编号（除非真是步骤）、每节滚动淡入。
- 直角为主；圆只属于泉、钱、印。
- 动效只回应人的动作，全站唯一的自发动画是水在流。遵守 prefers-reduced-motion。
- 手机（375 宽）要真能用；键盘能走完全程；触控目标 ≥ 40px。

## 三、说话的方式
像一个懂行又有耐心的朋友在河边讲给你听。具体、准确、有时好笑。
- 先讲一件事，再讲概念，再讲公式。公式里每个符号都交代。
- 用具体的数字和人，不用「赋能」「深刻」「本质上」「值得注意的是」「不仅……而且……」「让我们」「总而言之」。
- 不排比，不喊口号，不用破折号抖包袱，不滥用引号。短句为主。
- 水的比喻点到为止：地图、按钮、空状态里用；讲解里只在真能帮助理解时用，每课最多一处。
- 只讲知识，不荐股，不预测，不给个人投资建议。
- 人民币（元）为默认货币。术语第一次出现时附英文，如「久期（duration）」。

按钮用词固定：开始试水（进入某泉的 5 题测验）、通了（≥4/5）、还差一点（没过）、再试一次、回到山水（返回地图）、温故（错题复习）、汛期（限时挑战）、水经（文字版目录）、钱谱（收藏）。

## 四、内容规格
类型见 `src/content/types.ts`，知识图谱见 `src/content/graph.ts`（只读）。每眼泉一个文件 `src/content/lessons/<river>/<id>.ts`：

```ts
import type { Lesson } from '../../types.ts'
import { fmt } from '../../../lib/fmt.ts'      // 需要时；import 必须带 .ts 后缀
const T = String.raw
const lesson: Lesson = { ... }
export default lesson
```

质量要求：
- **正确第一。** 每个公式自己推一遍，每个数字自己算一遍（用 node 跑）。史实只写有把握的，年份、金额、人物拿不准就换一个故事或写得更粗。涉及现行制度（税率、存款保险限额等）说明是哪国、哪年的规则。
- `hook` 从具体场景开始；`body` 700–1200 字，一条清楚的主线，至少 3 个小标题，小标题要说出内容（「利率涨了，价格为什么跌」），不要「概念」「原理」「应用」。
- 只能假设读者学过图谱里的上游。用到别处的概念时用 `[[id]]` 链过去。
- `upstream` 每句说清上游的哪一点在这里怎么用上，它会显示在河流上。
- 有互动机关的泉（graph 里 `lab: true`），正文不必画大量静态表格，机关会接上。
- 题目每泉 7 道：level 1 两道、level 2 三道、level 3 两道左右；至少 3 种题型；能算的泉至少一道 `numeric`（最好两道），不能算的多用 order / match / multi / judge。
- 考理解，不考背定义。干扰项来自真实的误解，每个选项的 `why` 针对这个误解说话，不要写「错误」「不正确」了事。正确选项不要总是最长、最周全。`answer` 位置随意，运行时会打乱。讲解里不许用字母指代选项。
- `numeric` 的 `make(r)` 用 `r.int / r.pick` 出整齐的数字，答案用代码算，`tol` 容得下合理的四舍五入（题干里写明保留几位），`steps` 代入当次数字。题干里所有必要条件都要给足（计息频率、是否期初支付等）。
- TeX 里百分号写 `\%`；中文放 `\text{}`；`$` 只用来包公式，不写美元符号（写「美元」）。

自检：`node scripts/validate.ts <river>` 零错误，提醒尽量清掉；`npx tsc --noEmit 2>&1 | grep lessons/<river>` 无输出。

## 五、页面（hash 路由）
- `#/` 山水：全屏 3D 地图。第一次来有开场。
- `#/n/<id>` 一眼泉：讲解。`#/n/<id>/trial` 试水。
- `#/shuijing` 水经：八条水系的文字版全目录，也是没有 WebGL 时的退路。
- `#/qianpu` 钱谱：八种古钱、七十二枚。学通一眼泉铸一枚。
- `#/wengu` 温故：到期错题。
- `#/xunqi` 汛期：全图随机抽题的限时挑战，水位一直在涨，答对开闸泄洪，答错加速上涨。

## 六、地图组件约定（src/map/index.tsx）
```ts
export interface WatershedProps {
  water: Record<string, Water>          // 来自 store.waterMap
  selected?: string                     // 选中的泉
  focusRiver?: RiverId                  // 只看某条水系
  route?: string[]                      // 高亮的一条学习路线
  active: boolean                       // false 时暂停渲染（被别的页面盖住）
  intro?: 'hold' | 'fly' | 'done'       // hold 停在开场机位；fly 从海口逆流飞到源头，飞完调 onIntroEnd
  onIntroEnd?(): void
  onSelect(id: string | undefined): void
  onOpen(id: string): void              // 双击或在选中时按回车
  onHover?(id: string | undefined): void
}
export default function Watershed(props: WatershedProps): JSX.Element
export function webglOk(): boolean
```
选中一眼泉：上游河道全部亮起并朝它流，直接上下游的名字留着，其余压暗退进雾里。某泉从非 flowing 变成 flowing 时，播一次「通水」：水从上游奔来、灌满泉眼、青绿从泉眼向四周漫开、水头流向下游各泉。

## 七、文件归属（不要改别人的文件；需要改动就在最后的汇报里写出来）
| 范围 | 归属 |
|---|---|
| `src/content/lessons/<river>/` | 各水系内容 agent |
| `src/map/` `map.html` | 地图 agent |
| `src/app/` `src/pages/` `src/quiz/` `src/lib/audio.ts` `index.html` `src/main.tsx` | 界面 agent |
| `src/labs/<id>.tsx` | 机关 agent（kit 可以加东西，不许改已有接口） |
| `public/art/` | 美术（总设计师） |
| graph / types / store / tokens / scripts | 总设计师 |

多人同时在这个目录干活：不要 git commit / stash / checkout / reset，不要装新依赖，不要动别人的 dev server。临时截图放 `.shots/<你的名字>/`。截图用 `node scripts/shot.mjs`（见文件头注释），用自己的端口起 vite（`npx vite --port <端口> --strictPort`），做完把自己起的 server 关掉。

美术资源路径（陆续到位，缺图时要能优雅退化）：
- `public/art/scenes/<river>.webp` 1536×1024 青绿山水横幅，每条水系一张；`cover.webp` 总图；`sea.webp` 归海。
- `public/art/coins/<river>.webp` 透明底古钱。
