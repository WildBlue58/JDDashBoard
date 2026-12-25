import assert = require('node:assert/strict');
import fs = require('node:fs');
import path = require('node:path');

const root = path.resolve(__dirname, '..');
const dist = path.join(root, 'dist');
const requiredFiles = [
  'index.html',
  'css/style.css',
  'js/main.js',
  'js/china-map.js'
];

for (const relativePath of requiredFiles) {
  const absolutePath = path.join(dist, relativePath);
  assert(fs.existsSync(absolutePath), 'missing production asset: ' + relativePath);
  assert(fs.statSync(absolutePath).size > 0, 'empty production asset: ' + relativePath);
}

for (const relativePath of ['server/dist/server.js', 'server/dist/jdDataService.js', 'public/js/main.js']) {
  assert(fs.existsSync(path.join(root, relativePath)), 'missing compiled artifact: ' + relativePath);
}

const html = fs.readFileSync(path.join(dist, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'css/style.css'), 'utf8');
const js = fs.readFileSync(path.join(root, 'src/js/main.ts'), 'utf8');
const vercelConfig = JSON.parse(fs.readFileSync(path.join(root, 'vercel.json'), 'utf8')) as {
  buildCommand?: string;
  outputDirectory?: string;
  rewrites?: Array<{ source?: string; destination?: string }>;
};

const localReferences = [...html.matchAll(/(?:href|src)="(\.\/[^"?#]+)(?:\?[^"]*)?"/g)]
  .map((match) => match[1]);

for (const reference of localReferences) {
  assert(fs.existsSync(path.join(dist, reference)), 'broken local reference: ' + reference);
}

const chartIds = ['categoryChart', 'trendChart', 'top10Chart', 'mapChart'];
for (const id of chartIds) {
  assert(html.includes('id="' + id + '"'), 'missing chart container: ' + id);
}

assert.equal((html.match(/<h1\b/g) || []).length, 1, 'the page needs exactly one h1');
assert(html.includes('lang="zh-CN"'), 'document language is missing');
assert(html.includes('name="color-scheme" content="dark"'), 'dark color scheme metadata is missing');
assert(html.includes('<script type="module" src="./js/china-map.js'), 'map module script is missing');
assert(html.includes('<script type="module" src="./js/main.js'), 'application module script is missing');
assert(html.includes('class="skip-link"'), 'keyboard skip link is missing');
assert((html.match(/role="alert"/g) || []).length === 1, 'service errors need one alert region');
assert(html.includes('role="status" aria-live="polite"'), 'status announcements are missing');
assert(js.includes('ResizeObserver'), 'charts need responsive resize handling');
assert(js.includes('prefers-reduced-motion'), 'reduced motion handling is missing');
assert(js.includes('AbortSignal.timeout'), 'data requests need a timeout');
assert(css.includes('@container category-panel'), 'category layout container query is missing');
assert(css.includes('@media (prefers-reduced-motion: reduce)'), 'reduced motion CSS is missing');
assert(css.includes('@media (forced-colors: active)'), 'forced colors support is missing');
assert(css.includes('::selection'), 'text selection styling is missing');
assert(css.includes(':focus-visible'), 'keyboard focus styling is missing');
assert(!/overflow-x:\s*(hidden|clip)/.test(css), 'page overflow must not be masked globally');
assert(!/\bTODO\b|\bFIXME\b/.test(js + css + html), 'unfinished edit markers found');
assert.equal(vercelConfig.buildCommand, 'npm run build', 'Vercel must run the full production build');
assert.equal(vercelConfig.outputDirectory, 'dist', 'Vercel must serve the built dist directory');
assert(
  Boolean(vercelConfig.rewrites?.some((rewrite) => rewrite.source === '/api/:route*' && rewrite.destination?.startsWith('/api/index?'))),
  'Vercel must route /api requests to the typed function'
);

console.log('production build validated: client, server, Vercel API route and legacy public assets verified');
