# Krillion Unlimited — 外链提交与收录清单

本文档整理了面向 `https://krillion-unlimited.app/` 的免费高权重平台提交文案与收录步骤，均为可直接复制使用的英文素材（已规避商标侵权表述，明确标注为独立开源实现）。

---

## 1. Google Search Console 手动提交（优先级 P0）

1. 打开 Google Search Console → 选择资源 `krillion-unlimited.app`
2. **站点地图（Sitemaps）** → 提交：`https://krillion-unlimited.app/sitemap.xml`（当前已收敛为 66 个高质量 URL）
3. **网址检查（URL Inspection）** → 依次点击「请求编入索引」：
   - `https://krillion-unlimited.app/`
   - `https://krillion-unlimited.app/krillion-endless/`
   - `https://krillion-unlimited.app/categories/games/`
   - `https://krillion-unlimited.app/prompts/name-a-railroad-on-the-classic-us-monopoly-board/`

> 注：Bing / Yandex / IndexNow 已通过 `npm run indexnow` 自动推送全量 sitemap。

---

## 2. 免费产品/游戏目录站（可直接提交）

### 通用标准信息
- **Name**: `Krillion Unlimited`
- **URL**: `https://krillion-unlimited.app/`
- **Endless Mode URL**: `https://krillion-unlimited.app/krillion-endless/`
- **Tagline (≤60 chars)**: `Free rare-answer ocean trivia with Daily & Endless dives`
- **Short Description**:
  > Play Krillion Unlimited free in your browser—an independent rare-answer trivia game with Daily and Unlimited (Endless) modes. Seven open prompts, 25 seconds per round, six rarity tiers, up to 7,000 metres of ocean depth, and zero daily play limits.
- **Categories / Tags**: `trivia`, `word-game`, `browser-game`, `daily-game`, `puzzle`, `endless-trivia`, `free-to-play`

### 推荐首批提交站点（免费）
1. **Product Hunt** (`producthunt.com`) — Games / Fun 分类
2. **AlternativeTo** (`alternativeto.net`) — 添加为 `Krillion`、`Wordle`、`Trivia` 的免费 Web 替代品
3. **itch.io** (`itch.io`) — 创建免费 Web / HTML5 游戏页，附上外链到 `https://krillion-unlimited.app/`
4. **CrazyGames / Playhop / Poki** — 提交浏览器小游戏合作审核

---

## 3. 社区自发分享文案（Reddit / Hacker News / Medium）

### Reddit（r/WebGames, r/dailygames, r/trivia）
- **Title**: `I built Krillion Unlimited — a free browser rare-answer trivia game with Daily & Endless modes (no account needed)`
- **Body**:
  > Hey everyone! I love rare-answer trivia games where the goal isn't just being right, it's thinking past your first obvious answer. I built an independent, free browser version called **Krillion Unlimited** (`https://krillion-unlimited.app/`).
  >
  > **How it works:**
  > - 7 open prompts per dive, 25 seconds per question after a 3-second preview
  > - 6 rarity tiers from Plankton (10 pts / 100m) down to One in a Krillion (100 pts / 1,000m) — 7,000m max depth
  > - **Daily mode** (shared 7-prompt puzzle resetting at midnight ET) + **Endless / Unlimited mode** (`https://krillion-unlimited.app/krillion-endless/`) with 100+ prompts and no daily cap
  > - Server-scored with typo confirmation, synthesized Web Audio ocean SFX, and spoiler-free emoji share cards
  >
  > Would love feedback on the question bank, pacing, or any edge-case aliases that should be added!

### Medium / Dev.to 英文技术或玩法长文标题建议
- `How Rare-Answer Trivia Works: Designing a 6-Tier Ocean Depth Scoring Engine for Krillion Unlimited`
- 文末自然附带 2 个规范链接：`https://krillion-unlimited.app/` 与 `https://krillion-unlimited.app/krillion-endless/`。

---

## 4. 主词「krillion unlimited」第一页目录站收录（2026-11-24 实测盘面）

第一页 10 席里 6 家是聚合目录站，其中 wordleverse.net 给两个仿站（krillionunlimited.org、krillionunlimited.io）各做了一个独立页面，分别排第 2 和第 7 —— 说明「进目录站收录」本身就能直接占同一张榜单的席位。

| 优先级 | 站点 | DR | 主词排名 | 入口 | 价值 |
|---|---|---|---|---|---|
| P0 | wordleverse.net | 10 | #2、#7 | https://wordleverse.net/submit | 已收录同类仿站并给单独页面，最可能直接上榜 |
| P0 | alldle.net | 56 | #8 | https://www.alldle.net/submit | 高权重 + 同榜 |
| P0 | playdaily.org | 61 | #1 | https://playdaily.org/contact | 无公开提交入口，走联系邮件申请收录/互链 |
| P1 | onlineparty.games | 7 | #9 | https://onlineparty.games/submit-game | 同榜曝光 |
| P1 | browsergames.gg | 4.5 | #6 | https://browsergames.gg/submit | 同榜曝光（页面仅 54 词即可上榜） |
| P2 | everythingle.com | 0 | #4 | 未发现提交入口 | 自营游戏页，暂不可提交 |

提交统一用第 2 节的标准信息；名称写 `Krillion Unlimited (krillion-unlimited.app)`，描述里保留 “independent, not affiliated with krillion.io”。

完成标准：两个月内引用域 ≥ 20、DR ≥ 10；先拿下 wordleverse + alldle 两家收录。

---

## 5. 2026-12-07 外链补齐执行清单（引用域 2 → 8+）

当前 GSC 已收录引用域：2 家（`wordleverse.net` 9 条、`alldle.net` 1 条，全指首页）。本轮目标：

### A. 剩余 4 家同榜目录站
1. `playdaily.org` — 联系入口：`https://playdaily.org/contact`（邮件/表单申请收录或互链）
2. `onlineparty.games` — 提交入口：`https://onlineparty.games/submit-game`
3. `browsergames.gg` — 提交入口：`https://browsergames.gg/submit`
4. `everythingle.com` — 确认是否有联系/收录入口（此前未发现公开提交页）

### B. 优先外链平台（`https://www.lxx.ai/`，Google 账号登录）及 DR 30–50 外链分配
按巡检建议补 3–5 条 DR 30–50 外链，不再全部指向首页：
- **锚文本 `krillion`** → `https://krillion-unlimited.app/`（1–2 条）
- **锚文本 `krillion unlimited`** → `https://krillion-unlimited.app/`（1–2 条）
- **锚文本 `krillion prompts` / `krillion unlimited prompts`** → `https://krillion-unlimited.app/prompts/`（1 条）

> 注：以上所有渠道严禁在未登录/遇验证码时自动绕过；通过交互浏览器提交并在需要 Google 登录或人工确认时由站长完成。
