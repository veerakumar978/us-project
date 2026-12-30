// Looks up the backend's libraries in the public OSV vulnerability database (osv.dev).
// Only public library names and versions are sent.
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const maven = spawnSync(
  process.execPath,
  [join(root, 'scripts', 'backend.mjs'), '-q', 'dependency:list', '-DincludeScope=runtime',
    '-DoutputFile=target/dependencies.txt'],
  { stdio: 'inherit' },
);
if (maven.status !== 0) process.exit(1);

const list = readFileSync(join(root, 'backend', 'target', 'dependencies.txt'), 'utf8');
const libraries = [...list.matchAll(/^\s+([\w.-]+):([\w.-]+):jar:(?:[\w.-]+:)?([\w.-]+):(?:compile|runtime)/gm)]
  .map(([, group, artifact, version]) => ({ name: `${group}:${artifact}`, version }));
if (libraries.length === 0) throw new Error('No libraries were found, so nothing was checked.');

const response = await fetch('https://api.osv.dev/v1/querybatch', {
  method: 'POST',
  signal: AbortSignal.timeout(30_000),
  body: JSON.stringify({
    queries: libraries.map(({ name, version }) => ({ version, package: { name, ecosystem: 'Maven' } })),
  }),
});
if (!response.ok) throw new Error(`OSV answered with status ${response.status}`);
const { results } = await response.json();
const affected = libraries.flatMap((library, i) =>
  (results[i].vulns ?? []).map((v) => `${library.name} ${library.version}: ${v.id}`));

console.log(`Checked ${libraries.length} libraries. Known vulnerabilities: ${affected.length}`);
affected.forEach((line) => console.log(`  ${line}`));
process.exit(affected.length ? 1 : 0);
