# 中国地图渲染问题调研

## 背景

当前页面的「用户地域分布」原本预期展示中国省级地图，并按各省用户数量做色阶热力分布。但本地访问 `http://localhost:8080/` 时，地图区域只显示为零散的小色块/小点，无法呈现完整中国地图轮廓。

本次文档最初用于记录问题原因、证据和后续实现建议。后续已按该调研结论完成首轮修复，修复记录见文末。

## 当前入口判断

截图中的页面对应根目录入口：

- 页面：`index.html`
- 样式：`css/style.css`
- 主逻辑：`js/main.js`
- 地图数据：`js/china-map.js`

虽然 IDE 中曾打开 `public/index.html`，但 `public/` 目录是一套不同的静态入口，布局和接口路径都与截图不一致。后续修复应优先处理根目录这套入口，避免把问题修到错误页面上。

## 直接原因

根目录 `index.html` 的加载顺序如下：

```html
<script src="./js/china-map.js"></script>
...
<script src="./js/main.js"></script>
```

`js/main.js` 中的 `loadChinaMap()` 会优先判断 `window.CHINA_MAP_DATA`：

```js
if (window.CHINA_MAP_DATA) {
    echarts.registerMap('china', window.CHINA_MAP_DATA);
    return true;
}
```

由于 `js/china-map.js` 已经提前声明了 `window.CHINA_MAP_DATA`，所以页面总是注册本地地图数据，不会进入后续从 `https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json` 获取真实中国地图 GeoJSON 的分支。

问题在于：当前 `js/china-map.js` 不是完整中国省级 GeoJSON，而是人为写出的极简点位多边形。它有 34 个 feature，但每个省份都只有 4 个坐标点，例如北京市：

```js
{
  "type": "Feature",
  "properties": { "name": "北京市" },
  "geometry": {
    "type": "Polygon",
    "coordinates": [
      [[116.4, 39.9], [116.5, 40.1], [116.3, 40.1], [116.4, 39.9]]
    ]
  }
}
```

这类数据只能渲染出一个很小的三角/四边形，不能表达真实省界轮廓。ECharts 地图能力本身没有失效，异常集中在 GeoJSON 几何数据质量。

## 验证证据

使用浏览器只读验证 `http://localhost:8080/` 后，观察到：

- 页面标题是「京东电商数据可视化大屏」，确认是根目录 `index.html`。
- 网络请求加载了 `http://localhost:8080/js/china-map.js` 和 `http://localhost:8080/js/main.js`。
- 地图容器存在，尺寸约为 `629 x 300`，ECharts canvas 已创建。
- ECharts 配置中地图 series 正常：
  - `series[0].type` 为 `map`
  - `series[0].map` 为 `china`
  - `series[0].data` 有 31 条省份数据
  - `visualMap.max` 能根据数据正确计算
- `window.CHINA_MAP_DATA.features.length` 为 34。
- 每个 feature 的首个 polygon ring 点数都是 4，平均点数也是 4。

这些现象说明：

1. 地图 DOM 容器不是空的。
2. ECharts 地图 series 已经创建。
3. 地域数据也有值。
4. 真实问题是注册给 ECharts 的地图边界数据过度简化。

## 次要问题

除了 GeoJSON 数据错误，当前 `js/main.js` 还存在重复初始化循环：

```js
const initCharts = async () => {
    const mapLoaded = await loadChinaMap();
    if (mapLoaded) {
        rematchMapData();
    }
    ...
};

const rematchMapData = () => {
    ...
    setTimeout(() => {
        initCharts();
    }, 100);
};
```

也就是说：

1. `initCharts()` 加载地图。
2. 地图加载成功后调用 `rematchMapData()`。
3. `rematchMapData()` 又延迟调用 `initCharts()`。
4. 回到第 1 步，形成循环。

实际验证中，控制台会持续打印「使用本地中国地图数据」「重新匹配地图数据」「有效地图数据」等日志，接口请求也会持续增长。这会带来几个问题：

- 反复创建 ECharts 实例，增加内存和性能压力。
- 地图数据反复随机生成，用户看到的数值可能频繁跳变。
- 后续修复 GeoJSON 后，仍可能因为循环初始化导致验证结果不稳定。

因此正式修复地图时，需要同时处理这个初始化流程问题。

## 推荐实现方向

后续修复建议采用本地完整省级 GeoJSON 数据源，避免依赖外部 CDN：

1. 用真实中国省级 GeoJSON 替换当前 `js/china-map.js` 中的简化多边形数据。
2. 继续暴露 `window.CHINA_MAP_DATA`，让现有 `loadChinaMap()` 的注册方式保持兼容。
3. 保留省份名称映射逻辑，但匹配目标应以真实 GeoJSON 的 `properties.name` 为准。
4. 改造初始化流程，让地图数据只加载一次：
   - 先 `await loadChinaMap()`。
   - 再获取/生成地域数据。
   - 再执行一次省份名称匹配。
   - 最后初始化或更新 ECharts 实例。
5. 删除 `rematchMapData()` 中递归触发 `initCharts()` 的逻辑，或者改成只更新 `mapData.value`，不再重新进入整个图表初始化流程。
6. 对图表实例做复用或销毁处理，避免重复 `echarts.init()` 同一个 DOM。

## 后续验收标准

本地启动方式：

```powershell
cd d:\JD-DashBoard\server
npm start
```

另开一个终端：

```powershell
cd d:\JD-DashBoard
python -m http.server 8080
```

访问：

```text
http://localhost:8080/
```

修复后的验收点：

- 中国地图显示完整省级轮廓，不再是零散小块。
- `visualMap` 能根据各省用户数量正确着色。
- hover 省份时 tooltip 显示省名和用户数。
- 控制台不再持续刷 `使用本地中国地图数据`、`重新匹配地图数据` 等重复日志。
- `http://localhost:3000/api/users/distribution` 返回 `{ name, value }` 结构的省份数组。
- 北京、上海、广东、内蒙古、新疆、西藏、香港、澳门、台湾等名称能正确匹配到地图 feature。
- 桌面宽度下地图不被 footer 或其他卡片遮挡。
- 移动端宽度下地图容器高度合理，标题、色阶和 tooltip 不明显重叠。

## 结论

当前中国地图显示异常不是 ECharts 配置失效，也不是接口没有数据，而是 `js/china-map.js` 中的本地地图数据不是真实省界 GeoJSON。由于页面优先加载并注册这份简化数据，真实 CDN 地图分支不会被执行，最终导致省份被渲染成零散小块。

后续最小风险修复路径是：替换本地地图数据为真实完整省级 GeoJSON，并同时移除 `initCharts()` 与 `rematchMapData()` 之间的重复初始化循环。

## 修复记录

已完成首轮修复：

- `js/china-map.js` 已替换为本地完整省级 GeoJSON，继续暴露 `window.CHINA_MAP_DATA`。
- `index.html` 为 `china-map.js` 和 `main.js` 增加版本 query，避免浏览器继续使用旧缓存。
- `js/main.js` 已移除 `rematchMapData()` 中递归触发 `initCharts()` 的逻辑。
- 新增 `scripts/check-map-regression.js`，用于检查本地地图数据是否具备真实省界细节，并防止初始化递归循环回归。
- `package.json` 新增 `npm run test:map`。

验证结果：

- `npm run test:map` 通过，确认本地 GeoJSON 至少包含 31 个省级 feature，且具备详细边界点。
- `npm run build` 通过，当前项目构建脚本输出「静态项目，无需构建」。
- `http://localhost:3000/api/users/distribution` 返回 34 条 `{ name, value }` 地域数据。
- 浏览器验证 `http://localhost:8080/?verify=mapfix` 时，页面加载的是 `china-map.js?v=20260615-mapfix` 和 `main.js?v=20260615-mapfix`；`window.CHINA_MAP_DATA.features.length` 为 35，最大边界 ring 点数为 1913，ECharts map series 正常挂载。
