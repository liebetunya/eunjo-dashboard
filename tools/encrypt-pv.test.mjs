#!/usr/bin/env node
/* js/pv-crypto.js (브라우저가 쓰는 코드)와 tools/encrypt-pv.mjs 가 같은 암호문을 여는지 확인해요.
 * 가짜 예시만 써요. 고객 이름·번호·금액은 넣지 마세요.
 */
import { createRequire } from 'node:module';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, writeFileSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strict as assert } from 'node:assert';

const require = createRequire(import.meta.url);
const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const cryptoApi = require(join(root, 'js/pv-crypto.js'));
globalThis.Dashboard = { registerModule: function () {} };
globalThis.PvCrypto = cryptoApi;
const pv = require(join(root, 'modules/pv.js'));

const sample = {
  updated: '2099-01-01',
  month: '2099-01',
  goalPv: 100,
  goalSop: 2,
  homepage: {
    asOf: '2099-01-02',
    abo: '샘플인',
    personalPv: 10,
    personalBv: 1,
    groupPv: 10,
    groupBv: 1,
    note: '가짜 예시'
  },
  sop: [{
    person: '가짜고객',
    product: '예시비누',
    kind: '뉴트리라이트',
    cycle: 1,
    started: '2099-01',
    payDay: 3,
    status: '완료',
    inScore: true,
    amount: 1000,
    pv: 10,
    bv: 1,
    note: '샘플'
  }],
  jangso: [],
  groups: [],
  otherPurchases: [],
  cancelledThisMonth: []
};

function assertNoPlaintext(text) {
  assert.equal(/[가-힣]/.test(text), false);
  assert.equal(text.includes('가짜고객'), false);
  assert.equal(text.includes('예시비누'), false);
  assert.equal(text.includes('샘플인'), false);
  assert.equal(text.includes('sample-only'), false);
}

const pass = '한글암호-한번';
const env = await cryptoApi.encryptEnvelope(sample, pass);
const raw = JSON.stringify(env);
assertNoPlaintext(raw);
assert.deepEqual(Object.keys(env).sort(), ['alg', 'ct', 'iter', 'iv', 'kdf', 'salt', 'v']);
assert.equal(env.v, 1);
assert.equal(env.alg, 'AES-256-GCM');
assert.equal(env.kdf, 'PBKDF2-SHA256');
assert.equal(env.iter, 600000);

const opened = await cryptoApi.openWithPassphrase(env, pass);
assert.deepEqual(opened.data, sample);
const viaKey = await cryptoApi.openWithRawKey(env, opened.keyB64);
assert.deepEqual(viaKey.data, sample);
await assert.rejects(function () { return cryptoApi.openWithPassphrase(env, '틀린암호'); });

const html = pv.viewHtml(pv.normalizeImport(opened.data), function (s) { return String(s == null ? '' : s); });
assert.equal(html.includes('예시비누'), true);
assert.equal(html.includes('가짜고객'), false);

const dir = mkdtempSync(join(tmpdir(), 'pv-enc-'));
try {
  const plainPath = join(dir, 'amway-pv-sample.json');
  const outPath = join(dir, 'out.enc.json');
  writeFileSync(plainPath, JSON.stringify(sample));
  const run = spawnSync(process.execPath, [join(root, 'tools/encrypt-pv.mjs'), plainPath, outPath], {
    env: Object.assign({}, process.env, { PV_PASSPHRASE: pass }),
    encoding: 'utf8'
  });
  assert.equal(run.status, 0, run.stderr || run.stdout);
  const written = readFileSync(outPath, 'utf8');
  assertNoPlaintext(written);
  assert.equal(written.includes(pass), false);
  const fromCli = await cryptoApi.openWithPassphrase(JSON.parse(written), pass);
  assert.deepEqual(fromCli.data, sample);

  const missing = spawnSync(process.execPath, [join(root, 'tools/encrypt-pv.mjs'), '--check', outPath], {
    env: { PATH: process.env.PATH || '' },
    encoding: 'utf8'
  });
  assert.notEqual(missing.status, 0);
  assert.equal((missing.stdout || '').includes('가짜'), false);
  assert.equal((missing.stderr || '').includes(pass), false);
} finally {
  rmSync(dir, { recursive: true, force: true });
}

const committedPath = join(root, 'data/pv.enc.json');
const committedText = readFileSync(committedPath, 'utf8');
assertNoPlaintext(committedText);
const committed = JSON.parse(committedText);
assert.equal(committed.placeholder, true);
assert.equal(committed.iter, 600000);
const committedOpen = await cryptoApi.openWithPassphrase(committed, 'sample-only');
assert.equal(committedOpen.data.sop[0].person, '가짜고객');
assert.equal(committedOpen.data.sop[0].product, '예시비누');
assert.equal(committedOpen.data.month, '2099-01');
assert.equal(committedOpen.data.goalPv, 100);
assert.equal(committedOpen.data.sop.length, 1);

const check = spawnSync(process.execPath, [join(root, 'tools/encrypt-pv.mjs'), '--check', committedPath], {
  env: Object.assign({}, process.env, { PV_PASSPHRASE: 'sample-only' }),
  encoding: 'utf8'
});
assert.equal(check.status, 0, check.stderr || check.stdout);
assert.equal((check.stdout || '').includes('가짜'), false);
assert.equal((check.stdout || '').includes('예시'), false);

console.log('encrypt-pv tests ok');
