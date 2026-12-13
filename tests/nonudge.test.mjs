import test from 'node:test';
import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {fileURLToPath} from 'node:url';

const script = process.env.NN_SCRIPT || fileURLToPath(new URL('../skills/nonudge/scripts/nonudge.mjs',import.meta.url));
const original = 'heading\nkeep one\nkeep two\nprice\n';

function fixture(t) {
  const dir = mkdtempSync(join(tmpdir(), 'nonudge-test-'));
  t.after(() => rmSync(dir, {recursive: true, force: true}));
  const cwd = join(dir, 'repo');
  mkdirSync(cwd);
  const env = {...process.env, TMPDIR:dir, TMP:dir, TEMP:dir, GIT_CONFIG_NOSYSTEM:'1', GIT_CONFIG_GLOBAL:join(dir,'empty')};
  for (const key of Object.keys(env)) {
    if (key.startsWith('GIT_') && !['GIT_CONFIG_NOSYSTEM','GIT_CONFIG_GLOBAL'].includes(key)) delete env[key];
  }
  function run(code, exe, args) {
    const {error, status, stdout, stderr} = spawnSync(exe, args, {cwd, env, encoding:'utf8'});
    if (error) throw error;
    assert.equal(status, code, [exe, ...args, stdout, stderr].join(' '));
    return code === 2 ? stderr : stdout.trim();
  }
  const git = (...args) => run(0, 'git', ['-c','user.name=Tester','-c','user.email=test@example.invalid', ...args]);
  const write = (file, text) => writeFileSync(join(cwd, file), text);
  const read = file => readFileSync(join(cwd, file),'utf8');
  const cli = (code, ...args) => run(code, process.execPath, [script, ...args]);
  const start = (...args) => cli(0, 'start', '--need', 'edit', ...args);
  const check = (code, id) => JSON.parse(cli(code, 'check', id, '--met', 'edit'));
  git('init','-q');
  write('cart',original);
  git('add','cart');
  git('commit','-qm','Initial');
  return {git, write, read, cli, start, check};
}

test('one attested edit inside the allowed path passes', t => {
  const {write, start, check} = fixture(t);
  const id = start('--only','cart');
  write('cart', original + 'added\n');
  const result = check(0, id);
  assert.equal(result.status, 'clear');
  assert.deepEqual(result.changed, ['cart']);
});

test('a missing label triggers review and can be supplied on the next check', t => {
  const {start, check, cli} = fixture(t);
  const id = start('--need','verify');
  assert.deepEqual(check(1, id).missing, ['verify']);
  cli(0, 'check', id, '--met', 'edit', '--met', 'verify');
});

test('a shared name prefix does not extend the allowed path or trigger rollback', t => {
  const {write, read, start, check} = fixture(t);
  const id = start('--only','cart');
  write('cart-old','draft');
  assert.deepEqual(check(1, id).outside, ['cart-old']);
  assert.equal(read('cart-old'), 'draft');
});

test('a protected block can move intact but cannot be edited', t => {
  const {write, start, check} = fixture(t);
  const id = start('--keep','cart:2-3');
  const moved = 'heading\nprice\nkeep one\nkeep two\n';
  write('cart', moved);
  assert.deepEqual(check(0,id).protectedChanged, []);
  write('cart', moved.replace('two','three'));
  assert.deepEqual(check(1,id).protectedChanged, ['cart:2-3']);
});

test('overwriting a prior local edit is reported without undoing anything', t => {
  const {write, read, start, check} = fixture(t);
  write('cart', 'local draft\n');
  const id = start('--only','cart', '--keep','cart');
  write('cart', 'replacement\n');
  const result = check(1,id);
  assert.deepEqual(result.preexistingChanged, ['cart']);
  assert.deepEqual(result.protectedChanged, ['cart']);
  assert.equal(read('cart'), 'replacement\n');
});

test('loss of an uncommitted edit is visible even when git diff HEAD is empty', t => {
  const {git, write, read, start, check} = fixture(t);
  write('cart', original + 'uncommitted\n');
  const id = start();
  write('cart', original);
  assert.equal(git('diff','HEAD'), '');
  assert.deepEqual(check(1,id).preexistingChanged, ['cart']);
  assert.equal(read('cart'), original);
});

test('a changed HEAD invalidates the comparison', t => {
  const {git, start, cli} = fixture(t);
  const id = start();
  git('commit','--allow-empty','-qm','New revision');
  assert.match(cli(2,'check',id,'--met','edit'), /HEAD changed/i);
});

test('invalid options, paths, ranges, identifiers and unknown labels fail', t => {
  const {cli, start} = fixture(t);
  cli(2,'start');
  cli(2,'start','--need','edit','--unknown','x');
  cli(2,'start','--need','edit','--only','../outside');
  cli(2,'start','--need','edit','--keep','cart:0-2');
  cli(2,'check','bad-id');
  cli(2,'check',start(),'--met','unknown');
});

test('clean removes only the chosen snapshot and preserves working files', t => {
  const {start, cli, check, write, read} = fixture(t);
  const first = start(), second = start();
  write('cart', 'updated');
  cli(0, 'clean', first);
  cli(2, 'check', first, '--met','edit');
  check(0, second);
  cli(0, 'clean', second);
  assert.equal(read('cart'), 'updated');
});
