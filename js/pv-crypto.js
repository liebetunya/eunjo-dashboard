/* 이번달 점수 암호 형식. 브라우저(WebCrypto)와 tools/encrypt-pv.mjs 가 이 파일 하나만 써요.
 *
 * data/pv.enc.json
 * {
 *   "v": 1,
 *   "alg": "AES-256-GCM",
 *   "kdf": "PBKDF2-SHA256",
 *   "iter": 600000,
 *   "salt": "<base64, 16바이트>",
 *   "iv": "<base64, 12바이트>",
 *   "ct": "<base64, 암호문 뒤에 16바이트 인증 태그>"
 * }
 * 예시 파일만 "placeholder": true 를 가질 수 있어요. 이름·금액·날짜는 넣지 않아요.
 * 열쇠는 PBKDF2-SHA256(암호 UTF-8, salt, iter, 32바이트) → AES-256-GCM.
 */
(function (root, factory) {
  var api = factory();
  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') module.exports = api;
  if (typeof window !== 'undefined') window.PvCrypto = api;
  else if (root) root.PvCrypto = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  var FORMAT = {
    v: 1,
    alg: 'AES-256-GCM',
    kdf: 'PBKDF2-SHA256',
    iter: 600000,
    iterMin: 100000,
    iterMax: 1000000,
    saltBytes: 16,
    ivBytes: 12
  };

  function supported() {
    return typeof crypto !== 'undefined' && crypto.subtle && typeof TextEncoder !== 'undefined' && typeof TextDecoder !== 'undefined';
  }

  function bytesToB64(bytes) {
    var parts = [];
    var chunk = 8192;
    for (var i = 0; i < bytes.length; i += chunk) {
      var slice = bytes.subarray(i, Math.min(i + chunk, bytes.length));
      var bin = '';
      for (var j = 0; j < slice.length; j++) bin += String.fromCharCode(slice[j]);
      parts.push(bin);
    }
    return btoa(parts.join(''));
  }

  function b64ToBytes(b64) {
    var clean = String(b64 || '').replace(/\s+/g, '');
    if (!clean || /[^A-Za-z0-9+/=]/.test(clean)) throw new Error('b64');
    var bin = atob(clean);
    var out = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) out[i] = bin.charCodeAt(i);
    return out;
  }

  function readEnvelope(envelope) {
    var env = envelope || {};
    if (env.v !== FORMAT.v) throw new Error('version');
    if (env.alg != null && env.alg !== FORMAT.alg) throw new Error('alg');
    if (env.kdf != null && env.kdf !== FORMAT.kdf) throw new Error('kdf');
    var iter = env.iter;
    if (typeof iter !== 'number' || !isFinite(iter) || Math.floor(iter) !== iter) throw new Error('iter');
    if (iter < FORMAT.iterMin || iter > FORMAT.iterMax) throw new Error('iter');
    var salt = b64ToBytes(env.salt);
    var iv = b64ToBytes(env.iv);
    var ct = b64ToBytes(env.ct);
    if (salt.length !== FORMAT.saltBytes || iv.length !== FORMAT.ivBytes || ct.length < 17) throw new Error('size');
    return {
      iter: iter,
      salt: salt,
      iv: iv,
      ct: ct,
      saltB64: String(env.salt).replace(/\s+/g, ''),
      placeholder: env.placeholder === true
    };
  }

  function deriveKey(passphrase, salt, iterations, usages, extractable) {
    return crypto.subtle.importKey(
      'raw',
      new TextEncoder().encode(String(passphrase)),
      'PBKDF2',
      false,
      ['deriveKey']
    ).then(function (base) {
      return crypto.subtle.deriveKey(
        { name: 'PBKDF2', salt: salt, iterations: iterations, hash: 'SHA-256' },
        base,
        { name: 'AES-GCM', length: 256 },
        !!extractable,
        usages
      );
    });
  }

  function decryptJson(key, iv, ct) {
    return crypto.subtle.decrypt({ name: 'AES-GCM', iv: iv }, key, ct).then(function (buf) {
      return JSON.parse(new TextDecoder().decode(new Uint8Array(buf)));
    });
  }

  function openWithPassphrase(envelope, passphrase) {
    if (!supported()) return Promise.reject(new Error('unsupported'));
    if (typeof passphrase !== 'string' || !passphrase) return Promise.reject(new Error('passphrase'));
    var parsed;
    try { parsed = readEnvelope(envelope); } catch (e) { return Promise.reject(e); }
    return deriveKey(passphrase, parsed.salt, parsed.iter, ['decrypt'], true).then(function (key) {
      return crypto.subtle.exportKey('raw', key).then(function (raw) {
        return decryptJson(key, parsed.iv, parsed.ct).then(function (data) {
          return { data: data, keyB64: bytesToB64(new Uint8Array(raw)), salt: parsed.saltB64, placeholder: parsed.placeholder };
        });
      });
    });
  }

  function openWithRawKey(envelope, keyB64) {
    if (!supported()) return Promise.reject(new Error('unsupported'));
    var parsed, raw;
    try {
      parsed = readEnvelope(envelope);
      raw = b64ToBytes(keyB64);
    } catch (e) { return Promise.reject(e); }
    if (raw.length !== 32) return Promise.reject(new Error('key'));
    return crypto.subtle.importKey('raw', raw, { name: 'AES-GCM' }, false, ['decrypt']).then(function (key) {
      return decryptJson(key, parsed.iv, parsed.ct).then(function (data) {
        return { data: data, placeholder: parsed.placeholder };
      });
    });
  }

  function encryptEnvelope(data, passphrase, options) {
    if (!supported()) return Promise.reject(new Error('unsupported'));
    if (typeof passphrase !== 'string' || !passphrase) return Promise.reject(new Error('passphrase'));
    if (!data || typeof data !== 'object' || Array.isArray(data)) return Promise.reject(new Error('data'));
    var opts = options || {};
    var salt = crypto.getRandomValues(new Uint8Array(FORMAT.saltBytes));
    var iv = crypto.getRandomValues(new Uint8Array(FORMAT.ivBytes));
    return deriveKey(passphrase, salt, FORMAT.iter, ['encrypt'], false).then(function (key) {
      var plain = new TextEncoder().encode(JSON.stringify(data));
      return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, plain).then(function (buf) {
        var env = { v: FORMAT.v };
        if (opts.placeholder) env.placeholder = true;
        env.alg = FORMAT.alg;
        env.kdf = FORMAT.kdf;
        env.iter = FORMAT.iter;
        env.salt = bytesToB64(salt);
        env.iv = bytesToB64(iv);
        env.ct = bytesToB64(new Uint8Array(buf));
        return env;
      });
    });
  }

  return {
    FORMAT: FORMAT,
    supported: supported,
    encryptEnvelope: encryptEnvelope,
    openWithPassphrase: openWithPassphrase,
    openWithRawKey: openWithRawKey
  };
});
