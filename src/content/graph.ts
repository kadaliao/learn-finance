// 知识图谱：八条水系、七十二泉。这里是唯一的事实来源，改动依赖关系只改这个文件。
export type RiverId = 'shi' | 'zhang' | 'heng' | 'zhai' | 'gu' | 'si' | 'yan' | 'hai'

export interface River {
  id: RiverId
  name: string        // 水系名
  field: string       // 学科名
  line: string        // 一句话说明这条水讲什么
  coin: string        // 对应的古钱（钱谱）
  coinNote: string
}

export const RIVERS: River[] = [
  { id: 'shi', name: '时泉', field: '货币与时间', line: '今天的一块钱，为什么比明天的值钱。', coin: '贝币', coinNote: '商周时期用作货币的海贝。「财」「货」「贷」都从贝。' },
  { id: 'zhang', name: '账溪', field: '会计与财报', line: '一家公司怎样把自己说清楚。', coin: '布币', coinNote: '春秋战国时三晋一带的铲形铜币，由农具「镈」演变而来。' },
  { id: 'heng', name: '衡水', field: '风险与收益', line: '多冒一分险，该多拿多少回报。', coin: '刀币', coinNote: '战国时齐、燕等国的刀形铜币。' },
  { id: 'zhai', name: '债川', field: '固定收益', line: '把一纸还钱的承诺，算出价钱来。', coin: '交子', coinNote: '北宋四川的纸质票券，通常被视为世界上最早的纸币。' },
  { id: 'gu', name: '股江', field: '股票与市场', line: '价格从哪里来，又为什么会错。', coin: '圜钱', coinNote: '方孔圆钱，从秦半两、汉五铢一路用到清末。' },
  { id: 'si', name: '司渠', field: '公司金融', line: '公司的钱从哪来、投到哪、分给谁。', coin: '银锭', coinNote: '明清大额交易用的称量货币，按成色和重量计价。' },
  { id: 'yan', name: '衍峡', field: '衍生品与风险管理', line: '把风险拆开、标价、转手。', coin: '米切手', coinNote: '江户时代大阪堂岛交易的米票；1730 年获官方认可的堂岛米市常被视为期货交易的先声。' },
  { id: 'hai', name: '势海', field: '宏观、银行与体系', line: '所有的水最后汇到一处，有时也会决堤。', coin: '银圆', coinNote: '清末民国流通的机制银币。' },
]

export interface KNode {
  id: string
  river: RiverId
  title: string
  gist: string        // 地图悬浮卡片上的一句话
  prereqs: string[]   // 上游
  lab?: boolean       // 有没有互动机关（src/labs/<id>.tsx）
}

const n = (river: RiverId, id: string, title: string, prereqs: string[], gist: string, lab = false): KNode => ({ id, river, title, prereqs, gist, lab })

export const NODES: KNode[] = [
  // 时泉
  n('shi', 'money', '货币是什么', [], '不是金属，也不是纸，是一套大家都认的记账方式。'),
  n('shi', 'interest', '利息与利率', ['money'], '借用别人的时间，要付租金。'),
  n('shi', 'compound', '单利与复利', ['interest'], '利息会不会再生利息，几十年后是两个世界。', true),
  n('shi', 'ear', '名义年利率与有效年利率', ['compound'], '同样写着 12%，一年结几次息，结果不一样。'),
  n('shi', 'tvm', '现值与终值', ['compound'], '把不同时间的钱搬到同一天再比较。', true),
  n('shi', 'annuity', '年金', ['tvm'], '每期一样多的一串现金流，一次算清。'),
  n('shi', 'perpetuity', '永续年金与增长年金', ['annuity'], '永远付下去的钱，为什么价格有限。'),
  n('shi', 'real-rate', '实际利率与费雪方程', ['interest'], '利息扣掉涨价，剩下的才是真赚的。'),
  n('shi', 'amortization', '贷款与摊销', ['annuity', 'ear'], '月供里有多少是利息，多少在还本金。', true),
  // 账溪
  n('zhang', 'accounting-equation', '会计恒等式与复式记账', ['money'], '每一笔钱都有来处和去处，两边永远相等。'),
  n('zhang', 'income-statement', '利润表', ['accounting-equation'], '一段时间里赚了多少，按发生而不是按收钱算。'),
  n('zhang', 'balance-sheet', '资产负债表', ['accounting-equation'], '某一天的家底：有什么、欠什么、剩什么。'),
  n('zhang', 'cash-flow-statement', '现金流量表', ['income-statement', 'balance-sheet'], '利润是意见，现金是事实。', true),
  n('zhang', 'working-capital', '营运资本与现金周期', ['cash-flow-statement'], '生意越好越缺钱，是怎么回事。'),
  n('zhang', 'ratios', '财务比率', ['income-statement', 'balance-sheet'], '把大小不同的公司放在一把尺子上量。'),
  n('zhang', 'dupont', '杜邦分析', ['ratios'], '同样的净资产收益率，来路可以完全不同。', true),
  n('zhang', 'fcf', '自由现金流', ['working-capital'], '维持生意之后，真正能拿走的钱。'),
  n('zhang', 'earnings-quality', '盈余质量与报表操纵', ['cash-flow-statement', 'ratios'], '利润很漂亮，钱却没进来。'),
  // 衡水
  n('heng', 'returns', '收益率怎么算', ['compound'], '涨 50% 再跌 50%，不是回到原点。'),
  n('heng', 'probability', '概率与期望', [], '把不确定的结果，折成一个可以比较的数。'),
  n('heng', 'volatility', '方差与波动率', ['returns', 'probability'], '平均值之外，偏离有多大。', true),
  n('heng', 'risk-aversion', '风险厌恶与效用', ['probability'], '为什么大多数人不愿意公平地赌一把。'),
  n('heng', 'correlation', '协方差与相关性', ['volatility'], '两样东西是同涨同跌，还是各走各的。'),
  n('heng', 'diversification', '分散化', ['correlation'], '金融里少有的免费午餐，以及它的边界。', true),
  n('heng', 'efficient-frontier', '有效前沿', ['diversification', 'risk-aversion'], '给定风险，能拿到的最好组合连成一条线。', true),
  n('heng', 'sharpe', '夏普比率与业绩评价', ['volatility'], '每承担一份波动，换来多少超额收益。'),
  n('heng', 'capm', '资本资产定价模型', ['efficient-frontier', 'sharpe'], '市场只为躲不掉的风险付钱。', true),
  // 债川
  n('zhai', 'bond-basics', '债券是什么', ['interest'], '一张写明何时还、还多少的借条。'),
  n('zhai', 'bond-pricing', '债券定价', ['bond-basics', 'annuity'], '利率往上走，债券价格往下掉。', true),
  n('zhai', 'ytm', '到期收益率', ['bond-pricing'], '从价格倒推回去的那个利率。'),
  n('zhai', 'yield-curve', '收益率曲线', ['ytm'], '借一年和借十年，利率为什么不同。', true),
  n('zhai', 'duration', '久期', ['ytm'], '现金流的重心，也是对利率的敏感度。', true),
  n('zhai', 'convexity', '凸性', ['duration'], '久期是直线，真实的价格是弯的。'),
  n('zhai', 'credit-risk', '信用风险与评级', ['bond-basics', 'probability'], '对方可能不还，这件事怎么估。'),
  n('zhai', 'credit-spread', '信用利差', ['credit-risk', 'ytm'], '为「可能不还」多要的那点利息。'),
  n('zhai', 'securitization', '资产证券化', ['credit-risk', 'amortization', 'correlation'], '把一池贷款切成几层，风险自上而下重新分配。', true),
  // 股江
  n('gu', 'stock-basics', '股票是什么', ['balance-sheet'], '还完所有人之后，剩下的都归你。'),
  n('gu', 'order-book', '订单簿与流动性', ['stock-basics'], '价格是一单一单撮合出来的。', true),
  n('gu', 'ddm', '股利贴现模型', ['stock-basics', 'perpetuity'], '股票的价值，是未来所有股利的现值。'),
  n('gu', 'dcf', '现金流贴现估值', ['capital-budgeting', 'wacc', 'perpetuity'], '给整家公司算一个价，也看清它有多敏感。', true),
  n('gu', 'multiples', '相对估值', ['ratios', 'ddm'], '市盈率背后藏着增长、风险和分红。'),
  n('gu', 'market-efficiency', '有效市场假说', ['stock-basics', 'probability'], '如果消息都在价格里，还能赚到什么。'),
  n('gu', 'factor-models', '因子模型', ['capm', 'multiples'], '市场之外，还有哪些风险在付钱。'),
  n('gu', 'behavioral', '行为金融', ['market-efficiency', 'risk-aversion'], '人会犯错，而且错得很有规律。'),
  n('gu', 'bubbles', '泡沫与套利限制', ['behavioral', 'order-book'], '明知道贵，为什么没人能把它压下来。', true),
  // 司渠
  n('si', 'npv', '净现值', ['tvm'], '一个项目值不值得做，看它让人多富了多少。'),
  n('si', 'irr', '内部收益率与投资法则', ['npv'], '好用，但在几种情况下会骗人。', true),
  n('si', 'capital-budgeting', '资本预算', ['npv', 'fcf'], '哪些现金流该算进去，哪些不该。'),
  n('si', 'wacc', '加权平均资本成本', ['capm', 'ytm'], '股东和债主加起来，要求公司赚多少。'),
  n('si', 'mm', 'MM 定理', ['wacc', 'no-arbitrage'], '切披萨的刀法，不会改变披萨的大小。'),
  n('si', 'capital-structure', '资本结构', ['mm', 'credit-risk'], '税的好处和破产的代价，在哪里打平。', true),
  n('si', 'payout', '股利与回购', ['mm', 'ddm'], '把钱还给股东的两种方式。'),
  n('si', 'agency', '代理问题与公司治理', ['stock-basics'], '花别人的钱，办别人的事。'),
  n('si', 'mna', '并购与重组', ['dcf', 'agency'], '为什么买家常常买贵了。'),
  // 衍峡
  n('yan', 'no-arbitrage', '无套利原理', ['tvm'], '一样的东西，不该有两个价钱。'),
  n('yan', 'forwards', '远期与期货', ['no-arbitrage'], '今天谈好价，将来再交货。'),
  n('yan', 'swaps', '互换', ['forwards', 'yield-curve'], '你付固定，我付浮动。'),
  n('yan', 'options', '期权与损益图', ['forwards', 'stock-basics'], '花一笔钱，买一个可以反悔的权利。', true),
  n('yan', 'put-call-parity', '看涨看跌平价', ['options'], '四样东西，知道三样就知道第四样。'),
  n('yan', 'binomial', '二叉树定价', ['put-call-parity', 'probability'], '不用猜涨跌，也能给期权定价。', true),
  n('yan', 'bsm', '布莱克–斯科尔斯模型', ['binomial', 'volatility'], '把二叉树切到无限细。'),
  n('yan', 'greeks', '希腊字母与对冲', ['bsm'], '期权价格对每样东西有多敏感。', true),
  n('yan', 'var', '风险价值与压力测试', ['diversification'], '一百天里有九十九天，亏损不会超过哪条线。'),
  // 势海
  n('hai', 'inflation', '通货膨胀', ['real-rate'], '钱变多，还是东西变少。'),
  n('hai', 'bank', '银行怎么赚钱', ['balance-sheet'], '借短、贷长，赚中间的差，也担中间的险。'),
  n('hai', 'money-creation', '货币创造', ['bank'], '大部分的钱，是银行放贷时写出来的。', true),
  n('hai', 'central-bank', '央行与货币政策', ['money-creation', 'inflation'], '调一个利率，怎样传到每个人身上。'),
  n('hai', 'exchange-rate', '汇率与利率平价', ['inflation', 'no-arbitrage'], '高息货币的便宜，通常没那么好占。'),
  n('hai', 'business-cycle', '经济周期', ['central-bank', 'yield-curve'], '扩张、过热、收缩、复苏，资产各有各的季节。'),
  n('hai', 'bank-run', '银行挤兑', ['money-creation'], '大家都信它，它就没事；反过来也成立。', true),
  n('hai', 'financial-crisis', '金融危机', ['securitization', 'bank-run', 'bubbles'], '杠杆、期限错配和传染，怎样一起决堤。'),
  n('hai', 'asset-allocation', '资产配置', ['capm', 'business-cycle'], '学到这里的东西，最后都用在这张表上。', true),
]

export const NODE_BY_ID: Record<string, KNode> = Object.fromEntries(NODES.map(x => [x.id, x]))
export const RIVER_BY_ID = Object.fromEntries(RIVERS.map(r => [r.id, r])) as Record<RiverId, River>

export interface Edge { from: string; to: string }
export const EDGES: Edge[] = NODES.flatMap(x => x.prereqs.map(p => ({ from: p, to: x.id })))
export const CHILDREN: Record<string, string[]> = Object.fromEntries(NODES.map(x => [x.id, NODES.filter(y => y.prereqs.includes(x.id)).map(y => y.id)]))

function walk(id: string, next: (id: string) => string[]): Set<string> {
  const out = new Set<string>(); const stack = [...next(id)]
  while (stack.length) { const c = stack.pop()!; if (!out.has(c)) { out.add(c); stack.push(...next(c)) } }
  return out
}
/** 全部上游（不含自己） */
export const ancestors = (id: string) => walk(id, x => NODE_BY_ID[x].prereqs)
/** 全部下游（不含自己） */
export const descendants = (id: string) => walk(id, x => CHILDREN[x])

const depthMemo: Record<string, number> = {}
/** 从源头算起的最长路径长度，源头为 0。地图用它决定海拔。 */
export function depth(id: string): number {
  return depthMemo[id] ??= NODE_BY_ID[id].prereqs.length ? 1 + Math.max(...NODE_BY_ID[id].prereqs.map(depth)) : 0
}
/** 一个合法的学习顺序：先学上游 */
export const STUDY_ORDER: string[] = NODES.map((x, i) => [x.id, depth(x.id), i] as const).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0])
