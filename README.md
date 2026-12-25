# JDDashBoard

> 炭黑主题的电商数据分析演示，把成交额、趋势、品类、商品排行和地域样本放进一个可扫描、可核对、响应式的仪表板。

[![TypeScript](https://img.shields.io/badge/TypeScript-7.1-3178C6?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Vue](https://img.shields.io/badge/Vue-3.3-42B883?logo=vuedotjs&logoColor=white)](https://vuejs.org/)
[![ECharts](https://img.shields.io/badge/ECharts-5.4-AA344D)](https://echarts.apache.org/)
[![Express](https://img.shields.io/badge/Express-4.x-000000?logo=express&logoColor=white)](https://expressjs.com/)
[![License](https://img.shields.io/badge/License-MIT-22C55E)](LICENSE)

## 项目定位

**JDDashBoard** 是一个面向运营分析场景的电商数据驾驶舱前端示例。页面将“当前周期成交额”作为主读数，以销售峰值时段、榜首商品和覆盖地区作为摘要，再用四张联动图表解释趋势、品类结构、商品销量与地域分布。

JDDashBoard 使用真实可运行的前后端架构、真实 ECharts 交互和可访问的数据表。交易数据由本地服务按购物时段规律生成，用于界面与流程演示，**不连接京东生产系统，不代表真实经营数据**。

## 能做什么

| 模块 | 交互与信息价值 |
| --- | --- |
| 销售总览 | 大号等宽数字展示当前样本成交额，右栏同步给出峰值时段、榜首销量和覆盖省级地区 |
| 24 小时趋势 | ECharts 折线图标记销售峰值，支持 tooltip、响应式缩放和 24 行可展开数据表 |
| 品类销售占比 | 环形图与外部图例联动，支持 hover、键盘焦点与点击筛选，中心读数实时反馈当前品类 |
| 热销商品 TOP 10 | 按销量降序的横向条形图，第一名使用橙红强调，其余使用低饱和青绿 |
| 用户地域分布 | 中国省级热力地图，保留 visualMap 拖动计算、悬停提示、前三地区摘要和地域数据表 |
| 数据口径 | 页面底部可展开口径说明，解释成交额、峰值、榜首、地域覆盖和演示边界 |
| 刷新与状态 | 每 30 秒轮询，可手动刷新；包含首次加载、空数据、刷新失败、保留上次数据和重新连接状态 |

## 设计方向

视觉方向参考 Tremor 的图表组合、shadcn/ui Dashboard Blocks 的信息顺序和 Vercel Analytics 的指标上下文，形成独立的炭黑电商驾驶舱语言：

- 平面化炭黑表面、清晰 1px 边界和紧凑标题，不依赖霓虹、发光或玻璃拟态。
- 橙红只强调主操作、第一名商品、高地域热值和主金额符号。
- 青绿表达时间序列、一般排行和稳定状态，图表数据色保持克制。
- 数字使用 Bahnschrift 等本地数值字体与等宽数字特性，中文使用系统 UI 字体。
- 完整设计令牌、排版、状态、响应式和反模式见 [DESIGN.md](DESIGN.md)。

## 调研后强化的设计决策

本轮设计调研了多个成熟的同类开源项目。只吸收信息组织、可维护性和用户信任相关的做法，不复制品牌视觉、组件源码或未经验证的宣传指标。

| 参考项目 | 值得借鉴的做法 | 当前项目中的落实 |
| --- | --- | --- |
| [Apache Superset](https://github.com/apache/superset) | 明确数据来源、指标语义和图表阅读路径 | 页面显示本地模拟数据来源，图表与摘要共用同一次取数 |
| [Metabase](https://github.com/metabase/metabase) | 统一指标口径、自动刷新与可核对明细 | 新增“数据口径与来源说明”，所有图表提供语义数据表 |
| [Tremor Dashboard Template](https://github.com/tremorlabs/template-dashboard-oss) | 克制的数据色、统一图表卡片和可访问组件 | 统一炭黑面板、语义色、tooltip 与图表头部焦点读数 |
| [shadcn/ui Dashboard](https://github.com/shadcn-ui/ui) · [dashboard-01](https://ui.shadcn.com/blocks/dashboard) | 摘要指标、交互图表、数据表的分层信息架构 | 第一屏先给成交额与摘要，再进入趋势、品类、排行和地图 |
| [commerce-insight](https://github.com/lalala1678/commerce-insight) | 明确区分演示数据与真实运营后端，并提供数据审计视图 | 页面明确声明“演示数据”，口径区解释数据生成与共享范围 |
| [ShopMetrics](https://github.com/sori-16/ecommerce-dashboard) | 以成交额、趋势、品类和热销商品构成顾客导向的概览 | 保留四类核心视图，再补充 ECharts 地图、可访问明细表和加载/错误状态 |

调研结论直接转化为两点升级：**指标口径可见**和**数据边界透明**。没有引入新的前端框架，也没有为了视觉冲击力牺牲图表可读性。

## 技术架构

```mermaid
flowchart LR
    A["浏览器 UI<br/>Vue 3 + ECharts 5"] -->|"每 30 秒拉取 /api/*"| B["Express API<br/>Node.js + TypeScript"]
    B --> C["JDDataService<br/>时段规律样本生成器"]
    A --> D["china-map.ts<br/>省级 GeoJSON 数据"]
    B --> E["定时刷新<br/>node-cron"]
```

### 全栈 TypeScript

- 浏览器应用、地图数据模块、Express API、数据服务和构建工具全部使用 TypeScript。
- 严格类型检查覆盖数据请求、省份匹配、图表配置、服务路由和构建脚本。
- 输出目录为 `dist/` 与 `server/dist/`，生成物和依赖不提交到版本库。
- 旧版 `public/` 原型保留为可编译的 TypeScript 文件，便于对照但不作为主入口。

| 层 | 主要文件 | 职责 |
| --- | --- | --- |
| 页面模板 | `index.html` | 语义结构、图表容器、可展开明细、状态声明 |
| 样式系统 | `css/style.css` | 设计令牌、响应式网格、焦点与动效策略 |
| 浏览器逻辑 | `src/js/main.ts` | Vue 状态、API 适配、ECharts 实例、图例与刷新状态 |
| 地图数据 | `src/js/china-map.ts` | 省级边界数据与全局注册 |
| API 服务 | `server/server.ts` | REST 路由、手动刷新、定时任务 |
| 数据服务 | `server/jdDataService.ts` | 基于消费时段规律的演示样本生成 |
| 构建与审计 | `scripts/*.ts` | 静态资源复制、产物校验、语言审计 |

## 快速开始

环境要求：Node.js、npm 与 Python 3（仅用于本地静态预览）。

```bash
git clone https://github.com/WildBlue58/JDDashBoard.git
cd JDDashBoard

# 1. 安装构建依赖并生成 dist/
npm install
npm run build

# 2. 安装服务端依赖并启动编译后的 API（默认 3000）
cd server
npm install
npm start

# 3. 在项目根目录另开终端，预览生产产物（默认 5180）
python -m http.server 5180 --bind 127.0.0.1 --directory dist
```

访问 `http://127.0.0.1:5180/`。页面会从 `http://localhost:3000/api` 读取演示数据。

## 类型检查与构建

```bash
npm run type-check       # 客户端、服务端、public 原型、构建工具
npm run build            # 类型检查 + 编译 + 复制静态资源 + 产物校验 + 语言审计
npm run audit:language   # 检查残留 JavaScript/JSX 应用源码
```

`npm run build` 成功后会输出语言审计结果，确保 TypeScript 应用源码完整、检查范围清晰。项目不依赖自动化测试套件，验收以类型检查、生产构建和真实浏览器交互为准。

## API 参考

| 方法 | 路径 | 返回 |
| --- | --- | --- |
| GET | `/api/sales/total` | 当前周期销售额样本 |
| GET | `/api/sales/categories` | 五类商品销售占比 |
| GET | `/api/sales/trend` | 24 小时销售趋势样本 |
| GET | `/api/products/top10` | 热销商品 TOP 10 |
| GET | `/api/users/distribution` | 省级用户分布样本 |
| GET | `/api/status` | 最近更新时间与数据可用状态 |
| POST | `/api/refresh` | 重新生成样本并刷新缓存 |

## 目录结构

```text
JDDashBoard/
├── index.html                  # 页面模板
├── css/style.css               # 炭黑驾驶舱样式
├── src/js/
│   ├── main.ts                 # Vue + ECharts 应用逻辑
│   ├── china-map.ts            # 省级地图数据
│   └── globals.d.ts            # 浏览器全局类型声明
├── server/
│   ├── server.ts               # Express 入口
│   └── jdDataService.ts        # 数据服务
├── public/                     # 旧版原型（已迁移 TypeScript）
├── scripts/
│   ├── copy-static.ts          # 准备 dist 静态壳
│   ├── validate-static.ts      # 生产产物校验
│   └── audit-language.ts       # 语言迁移审计
├── tsconfig*.json              # 四套严格类型检查配置
├── DESIGN.md                   # UI/UX 设计契约
└── vercel.json                 # 静态产物部署配置
```

## 已知边界

- 数据是本地服务生成的演示样本，每次手动刷新会重新生成，不能用于经营决策。
- 当前部署未接入真实京东 API，生产环境需要将 `/api` 指向实际后端。
- 旧版 `public/` 原型仅用于保留历史入口，可独立编译，不参与主应用运行。
- 地图边界为本地 GeoJSON 数据，本地文件不可用时页面才会尝试远程回退。

## License

[MIT](LICENSE)
