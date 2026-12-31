// Source modules have ordinary relative imports. The installed game keeps the
// flat URL space used by earlier releases, including code-split modules.
import {copyFileSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync} from 'node:fs';
import {dirname, posix, resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createHash} from 'node:crypto';
import {reportBudget} from './budget.mjs';

export const root = fileURLToPath(new URL('../', import.meta.url));
const output = resolve(root, 'dist');
const shell = ['index.html', 'sw.js', 'little-world.manifest.json', 'install.mjs', 'release.mjs'];
const staticTypes = {
  assets: /\.(?:webp|jpg|png|task)$/,
  audio: /\.mp3$/,
  vendor: /\.(?:m?js|txt)$/,
  src: /\.(?:mjs|css)$/
};

// Keep the lossless painting sources and legacy modelling fixture in Git.
// An explicit list keeps item icons, launch fallbacks and new art deployable.
const sourceArt = new Set([
  'assets/actor-materials.png', 'assets/ground-botanicals.png',
  'assets/moon-albedo.png', 'assets/natural-architecture.png',
  'assets/natural-foliage.png', 'assets/natural-terrain.png',
  'assets/secrets-atlas.png', 'assets/terrain-atlas.png',
  'assets/world-kit.task'
]);

export function layout() {
  const paths = new Map();
  const names = new Map();
  function add(source, url) {
    const key = url.toLowerCase();
    if (names.has(key)) throw Error('Duplicate URL ' + url + ' from ' + source + ' and ' + names.get(key));
    names.set(key, source);
    paths.set(source, url);
  }
  for (const name of shell) add('public/' + name, name);
  for (const [dir, filter] of Object.entries(staticTypes)) {
    const base = resolve(root, dir);
    for (const entry of readdirSync(base, {recursive:true, withFileTypes:true})) {
      if (!entry.isFile() || !filter.test(entry.name)) continue;
      const source = posix.join(entry.parentPath.slice(root.length).replaceAll('\\','/'), entry.name);
      if (source.split('/').some(part => part.startsWith('.') || !/^[\w.-]+$/.test(part))) continue;
      if (sourceArt.has(source)) continue;
      add(source, dir === 'src' ? entry.name : source);
    }
  }
  return paths;
}

// Convert only local import/export specifiers, lazy imports and module-relative
// URL literals. Document-relative resources already use the public URL space.
const reference = /(\b(?:from\s*|import\s*(?:\(\s*)?|new\s+URL\(\s*))(['"])(\.\.?\/[\w./-]+)\2/g;
export function compile(source, text, paths) {
  return text.replace(reference, (whole, prefix, quote, specifier) => {
    const target = posix.join(posix.dirname(source), specifier);
    const url = paths.get(target);
    if (!url) throw Error('Missing dependency in ' + source + ': ' + specifier);
    return prefix + quote + './' + url + quote;
  });
}

export function build({stamp = false} = {}) {
  const paths = layout();
  const modules = new Map();
  for (const [source, url] of paths) {
    if (source.startsWith('src/') && source.endsWith('.mjs')) {
      modules.set(url, compile(source, readFileSync(resolve(root, source), 'utf8'), paths));
    }
  }
  const sourceByURL = new Map([...paths].map(([f, url]) => [url, resolve(root, f)]));
  const urls = [...sourceByURL.keys()].filter(url => url !== 'sw.js').sort();
  const label = sourceByURL.get('release.mjs');
  const catalog = resolve(root, 'public/catalog.js');
  const release = readFileSync(label, 'utf8');
  const pattern = /build:"[a-f0-9]{16}"/;
  if (!pattern.test(release)) throw Error('Missing solo build stamp');
  const template = release.replace(pattern, 'build:"0000000000000000"');
  const hash = createHash('sha256');
  for (const url of [...urls, 'sw.js']) {
    const data = modules.get(url) ?? readFileSync(sourceByURL.get(url));
    hash.update(url).update(url === 'release.mjs' ? template : data);
  }
  const version = hash.digest('hex').slice(0, 16);
  const stamped = template.replace(pattern, 'build:"' + version + '"');
  // Hash the bytes the player receives, including the final release stamp.
  const hashes = urls.map(url => createHash('sha256')
    .update(url === 'release.mjs' ? stamped : modules.get(url) ?? readFileSync(sourceByURL.get(url)))
    .digest('hex').slice(0, 32));
  const index = 'const catalog=' + JSON.stringify({version, paths:urls, hashes}, null, 2) + ';\n';
  if (stamp) {
    writeFileSync(label, stamped);
    writeFileSync(catalog, index);
  } else if (release !== stamped || readFileSync(catalog, 'utf8') !== index) {
    throw Error('Stale build. Run node tools/build.mjs --stamp after changing the game.');
  }

  // Never copy the checkout or a previous build into a Pages artifact.
  if (existsSync(output) && !existsSync(resolve(output, '.nojekyll'))) {
    throw Error('Move the existing dist directory aside before building.');
  }
  rmSync(output, {recursive:true, force:true});
  mkdirSync(output);
  for (const file of ['.nojekyll', 'catalog.js']) sourceByURL.set(file, resolve(root, 'public', file));
  for (const file of ['LICENSE', 'LICENSES.txt']) sourceByURL.set(file, resolve(root, file));
  for (const [url, path] of sourceByURL) {
    const dest = resolve(output, url);
    mkdirSync(dirname(dest), {recursive:true});
    if (modules.has(url)) writeFileSync(dest, modules.get(url));
    else copyFileSync(path, dest);
  }
  console.log('Solo', version, urls.length, 'catalog entries');
  reportBudget(output, [...sourceByURL.keys()]);
  return version;
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  build({stamp:process.argv.includes('--stamp')});
}
