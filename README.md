<div align="center">

# JDDashBoard

**炭黑电商数据驾驶舱 · 把成交额、趋势、品类、商品排行与地域样本放进一页可核对的界面**

基于 Vue 3、TypeScript、ECharts 5 与 Express / Vercel Functions 的可运行演示。交易数据由演示服务生成，不连接京东生产系统。

<p>
  <a href="https://jd-dashboard-ten.vercel.app/"><img src="https://img.shields.io/badge/%E5%9C%A8%E7%BA%BF%E4%BD%93%E9%AA%8C-Vercel-000000?style=flat-square&logo=vercel&logoColor=white" alt="在线体验" /></a>
  <img src="https://img.shields.io/badge/TypeScript-7.1-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript 7.1" />
  <img src="https://img.shields.io/badge/Vue-3.3-42B883?style=flat-square&logo=vuedotjs&logoColor=white" alt="Vue 3.3" />
  <img src="https://img.shields.io/badge/ECharts-5.4-AA344D?style=flat-square" alt="ECharts 5.4" />
  <img src="https://img.shields.io/badge/Express-4.x-111827?style=flat-square&logo=express&logoColor=white" alt="Express 4.x" />
  <img src="https://img.shields.io/badge/License-MIT-22C55E?style=flat-square" alt="MIT License" />
</p>

<p>
  <a href="https://jd-dashboard-ten.vercel.app/"><strong>在线体验</strong></a> ·
  <a href="#为什么做-jddashboard"><strong>为什么做</strong></a> ·
  <a href="#产品实景"><strong>产品实景</strong></a> ·
  <a href="#核心能力"><strong>核心能力</strong></a> ·
  <a href="#技术架构"><strong>技术架构</strong></a> ·
  <a href="#30-秒在线演示"><strong>30 秒演示</strong></a> ·
  <a href="#快速开始"><strong>快速开始</strong></a> ·
  <a href="#调研与设计决策"><strong>调研</strong></a>
</p>

<br />

<img src="docs/screenshots/jd-dashboard-demo.gif" alt="JDDashBoard 实机演示：总览、品类图例联动、商品排行与地域分布，以及数据口径展开" width="100%" />

<sub>实机操作：总览 → 趋势与品类联动 → 商品排行与地域分布 → 数据口径展开。画面使用本地模拟样本，不代表真实京东经营数据。</sub>

</div>

---

## 为什么做 JDDashBoard

电商仪表板常见的问题并不在图表数量。读者打开页面后，仍要自己判断数字是什么口径、摘要和图表是否来自同一次取数、手机与键盘用户能否读到同样的数据。JDDashBoard 用一个完整的小型全栈样本回答这些问题。

| 常见问题 | JDDashBoard 的处理 |
| :--- | :--- |
| **摘要与图表口径分散** | 摘要、四张图表和数据表共享同一次取数与刷新周期，页面底部集中说明成交额、峰值、榜首与地域覆盖口径 |
| **演示数据容易被误认为真实经营数据** | 页面、接口和文档都标记本地模拟样本，并说明未连接京东生产系统 |
| **图表只对鼠标和视觉用户友好** | 四张 ECharts 图表都有语义标签与可展开数据表，品类图例支持键盘焦点和点击筛选 |
| **移动端只是把桌面压缩** | 390px 视口改为单列阅读顺序，摘要指标、图例和口径开关保持可点击、可读 |

---

## 产品实景

<table>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/jd-dashboard-overview.jpg" alt="JDDashBoard 指标总览：实时销售额与三项摘要" width="100%" />
      <p><strong>指标总览与核心摘要</strong><br />主金额承担唯一视觉焦点，峰值时段、榜首商品销量和覆盖省级地区在右栏快速核对。</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/jd-dashboard-category-filter.jpg" alt="品类图例联动：隐藏手机数码后环形图与中心读数同步更新" width="100%" />
      <p><strong>品类图例联动</strong><br />点击图例即可隐藏或显示对应品类，环形图、中心占比与数据表保持一致。</p>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <img src="docs/screenshots/jd-dashboard-ranking-map.jpg" alt="热销商品 TOP 10 与中国省级用户地域分布热力地图" width="100%" />
      <p><strong>商品排行与地域分布</strong><br />横向条形图按销量展示榜首商品，省级热力地图同步给出覆盖范围与前三个地区。</p>
    </td>
    <td width="50%" valign="top">
      <img src="docs/screenshots/jd-dashboard-methodology.jpg" alt="展开后的数据口径与来源说明" width="100%" />
      <p><strong>数据口径与演示边界</strong><br />展开即见成交额、峰值、榜首、地域覆盖与数据边界的说明，方便对照摘要和图表。</p>
    </td>
  </tr>
</table>

<p align="center"><sub>以上画面均来自本地运行页面，数据为即时生成的模拟样本。</sub></p>

<details>
<summary><strong>展开查看 1440px 桌面全页与 390px 移动端全页截图</strong></summary>

<br />

<p align="center">
  <img src="docs/screenshots/jd-dashboard-desktop.png" alt="JDDashBoard 1440px 桌面端全页截图" width="100%" />
</p>

<p align="center">
  <img src="docs/screenshots/jd-dashboard-mobile.png" alt="JDDashBoard 390px 移动端全页截图" width="360" />
</p>

</details>

---

## 核心能力

| 模块 | 交互与核验价值 |
| :--- | :--- |
| **销售总览** | 大号等宽数字展示当前样本成交额，右栏同步给出峰值时段、榜首销量和覆盖省级地区 |
| **24 小时趋势** | ECharts 折线图标记销售峰值，支持 tooltip、响应式缩放和 24 行可展开数据表 |
| **品类销售占比** | 环形图与外部图例联动，支持 hover、键盘焦点与点击筛选，中心读数实时反馈当前品类 |
| **热销商品 TOP 10** | 按销量降序排列，第一名使用橙红强调，其余使用低饱和青绿 |
| **用户地域分布** | 中国省级热力地图，保留 visualMap 拖动计算、悬停提示、前三地区摘要和地域数据表 |
| **数据口径** | 页面底部可展开口径说明，解释成交额、峰值、榜首、地域覆盖和演示边界 |
| **刷新与状态** | 每 30 秒轮询，可手动刷新，包含首次加载、空数据、刷新失败、保留上次数据和重新连接状态 |

---

## 技术架构

摘要与图表共享同一条数据链路。本地由 Express 提供 API，Vercel 线上由单一 Node.js Function 承接同源 `/api/*` 请求，两侧共用 `JDDataService` 的样本生成逻辑。

```mermaid
flowchart LR
    A["浏览器 UI<br/>Vue 3 + ECharts 5"] -->|"每 30 秒拉取 /api/*"| B["同源 API<br/>Express / Vercel Function"]
    B --> C["JDDataService<br/>时段规律样本生成器"]
    A --> D["china-map.ts<br/>省级 GeoJSON 数据"]
    B --> E["刷新与缓存<br/>手动刷新 + 定时任务"]
```

### 全栈 TypeScript

- 浏览器应用、地图数据、Express API、Vercel Function、数据服务和构建工具全部使用 TypeScript。
- 五套严格类型检查覆盖客户端、服务端、Vercel Function、旧版原型和构建脚本。
- 输出目录为 `dist/` 与 `server/dist/`，生成物和依赖不提交到版本库。
- 语言审计当前结果为 11 个 TypeScript 源文件、0 个残留 JavaScript/JSX 应用源码。

| 层 | 主要文件 | 职责 |
| :--- | :--- | :--- |
| 页面模板 | `index.html` | 语义结构、图表容器、可展开明细与状态声明 |
| 样式系统 | `css/style.css` | 设计令牌、响应式网格、焦点与动效策略 |
| 浏览器逻辑 | `src/js/main.ts` | Vue 状态、API 适配、ECharts 实例、图例与刷新状态 |
| 地图数据 | `src/js/china-map.ts` | 省级边界数据与全局注册 |
| API 服务 | `server/server.ts` | REST 路由、手动刷新与定时任务 |
| Vercel Function | `api/index.ts` | 同源 API 重写、数据路由与暖实例缓存 |
| 数据服务 | `server/jdDataService.ts` | 基于消费时段规律的演示样本生成 |
| 构建与审计 | `scripts/*.ts` | 静态资源复制、产物校验与语言审计 |

---

## 30 秒在线演示

直接打开 [jd-dashboard-ten.vercel.app](https://jd-dashboard-ten.vercel.app/)，按下面顺序核对线上真实交互

1. 打开首页，核对顶部“实时销售额”与右侧峰值、榜首销量、覆盖地区三项摘要。
2. 在“品类销售占比”中点击任一图例，观察环形图、中心读数与可展开表格是否同步变化。
3. 滚动到“热销商品 TOP 10”和“用户地域分布”，悬停图表并检查前三地区摘要与数据表。
4. 展开底部“数据口径与来源说明”，再核对页面页脚的演示声明。
5. 点击右上角“刷新数据”，摘要、四张图表与数据表会在同一次刷新后更新。
6. 将浏览器切到 390px 宽度，确认内容按单列排列，图例和口径开关仍可点击。

---

## 快速开始

在线地址为 [https://jd-dashboard-ten.vercel.app/](https://jd-dashboard-ten.vercel.app/)。需要本地查看或二次开发时，可按下面步骤启动。

### 环境要求

- Node.js 20+，本次构建环境为 Node.js 26
- npm
- Python 3，仅用于本地静态预览

### 1. 克隆并安装依赖

```bash
git clone https://github.com/WildBlue58/JDDashBoard.git
cd JDDashBoard
npm install
cd server
npm install
cd ..
```

### 2. 构建客户端、服务端与静态产物

```bash
npm run build
```

### 3. 启动 API 服务，默认端口 3000

```bash
cd server
npm start
```

### 4. 启动静态预览，默认端口 5180

在项目根目录另开一个终端

```bash
python -m http.server 5180 --bind 127.0.0.1 --directory dist
```

打开 `http://127.0.0.1:5180/`。页面会从 `http://localhost:3000/api` 读取演示数据。

### 在线部署

`vercel.json` 在 Vercel 构建阶段执行 `npm run build` 并输出 `dist/`。`/api/:route*` 会重写到单一 Node.js Function `api/index.ts`，由它恢复原始 API 路径并调用同一个 `JDDataService`。前端因此直接请求同源 `/api`，不需要额外配置跨域地址。

---

## 构建验证

```bash
npm run type-check       # 客户端、服务端、Vercel Function、public 原型与构建工具
npm run type-check:api   # Vercel Function 独立类型检查
npm run build            # 类型检查 + 编译 + 复制静态资源 + 产物校验 + 语言审计
npm run audit:language   # 检查残留 JavaScript/JSX 应用源码
```

项目不依赖自动化测试套件。当前验收由生产构建、类型检查、语言审计与 ego-browser 真实浏览器交互检查组成。

---

## API 参考

| 方法 | 路径 | 返回 |
| :--- | :--- | :--- |
| GET | `/api/sales/total` | 当前周期销售额样本 |
| GET | `/api/sales/categories` | 五类商品销售占比 |
| GET | `/api/sales/trend` | 24 小时销售趋势样本 |
| GET | `/api/products/top10` | 热销商品 TOP 10 |
| GET | `/api/users/distribution` | 省级用户分布样本 |
| GET | `/api/status` | 最近更新时间与数据可用状态 |
| POST | `/api/refresh` | 重新生成样本并刷新缓存 |

---

## 调研与设计决策

本轮设计调研了多个成熟的同类开源项目，只吸收信息组织、可维护性和用户信任相关的做法，不复制品牌视觉、组件源码或未经验证的宣传指标。

| 参考项目 | 值得借鉴的做法 | 当前项目中的落实 |
| :--- | :--- | :--- |
| [Apache Superset](https://github.com/apache/superset) | 明确数据来源、指标语义和图表阅读路径 | 页面显示本地模拟数据来源，图表与摘要共用同一次取数 |
| [Metabase](https://github.com/metabase/metabase) | 统一指标口径、自动刷新与可核对明细 | 新增“数据口径与来源说明”，所有图表提供语义数据表 |
| [Tremor Dashboard Template](https://github.com/tremorlabs/template-dashboard-oss) | 克制的数据色、统一图表卡片与可访问组件 | 统一炭黑面板、语义色、tooltip 与图表头部焦点读数 |
| [shadcn/ui Dashboard](https://github.com/shadcn-ui/ui) · [dashboard-01](https://ui.shadcn.com/blocks/dashboard) | 摘要指标、交互图表、数据表的分层信息架构 | 第一屏先给成交额与摘要，再进入趋势、品类、排行和地图 |
| [commerce-insight](https://github.com/lalala1678/commerce-insight) | 明确区分演示数据与真实运营后端，并提供数据审计视图 | 页面明确声明“演示数据”，口径区解释数据生成与共享范围 |
| [ShopMetrics](https://github.com/sori-16/ecommerce-dashboard) | 以成交额、趋势、品类和热销商品构成顾客导向的概览 | 保留四类核心视图，再补充 ECharts 地图、可访问明细表与加载/错误状态 |

调研结论直接转化为两点升级。所有指标都要能说明口径，所有演示都要说明边界。没有引入新框架，也没有为了视觉冲击力牺牲图表可读性。

### 视觉方向

- 平面化炭黑表面、清晰 1px 边界和紧凑标题，不依赖霓虹、发光或玻璃拟态。
- 橙红只强调主操作、第一名商品、高地域热值和主金额符号。
- 青绿表达时间序列、一般排行和稳定状态，图表数据色保持克制。
- 数字使用 Bahnschrift 等本地数值字体与等宽数字特性，中文使用系统 UI 字体。
- 完整设计令牌、排版、状态、响应式和反模式见 [DESIGN.md](DESIGN.md)。

---

## 目录结构

```text
JDDashBoard/
├── index.html                     # 页面模板
├── css/style.css                  # 炭黑驾驶舱样式
├── src/js/
│   ├── main.ts                    # Vue + ECharts 应用逻辑
│   ├── china-map.ts               # 省级地图数据
│   └── globals.d.ts               # 浏览器全局类型声明
├── server/
│   ├── server.ts                  # Express 入口
│   ├── jdDataService.ts           # 数据服务
│   ├── package.json               # API 依赖与 ESM 声明
│   └── dist/                      # 服务端构建产物，忽略提交
├── api/
│   ├── index.ts                   # Vercel Node.js Function 与同源 API 路由
│   └── package.json               # Function 的 ESM 模块边界
├── public/                        # 旧版原型，已迁移 TypeScript
├── scripts/
│   ├── copy-static.ts             # 准备 dist 静态壳
│   ├── validate-static.ts         # 生产产物校验
│   └── audit-language.ts          # 语言迁移审计
├── docs/
│   ├── screenshots/               # README 实机演示与桌面/手机全页截图
│   └── debug/                     # 历史调试记录
├── tsconfig*.json                 # 五套严格类型检查配置
├── DESIGN.md                      # UI/UX 设计契约
└── vercel.json                    # 生产构建、dist 输出与 API rewrite
```

---

## 已知边界

- 数据由本地 Express 或 Vercel Function 生成的演示样本构成，每次手动刷新会重新生成，不能用于经营决策。
- Vercel Function 使用实例内存缓存，冷启动后会重新生成一套样本。当前部署未接入真实京东 API。
- 旧版 `public/` 原型仅用于保留历史入口，可独立编译，不参与主应用运行。
- 地图边界为本地 GeoJSON 数据，本地文件不可用时页面才会尝试远程回退。
- 公开在线实例已部署在 Vercel，数据与交互定位仍为演示用途。

---

## License

[MIT](LICENSE)
