const { createApp, computed, onBeforeUnmount, onMounted, ref } = Vue;

type CategoryItem = { name: string; value: number };
type TrendItem = { hour: number; label: string; value: number };
type NamedValue = { name: string; value: number };
type CurrencyParts = { symbol: string; integer: string; fraction: string; formatted: string };
interface SalesPayload { total: number }
interface CategoryPayload { name?: string; percentage?: number }
interface TrendPayload { hour: number; sales: number }
interface ProductPayload { name?: string; sales: number }
interface RegionPayload { name?: string; value: number }
interface StatusPayload { lastUpdate?: string }
interface RefreshPayload { success: boolean; message?: string }
type ChartInstance = any;
type ChartTooltipParams = { dataIndex: number; name?: string; value?: number; seriesType?: string };
type ChartAxisParams = Array<{ dataIndex: number }>;

const CHART = {
  surface: '#11151a',
  ink: '#f2f5f2',
  inkSecondary: '#bac4ce',
  muted: '#8d9aa7',
  grid: '#232a32',
  axis: '#343e49',
  orange: '#ff7152',
  orangeBright: '#ff8a70',
  teal: '#2eb9a7',
  tealLight: '#5ee0ca',
  categories: ['#ff7152', '#e8b45d', '#2eb9a7', '#5d9bc4', '#8294a8'],
  mapColors: ['#1a2b33', '#1b4650', '#1c6970', '#278f8c', '#37b3a4', '#e1ae63', '#ff7657']
};

const API_TIMEOUT_MS = 8000;
const POLL_INTERVAL_MS = 30000;
const isLocalPreview = window.location.protocol === 'file:' || ['localhost', '127.0.0.1', '::1'].includes(window.location.hostname);
const API_BASE_URL = window.__JD_API_BASE__ || (isLocalPreview ? 'http://localhost:3000/api' : '/api');

const wholeNumberFormatter = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 0 });
const percentFormatter = new Intl.NumberFormat('zh-CN', { maximumFractionDigits: 1 });
const currencyFormatter = new Intl.NumberFormat('zh-CN', {
  style: 'currency',
  currency: 'CNY',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});
const currencyWholeFormatter = new Intl.NumberFormat('zh-CN', {
  style: 'currency',
  currency: 'CNY',
  maximumFractionDigits: 0
});

function formatWholeNumber(value: unknown): string {
  const number = Number(value);
  return Number.isFinite(number) ? wholeNumberFormatter.format(number) : '—';
}

function formatPercent(value: unknown): string {
  const number = Number(value);
  return Number.isFinite(number) ? percentFormatter.format(number) + '%' : '—';
}

function formatCurrencyWhole(value: unknown): string {
  const number = Number(value);
  return Number.isFinite(number) ? currencyWholeFormatter.format(number) : '—';
}

function formatClock(value: Date | string | number | null | undefined): string {
  if (value === null || value === undefined || value === '') return '--:--:--';
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return '--:--:--';
  return new Intl.DateTimeFormat('zh-CN', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hourCycle: 'h23'
  }).format(date);
}

const HTML_ENTITIES: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };

function escapeHtml(value: unknown): string {
  return String(value ?? '').replace(/[&<>"']/g, function (character: string) {
    return HTML_ENTITIES[character];
  });
}

function describeError(error: unknown): string {
  if (error instanceof DOMException && error.name === 'TimeoutError') return '请求超时';
  if (error instanceof Error && /^HTTP /.test(error.message)) return '数据服务返回 ' + error.message;
  return '无法连接本地数据服务';
}

async function fetchJson<T>(path: string, options: RequestInit = {}): Promise<T> {
  const requestOptions: RequestInit = Object.assign({}, options);
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (requestOptions.body) headers['Content-Type'] = 'application/json';
  requestOptions.headers = headers;
  if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
    requestOptions.signal = AbortSignal.timeout(API_TIMEOUT_MS);
  }
  const response = await fetch(API_BASE_URL + path, requestOptions);
  if (!response.ok) throw new Error('HTTP ' + response.status);
  return response.json() as Promise<T>;
}

const app = createApp({
  setup() {
    const now = new Date();
    const currentTime = ref(formatClock(now));
    const currentIso = ref(now.toISOString());
    const totalSales = ref<number | null>(null);
    const categoryData = ref<CategoryItem[]>([]);
    const trendData = ref<TrendItem[]>([]);
    const top10Data = ref<NamedValue[]>([]);
    const mapData = ref<NamedValue[]>([]);
    const lastUpdate = ref<string | null>(null);
    const loading = ref(true);
    const refreshing = ref(false);
    const errorMessage = ref('');
    const announcement = ref('');
    const focusedCategoryIndex = ref<number | null>(null);
    const hiddenCategories = ref<string[]>([]);

    let categoryChart: ChartInstance | null = null;
    let trendChart: ChartInstance | null = null;
    let rankingChart: ChartInstance | null = null;
    let mapChart: ChartInstance | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let resizeFrame = 0;
    let clockTimer = 0;
    let pollTimer = 0;
    let syncing = false;
    let actualProvinceNames: string[] = [];
    let chartFont = 'sans-serif';

    const prefersReducedMotion: boolean = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

    const hasSales = computed(function () {
      return typeof totalSales.value === 'number' && Number.isFinite(totalSales.value);
    });
    const hasCategories = computed(function () { return categoryData.value.length > 0; });
    const hasTrend = computed(function () { return trendData.value.length > 0; });
    const hasProducts = computed(function () { return top10Data.value.length > 0; });
    const hasMapData = computed(function () { return mapData.value.length > 0; });
    const hasAnyData = computed(function () {
      return hasSales.value || hasCategories.value || hasTrend.value || hasProducts.value || hasMapData.value;
    });

    const currencyParts = computed<CurrencyParts>(function () {
      const total = totalSales.value;
      if (total === null) return { symbol: '¥', integer: '—', fraction: '00', formatted: '—' };
      const parts = currencyFormatter.formatToParts(total);
      const symbol = parts.find(function (part) { return part.type === 'currency'; })?.value || '¥';
      const integer = parts.filter(function (part) {
        return part.type === 'integer' || part.type === 'group';
      }).map(function (part) { return part.value; }).join('');
      const fraction = parts.find(function (part) { return part.type === 'fraction'; })?.value || '00';
      return {
        symbol: symbol,
        integer: integer,
        fraction: fraction,
        formatted: parts.map(function (part) { return part.value; }).join('')
      };
    });

    const lastUpdateText = computed(function () { return formatClock(lastUpdate.value); });
    const lastUpdateIso = computed(function () {
      if (!lastUpdate.value) return undefined;
      const date = new Date(lastUpdate.value);
      return Number.isNaN(date.getTime()) ? undefined : date.toISOString();
    });

    const statusTone = computed(function () {
      if (loading.value || refreshing.value) return 'is-loading';
      if (errorMessage.value) return 'is-error';
      return hasAnyData.value ? 'is-ready' : 'is-loading';
    });
    const statusLabel = computed(function () {
      if (loading.value) return '同步中';
      if (refreshing.value) return '刷新中';
      if (errorMessage.value) return hasAnyData.value ? '上次数据' : '连接异常';
      return hasAnyData.value ? '演示数据' : '等待数据';
    });

    const rankedProducts = computed(function () {
      return top10Data.value.slice().sort(function (a, b) { return b.value - a.value; }).slice(0, 10);
    });
    const topProduct = computed(function () { return rankedProducts.value[0] || null; });
    const peakPoint = computed(function () {
      return trendData.value.reduce<TrendItem | null>(function (highest, item) {
        return !highest || item.value > highest.value ? item : highest;
      }, null);
    });
    const topRegions = computed(function () {
      return mapData.value.slice().sort(function (a, b) { return b.value - a.value; }).slice(0, 3);
    });

    const peakHourLabel = computed(function () { return peakPoint.value ? peakPoint.value.label : '--:--'; });
    const peakSalesLabel = computed(function () {
      return peakPoint.value ? '该时段 ' + formatCurrencyWhole(peakPoint.value.value) : '等待趋势数据';
    });
    const topProductSalesLabel = computed(function () {
      return topProduct.value ? formatWholeNumber(topProduct.value.value) : '—';
    });
    const topProductNote = computed(function () {
      return topProduct.value ? topProduct.value.name : '等待商品数据';
    });
    const coveredRegionLabel = computed(function () {
      return hasMapData.value ? formatWholeNumber(mapData.value.length) : '—';
    });

    const focusedCategory = computed(function () {
      if (focusedCategoryIndex.value === null) return null;
      return categoryData.value[focusedCategoryIndex.value] || null;
    });
    const visibleCategoryCount = computed(function () {
      return Math.max(0, categoryData.value.length - hiddenCategories.value.length);
    });
    const donutCenterLabel = computed(function () {
      return focusedCategory.value ? focusedCategory.value.name : '品类结构';
    });
    const donutCenterValue = computed(function () {
      if (focusedCategory.value) return formatPercent(focusedCategory.value.value);
      return visibleCategoryCount.value + ' 类';
    });

    function announce(message: string): void {
      announcement.value = '';
      window.setTimeout(function () { announcement.value = message; }, 30);
    }

    function updateClock(): void {
      const time = new Date();
      currentTime.value = formatClock(time);
      currentIso.value = time.toISOString();
    }

    function categoryColor(index: number): string {
      return CHART.categories[index % CHART.categories.length];
    }

    function isCategoryHidden(name: string): boolean {
      return hiddenCategories.value.includes(name);
    }

    function normalizeProvinceName(name: unknown): string {
      return String(name ?? '').trim().replace(/(壮族自治区|回族自治区|维吾尔自治区|特别行政区|自治区|省|市)$/g, '');
    }

    function matchProvinceName(name: unknown): string {
      const rawName = String(name ?? '').trim();
      if (!rawName) return '';
      if (actualProvinceNames.includes(rawName)) return rawName;
      const normalized = normalizeProvinceName(rawName);
      return actualProvinceNames.find(function (actualName: string) {
        return normalizeProvinceName(actualName) === normalized;
      }) || rawName;
    }

    function failureMessage(error: unknown, hasRetainedData: boolean): string {
      if (hasRetainedData) {
        return '刷新失败，当前仍显示上次成功加载的数据。请确认本地数据服务（端口 3000）正在运行。';
      }
      return '无法读取数据：' + describeError(error) + '。请确认本地数据服务（端口 3000）正在运行后重试。';
    }

    async function syncDashboard(): Promise<boolean> {
      if (syncing) return false;
      syncing = true;
      try {
        const payloads = await Promise.all([
          fetchJson<SalesPayload>('/sales/total'),
          fetchJson<CategoryPayload[]>('/sales/categories'),
          fetchJson<TrendPayload[]>('/sales/trend'),
          fetchJson<ProductPayload[]>('/products/top10'),
          fetchJson<RegionPayload[]>('/users/distribution')
        ]);

        const salesPayload = payloads[0];
        const categoriesPayload = payloads[1];
        const trendPayload = payloads[2];
        const productsPayload = payloads[3];
        const regionsPayload = payloads[4];

        const nextSales = Number(salesPayload.total);
        totalSales.value = Number.isFinite(nextSales) ? nextSales : null;

        categoryData.value = Array.isArray(categoriesPayload) ? categoriesPayload.map(function (item) {
          return { name: String(item.name ?? '').trim(), value: Number(item.percentage) };
        }).filter(function (item) {
          return item.name && Number.isFinite(item.value) && item.value >= 0;
        }) : [];

        trendData.value = Array.isArray(trendPayload) ? trendPayload.map(function (item) {
          const hour = Number(item.hour);
          return {
            hour: hour,
            label: String(hour).padStart(2, '0') + ':00',
            value: Number(item.sales)
          };
        }).filter(function (item) {
          return item.hour >= 0 && item.hour <= 23 && Number.isFinite(item.value);
        }).sort(function (a, b) { return a.hour - b.hour; }) : [];

        top10Data.value = Array.isArray(productsPayload) ? productsPayload.map(function (item) {
          return { name: String(item.name ?? '').trim(), value: Number(item.sales) };
        }).filter(function (item) {
          return item.name && Number.isFinite(item.value) && item.value >= 0;
        }).slice(0, 10) : [];

        mapData.value = Array.isArray(regionsPayload) ? regionsPayload.map(function (item) {
          return { name: matchProvinceName(item.name), value: Number(item.value) };
        }).filter(function (item) {
          return item.name && Number.isFinite(item.value) && item.value > 0;
        }) : [];

        hiddenCategories.value = hiddenCategories.value.filter(function (name) {
          return categoryData.value.some(function (item) { return item.name === name; });
        });
        if (hiddenCategories.value.length >= categoryData.value.length) hiddenCategories.value = [];
        focusedCategoryIndex.value = null;
        errorMessage.value = '';
        renderCharts();

        let receivedStatus = false;
        try {
          const status = await fetchJson<StatusPayload>('/status');
          if (status && status.lastUpdate) {
            lastUpdate.value = status.lastUpdate;
            receivedStatus = true;
          }
        } catch (statusError) {
          receivedStatus = false;
        }
        if (!receivedStatus) lastUpdate.value = new Date().toISOString();
        return true;
      } catch (error) {
        errorMessage.value = failureMessage(error, hasAnyData.value);
        return false;
      } finally {
        syncing = false;
        loading.value = false;
      }
    }

    async function refreshDashboard(): Promise<void> {
      if (refreshing.value || loading.value) return;
      refreshing.value = true;
      try {
        const result = await fetchJson<RefreshPayload>('/refresh', { method: 'POST' });
        if (!result || !result.success) throw new Error('refresh failed');
        const synced = await syncDashboard();
        announce(synced ? '数据已刷新' : '刷新失败');
      } catch (error) {
        errorMessage.value = failureMessage(error, hasAnyData.value);
        announce('刷新失败');
      } finally {
        refreshing.value = false;
      }
    }

    function tooltipBase(): Record<string, unknown> {
      return {
        confine: true,
        backgroundColor: '#1a2027',
        borderColor: '#343e49',
        borderWidth: 1,
        padding: [10, 12],
        textStyle: { color: CHART.ink, fontFamily: chartFont, fontSize: 12 },
        extraCssText: 'border-radius:10px;box-shadow:0 12px 28px rgba(0,0,0,.32);'
      };
    }

    function registerChinaMap(): Promise<boolean> {
      if (!window.echarts) return Promise.resolve(false);
      const prepare = async function (): Promise<boolean> {
        let geoData = window.CHINA_MAP_DATA;
        if (!geoData || !Array.isArray(geoData.features) || geoData.features.length === 0) {
          const options: RequestInit = {};
          if (typeof AbortSignal !== 'undefined' && typeof AbortSignal.timeout === 'function') {
            options.signal = AbortSignal.timeout(API_TIMEOUT_MS);
          }
          const response = await fetch('https://geo.datav.aliyun.com/areas_v3/bound/100000_full.json', options);
          if (!response.ok) throw new Error('HTTP ' + response.status);
          geoData = await response.json();
        }
        const featureCollection = geoData as ChinaMapFeatureCollection;
        actualProvinceNames = featureCollection.features.map(function (feature: ChinaMapFeature) {
          return String(feature.properties && feature.properties.name || '').trim();
        }).filter(Boolean);
        window.echarts.registerMap('china', featureCollection);
        if (mapData.value.length > 0) {
          mapData.value = mapData.value.map(function (item) {
            return Object.assign({}, item, { name: matchProvinceName(item.name) });
          });
        }
        return true;
      };
      return prepare().catch(function (error: unknown) {
        console.warn('地图边界数据加载失败', error);
        return false;
      });
    }

    function createChart(id: string, label: string): ChartInstance | null {
      const element = document.getElementById(id);
      if (!element || !window.echarts) return null;
      element.setAttribute('role', 'img');
      element.setAttribute('aria-label', label);
      return window.echarts.init(element, null, { renderer: 'canvas' });
    }

    function setCategoryFocus(index: number | null, highlight?: boolean): void {
      focusedCategoryIndex.value = index;
      if (!categoryChart) return;
      if (highlight !== false) {
        categoryChart.dispatchAction({ type: 'downplay', seriesIndex: 0 });
      }
      if (index === null) return;
      const item = categoryData.value[index];
      if (!item || hiddenCategories.value.includes(item.name)) return;
      if (highlight !== false) {
        categoryChart.dispatchAction({ type: 'highlight', seriesIndex: 0, dataIndex: index });
      }
    }

    function toggleCategory(name: string): void {
      if (!categoryChart) return;
      const isHidden = hiddenCategories.value.includes(name);
      const nextHidden = isHidden
        ? hiddenCategories.value.filter(function (item) { return item !== name; })
        : hiddenCategories.value.concat(name);
      if (nextHidden.length >= categoryData.value.length) return;
      hiddenCategories.value = nextHidden;
      categoryChart.dispatchAction({ type: 'legendToggleSelect', name: name });
      setCategoryFocus(null);
    }

    function renderTrendChart() {
      if (!trendChart) return;
      const compact = trendChart.getDom().clientWidth < 480;
      trendChart.setOption({
        animation: !prefersReducedMotion,
        animationDuration: 460,
        animationDurationUpdate: 280,
        animationEasing: 'cubicOut',
        textStyle: { fontFamily: chartFont },
        grid: { left: compact ? 2 : 8, right: compact ? 8 : 16, top: 24, bottom: 2, containLabel: true },
        tooltip: Object.assign({}, tooltipBase(), {
          trigger: 'axis',
          axisPointer: { type: 'line', lineStyle: { color: '#566370', width: 1, type: 'dashed' } },
          formatter: function (params: ChartAxisParams) {
            const item = trendData.value[params[0].dataIndex];
            if (!item) return '';
            return '<div style="min-width:112px"><div style="color:#8d9aa7;font-size:11px;margin-bottom:4px">' + escapeHtml(item.label) + ' 时段</div><div style="display:flex;justify-content:space-between;gap:18px;align-items:center"><span style="color:#bac4ce">销售额</span><strong style="color:#f2f5f2;font-weight:600">' + escapeHtml(currencyFormatter.format(item.value)) + '</strong></div></div>';
          }
        }),
        xAxis: {
          type: 'category',
          boundaryGap: false,
          data: trendData.value.map(function (item) { return item.label; }),
          axisTick: { show: false },
          axisLine: { lineStyle: { color: CHART.axis } },
          axisLabel: { color: CHART.muted, fontFamily: chartFont, fontSize: 11, interval: compact ? 5 : 2, margin: 12 },
          axisPointer: { show: false }
        },
        yAxis: {
          type: 'value',
          min: 0,
          splitNumber: compact ? 4 : 5,
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: CHART.muted,
            fontFamily: chartFont,
            fontSize: 11,
            margin: 10,
            formatter: function (value: number) { return '¥' + formatWholeNumber(value); }
          },
          splitLine: { lineStyle: { color: CHART.grid, type: 'solid', width: 1 } }
        },
        series: [{
          name: '销售额',
          type: 'line',
          data: trendData.value.map(function (item) { return item.value; }),
          smooth: 0.22,
          symbol: 'circle',
          showSymbol: false,
          symbolSize: 8,
          clip: false,
          lineStyle: { color: CHART.teal, width: 2.5 },
          itemStyle: { color: CHART.orange, borderColor: CHART.surface, borderWidth: 2.5 },
          areaStyle: {
            color: new window.echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(50,205,181,0.19)' },
              { offset: 0.72, color: 'rgba(50,205,181,0.04)' },
              { offset: 1, color: 'rgba(50,205,181,0)' }
            ])
          },
          emphasis: { focus: 'series', scale: true, scaleSize: 4 },
          markPoint: trendData.value.length ? {
            symbol: 'circle',
            symbolSize: 10,
            silent: true,
            itemStyle: { color: CHART.orange, borderColor: CHART.surface, borderWidth: 3 },
            label: { show: false },
            data: [{ type: 'max', name: '销售峰值' }]
          } : undefined
        }]
      }, { notMerge: true });
    }

    function renderCategoryChart() {
      if (!categoryChart) return;
      const selected: Record<string, boolean> = {};
      categoryData.value.forEach(function (item) {
        selected[item.name] = !hiddenCategories.value.includes(item.name);
      });
      categoryChart.setOption({
        animation: !prefersReducedMotion,
        animationDuration: 440,
        animationDurationUpdate: 260,
        animationEasing: 'cubicOut',
        color: CHART.categories,
        textStyle: { fontFamily: chartFont },
        legend: { show: false, selected: selected },
        tooltip: Object.assign({}, tooltipBase(), {
          trigger: 'item',
          formatter: function (params: ChartTooltipParams) {
            return '<div style="display:flex;min-width:116px;justify-content:space-between;gap:16px;align-items:center"><span style="color:#bac4ce">' + escapeHtml(params.name) + '</span><strong style="color:#f2f5f2;font-weight:600">' + escapeHtml(formatPercent(params.value)) + '</strong></div>';
          }
        }),
        series: [{
          name: '品类销售占比',
          type: 'pie',
          radius: ['65%', '86%'],
          center: ['50%', '50%'],
          avoidLabelOverlap: false,
          label: { show: false },
          labelLine: { show: false },
          itemStyle: { borderColor: CHART.surface, borderWidth: 3, borderRadius: 4 },
          emphasis: { scale: true, scaleSize: 4, itemStyle: { borderColor: CHART.surface, borderWidth: 3 } },
          data: categoryData.value.map(function (item, index) {
            return { name: item.name, value: item.value, itemStyle: { color: categoryColor(index) } };
          })
        }]
      }, { notMerge: true });
    }

    function renderRankingChart() {
      if (!rankingChart) return;
      const compact = rankingChart.getDom().clientWidth < 480;
      const items = rankedProducts.value;
      const maxValue = items.reduce(function (highest, item) { return Math.max(highest, item.value); }, 0);
      rankingChart.setOption({
        animation: !prefersReducedMotion,
        animationDuration: 440,
        animationDurationUpdate: 260,
        animationEasing: 'cubicOut',
        textStyle: { fontFamily: chartFont },
        grid: { left: 0, right: compact ? 10 : 12, top: 4, bottom: 0, containLabel: true },
        tooltip: Object.assign({}, tooltipBase(), {
          trigger: 'axis',
          axisPointer: { type: 'shadow', shadowStyle: { color: 'rgba(255,255,255,0.04)' } },
          formatter: function (params: ChartAxisParams) {
            const item = items[params[0].dataIndex];
            if (!item) return '';
            return '<div style="min-width:136px"><div style="color:#8d9aa7;font-size:11px;margin-bottom:4px">第 ' + (params[0].dataIndex + 1) + ' 名</div><div style="color:#f2f5f2;font-weight:600;margin-bottom:4px">' + escapeHtml(item.name) + '</div><div style="display:flex;justify-content:space-between;gap:16px"><span style="color:#bac4ce">销量</span><strong style="color:#f2f5f2;font-weight:600">' + escapeHtml(formatWholeNumber(item.value)) + ' 件</strong></div></div>';
          }
        }),
        xAxis: { type: 'value', max: Math.max(1, maxValue) * 1.28, show: false },
        yAxis: {
          type: 'category',
          inverse: true,
          data: items.map(function (item) { return item.name; }),
          axisLine: { show: false },
          axisTick: { show: false },
          axisLabel: {
            color: CHART.inkSecondary,
            fontFamily: chartFont,
            fontSize: compact ? 11 : 12,
            width: compact ? 100 : 134,
            overflow: 'truncate',
            margin: 10
          },
          splitLine: { show: false }
        },
        series: [{
          name: '销量',
          type: 'bar',
          barWidth: compact ? '50%' : '46%',
          showBackground: true,
          backgroundStyle: { color: 'rgba(255,255,255,0.035)', borderRadius: 4 },
          itemStyle: { borderRadius: [0, 5, 5, 0] },
          emphasis: { itemStyle: { color: CHART.orangeBright } },
          label: {
            show: true,
            position: 'right',
            distance: 8,
            color: CHART.inkSecondary,
            fontFamily: chartFont,
            fontSize: 11,
            formatter: function (params: { value: number }) { return formatWholeNumber(params.value); }
          },
          data: items.map(function (item, index) {
            return {
              value: item.value,
              itemStyle: { color: index === 0 ? CHART.orange : CHART.teal }
            };
          })
        }]
      }, { notMerge: true });
    }

    function renderMapChart() {
      if (!mapChart) return;
      const compact = mapChart.getDom().clientWidth < 480;
      const maxValue = mapData.value.reduce(function (highest, item) { return Math.max(highest, item.value); }, 0);
      mapChart.setOption({
        animation: !prefersReducedMotion,
        animationDuration: 460,
        animationDurationUpdate: 260,
        animationEasing: 'cubicOut',
        textStyle: { fontFamily: chartFont },
        tooltip: Object.assign({}, tooltipBase(), {
          trigger: 'item',
          formatter: function (params: ChartTooltipParams) {
            const value = Number(params.value);
            if (!Number.isFinite(value)) return '';
            return '<div style="min-width:112px"><div style="color:#bac4ce;margin-bottom:4px">' + escapeHtml(params.name) + '</div><div style="display:flex;justify-content:space-between;gap:16px"><span style="color:#8d9aa7">用户样本</span><strong style="color:#f2f5f2;font-weight:600">' + escapeHtml(formatWholeNumber(value)) + ' 人</strong></div></div>';
          }
        }),
        visualMap: {
          type: 'continuous',
          min: 0,
          max: Math.max(1, maxValue),
          calculable: true,
          orient: 'horizontal',
          left: 'center',
          bottom: 0,
          itemWidth: 10,
          itemHeight: compact ? 132 : 180,
          text: ['高', '低'],
          textGap: 8,
          precision: 0,
          textStyle: { color: CHART.muted, fontFamily: chartFont, fontSize: 11 },
          inRange: { color: CHART.mapColors },
          handleStyle: { borderColor: CHART.surface, color: CHART.orange },
          indicatorStyle: { borderColor: CHART.orange }
        },
        series: [{
          name: '用户分布',
          type: 'map',
          map: 'china',
          roam: false,
          selectedMode: false,
          layoutCenter: ['50%', compact ? '43%' : '44%'],
          layoutSize: compact ? '112%' : '116%',
          label: { show: false },
          itemStyle: { areaColor: '#18242b', borderColor: '#263740', borderWidth: 0.7 },
          emphasis: {
            label: {
              show: true,
              color: CHART.ink,
              fontFamily: chartFont,
              fontSize: 11,
              fontWeight: 600
            },
            itemStyle: {
              areaColor: CHART.orange,
              borderColor: '#ffd0c4',
              borderWidth: 1
            }
          },
          data: mapData.value
        }]
      }, { notMerge: true });
    }

    function renderCharts(): void {
      renderTrendChart();
      renderCategoryChart();
      renderRankingChart();
      renderMapChart();
    }

    function scheduleResize(): void {
      if (resizeFrame) return;
      resizeFrame = window.requestAnimationFrame(function () {
        resizeFrame = 0;
        [categoryChart, trendChart, rankingChart, mapChart].forEach(function (chart) {
          if (chart) chart.resize();
        });
        renderCharts();
      });
    }

    async function initCharts(): Promise<void> {
      if (!window.echarts) return;
      chartFont = getComputedStyle(document.documentElement).getPropertyValue('--font-ui').trim() || 'sans-serif';

      trendChart = createChart('trendChart', '24 小时销售趋势折线图');
      categoryChart = createChart('categoryChart', '品类销售占比环形图');
      rankingChart = createChart('top10Chart', '热销商品销量前十横向条形图');

      if (categoryChart) {
        categoryChart.on('mouseover', function (params: ChartTooltipParams) {
          if (params.seriesType === 'pie') setCategoryFocus(params.dataIndex, false);
        });
        categoryChart.on('globalout', function () {
          setCategoryFocus(null, false);
        });
      }

      const mapReady = await registerChinaMap();
      if (mapReady) {
        mapChart = createChart('mapChart', '中国省级用户分布热力地图');
      }
      renderCharts();

      const Observer = window.ResizeObserver;
      if (Observer) {
        const observer = new Observer(scheduleResize);
        resizeObserver = observer;
        document.querySelectorAll('.chart').forEach(function (element) {
          observer.observe(element);
        });
      } else {
        window.addEventListener('resize', scheduleResize);
      }
    }

    onMounted(function () {
      updateClock();
      clockTimer = window.setInterval(updateClock, 1000);
      pollTimer = window.setInterval(function () {
        if (document.visibilityState === 'visible') syncDashboard();
      }, POLL_INTERVAL_MS);
      initCharts();
      syncDashboard();
    });

    onBeforeUnmount(function () {
      window.clearInterval(clockTimer);
      window.clearInterval(pollTimer);
      if (resizeFrame) window.cancelAnimationFrame(resizeFrame);
      if (resizeObserver) {
        resizeObserver.disconnect();
      } else {
        window.removeEventListener('resize', scheduleResize);
      }
      [categoryChart, trendChart, rankingChart, mapChart].forEach(function (chart) {
        if (chart) chart.dispose();
      });
    });

    return {
      announcement: announcement,
      categoryColor: categoryColor,
      categoryData: categoryData,
      coveredRegionLabel: coveredRegionLabel,
      currencyParts: currencyParts,
      currentIso: currentIso,
      currentTime: currentTime,
      donutCenterLabel: donutCenterLabel,
      donutCenterValue: donutCenterValue,
      errorMessage: errorMessage,
      focusedCategoryIndex: focusedCategoryIndex,
      formatPercent: formatPercent,
      formatWholeNumber: formatWholeNumber,
      hasCategories: hasCategories,
      hasMapData: hasMapData,
      hasProducts: hasProducts,
      hasSales: hasSales,
      hasTrend: hasTrend,
      isCategoryHidden: isCategoryHidden,
      lastUpdateIso: lastUpdateIso,
      lastUpdateText: lastUpdateText,
      loading: loading,
      mapData: mapData,
      peakHourLabel: peakHourLabel,
      peakSalesLabel: peakSalesLabel,
      rankedProducts: rankedProducts,
      refreshing: refreshing,
      refreshDashboard: refreshDashboard,
      setCategoryFocus: setCategoryFocus,
      statusLabel: statusLabel,
      statusTone: statusTone,
      toggleCategory: toggleCategory,
      topProduct: topProduct,
      topProductNote: topProductNote,
      topProductSalesLabel: topProductSalesLabel,
      topRegions: topRegions,
      trendData: trendData,
      formattedTotalSales: computed(function () { return currencyParts.value.formatted; })
    };
  }
});

app.mount('#app');
