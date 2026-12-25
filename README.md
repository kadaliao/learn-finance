# 泉脉

古人管钱叫「泉」。这里把金融学拆成七十二个知识点，画成一幅能走进去的青绿山水：一个知识点是一眼泉，八条水系是八个领域，河流就是先学后学的依赖关系，学会一处，水就通到下一处。

每眼泉有一课讲解（带能拨的实验）、一套题，还有一部会停下来等你动手的短片。

在线看：<https://kadaliao.github.io/learn-finance/>

## 跑起来

```bash
pnpm install
pnpm dev
```

打开终端里给出的地址。电脑和手机都能看。学习进度存在浏览器里，不上传。

| 页面 | 做什么 |
| --- | --- |
| 山水 | 3D 知识图谱，点一眼泉进去学 |
| 影戏 | 序片和七十二部互动短片 |
| 水经 | 全部知识点和依赖关系的平面图 |
| 钱谱 | 学会一处得一枚钱 |
| 温故 | 到期的旧题 |
| 汛期 | 限时混题 |

## 目录

- `src/content` 课文、题库、依赖关系；`pnpm validate` 检查
- `src/map` 3D 山水，`src/labs` 课内实验，`src/quiz` 题型
- `src/film` 影片引擎，`src/film/films/<水系>/<id>.tsx` 一部一个文件
- `public/film/<id>` 配音和封面
- `docs/FILM-KIT.md` 怎么写一部影片，`docs/season` 各水系的剧情和数字

## 影片工具

```bash
node scripts/film-check.ts <id>          # 静检：版面、台词、节奏
node scripts/film-play.mjs <id>          # 真放一遍：漏声、空底、卡顿
node scripts/voice.ts <id>               # 配音，只录改过的句子
node scripts/film-poster.mjs             # 补封面
node scripts/film-render.mjs <id>        # 导出 1080p mp4 到 dist-video/
```

配音要 `OPENROUTER_API_KEY`，听写核对要 `AIHUBMIX_API_KEY`，都从环境变量读。
