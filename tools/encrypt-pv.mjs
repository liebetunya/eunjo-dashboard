#!/usr/bin/env node
/* 이번달 점수 JSON을 data/pv.enc.json 형식으로 암호화해요.
 * 암호는 환경 변수 PV_PASSPHRASE 만 읽어요. 인자로 넣지 마세요.
 *
 *   PV_PASSPHRASE='암호' node tools/encrypt-pv.mjs ./원본.json data/pv.enc.json
 *   PV_PASSPHRASE='암호' node tools/encrypt-pv.mjs --check data/pv.enc.json
 *
 * 저장 전에 같은 코드(js/pv-crypto.js)로 다시 열어 내용이 같은지 확인해요.
 * 원본 JSON은 저장소에 올리지 마세요.
 */
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, renameSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { strict as assert } from 'node:assert';

const require = createRequire(import.meta.url);
const here = dirname(fileURLToPath(import.meta.url));
const { encryptEnvelope, openWithPassphrase } = require(resolve(here, '../js/pv-crypto.js'));

function usage() {
  console.error('사용법:');
  console.error("  PV_PASSPHRASE='암호' node tools/encrypt-pv.mjs <원본.json> [data/pv.enc.json]");
  console.error("  PV_PASSPHRASE='암호' node tools/encrypt-pv.mjs --check <data/pv.enc.json>");
  console.error('암호는 PV_PASSPHRASE 환경 변수로만 넣어요.');
}

function passphrase() {
  const value = process.env.PV_PASSPHRASE;
  if (typeof value !== 'string' || value.length === 0) {
    console.error('PV_PASSPHRASE 환경 변수가 없어요. 암호는 명령 인자에 넣지 마세요.');
    process.exit(1);
  }
  return value;
}

function readJson(file) {
  let text = readFileSync(file, 'utf8');
  if (text.charCodeAt(0) === 0xFEFF) text = text.slice(1);
  const data = JSON.parse(text);
  if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error('JSON 객체가 아니에요');
  return data;
}

function sameJson(a, b) {
  assert.deepEqual(a, b);
}

async function main() {
  const args = process.argv.slice(2);
  let check = false;
  let placeholder = false;
  const pos = [];
  for (let i = 0; i < args.length; i++) {
    const a = args[i];
    if (a === '--check') check = true;
    else if (a === '--placeholder') placeholder = true;
    else if (a === '--help' || a === '-h') { usage(); process.exit(0); }
    else if (a.startsWith('-')) {
      console.error('알 수 없는 옵션이에요: ' + a);
      usage();
      process.exit(2);
    } else pos.push(a);
  }

  const pass = passphrase();

  if (check) {
    if (pos.length !== 1) { usage(); process.exit(2); }
    const env = readJson(pos[0]);
    await openWithPassphrase(env, pass);
    console.log('확인했어요.');
    return;
  }

  if (pos.length < 1 || pos.length > 2) { usage(); process.exit(2); }
  const input = resolve(pos[0]);
  const output = resolve(pos[1] || 'data/pv.enc.json');
  if (input === output) {
    console.error('원본과 암호문 경로가 같아요. 원본 파일은 덮어쓰지 않아요.');
    process.exit(2);
  }

  const data = readJson(input);
  const env = await encryptEnvelope(data, pass, { placeholder: placeholder });
  const opened = await openWithPassphrase(env, pass);
  sameJson(opened.data, data);

  const tmp = output + '.tmp';
  writeFileSync(tmp, JSON.stringify(env, null, 2) + '\n');
  renameSync(tmp, output);
  console.log('썼어요: ' + output);
  console.log('암호로 다시 열어서 확인했어요.');
}

main().catch(function (err) {
  const name = err && err.name ? err.name : '';
  if (name === 'AssertionError') console.error('다시 열었지만 내용이 달라요.');
  else if (name === 'OperationError') console.error('암호가 맞지 않거나 파일이 이번달 점수 암호문이 아니에요.');
  else console.error(err && err.message ? err.message : String(err));
  process.exit(1);
});
