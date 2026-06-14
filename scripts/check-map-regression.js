const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

const rootDir = path.resolve(__dirname, '..');

function loadLocalChinaMapData() {
  const source = fs.readFileSync(path.join(rootDir, 'js', 'china-map.js'), 'utf8');
  const sandbox = {
    window: {},
    module: { exports: undefined },
    exports: {}
  };

  vm.createContext(sandbox);
  vm.runInContext(source, sandbox, { filename: 'js/china-map.js' });

  return sandbox.window.CHINA_MAP_DATA || sandbox.module.exports;
}

function collectRingPointCounts(geometry) {
  if (!geometry || !Array.isArray(geometry.coordinates)) {
    return [];
  }

  if (geometry.type === 'Polygon') {
    return geometry.coordinates.map((ring) => ring.length);
  }

  if (geometry.type === 'MultiPolygon') {
    return geometry.coordinates.flatMap((polygon) => polygon.map((ring) => ring.length));
  }

  return [];
}

function assertLocalGeoJsonLooksLikeRealProvinceBoundaries() {
  const geoJson = loadLocalChinaMapData();

  assert.strictEqual(geoJson.type, 'FeatureCollection');
  assert(
    Array.isArray(geoJson.features) && geoJson.features.length >= 31,
    `expected at least 31 province-level features, got ${geoJson.features?.length || 0}`
  );

  const allRingPointCounts = geoJson.features.flatMap((feature) =>
    collectRingPointCounts(feature.geometry)
  );
  const maxRingPointCount = Math.max(...allRingPointCounts);
  const detailedFeatureCount = geoJson.features.filter((feature) =>
    collectRingPointCounts(feature.geometry).some((count) => count >= 20)
  ).length;

  assert(
    maxRingPointCount >= 50,
    `expected at least one detailed boundary ring with >= 50 points, got ${maxRingPointCount}`
  );
  assert(
    detailedFeatureCount >= 20,
    `expected at least 20 province features with detailed boundaries, got ${detailedFeatureCount}`
  );
}

function assertChartInitializationDoesNotRecurse() {
  const mainSource = fs.readFileSync(path.join(rootDir, 'js', 'main.js'), 'utf8');

  assert(
    !/setTimeout\s*\(\s*\(\s*\)\s*=>\s*{\s*initCharts\s*\(\s*\)\s*;\s*}\s*,\s*100\s*\)/s.test(mainSource),
    'rematchMapData must not schedule initCharts(), otherwise chart initialization loops indefinitely'
  );
}

assertLocalGeoJsonLooksLikeRealProvinceBoundaries();
assertChartInitializationDoesNotRecurse();

console.log('map regression checks passed');
