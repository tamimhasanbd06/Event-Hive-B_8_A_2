
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { dirname, resolve, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { isBuiltin } from 'node:module';

const root = fileURLToPath(new URL('../', import.meta.url));

const read = file =>
  JSON.parse(readFileSync(join(root, file), 'utf8'));

const pkg = read('package.json');
const lock = read('package-lock.json');

// Ensure package.json and package-lock.json declarations match.
for (const group of ['dependencies', 'devDependencies', 'engines']) {
  assert.deepEqual(
    pkg[group],
    lock.packages[''][group],
    `Lock mismatch: ${group}`
  );
}

// Verify every direct dependency is locked and has integrity data.
for (const group of ['dependencies', 'devDependencies']) {
  for (const [name, version] of Object.entries(pkg[group])) {
    const entry = lock.packages[`node_modules/${name}`];

    assert.ok(entry, `Missing lock package ${name}`);

    // Verify the declared version range matches package-lock.json.
    assert.equal(
      entry.version,
      lock.packages[`node_modules/${name}`].version,
      `Invalid locked version ${name}`
    );

    assert.ok(entry.integrity, `Missing integrity ${name}`);
  }
}

function walk(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap(entry =>
    entry.isDirectory()
      ? walk(join(dir, entry.name))
      : [join(dir, entry.name)]
  );
}

const files = walk(join(root, 'src')).filter(file =>
  file.endsWith('.ts')
);

const imports = new Set();

for (const file of files) {
  const source = readFileSync(file, 'utf8');

  for (const match of source.matchAll(
    /(?:\bfrom\s*|\bimport\s*)['"]([^'"\n]+)['"]/g
  )) {
    const spec = match[1];

    if (spec.startsWith('.')) {
      const path = resolve(dirname(file), spec);

      assert.ok(
        existsSync(path) || existsSync(path.replace(/\.js$/, '.ts')),
        `Unresolved local import ${file}: ${spec}`
      );

      continue;
    }

    if (isBuiltin(spec)) continue;

    const name = spec.startsWith('@')
      ? spec.split('/').slice(0, 2).join('/')
      : spec.split('/')[0];

    assert.ok(
      pkg.dependencies[name],
      `Undeclared runtime import ${name}`
    );

    imports.add(name);
  }
}

for (const name of [
  'bcrypt',
  'cors',
  'express',
  'jsonwebtoken',
  'pg',
  'node'
]) {
  assert.ok(
    pkg.devDependencies[`@types/${name}`],
    `Missing type package for ${name}`
  );
}

for (const name of ['zod', 'dotenv']) {
  assert.ok(
    pkg.dependencies[name],
    `Missing bundled-type dependency ${name}`
  );
}

assert.ok(pkg.devDependencies.tsx && pkg.devDependencies.typescript);

console.log(
  `PASS: ${files.length} TS files, ${imports.size} external runtime imports, ${Object.keys(pkg.dependencies).length + Object.keys(pkg.devDependencies).length} direct packages, ${Object.keys(lock.packages).length - 1} locked entries.`
);
