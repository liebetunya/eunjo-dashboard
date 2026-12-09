#!/usr/bin/env node
/* 휴대폰 너비와 넓은 화면에서 이번달 점수 카드가 가짜 암호문을 여는지 확인해요.
 * google-chrome 이 필요해요. 고객 데이터는 쓰지 않아요.
 */
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { readFileSync, mkdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, extname, join, normalize, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const shots = join(tmpdir(), 'pv-ui-shots');
mkdirSync(shots, { recursive: true });
const enc = JSON.parse(readFileSync(join(root, 'data/pv.enc.json'), 'utf8'));

function fail(msg) {
  console.error(msg);
  process.exitCode = 1;
  throw new Error(msg);
}

function startServer() {
  const types = {
    '.html': 'text/html; charset=utf-8',
    '.js': 'text/javascript; charset=utf-8',
    '.css': 'text/css; charset=utf-8',
    '.json': 'application/json; charset=utf-8',
    '.svg': 'image/svg+xml',
    '.png': 'image/png'
  };
  const server = createServer((req, res) => {
    const url = new URL(req.url || '/', 'http://127.0.0.1');
    let rel = decodeURIComponent(url.pathname);
    if (rel.endsWith('/')) rel += 'index.html';
    const file = normalize(join(root, rel));
    if (!file.startsWith(root)) { res.writeHead(403); res.end(); return; }
    try {
      const body = readFileSync(file);
      res.writeHead(200, { 'content-type': types[extname(file)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(body);
    } catch (e) {
      res.writeHead(404); res.end('missing');
    }
  });
  return new Promise((resolvePromise) => {
    server.listen(0, '127.0.0.1', () => resolvePromise({ server, port: server.address().port }));
  });
}

function cdp(wsUrl) {
  const ws = new WebSocket(wsUrl);
  let seq = 0;
  const pending = new Map();
  const waiters = [];
  const events = [];
  function send(method, params, sessionId) {
    const id = ++seq;
    return new Promise((resolvePromise, reject) => {
      pending.set(id, { resolve: resolvePromise, reject });
      const packet = { id, method, params: params || {} };
      if (sessionId) packet.sessionId = sessionId;
      ws.send(JSON.stringify(packet));
    });
  }
  function once(method, sessionId) {
    return new Promise((resolvePromise) => {
      const fn = (msg) => {
        if (msg.method === method && (!sessionId || msg.sessionId === sessionId)) resolvePromise(msg.params || {});
        else waiters.push(fn);
      };
      waiters.push(fn);
    });
  }
  const api = { send, once, events, close: () => ws.close() };
  return new Promise((resolvePromise, reject) => {
    ws.addEventListener('open', () => resolvePromise(api));
    ws.addEventListener('error', () => reject(new Error('cdp socket error')));
    ws.addEventListener('message', async (ev) => {
      let raw = ev.data;
      if (typeof raw !== 'string') raw = typeof raw.text === 'function' ? await raw.text() : Buffer.from(raw).toString('utf8');
      const msg = JSON.parse(raw);
      if (msg.method) events.push(msg.method);
      if (msg.id && pending.has(msg.id)) {
        const item = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) item.reject(new Error(JSON.stringify(msg.error)));
        else item.resolve(msg.result);
      } else {
        const current = waiters.splice(0);
        current.forEach((fn) => fn(msg));
      }
    });
  });
}

async function main() {
  const { server, port } = await startServer();
  const profile = join(tmpdir(), 'pv-chrome-' + Date.now());
  const chrome = spawn('google-chrome', [
    '--headless=new', '--no-sandbox', '--disable-gpu', '--disable-dev-shm-usage',
    '--remote-debugging-port=9333', '--remote-allow-origins=*', '--user-data-dir=' + profile,
    '--no-first-run', '--disable-extensions', '--use-mock-keychain', 'about:blank'
  ], { stdio: 'ignore' });
  let page;
  try {
    await waitJson('http://127.0.0.1:9333/json/version');
    const created = await putJson('http://127.0.0.1:9333/json/new?about:blank');
    page = await cdp(created.webSocketDebuggerUrl);
    const send = (method, params) => page.send(method, params);
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Network.enable');
    await send('Network.setCacheDisabled', { cacheDisabled: true });
    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });

    const base = 'http://127.0.0.1:' + port + '/';
    await navigate(page, send, base + '#/m/pv');
    await waitText(send, '암호를 한 번만 넣어 주세요');
    let text = await cardText(send);
    if (text.includes('예시비누')) fail('암호를 넣기 전에 예시 내용이 보여요');
    if (text.includes(enc.salt)) fail('salt가 화면에 보여요');
    await overflowOk(send, 'prompt-390');
    await shot(send, join(shots, '01-prompt-mobile.png'));

    await send('Emulation.setDeviceMetricsOverride', { width: 1280, height: 800, deviceScaleFactor: 1, mobile: false });
    await overflowOk(send, 'prompt-1280');

    const opened = await send('Runtime.evaluate', {
      expression: `(() => {
        const input = document.querySelector('[name=pv-pass]');
        if (!input) return 'no-input';
        input.value = 'sample-only';
        input.form.requestSubmit();
        return 'submitted';
      })()`,
      returnByValue: true
    });
    if (opened.result.value !== 'submitted') fail('암호 칸을 찾지 못했어요: ' + opened.result.value);
    await waitText(send, '예시비누');
    await waitText(send, '예시 숫자예요');
    text = await cardText(send);
    if (text.includes('암호를 한 번만 넣어 주세요')) fail('연 뒤에도 암호 칸이 남아요');
    if (text.includes('가짜고객')) fail('이름이 초성으로 가려지지 않았어요');
    if (text.includes('이 모듈을 그리다 오류')) fail('카드 오류');
    const stored = await evalValue(send, `(() => {
      const key = JSON.parse(localStorage.getItem('eunjo-dashboard:pv-key') || 'null');
      const state = localStorage.getItem('ref-dashboard:v1') || '';
      return { hasKey: !!(key && key.key && key.salt && key.pass), passInState: state.includes('sample-only'), version: window.DASHBOARD_CONFIG.version };
    })()`);
    if (!stored.hasKey) fail('파생 키를 기억하지 않았어요');
    if (stored.passInState) fail('암호가 대시보드 백업 데이터에 들어갔어요');
    if (stored.version !== 9) fail('config.version 이 바뀌었어요: ' + stored.version);
    await shot(send, join(shots, '02-opened.png'));

    await navigate(page, send, base + '#/m/pv');
    await waitText(send, '예시 숫자예요');
    text = await cardText(send);
    if (text.includes('암호를 한 번만 넣어 주세요')) fail('다시 열었는데 암호를 또 물어요');
    if (!text.includes('예시비누')) fail('다시 열었는데 숫자가 없어요');
    await shot(send, join(shots, '03-reload-silent.png'));

    await evalValue(send, `location.hash = '#/home'`);
    await waitText(send, '예시비누');

    await evalValue(send, `location.hash = '#/m/pv'`);
    await waitText(send, '암호 지우기');
    await evalValue(send, `document.querySelector('[data-pv=forget]').click()`);
    await waitText(send, '암호를 한 번만 넣어 주세요');
    text = await cardText(send);
    if (!text.includes('예시비누')) fail('암호를 지웠더니 숫자가 사라졌어요');

    await evalValue(send, `(() => { const input = document.querySelector('[name=pv-pass]'); input.value = 'wrong-pass'; input.form.requestSubmit(); return true; })()`);
    await waitText(send, '암호가 맞지 않아요');
    text = await cardText(send);
    if (!text.includes('예시비누')) fail('틀린 암호 뒤에 숫자가 사라졌어요');
    await shot(send, join(shots, '04-wrong-pass.png'));

    await send('Network.setBlockedURLs', { urls: ['*pv.enc.json*'] });
    await reload(page, send);
    await waitText(send, '예시비누');
    text = await cardText(send);
    if (text.includes('암호를 한 번만 넣어 주세요')) fail('파일을 못 받아도 암호 칸이 다시 나와요');
    if (text.includes('이 모듈을 그리다 오류')) fail('파일을 못 받으니 카드가 깨졌어요');
    await shot(send, join(shots, '05-fallback.png'));

    await evalValue(send, `localStorage.clear()`);
    await reload(page, send);
    await waitText(send, '아직 이번 달 사람이 없어요');
    text = await cardText(send);
    if (text.includes('암호를 한 번만 넣어 주세요')) fail('파일이 없을 때 암호 칸이 나와요');
    if (text.includes('이 모듈을 그리다 오류')) fail('빈 카드가 깨졌어요');

    await send('Emulation.setDeviceMetricsOverride', { width: 390, height: 844, deviceScaleFactor: 2, mobile: true });
    await overflowOk(send, 'empty-390');
    console.log('pv browser check ok');
    console.log('shots ' + shots);
  } finally {
    try { if (page) page.close(); } catch (e) {}
    try { chrome.kill('SIGKILL'); } catch (e) {}
    server.close();
    await new Promise((r) => setTimeout(r, 300));
    try { rmSync(profile, { recursive: true, force: true }); } catch (e) {}
  }
}

async function waitJson(url) {
  const start = Date.now();
  while (Date.now() - start < 15000) {
    try {
      const res = await fetch(url);
      if (res.ok) return await res.json();
    } catch (e) {}
    await new Promise((r) => setTimeout(r, 200));
  }
  fail('chrome 디버거에 연결하지 못했어요');
}

async function putJson(url) {
  let res = await fetch(url, { method: 'PUT' });
  if (!res.ok) res = await fetch(url);
  if (!res.ok) fail('chrome 탭을 만들지 못했어요');
  return await res.json();
}

function withTimeout(promise, ms, label) {
  return Promise.race([
    promise,
    new Promise((_, reject) => setTimeout(() => reject(new Error('timeout ' + label)), ms))
  ]);
}

async function navigate(page, send, url) {
  const loaded = page.once('Page.frameStoppedLoading');
  const nav = await send('Page.navigate', { url });
  if (nav && nav.errorText) fail('navigate: ' + nav.errorText);
  await withTimeout(loaded, 15000, 'navigate');
}

async function reload(page, send) {
  const loaded = page.once('Page.frameStoppedLoading');
  await send('Page.reload', { ignoreCache: true });
  await withTimeout(loaded, 15000, 'reload');
}

async function evalValue(send, expression) {
  const res = await send('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true });
  if (res.exceptionDetails) fail(JSON.stringify(res.exceptionDetails).slice(0, 500));
  return res.result && res.result.value;
}

async function cardText(send) {
  return await evalValue(send, `(() => {
    const el = document.querySelector('[data-mod="pv"] .mod-body');
    return el ? el.innerText : '';
  })()`) || '';
}

async function waitText(send, needle) {
  const start = Date.now();
  let last = '';
  while (Date.now() - start < 20000) {
    last = await cardText(send);
    if (last.includes(needle)) return last;
    await new Promise((r) => setTimeout(r, 200));
  }
  fail('"' + needle + '" 을 기다리다 끝났어요\\n' + last.slice(0, 700));
}

async function overflowOk(send, label) {
  const box = await evalValue(send, `(() => {
    const card = document.querySelector('[data-mod="pv"]');
    const doc = document.documentElement;
    return { card: card ? card.scrollWidth - card.clientWidth : -1, doc: doc.scrollWidth - doc.clientWidth, w: window.innerWidth };
  })()`);
  if (!box || box.card > 2 || box.doc > 2) fail(label + ' 가로 넘침 ' + JSON.stringify(box));
}

async function shot(send, file) {
  const { writeFileSync } = await import('node:fs');
  const pic = await send('Page.captureScreenshot', { format: 'png' });
  writeFileSync(file, Buffer.from(pic.data, 'base64'));
}

main().catch((err) => {
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
