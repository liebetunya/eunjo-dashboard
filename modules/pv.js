/* 이번 달 PV — 그룹 PV 목표, 스마트 오더(SOP)·장스오 회차, 다음 혜택.
 * 처음에는 비어 있어요. 카드에서 JSON을 가져오면 이 브라우저(localStorage)에만 저장돼요.
 * 화면의 고객 이름은 성을 두고 나머지 음절은 초성만 보여요.
 * 본인(이은조)과, 본인이 포함된 계정 표기(이은조 & …)는 그대로예요. * 로만 가려진 이름은 그대로 둬요.
 * 공개 저장소에는 고객 이름·번호·금액·PV·BV·회차를 넣지 마세요. */
(function () {
  var SELF = '이은조';
  var CHO = ['ㄱ', 'ㄲ', 'ㄴ', 'ㄷ', 'ㄸ', 'ㄹ', 'ㅁ', 'ㅂ', 'ㅃ', 'ㅅ', 'ㅆ', 'ㅇ', 'ㅈ', 'ㅉ', 'ㅊ', 'ㅋ', 'ㅌ', 'ㅍ', 'ㅎ'];
  var TWO = { '남궁': 1, '독고': 1, '선우': 1, '제갈': 1, '사공': 1, '서문': 1, '황보': 1, '동방': 1 };
  var NUTRI = [
    { cycle: 6, text: '50% 제품 할인' },
    { cycle: 12, text: '제품 무료 증정' },
    { cycle: 18, text: '제품 무료 증정' },
    { cycle: 24, text: '제품 무료 증정' }
  ];
  var ART = [
    { cycle: 6, text: '제품 무료 증정' },
    { cycle: 12, text: '제품 무료 증정' }
  ];
  var ACLIX = [
    { from: 2, to: 5, amount: 5000, nextAt: 6, nextAmount: 10000 },
    { from: 6, to: 11, amount: 10000, nextAt: 12, nextAmount: 15000 },
    { from: 12, to: 24, amount: 15000, nextAt: 0, nextAmount: 0 }
  ];
  /* 메모 문장 안의 제품·보통 말. 사람 이름이 아니에요. */
  var STOP = {};
  ('데일리 플러스 비젼 비전 파이토 에너지 뉴트리 비타민 푸로틴 트리플 확인됨 목록에 그룹에 그룹은 그룹의 달성률 따지지 자동결제 미결제 결제완료 즉시결제 없음 아래 이미 이번 해지 예상 고정 본인 거의 제품 무료 증정 할인 회차 시작 점수 반영 혜택 변경 참고 결정 선물 감사 장기 고객 주문 명의 실제 소비 구성 매달 안내 구간 적립 예정 스마트 브라우저 예시 공개 저장 목표 남은 현재 차기 개인 기준 합계 검산 완료 목록 그룹 합은 따짐 않음 아직 바로 고치 추가 삭제 가져 내기 파일 내용 화면 초성 본인확인 확인전 추정 순서 금액 결제일 시작월 회차분 장스오 오더 리필 액션 히알 무료증 제품무료 할인율').split(' ').forEach(function (w) { if (w) STOP[w] = 1; });

  var ui = { edit: '' };

  function clean(v) { return String(v == null ? '' : v).trim(); }
  function money(v) { var n = Number(v); return isFinite(n) ? Math.round(n) : 0; }
  function fmt(n) { return Math.round(Number(n) || 0).toLocaleString('ko-KR'); }
  function isSyllable(ch) { var c = ch.charCodeAt(0); return c >= 0xAC00 && c <= 0xD7A3; }
  function choseongOf(ch) {
    var c = ch.charCodeAt(0);
    if (c < 0xAC00 || c > 0xD7A3) return ch;
    return CHO[Math.floor((c - 0xAC00) / 588)];
  }
  function isMaskedAlready(s) { return /[*]|[ㄱ-ㅎㅏ-ㅣ]/.test(s); }
  function maskSyllableName(name) {
    if (!name || name === SELF) return name;
    if (isMaskedAlready(name)) return name;
    var i, chars = [];
    for (i = 0; i < name.length; i++) chars.push(name.charAt(i));
    for (i = 0; i < chars.length; i++) if (!isSyllable(chars[i])) return name;
    if (chars.length < 2) return name;
    var sur = (chars.length > 2 && TWO[chars[0] + chars[1]]) ? 2 : 1;
    if (chars.length <= sur) return name;
    var head = '', tail = '';
    for (i = 0; i < sur; i++) head += chars[i];
    for (i = sur; i < chars.length; i++) tail += choseongOf(chars[i]);
    return head + tail;
  }
  function maskPerson(raw) {
    var s = clean(raw);
    if (!s) return '';
    if (s === SELF) return s;
    if (s.indexOf('&') >= 0) {
      var parts = s.split(/\s*&\s*/);
      var keep = false;
      for (var p = 0; p < parts.length; p++) if (clean(parts[p]) === SELF) keep = true;
      if (keep) return s;
      var out = [];
      for (var q = 0; q < parts.length; q++) out.push(maskPerson(parts[q]));
      return out.join(' & ');
    }
    var name = s, note = '';
    var pm = /^(.*?)(\s*\([^)]*\))\s*$/.exec(s);
    if (pm && clean(pm[1])) { name = clean(pm[1]); note = ' ' + clean(pm[2]); }
    if (isMaskedAlready(name)) return name + note;
    var bits = name.split(/\s+/), masked = [], changed = false;
    for (var i = 0; i < bits.length; i++) {
      var m = maskSyllableName(bits[i]);
      if (m !== bits[i]) changed = true;
      masked.push(m);
    }
    if (!changed && bits.length > 1) return s;
    return masked.join(' ') + note;
  }
  function showName(row) {
    if (!row) return '';
    if (typeof row === 'string') return maskPerson(row);
    var display = clean(row.display);
    var person = clean(row.person);
    if (display && (isMaskedAlready(display) || display === SELF || (display.indexOf('&') >= 0 && display.indexOf(SELF) >= 0))) return display;
    if (display && display !== person && !looksFull(display)) return display;
    return maskPerson(person || display);
  }
  function looksFull(s) {
    if (!s || isMaskedAlready(s) || s === SELF) return false;
    var n = 0;
    for (var i = 0; i < s.length; i++) if (isSyllable(s.charAt(i))) n++; else return false;
    return n >= 2;
  }
  function nameMap(d) {
    var map = {};
    function add(full) {
      var p = clean(String(full || '').replace(/\s*\([^)]*\)\s*$/, ''));
      if (!p || p === SELF || isMaskedAlready(p)) return;
      map[p] = maskPerson(p);
    }
    function walk(list) {
      (list || []).forEach(function (r) { add(r.person); add(r.actualConsumer); add(r.upline); });
    }
    walk(d.sop); walk(d.jangso); walk(d.other); walk(d.cancelled);
    return map;
  }
  function maskFreeText(text, map) {
    var out = String(text || '');
    var keys = [];
    if (map) for (var k in map) if (Object.prototype.hasOwnProperty.call(map, k) && k && k !== SELF) keys.push(k);
    keys.sort(function (a, b) { return b.length - a.length; });
    for (var i = 0; i < keys.length; i++) out = out.split(keys[i]).join(map[keys[i]]);
    out = out.replace(/[가-힣]{3}/g, function (word, idx, all) {
      var prev = idx > 0 ? all.charAt(idx - 1) : '';
      var next = all.charAt(idx + 3) || '';
      if (/[가-힣]/.test(prev) || /[가-힣]/.test(next)) return word;
      if (word === SELF || STOP[word]) return word;
      return maskSyllableName(word);
    });
    return out;
  }
  function addMonths(ym, delta) {
    var m = /^(\d{4})-(\d{2})$/.exec(ym || '');
    if (!m) return '';
    var idx = (Number(m[1]) * 12 + (Number(m[2]) - 1)) + (Number(delta) || 0);
    var y = Math.floor(idx / 12), mo = idx % 12 + 1;
    if (idx < 0) return '';
    return y + '-' + (mo < 10 ? '0' : '') + mo;
  }
  function monthOf(v) {
    var m = /^(\d{4})-(\d{2})$/.exec(clean(v));
    if (!m) return '';
    var mo = Number(m[2]);
    if (mo < 1 || mo > 12) return '';
    return m[1] + '-' + (mo < 10 ? '0' : '') + mo;
  }
  function ymLabel(ym) {
    var m = /^(\d{4})-(\d{2})$/.exec(ym || '');
    if (!m) return '';
    return Number(m[1]) + '년 ' + Number(m[2]) + '월';
  }
  function koDay(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso || '');
    if (!m) return '';
    return Number(m[2]) + '월 ' + Number(m[3]) + '일';
  }
  function pctText(part, whole) {
    if (!whole) return '';
    var s = (Math.round(part / whole * 1000) / 10).toFixed(1);
    if (s.slice(-2) === '.0') s = s.slice(0, -2);
    return s + '%';
  }
  function rulesFor(kind) {
    var k = String(kind || '');
    if (k.indexOf('아티스트리') >= 0) return ART;
    if (k.indexOf('뉴트리') >= 0) return NUTRI;
    return null;
  }
  function nextSop(row) {
    var rules = rulesFor(row.kind);
    var cycle = Number(row.cycle) || 0;
    if (!rules || !cycle || !monthOf(row.started)) return null;
    var hit = null;
    for (var i = 0; i < rules.length; i++) if (rules[i].cycle >= cycle) { hit = rules[i]; break; }
    if (!hit) return { done: true };
    return { cycle: hit.cycle, text: hit.text, month: addMonths(row.started, hit.cycle - 1), kind: row.kind.indexOf('아티스트리') >= 0 ? '아티스트리' : '뉴트리라이트' };
  }
  function aclixInfo(row) {
    var c = Number(row.cycle) || 0;
    if (c > 24) return { amount: null, label: '24회차를 넘어 안내가 없어요', nextMonth: '', nextAmount: 0, nextCycle: 0 };
    if (c < 2) {
      return { amount: 0, label: '2회차부터 적립', nextMonth: monthOf(row.started) ? addMonths(row.started, 1) : '', nextAmount: 5000, nextCycle: 2, from: 0, to: 0 };
    }
    var cur = null;
    for (var i = 0; i < ACLIX.length; i++) if (c >= ACLIX[i].from && c <= ACLIX[i].to) cur = ACLIX[i];
    if (!cur) return { amount: 0, label: '', nextMonth: '', nextAmount: 0, nextCycle: 0 };
    return {
      amount: cur.amount, from: cur.from, to: cur.to,
      nextCycle: cur.nextAt || 0,
      nextAmount: cur.nextAmount || 0,
      nextMonth: cur.nextAt && monthOf(row.started) ? addMonths(row.started, cur.nextAt - 1) : ''
    };
  }
  function upcoming(d) {
    var out = [];
    (d.sop || []).forEach(function (r) {
      var b = nextSop(r);
      if (!b || b.done || !b.month) return;
      out.push({ month: b.month, cycle: b.cycle, text: b.text, kind: b.kind, product: r.product || '', name: showName(r) });
    });
    out.sort(function (a, b) {
      if (a.month !== b.month) return a.month < b.month ? -1 : 1;
      if (a.cycle !== b.cycle) return a.cycle - b.cycle;
      return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
    });
    return out;
  }
  function inferInScore(raw) {
    if (raw && typeof raw.inScore === 'boolean') return raw.inScore;
    if (raw && typeof raw.inGroup === 'boolean') return raw.inGroup;
    var status = clean(raw && raw.status);
    var blob = status + ' ' + clean(raw && raw.note);
    if (status && status.indexOf('미결제') >= 0) return false;
    if (/완료|이미 점수|점수에|그룹에 듦|이미 그룹/.test(blob)) return true;
    return false;
  }
  function scored(r) { return typeof r.inScore === 'boolean' ? r.inScore : inferInScore(r); }
  function nid(prefix) { return prefix + '-' + Math.random().toString(36).slice(2, 8); }
  function clampDay(v) { var n = money(v); return n >= 1 && n <= 31 ? n : 0; }
  function bvOf(v) { if (v == null || v === '') return null; var n = Number(v); return isFinite(n) ? Math.round(n) : null; }
  function rowFrom(raw, kind) {
    raw = raw || {};
    var person = clean(raw.person);
    var display = clean(raw.display);
    if (!display || looksFull(display)) display = maskPerson(person);
    if (display === person && maskPerson(person) !== person) display = maskPerson(person);
    return {
      id: clean(raw.id) || nid(kind),
      person: person,
      display: display || maskPerson(person),
      product: clean(raw.product),
      kind: clean(raw.kind),
      cycle: Math.max(0, money(raw.cycle || raw.wasCycle)),
      started: monthOf(raw.started),
      payDay: clampDay(raw.payDay),
      status: clean(raw.status),
      inScore: inferInScore(raw),
      amount: Math.max(0, money(raw.amount)),
      pv: Math.max(0, money(raw.pv)),
      bv: bvOf(raw.bv),
      actualConsumer: clean(raw.actualConsumer),
      upline: clean(raw.upline),
      note: clean(raw.note),
      wasCycle: Math.max(0, money(raw.wasCycle)),
      color: knownTone(raw.color)
    };
  }
  function groupsFrom(list) {
    if (!Array.isArray(list)) return [];
    return list.map(function (g) {
      g = g || {};
      var leader = clean(g.leader);
      var display = clean(g.display);
      if (!display || looksFull(display)) display = maskPerson(leader);
      var members = [];
      (Array.isArray(g.members) ? g.members : []).forEach(function (m) {
        var name = clean(m);
        if (name) members.push(name);
      });
      return { id: clean(g.id), leader: leader, display: display || maskPerson(leader), members: members };
    });
  }
  function groupScreenName(g) {
    var display = clean(g && g.display);
    if (display && (isMaskedAlready(display) || display === SELF || display.indexOf(SELF) >= 0)) return display;
    var leader = clean(g && g.leader);
    if (leader === SELF) return SELF;
    return maskPerson(leader || display);
  }
  function emptyHome() { return { asOf: '', abo: '', personalPv: 0, personalBv: 0, groupPv: 0, groupBv: 0, note: '' }; }
  function ensure(d) {
    d = d || {};
    if (!d.homepage) d.homepage = emptyHome();
    var home = d.homepage;
    if (home.asOf == null) home.asOf = '';
    if (home.abo == null) home.abo = '';
    if (home.note == null) home.note = '';
    ['personalPv', 'personalBv', 'groupPv', 'groupBv'].forEach(function (k) { if (home[k] == null || home[k] === '') home[k] = 0; });
    if (!Array.isArray(d.sop)) d.sop = [];
    if (!Array.isArray(d.jangso)) d.jangso = [];
    if (!Array.isArray(d.other)) d.other = [];
    if (!Array.isArray(d.cancelled)) d.cancelled = [];
    if (!Array.isArray(d.groups)) d.groups = [];
    if (d.goalPv == null || d.goalPv === '') d.goalPv = 0;
    if (!d.month) d.month = '';
    if (!d.updated) d.updated = '';
    return d;
  }
  function normalizeImport(j) {
    j = j || {};
    var home = j.homepage || {};
    var d = {
      updated: clean(j.updated),
      month: monthOf(j.month),
      goalPv: Math.max(0, money(j.goalPv)),
      homepage: {
        asOf: clean(home.asOf),
        abo: clean(home.abo),
        personalPv: Math.max(0, money(home.personalPv)),
        personalBv: Math.max(0, money(home.personalBv)),
        groupPv: Math.max(0, money(home.groupPv)),
        groupBv: Math.max(0, money(home.groupBv)),
        note: clean(home.note)
      },
      sop: (j.sop || []).map(function (r) { return rowFrom(r, 'sop'); }),
      jangso: (j.jangso || []).map(function (r) { return rowFrom(r, 'jangso'); }),
      other: (j.otherPurchases || j.other || []).map(function (r) { return rowFrom(r, 'other'); }),
      cancelled: (j.cancelledThisMonth || j.cancelled || []).map(function (r) { return rowFrom(r, 'cancelled'); }),
      groups: groupsFrom(j.groups)
    };
    return d;
  }
  function groupTotals(d) {
    d = ensure(d);
    var defined = (d.groups || []).map(function (g) {
      return { name: groupScreenName(g), now: 0, pending: 0 };
    });
    var index = {};
    (d.groups || []).forEach(function (g, i) {
      (g.members || []).forEach(function (name) { if (!Object.prototype.hasOwnProperty.call(index, name)) index[name] = i; });
      if (g.leader && !Object.prototype.hasOwnProperty.call(index, g.leader)) index[g.leader] = i;
    });
    var rest = { name: SELF, now: 0, pending: 0 };
    function bucket(person) {
      if (Object.prototype.hasOwnProperty.call(index, person)) return defined[index[person]];
      return rest;
    }
    function take(rows) {
      (rows || []).forEach(function (r) {
        var b = bucket(clean(r.person));
        var pv = Math.max(0, money(r.pv));
        if (scored(r)) b.now += pv;
        else b.pending += pv;
      });
    }
    take(d.sop);
    take(d.jangso);
    take(d.other);
    var all = defined.concat([rest]);
    all.forEach(function (g) { g.expected = g.now + g.pending; });
    return all;
  }
  function isPvFile(j) {
    if (!j || typeof j !== 'object' || Array.isArray(j)) return false;
    if (Array.isArray(j.layout) && j.sop == null && j.homepage == null && j.goalPv == null) return false;
    return j.sop != null || j.jangso != null || j.otherPurchases != null || j.other != null || j.homepage != null || j.goalPv != null || j.cancelledThisMonth != null;
  }
  function isEmptyData(d) {
    d = d || {};
    var home = d.homepage || {};
    return !(d.sop && d.sop.length) && !(d.jangso && d.jangso.length) && !(d.other && d.other.length) && !(d.cancelled && d.cancelled.length) && !money(d.goalPv) && !money(home.groupPv) && !money(home.personalPv);
  }
  function add(a, b) { return a + b; }
  function pvOf(r) { return Math.max(0, money(r.pv)); }
  function amountOf(r) { return Math.max(0, money(r.amount)); }
  function summarize(d) {
    d = ensure(d);
    function sum(rows, fn) { return (rows || []).reduce(function (a, r) { return a + fn(r); }, 0); }
    function bvSum(rows, onlyScore) {
      var n = 0, missing = 0;
      (rows || []).forEach(function (r) {
        if (onlyScore && !scored(r)) return;
        if (r.bv == null || r.bv === '') { missing++; return; }
        n += money(r.bv);
      });
      return { sum: n, missing: missing };
    }
    var sopPv = sum(d.sop, pvOf), jangsoPv = sum(d.jangso, pvOf), otherPv = sum(d.other, pvOf);
    var sopAmount = sum(d.sop, amountOf), jangsoAmount = sum(d.jangso, amountOf), otherAmount = sum(d.other, amountOf);
    var sopBv = bvSum(d.sop, false);
    var pending = function (r) { return !scored(r); };
    var counted = function (r) { return !!scored(r); };
    var pendingPv = sum(d.sop.filter(pending), pvOf) + sum(d.jangso.filter(pending), pvOf) + sum(d.other.filter(pending), pvOf);
    var countedPv = sum(d.sop.filter(counted), pvOf) + sum(d.jangso.filter(counted), pvOf) + sum(d.other.filter(counted), pvOf);
    var countedBv = bvSum([].concat(d.sop, d.jangso, d.other), true);
    var groupPv = money(d.homepage.groupPv), groupBv = money(d.homepage.groupBv), goal = money(d.goalPv);
    var allPv = sopPv + jangsoPv + otherPv;
    var expected = groupPv + pendingPv;
    return {
      sopPv: sopPv, jangsoPv: jangsoPv, otherPv: otherPv, allPv: allPv,
      sopAmount: sopAmount, jangsoAmount: jangsoAmount, otherAmount: otherAmount,
      sopBv: sopBv.sum, sopBvMissing: sopBv.missing,
      pendingPv: pendingPv, countedPv: countedPv, countedBv: countedBv.sum, countedBvMissing: countedBv.missing,
      groupPv: groupPv, groupBv: groupBv, goal: goal, expected: expected,
      gapNow: goal ? goal - groupPv : null, gapExpected: goal ? goal - expected : null
    };
  }
  function splitCheck(rows, fn) {
    var vals = (rows || []).map(fn);
    var a = vals.reduce(add, 0);
    var half = Math.ceil(vals.length / 2);
    var b = vals.slice(0, half).reduce(add, 0) + vals.slice(half).reduce(add, 0);
    return { ok: a === b, total: a, half: half, rest: vals.length - half, other: b };
  }
  function audit(d) {
    d = ensure(d);
    var s = summarize(d);
    var checks = [];
    function pushSplit(rows, fn, label) {
      if (!rows.length) return;
      var c = splitCheck(rows, fn);
      checks.push({ ok: c.ok, text: label + ' ' + fmt(c.total) + ' = 앞 ' + c.half + '줄 + 뒤 ' + c.rest + '줄 ' + fmt(c.other) });
    }
    pushSplit(d.sop, pvOf, 'SOP PV');
    pushSplit(d.sop, amountOf, 'SOP 금액');
    pushSplit(d.jangso, pvOf, '장스오 PV');
    pushSplit(d.jangso, amountOf, '장스오 금액');
    pushSplit(d.other, pvOf, '기타 PV');
    checks.push({ ok: s.countedPv === s.groupPv, text: '점수에 반영된 PV ' + fmt(s.countedPv) + ' = 홈페이지 그룹 PV ' + fmt(s.groupPv) });
    checks.push({ ok: s.countedBv === s.groupBv, text: '점수에 반영된 BV ' + fmt(s.countedBv) + ' = 홈페이지 그룹 BV ' + fmt(s.groupBv) + (s.countedBvMissing ? ' · BV가 비어 있는 반영 줄 ' + s.countedBvMissing + '개' : '') });
    checks.push({ ok: s.expected === s.groupPv + s.pendingPv && s.expected === s.allPv, text: '예상 그룹 PV ' + fmt(s.expected) + ' = 그룹 ' + fmt(s.groupPv) + ' + 아직 없는 PV ' + fmt(s.pendingPv) + ' = 전체 줄 PV ' + fmt(s.allPv) });
    var ok = true;
    for (var i = 0; i < checks.length; i++) if (!checks[i].ok) ok = false;
    return { ok: ok, checks: checks, sum: s };
  }
  function differs(row) {
    var a = clean(row.actualConsumer), p = clean(row.person);
    return !!(a && p && a !== p);
  }
  function keepName(typed, storedPerson, storedDisplay) {
    var t = clean(typed);
    if (!t) return { person: '', display: '' };
    var stored = clean(storedPerson);
    var shown = clean(storedDisplay) || (stored ? maskPerson(stored) : '');
    if (stored && (t === shown || t === maskPerson(stored) || t === stored)) {
      var display = shown && !looksFull(shown) ? shown : maskPerson(stored);
      if (stored === SELF || (stored.indexOf('&') >= 0 && stored.indexOf(SELF) >= 0)) display = stored;
      if (clean(storedDisplay) === SELF) display = SELF;
      return { person: stored, display: display || maskPerson(stored) };
    }
    var display2 = maskPerson(t);
    if (t === SELF || (t.indexOf('&') >= 0 && t.indexOf(SELF) >= 0)) display2 = t;
    return { person: t, display: display2 };
  }
  function keepText(typed, stored, map) {
    var t = clean(typed);
    var orig = stored == null ? '' : String(stored);
    if (t === clean(maskFreeText(orig, map))) return orig;
    return t;
  }
  function findRow(d, kind, id) {
    var list = kind === 'sop' ? d.sop : kind === 'jangso' ? d.jangso : kind === 'other' ? d.other : kind === 'cancelled' ? d.cancelled : null;
    if (!list) return null;
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return { list: list, index: i, row: list[i] };
    return null;
  }
  function inputVal(fm, name) {
    var el = fm.elements.namedItem(name);
    return el ? el.value : '';
  }
  function checked(fm, name) {
    var el = fm.elements.namedItem(name);
    return !!(el && el.checked);
  }

  var TONE_STYLE = {
    pink: 'background:#FDE8F3;color:#8E245C',
    blue: 'background:#EAF3FF;color:#0F62D6',
    green: 'background:#E6F4EE;color:#0E7A54',
    yellow: 'background:#FFF4E0;color:#A86400'
  };
  var PINK_NAME = { '이은조': 1, '이ㄷㅎ': 1, '이ㅁㄹ': 1 };
  var BLUE_NAME = { '김ㅅㅇ': 1, '김ㅁㅅ': 1, '이ㅁㅂ': 1 };
  var GREEN_NAME = { '장ㅎㅈ': 1 };
  function knownTone(color) {
    var c = clean(color);
    var low = c.toLowerCase();
    if (c === '분홍' || low === 'pink') return 'pink';
    if (c === '파랑' || low === 'blue') return 'blue';
    if (c === '초록' || low === 'green') return 'green';
    if (c === '노랑' || low === 'yellow') return 'yellow';
    return '';
  }
  function toneKey(name) {
    var n = clean(name);
    if (n === '이은조' || (n && n.indexOf('이은조') >= 0)) return 'pink';
    if (PINK_NAME[n]) return 'pink';
    if (BLUE_NAME[n]) return 'blue';
    if (GREEN_NAME[n]) return 'green';
    return 'yellow';
  }
  function avatarStyle(name, color) {
    return TONE_STYLE[knownTone(color) || toneKey(name)] || TONE_STYLE.yellow;
  }
  function peopleBoards(d) {
    d = ensure(d);
    var map = {}, list = [];
    function touch(r) {
      var key = clean(r.person) || showName(r) || ('row-' + (r.id || list.length));
      if (!map[key]) {
        map[key] = { key: key, name: showName(r), rows: [], amount: 0, pv: 0, next: null, consumer: '', color: '' };
        list.push(map[key]);
      }
      return map[key];
    }
    function pushRow(kind, r) {
      var g = touch(r);
      g.rows.push({ kind: kind, row: r });
      g.amount += Math.max(0, money(r.amount));
      g.pv += Math.max(0, money(r.pv));
      if (differs(r) && !g.consumer) g.consumer = maskPerson(r.actualConsumer);
      if (!g.color && r.color) g.color = r.color;
      if (kind !== 'sop') return;
      var b = nextSop(r);
      if (!b || b.done || !b.month) return;
      var cur = g.next;
      if (!cur || b.month < cur.month || (b.month === cur.month && b.cycle < cur.cycle)) {
        g.next = { month: b.month, cycle: b.cycle, text: b.text, product: r.product || '' };
      }
    }
    (d.sop || []).forEach(function (r) { pushRow('sop', r); });
    (d.jangso || []).forEach(function (r) { pushRow('jangso', r); });
    (d.other || []).forEach(function (r) { pushRow('other', r); });
    var toneRank = { pink: 0, blue: 1, green: 2, yellow: 3 };
    list.sort(function (a, b) {
      var ar = toneRank[a.color || toneKey(a.name)];
      var br = toneRank[b.color || toneKey(b.name)];
      if (ar == null) ar = 3;
      if (br == null) br = 3;
      if (ar !== br) return ar - br;
      var aHas = a.next ? 0 : 1, bHas = b.next ? 0 : 1;
      if (aHas !== bHas) return aHas - bHas;
      var am = a.next ? a.next.month : '9999-99', bm = b.next ? b.next.month : '9999-99';
      if (am !== bm) return am < bm ? -1 : 1;
      var ac = a.next ? a.next.cycle : 999, bc = b.next ? b.next.cycle : 999;
      if (ac !== bc) return ac - bc;
      if (a.name !== b.name) return a.name < b.name ? -1 : 1;
      return 0;
    });
    return list;
  }
  function faceFigures(g, h) {
    var html = '<p class="pv-card-price">';
    if (g.amount > 0) html += '<b>' + h(fmt(g.amount) + '원') + '</b>';
    if (g.pv > 0) html += '<span>PV ' + h(fmt(g.pv)) + '</span>';
    if (!(g.amount > 0) && !(g.pv > 0)) html += '<b>—</b>';
    return html + '</p>';
  }
  function faceNext(g) {
    if (g.next) return ymLabel(g.next.month) + ' · ' + g.next.cycle + '회차 ' + g.next.text;
    var aclix = 0, jang = 0, i;
    for (i = 0; i < g.rows.length; i++) {
      if (g.rows[i].kind !== 'jangso') continue;
      jang++;
      var info = aclixInfo(g.rows[i].row);
      if (info.amount > aclix) aclix = info.amount;
    }
    if (jang) return '장스오 · A Cliks ' + (aclix ? fmt(aclix) + '원' : '안내 없음');
    return '자동결제 외 구매';
  }
  function groupEditing(g) {
    for (var i = 0; i < g.rows.length; i++) if (ui.edit === g.rows[i].kind + ':' + g.rows[i].row.id) return true;
    return false;
  }

  function viewHtml(d, h) {
    d = ensure(d);
    var s = summarize(d);
    var report = audit(d);
    var map = nameMap(d);
    var people = peopleBoards(d);
    var goal = s.goal, group = s.groupPv;
    var pct = pctText(group, goal);
    var bar = goal ? Math.max(0, Math.min(100, group / goal * 100)) : 0;
    var asOf = koDay(d.homepage.asOf);
    var month = ymLabel(d.month);
    var empty = isEmptyData(d);
    var tools = '<div class="pv-actions"><label class="btn small primary">JSON 가져오기<input type="file" accept="application/json,.json" data-pv-file hidden></label><button type="button" class="btn small" data-pv="export">이 카드 JSON 내보내기</button></div>';
    var html = '';
    html += '<div class="pv-sum" aria-label="이번 달 PV 요약"><div><span>지금 그룹</span><b>' + fmt(group) + '<small>PV</small></b></div>';
    html += '<div><span>목표' + (pct ? ' ' + h(pct) : '') + '</span><b>' + (goal ? fmt(goal) : '—') + '</b></div>';
    html += '<div><span>예상</span><b>' + fmt(s.expected) + '<small>PV</small></b></div></div>';
    if (goal) html += '<div class="progress" style="margin-top:8px" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(bar) + '" aria-label="목표 대비 ' + h(pct) + '"><i style="width:' + bar + '%"></i></div>';
    html += '<p class="pv-sum-note">' + h((month ? month + ' · ' : '') + (asOf ? asOf + ' 기준' : '')) + (goal ? ' · 목표까지 ' + fmt(s.gapNow) + ' PV' : '목표를 적으면 대비가 나와요.') + (clean(d.homepage.abo) ? ' · ' + h(maskPerson(d.homepage.abo)) : '') + '</p>';
    if (!empty && d.groups.length) html += groupHtml(groupTotals(d), h);
    html += tools;
    if (empty) {
      html += '<p class="data-note">「JSON 가져오기」로 이번 달 파일을 고르면 사람 카드가 채워져요. 숫자를 바꾸려면 파일을 다시 가져오세요.</p>';
      html += '<p class="empty">아직 이번 달 사람이 없어요.</p>';
    } else {
      html += '<div class="pv-grid">' + people.map(function (g) { return personCard(g, h); }).join('') + '</div>';
      html += '<p class="pv-sum-note">분홍 나 · 파랑 가족 · 초록 나와 직접 연결된 소비자 · 노랑 나와 연결된 사업자와 그 소비자. 같은 색 안에서는 다음 SOP 혜택이 가까운 순이에요.</p>';
      html += '<p class="small ' + (report.ok ? 'check-ok' : 'check-bad') + '">' + (report.ok ? '✓ 검산 맞음' : '✗ 검산 안 맞음') + ' · 예상 ' + fmt(s.expected) + ' = 그룹 ' + fmt(s.groupPv) + ' + 아직 없는 PV</p>';
      if (d.cancelled.length) {
        html += '<p class="pv-sum-note">이번 달 해지 · 예상에서 제외 · ' + d.cancelled.map(function (r) {
          return h(showName(r)) + ' ' + h(r.product || '') + (r.wasCycle || r.cycle ? ' ' + (r.wasCycle || r.cycle) + '회차' : '');
        }).join(' · ') + '</p>';
      }
    }
    return html;
  }
  function groupHtml(rows, h) {
    var html = '<div class="pv-groups"><p class="pv-sum-note">그룹 PV는 동그라미 색과 다른 기준이에요. 지금은 이미 점수에 든 PV, 예상은 남은 결제까지 더한 값이에요.</p>';
    html += '<div class="pv-grow pv-grow-head"><span>그룹</span><span>지금</span><span>결제되면</span></div>';
    rows.forEach(function (g) {
      html += '<div class="pv-grow"><b>' + h(g.name) + '</b><span>' + fmt(g.now) + '</span><span>' + fmt(g.expected) + '</span></div>';
    });
    return html + '</div>';
  }

  function orderTitle(kind, r) {
    if (kind === 'jangso') return '장스오';
    if (r.product) return r.product;
    if (kind === 'other') return '기타 구매';
    return '주문';
  }
  function cycleFace(g, h) {
    var html = '<ul class="pv-cycles">';
    g.rows.forEach(function (item) {
      var cycle = Number(item.row.cycle) || 0;
      html += '<li><span>' + h(orderTitle(item.kind, item.row)) + '</span>';
      if (cycle) html += '<b>' + cycle + '회차</b>';
      html += '</li>';
    });
    return html + '</ul>';
  }
  function personCard(g, h) {
    var html = '<article class="pv-card"><div class="pv-avatar" style="' + avatarStyle(g.name, g.color) + '">' + h(g.name) + '</div>';
    html += faceFigures(g, h);
    html += cycleFace(g, h);
    html += '<p class="pv-card-next">' + h(faceNext(g)) + '</p>';
    return html + '</article>';
  }

  function orderLine(kind, r, h, map) {
    if (ui.edit === kind + ':' + r.id) return formHtml(h, 'edit', kind, r, false, map);
    var benefit = kind === 'sop' ? nextSop(r) : null;
    var ax = kind === 'jangso' ? aclixInfo(r) : null;
    var html = '<div class="pv-line"><strong>' + h(r.product || (kind === 'jangso' ? '장스오' : kind === 'other' ? '기타 구매' : '주문')) + '</strong>';
    html += '<span>';
    if (Number(r.cycle)) html += Number(r.cycle) + '회차 · ';
    if (r.payDay) html += '결제일 ' + Number(r.payDay) + '일 · ';
    if (r.status) html += h(r.status);
    html += '</span>';
    html += '<span>';
    if (r.amount) html += fmt(r.amount) + '원 · ';
    html += 'PV ' + fmt(r.pv);
    html += ' · BV ' + (r.bv == null || r.bv === '' ? '—' : fmt(r.bv));
    if (ax && ax.amount) html += ' · A Cliks ' + fmt(ax.amount) + '원';
    html += '</span>';
    if (benefit && benefit.month) html += '<span>' + h(ymLabel(benefit.month)) + ' · ' + benefit.cycle + '회차 ' + h(benefit.text) + '</span>';
    if (r.note) html += '<span>' + h(maskFreeText(r.note, map)) + '</span>';
    html += '<div class="pv-actions"><button type="button" class="btn small" data-pv="edit" data-kind="' + kind + '" data-id="' + h(r.id) + '">고치기</button>';
    if (kind === 'sop' || kind === 'jangso') html += '<button type="button" class="btn small" data-pv="cancel" data-kind="' + kind + '" data-id="' + h(r.id) + '">해지</button>';
    html += '<button type="button" class="btn small danger" data-pv="drop" data-kind="' + kind + '" data-id="' + h(r.id) + '">빼기</button></div></div>';
    return html;
  }

  function formHtml(h, mode, kind, r, isAdd, map) {
    var showPerson = isAdd ? '' : showName(r);
    var showActual = (!isAdd && differs(r)) ? maskPerson(r.actualConsumer) : '';
    var showUp = !isAdd && r.upline ? maskPerson(r.upline) : '';
    var showNote = !isAdd && r.note ? maskFreeText(r.note, map || {}) : '';
    var html = '<form class="pv-form" data-pv-form="' + mode + '" data-kind="' + h(kind) + '" data-id="' + h(r.id || '') + '">';
    if (isAdd) {
      html += '<label>구분<select name="kindPick"><option value="sop">스마트 오더 SOP</option><option value="jangso">장스오</option><option value="other">자동결제 외 구매</option></select></label>';
    }
    html += '<label>이름<input name="person" maxlength="40" autocomplete="off" value="' + h(showPerson) + '" placeholder="이름" required></label>';
    html += '<label>제품<input name="product" maxlength="80" value="' + h(r.product || '') + '" placeholder="제품"></label>';
    if (isAdd || kind === 'sop') {
      html += '<label>SOP 종류<select name="kind"><option value="뉴트리라이트"' + ((r.kind || '뉴트리라이트').indexOf('아티스트리') < 0 ? ' selected' : '') + '>뉴트리라이트</option><option value="아티스트리"' + ((r.kind || '').indexOf('아티스트리') >= 0 ? ' selected' : '') + '>아티스트리</option></select></label>';
    }
    html += '<label>이번 달 회차<input name="cycle" type="number" min="0" max="120" step="1" value="' + (r.cycle ? h(String(r.cycle)) : '') + '"></label>';
    html += '<label>시작월<input name="started" type="month" value="' + h(r.started || '') + '"></label>';
    html += '<label>결제일<input name="payDay" type="number" min="1" max="31" step="1" value="' + (r.payDay ? h(String(r.payDay)) : '') + '" placeholder="일"></label>';
    html += '<label>결제 상태<input name="status" maxlength="40" value="' + h(r.status || '') + '" placeholder="미결제"></label>';
    html += '<label>금액(원)<input name="amount" type="number" min="0" step="1" value="' + (r.amount ? h(String(r.amount)) : '') + '"></label>';
    html += '<label>PV<input name="pv" type="number" min="0" step="1" value="' + (r.pv ? h(String(r.pv)) : '') + '"></label>';
    html += '<label>BV<input name="bv" type="number" min="0" step="1" value="' + (r.bv == null || r.bv === '' ? '' : h(String(r.bv))) + '" placeholder="없으면 비움"></label>';
    html += '<label>실제 소비<input name="actual" maxlength="40" autocomplete="off" value="' + h(showActual) + '" placeholder="주문자와 같으면 비움"></label>';
    html += '<label>상위<input name="upline" maxlength="40" autocomplete="off" value="' + h(showUp) + '"></label>';
    html += '<label class="wide">메모<input name="note" maxlength="200" value="' + h(showNote) + '"></label>';
    html += '<label class="inline wide"><input type="checkbox" name="inScore"' + (r.inScore ? ' checked' : '') + '> 이미 그룹 점수에 반영됨</label>';
    html += '<div class="pv-actions wide"><button class="btn small primary" type="submit">' + (isAdd ? '추가' : '저장') + '</button>';
    if (!isAdd) html += '<button type="button" class="btn small" data-pv="close">닫기</button>';
    html += '</div><p class="data-note wide">이미 홈페이지 그룹 점수에 들어 있으면 체크하세요. 체크하지 않으면 예상 그룹 PV에 더해져요. 이름은 적어도 화면에는 성+초성만 나와요.</p></form>';
    return html;
  }

  function homeForm(d, h, map) {
    var home = d.homepage;
    return '<form class="pv-form" data-pv-form="home"><label>해당 월<input name="month" type="month" value="' + h(d.month || '') + '"></label><label>총 PV 목표<input name="goalPv" type="number" min="0" step="1" value="' + h(String(money(d.goalPv))) + '"></label><label>기준일<input name="asOf" type="date" value="' + h(home.asOf || '') + '"></label><label>계정 표기<input name="abo" maxlength="40" value="' + h(home.abo || '') + '" placeholder="본인 표기"></label><label>개인 PV<input name="personalPv" type="number" min="0" step="1" value="' + h(String(money(home.personalPv))) + '"></label><label>개인 BV<input name="personalBv" type="number" min="0" step="1" value="' + h(String(money(home.personalBv))) + '"></label><label>그룹 PV<input name="groupPv" type="number" min="0" step="1" value="' + h(String(money(home.groupPv))) + '"></label><label>그룹 BV<input name="groupBv" type="number" min="0" step="1" value="' + h(String(money(home.groupBv))) + '"></label><label class="wide">메모<input name="note" maxlength="200" value="' + h(maskFreeText(home.note || '', map || {})) + '"></label><div class="pv-actions wide"><button class="btn small primary" type="submit">저장</button></div></form>';
  }

  function giftHtml(d, h) {
    var hits = [];
    function take(list, label) {
      (list || []).forEach(function (r) {
        var c = Number(r.cycle) || 0;
        if (c > 0 && c % 6 === 0) hits.push(showName(r) + ' · ' + (r.product || label) + ' ' + c + '회차');
      });
    }
    take(d.sop, 'SOP');
    take(d.jangso, '장스오');
    var html = '<h3 class="pv-h">참고 · 6개월 감사 선물</h3><p class="data-note">장기고객에게 6개월마다 감사 선물을 보내는 일은 아직 고려 중이에요. 정해서 보내거나 체크하는 기능은 없어요. 이번 달 회차가 6의 배수인 주문만 적어 둡니다.</p>';
    if (!hits.length) html += '<p class="small muted">이번 달에는 6·12·18·24회차인 주문이 없어요.</p>';
    else hits.forEach(function (line) { html += '<p class="small">' + h(line) + '</p>'; });
    return html;
  }

  function applyRow(d, kind, existing, fm, map) {
    var pick = kind;
    if (!existing && fm.elements.namedItem('kindPick')) pick = inputVal(fm, 'kindPick') || 'sop';
    var names = keepName(inputVal(fm, 'person'), existing ? existing.person : '', existing ? (existing.display || showName(existing)) : '');
    if (!names.person) return null;
    var actualTyped = inputVal(fm, 'actual');
    var actual = actualTyped ? keepName(actualTyped, existing ? existing.actualConsumer : '', existing && differs(existing) ? maskPerson(existing.actualConsumer) : '') : { person: names.person, display: '' };
    var up = keepName(inputVal(fm, 'upline'), existing ? existing.upline : '', existing && existing.upline ? maskPerson(existing.upline) : '');
    var row = {
      id: existing && existing.id ? existing.id : nid(pick),
      person: names.person,
      display: names.display || maskPerson(names.person),
      product: clean(inputVal(fm, 'product')),
      kind: pick === 'sop' ? (inputVal(fm, 'kind') || '뉴트리라이트') : (pick === 'jangso' ? '장스오' : '기타'),
      cycle: Math.max(0, money(inputVal(fm, 'cycle'))),
      started: monthOf(inputVal(fm, 'started')),
      payDay: clampDay(inputVal(fm, 'payDay')),
      status: clean(inputVal(fm, 'status')),
      inScore: checked(fm, 'inScore'),
      amount: Math.max(0, money(inputVal(fm, 'amount'))),
      pv: Math.max(0, money(inputVal(fm, 'pv'))),
      bv: clean(inputVal(fm, 'bv')) === '' ? null : Math.max(0, money(inputVal(fm, 'bv'))),
      actualConsumer: actual.person && actual.person !== names.person ? actual.person : names.person,
      upline: up.person,
      note: keepText(inputVal(fm, 'note'), existing ? existing.note : '', map),
      wasCycle: 0,
      color: existing && existing.color ? existing.color : ''
    };
    if (!differs({ person: names.person, actualConsumer: row.actualConsumer })) row.actualConsumer = names.person;
    return { pick: pick, row: row };
  }

  function exportObj(d) {
    function pub(r) {
      return {
        person: r.person, display: r.display || maskPerson(r.person), product: r.product, kind: r.kind,
        cycle: r.cycle, started: r.started, payDay: r.payDay, status: r.status, inScore: !!r.inScore,
        amount: r.amount, pv: r.pv, bv: r.bv == null ? null : r.bv,
        actualConsumer: r.actualConsumer, upline: r.upline, note: r.note, color: r.color || ''
      };
    }
    return {
      updated: d.updated, month: d.month, goalPv: money(d.goalPv),
      homepage: {
        asOf: d.homepage.asOf, abo: d.homepage.abo,
        personalPv: money(d.homepage.personalPv), personalBv: money(d.homepage.personalBv),
        groupPv: money(d.homepage.groupPv), groupBv: money(d.homepage.groupBv), note: d.homepage.note
      },
      sop: (d.sop || []).map(pub),
      jangso: (d.jangso || []).map(pub),
      groups: (d.groups || []).map(function (g) {
        return { id: g.id, leader: g.leader, display: g.display, members: g.members || [] };
      }),
      otherPurchases: (d.other || []).map(pub),
      cancelledThisMonth: (d.cancelled || []).map(function (r) {
        return { person: r.person, display: r.display || maskPerson(r.person), product: r.product, wasCycle: r.wasCycle || r.cycle, note: r.note };
      })
    };
  }

  Dashboard.registerModule({
    id: 'pv',
    title: '이번 달 PV',
    icon: 'target',
    size: 'full',
    description: '이번 달 그룹 PV 목표, 스마트 오더·장스오 회차, 다음 혜택. 숫자는 비어 있고, JSON을 가져오면 이 브라우저에만 저장돼요.',
    defaults: function () {
      var g = Dashboard.seoulParts(new Date());
      var d = ensure({});
      d.month = g.year + '-' + g.month;
      return d;
    },
    metric: function (ctx) {
      var d = ensure(ctx.data || {});
      var s = summarize(d);
      return {
        label: '이번 달 그룹 PV',
        value: fmt(s.groupPv),
        unit: 'PV',
        note: s.goal ? ('목표 ' + fmt(s.goal) + ' 대비 ' + pctText(s.groupPv, s.goal)) : '목표를 적거나 JSON을 가져오세요'
      };
    },
    render: function (el, ctx) {
      var d = ensure(ctx.data);
      var h = ctx.h;
      el.innerHTML = viewHtml(d, h);
      function onClick(e) {
        var t = e.target.closest('[data-pv]');
        if (!t || t.tagName === 'INPUT') return;
        var act = t.getAttribute('data-pv');
        if (act === 'edit') { ui.edit = t.getAttribute('data-kind') + ':' + t.getAttribute('data-id'); ctx.rerender(); return; }
        if (act === 'close') { ui.edit = ''; ctx.rerender(); return; }
        if (act === 'export') { exportCard(d, ctx); return; }
        if (act === 'drop') {
          var found = findRow(d, t.getAttribute('data-kind'), t.getAttribute('data-id'));
          if (!found) return;
          found.list.splice(found.index, 1);
          ui.edit = '';
          d.updated = ctx.today();
          ctx.save(d);
          return;
        }
        if (act === 'cancel') {
          var hit = findRow(d, t.getAttribute('data-kind'), t.getAttribute('data-id'));
          if (!hit) return;
          if (!confirm('이 주문을 이번 달 해지로 옮길까요? 예상 PV에서는 빠져요.')) return;
          var row = hit.row;
          hit.list.splice(hit.index, 1);
          d.cancelled.push({
            id: nid('cancelled'), person: row.person, display: row.display || maskPerson(row.person),
            product: row.product, kind: row.kind, cycle: row.cycle, wasCycle: row.cycle, started: row.started,
            payDay: row.payDay, status: '해지', inScore: false, amount: row.amount, pv: row.pv, bv: row.bv,
            actualConsumer: row.actualConsumer, upline: row.upline, note: row.note
          });
          ui.edit = '';
          d.updated = ctx.today();
          ctx.save(d);
        }
      }
      function onSubmit(e) {
        var f = e.target;
        if (!f || !f.getAttribute || !f.getAttribute('data-pv-form')) return;
        e.preventDefault();
        e.stopPropagation();
        var mode = f.getAttribute('data-pv-form');
        if (mode === 'home') {
          d.month = monthOf(inputVal(f, 'month')) || d.month;
          d.goalPv = Math.max(0, money(inputVal(f, 'goalPv')));
          d.homepage.asOf = clean(inputVal(f, 'asOf'));
          d.homepage.abo = clean(inputVal(f, 'abo'));
          d.homepage.personalPv = Math.max(0, money(inputVal(f, 'personalPv')));
          d.homepage.personalBv = Math.max(0, money(inputVal(f, 'personalBv')));
          d.homepage.groupPv = Math.max(0, money(inputVal(f, 'groupPv')));
          d.homepage.groupBv = Math.max(0, money(inputVal(f, 'groupBv')));
          d.homepage.note = keepText(inputVal(f, 'note'), d.homepage.note, nameMap(d));
          d.updated = ctx.today();
          ctx.save(d);
          ctx.toast('점수와 목표를 저장했어요');
          return;
        }
        var kind = f.getAttribute('data-kind');
        var existing = null;
        if (mode === 'edit') {
          var found = findRow(d, kind, f.getAttribute('data-id'));
          if (!found) return;
          existing = found.row;
        }
        var applied = applyRow(d, kind, existing, f, nameMap(d));
        if (!applied) { ctx.toast('이름을 적어 주세요'); return; }
        if (mode === 'edit') {
          var at = findRow(d, kind, existing.id);
          if (!at) return;
          if (applied.pick !== kind) {
            at.list.splice(at.index, 1);
            d[applied.pick].push(applied.row);
          } else at.list[at.index] = applied.row;
          ui.edit = '';
        } else d[applied.pick].push(applied.row);
        d.updated = ctx.today();
        ctx.save(d);
        ctx.toast(mode === 'edit' ? '고친 내용을 저장했어요' : '한 줄을 더했어요');
      }
      function onChange(e) {
        var input = e.target;
        if (!input || !input.hasAttribute || !input.hasAttribute('data-pv-file')) return;
        var file = input.files && input.files[0];
        input.value = '';
        if (!file) return;
        var reader = new FileReader();
        reader.onload = function () {
          try {
            var j = JSON.parse(reader.result);
            if (!isPvFile(j)) { ctx.toast('이 파일은 이번 달 PV JSON이 아니에요. 설정·백업 파일은 설정 화면에서 가져오세요'); return; }
            if (!isEmptyData(d) && !confirm('이 카드의 이번 달 PV를 파일 내용으로 바꿀까요? 이 브라우저에만 저장돼요.')) return;
            var next = normalizeImport(j);
            if (!next.month) next.month = d.month;
            ui.edit = '';
            ctx.save(next);
            ctx.toast('이번 달 PV를 가져왔어요');
          } catch (err) { ctx.toast('JSON을 읽지 못했어요'); }
        };
        reader.readAsText(file);
      }
      el.addEventListener('click', onClick);
      el.addEventListener('submit', onSubmit);
      el.addEventListener('change', onChange);
      ctx.onCleanup(function () {
        el.removeEventListener('click', onClick);
        el.removeEventListener('submit', onSubmit);
        el.removeEventListener('change', onChange);
      });
    }
  });

  function exportCard(d, ctx) {
    var blob = new Blob([JSON.stringify(exportObj(ensure(d)), null, 2)], { type: 'application/json' });
    var a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = 'pv-' + (ensure(d).month || ctx.today()).replace(/-/g, '') + '.json';
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(function () { URL.revokeObjectURL(a.href); }, 1000);
    ctx.toast('이 카드 JSON을 내보냈어요. 공개 저장소에는 올리지 마세요');
  }

  var api = {
    maskPerson: maskPerson, showName: showName, maskFreeText: maskFreeText, addMonths: addMonths,
    nextSop: nextSop, aclixInfo: aclixInfo, upcoming: upcoming, summarize: summarize, audit: audit,
    normalizeImport: normalizeImport, isPvFile: isPvFile, viewHtml: viewHtml, peopleBoards: peopleBoards, groupTotals: groupTotals, toneKey: toneKey, ensure: ensure, SELF: SELF
  };
  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') module.exports = api;
})();
