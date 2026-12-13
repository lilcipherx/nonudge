import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync, statSync} from 'node:fs';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';

const root = new URL('../', import.meta.url);
const read = path => readFileSync(new URL(path, root), 'utf8');
const json = path => JSON.parse(read(path));

test('both marketplaces point to the same local skill and plugin version', () => {
  const claude = json('.claude-plugin/plugin.json');
  const codex = json('.codex-plugin/plugin.json');
  assert.equal(claude.version, codex.version);
  assert.equal(claude.name, 'nonudge');
  assert.equal(codex.name, claude.name);
  for (const file of ['.claude-plugin/marketplace.json', '.agents/plugins/marketplace.json']) {
    const market = json(file);
    assert.equal(market.name, 'lilcipherx');
    assert.deepEqual(market.plugins.map(p => p.name), [claude.name]);
    const {source} = market.plugins[0];
    assert.equal(typeof source === 'string' ? source : source.path, './');
  }
  assert.match(read(codex.skills + codex.name + '/SKILL.md'), /^name: nonudge$/m);
  assert.ok(statSync(new URL(codex.interface.logo, root)).isFile());
});

test('the demo demonstrates a lost heading and a corrected edit with identical totals', () => {
  const result = execFileSync(process.execPath, [fileURLToPath(new URL('examples/demo.mjs', root)), '--json'], {encoding:'utf8',timeout:60000});
  const {lost,kept} = JSON.parse(result);
  assert.deepEqual(lost.totals, kept.totals);
  assert.ok(lost.diff.every(line => line.includes('price')));
  assert.deepEqual(lost.report.protectedChanged, ['cart.mjs:1-1']);
  assert.deepEqual(kept.report.protectedChanged, []);
  assert.deepEqual(kept.report.preexistingChanged, ['cart.mjs']);
});
