type ChinaMapGeometry = unknown;
type ChinaMapFeature = {
  type: 'Feature';
  properties: {
    name?: string;
    [key: string]: unknown;
  };
  geometry: ChinaMapGeometry;
};

type ChinaMapFeatureCollection = {
  type: 'FeatureCollection';
  features: ChinaMapFeature[];
};

interface Window {
  __JD_API_BASE__?: string;
  CHINA_MAP_DATA?: ChinaMapFeatureCollection;
  echarts: any;
}

interface Ref<T> {
  value: T;
}

interface ComputedRef<T> {
  readonly value: T;
}

declare const Vue: {
  createApp<SetupResult>(options: { setup(): SetupResult }): { mount(selector: string): SetupResult };
  ref<T>(value: T): Ref<T>;
  computed<T>(getter: () => T): ComputedRef<T>;
  onMounted(hook: () => void): void;
  onBeforeUnmount(hook: () => void): void;
};

declare const echarts: any;
