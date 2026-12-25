import assert = require('node:assert/strict');
import fs = require('node:fs');
import path = require('node:path');

const root = path.resolve(__dirname, '..');
const skippedDirectories = new Set(['node_modules', '.git', '.impeccable', 'dist', 'build-tools']);
const generatedFiles = new Set([
  'public/js/main.js',
  'server/dist/server.js',
  'server/dist/jdDataService.js'
]);
const typescriptSources: string[] = [];
const unexpectedJavaScript: string[] = [];

function normalize(relativePath: string): string {
  return relativePath.split(path.sep).join('/');
}

function inspect(directory: string, relativeDirectory: string): void {
  for (const entry of fs.readdirSync(directory, { withFileTypes: true })) {
    const relativePath = normalize(path.join(relativeDirectory, entry.name));
    const absolutePath = path.join(directory, entry.name);
    if (entry.isDirectory()) {
      if (skippedDirectories.has(entry.name) || relativePath === 'server/dist') continue;
      inspect(absolutePath, relativePath);
      continue;
    }
    if (/\.(ts|tsx)$/.test(entry.name)) typescriptSources.push(relativePath);
    if (/\.(js|jsx)$/.test(entry.name) && !generatedFiles.has(relativePath)) {
      unexpectedJavaScript.push(relativePath);
    }
  }
}

inspect(root, '');
assert.deepEqual(unexpectedJavaScript, [], 'JavaScript or JSX application sources remain: ' + unexpectedJavaScript.join(', '));
assert(typescriptSources.includes('src/js/main.ts'), 'typed browser application source is missing');
assert(typescriptSources.includes('server/server.ts'), 'typed Express entry is missing');
assert(typescriptSources.includes('api/index.ts'), 'typed Vercel function entry is missing');
assert(typescriptSources.includes('public/js/main.ts'), 'legacy prototype source was not migrated');
assert(typescriptSources.includes('scripts/validate-static.ts'), 'typed build gate is missing');
console.log('language audit passed: ' + typescriptSources.length + ' TypeScript source files, 0 JavaScript/JSX application sources');
