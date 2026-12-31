import assert from 'node:assert/strict';
import test from 'node:test';
import {readFileSync, readdirSync} from 'node:fs';
import {resolve} from 'node:path';
import {compile, layout, root} from '../tools/build.mjs';

test('The source tree resolves and every emitted module keeps its public name', () => {
  const files = layout();
  for (const [file,url] of files) {
    if (!file.startsWith('src/') || !file.endsWith('.mjs')) continue;
    const source = readFileSync(resolve(root, file), 'utf8');
    const output = compile(file, source, files);
    assert.equal(output, readFileSync(resolve(root, 'dist', url), 'utf8'));
    assert.doesNotMatch(output, /(?:from\s*|import\s*\(\s*)['"]\.\.\//);
  }
});

test('Lazy modules, vendor code, module-relative resources and missing dependencies', () => {
  const files = layout();
  const source = 'src/core/main.mjs';
  const render = text => compile(source, text, files);
  assert.equal(render("import('../movement/stepping.mjs')"), "import('./stepping.mjs')");
  assert.equal(render("import * as T from '../../vendor/three.module.min.js'"), "import * as T from './vendor/three.module.min.js'");
  assert.equal(render("new URL('../styles/cradle.css',import.meta.url)"), "new URL('./cradle.css',import.meta.url)");
  assert.throws(() => render("import('../typo.mjs')"), /Missing dependency/);
});

test('Only game files, offline shell and licenses are published', () => {
  const dir = resolve(root, 'dist');
  const files = readdirSync(dir, {recursive:true,withFileTypes:true})
    .filter(f=>f.isFile())
    .map(f=>resolve(f.parentPath,f.name).slice(dir.length+1).replaceAll('\\','/'));
  const catalog = JSON.parse(readFileSync(resolve(dir,'catalog.js'),'utf8').trim().slice(14,-1));
  const expected = [...catalog.paths, 'catalog.js','sw.js','LICENSE','LICENSES.txt','.nojekyll'];
  assert.deepEqual(files.sort(),expected.sort());
  for (const path of files) assert.doesNotMatch(path,/^(?:tools|src|tests|public|\.github)\/|(?:^|\/)\.env/);
  for (const file of ['index.html','main.mjs','release.mjs','little-world.manifest.json','install.mjs']) {
    assert(catalog.paths.includes(file));
  }
});

test('Painting sources and test fixtures stay editable without filling the offline cache', () => {
  const files = layout();
  for (const name of ['actor-materials', 'ground-botanicals', 'moon-albedo', 'natural-architecture',
    'natural-foliage', 'natural-terrain', 'secrets-atlas', 'terrain-atlas', 'world-kit']) {
    const path = 'assets/' + name + (name === 'world-kit' ? '.task' : '.png');
    assert(readFileSync(path).length > 0);
    assert(!files.has(path));
  }
  for (const name of ['cover.png', 'actor-materials.webp', 'ground-botanicals-v2.webp',
    'moon-albedo.webp', 'natural-architecture.webp', 'natural-foliage.webp',
    'natural-terrain.webp', 'secrets-atlas.webp', 'landmarks.task', 'items/trace-original.png']) {
    assert(files.has('assets/' + name));
  }
});
