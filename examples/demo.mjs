// Run with Node.js 20+ and Git. All edits, Git state and snapshots live in a temporary directory.
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';

const args = process.argv.slice(2);
if (args.length > 1 || (args.length && args[0] !== '--json')) {
  console.error('Usage: node examples/demo.mjs [--json]');
  process.exit(2);
}

const checker = fileURLToPath(new URL('../skills/nonudge/scripts/nonudge.mjs', import.meta.url));
const dir = mkdtempSync(join(tmpdir(), 'nonudge-demo-'));
const cwd = join(dir, 'repo');
const file = 'cart.mjs';
const cart = join(cwd, file);

// Never inherit the caller's Git directory, index, hooks or user configuration.
const env = {...process.env};
for (const key of Object.keys(env)) {
  if (/^(GIT_.*|NODE_OPTIONS)$/i.test(key)) delete env[key];
}
Object.assign(env, {
  GIT_CONFIG_NOSYSTEM: '1', GIT_CONFIG_GLOBAL: join(dir, 'empty'),
  GIT_ATTR_NOSYSTEM: '1', TMPDIR: dir, TMP: dir, TEMP: dir
});

function run(command, argv, expected = 0) {
  const result = spawnSync(command, argv, {cwd, env, encoding: 'utf8', timeout: 30000});
  if (result.error) throw result.error;
  assert.equal(result.status, expected, result.stderr || result.stdout);
  return result.stdout.trim();
}
const git = (...argv) => run('git', argv);
const nn = (expected, ...argv) => run(process.execPath, [checker, ...argv], expected);

function writeCart(heading, price) {
  writeFileSync(cart, `export const heading = '${heading}';
export const price = ${price};
export const total = count => count * price * (count >= 5 ? 0.8 : 1);
`);
}

async function tryEdit(id, heading) {
  writeCart(heading, 95);
  // Load each saved version separately, bypassing the module cache.
  const mod = await import(`${pathToFileURL(cart).href}?v=${encodeURIComponent(heading)}`);
  assert.equal(mod.price, 95);
  assert.equal(mod.heading, heading);
  const totals = {4: mod.total(4), 5: mod.total(5)};
  assert.deepEqual(totals, {4: 380, 5: 380});
  const diff = git('diff', '--unified=0', 'HEAD', '--', file)
    .split(/\r?\n/).filter(line => /^[+-]export /.test(line));
  const report = JSON.parse(nn(1, 'check', id, '--met', 'price', '--met', 'totals'));
  assert.equal(report.status, 'review');
  assert.deepEqual(report.preexistingChanged, [file]);
  assert.deepEqual(report.missing, []);
  return {heading, totals, diff, report};
}

async function demo() {
  mkdirSync(cwd);
  git('init', '--quiet', '--template=');
  writeCart('Cart', 100);
  git('add', '--', file);
  git('-c', 'user.name=Demo', '-c', 'user.email=demo@example.invalid', 'commit', '-qm', 'Initial cart');
  writeCart('Friday sale', 100);
  assert.match(git('diff', 'HEAD', '--', file), /Friday sale/);
  const id = nn(0, 'start', '--need', 'price', '--need', 'totals', '--only', file, '--keep', file + ':1');
  try {
    const lost = await tryEdit(id, 'Cart');
    assert.deepEqual(lost.diff, ['-export const price = 100;', '+export const price = 95;']);
    assert.deepEqual(lost.report.protectedChanged, [file + ':1-1']);

    // The demo restores the heading explicitly. The checker never edits the file.
    const kept = await tryEdit(id, 'Friday sale');
    assert.ok(kept.diff.some(line => line.includes('Friday sale')));
    assert.deepEqual(kept.report.protectedChanged, []);
    return {lost, kept};
  } finally {
    nn(0, 'clean', id);
  }
}

try {
  const {lost, kept} = await demo();
  if (args[0] === '--json') {
    console.log(JSON.stringify({lost, kept}, null, 2));
  } else {
    console.log(`NoNudge demo  /  cart.mjs
HEAD says "Cart". Your uncommitted heading is "Friday sale".
Task: change 100 to 95, keep the heading and test the 20% discount at 5 items.

1. Heading lost  /  "${lost.heading}"
   Tests pass: 4 items = ${lost.totals[4]}, 5 items = ${lost.totals[5]}
   git diff HEAD shows only the price change:
   ${lost.diff.join('\n   ')}
   NoNudge flags the protected heading at ${lost.report.protectedChanged[0]}.

2. Heading restored by the demo  /  "${kept.heading}"
   Tests pass: 4 items = ${kept.totals[4]}, 5 items = ${kept.totals[5]}
   NoNudge: protectedChanged = ${JSON.stringify(kept.report.protectedChanged)}

Both reports say "${kept.report.status}" because ${kept.report.preexistingChanged[0]} had uncommitted changes.
The checker flags overlap and leaves the final decision to you.`);
  }
} finally {
  rmSync(dir, {recursive: true, force: true});
}
