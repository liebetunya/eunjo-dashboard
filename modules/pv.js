/* 이번달 점수 — 그룹 PV 목표, 스마트 오더(SOP)·장스오 회차, 다음 혜택.
 * 공개 파일 data/pv.enc.json 은 암호문만 있어요. 암호를 한 번 넣으면 이 브라우저에만 풀어서 저장해요.
 * 파일을 못 열면 이미 이 기기에 있는 숫자를 그대로 보여요.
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

  var SCREEN_GROUPS = [
    { name: '김ㅅㅇ', members: { '김ㅅㅇ': 1, '김ㅁㅅ': 1, '이ㄷㅎ': 1 } },
    { name: '장ㅎㅈ', members: { '장ㅎㅈ': 1 } },
    { name: '은ㄴㅅ', members: { '은ㄴㅅ': 1, '윤ㄱㄹ': 1, '은ㅅㄱ': 1, '유ㅈㅅ': 1 } },
    { name: '최ㅁㄹ', members: { '최ㅁㄹ': 1, '전ㄱㅇ': 1 } }
  ];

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
  function isSelfAccount(raw) {
    var s = clean(raw);
    if (!s) return false;
    if (s === SELF) return true;
    if (s.indexOf('&') < 0) return false;
    var parts = s.split(/\s*&\s*/);
    for (var i = 0; i < parts.length; i++) if (clean(parts[i]) === SELF) return true;
    return false;
  }
  function maskPerson(raw) {
    var s = clean(raw);
    if (!s) return '';
    if (isSelfAccount(s)) return s;
    if (s.indexOf('&') >= 0) {
      var parts = s.split(/\s*&\s*/), out = [];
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
      goalSop: readSopGoal(j),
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
    var defined, index = {}, byScreen = !(d.groups && d.groups.length);
    if (byScreen) {
      defined = SCREEN_GROUPS.map(function (g) { return { name: g.name, now: 0, pending: 0 }; });
      SCREEN_GROUPS.forEach(function (g, i) {
        Object.keys(g.members).forEach(function (name) { index[name] = i; });
      });
    } else {
      defined = d.groups.map(function (g) { return { name: groupScreenName(g), now: 0, pending: 0 }; });
      d.groups.forEach(function (g, i) {
        (g.members || []).forEach(function (name) { if (!Object.prototype.hasOwnProperty.call(index, name)) index[name] = i; });
        if (g.leader && !Object.prototype.hasOwnProperty.call(index, g.leader)) index[g.leader] = i;
      });
    }
    var rest = { name: SELF, now: 0, pending: 0 };
    function bucket(r) {
      var key = byScreen ? showName(r) : clean(r.person);
      if (Object.prototype.hasOwnProperty.call(index, key)) return defined[index[key]];
      return rest;
    }
    function take(rows) {
      (rows || []).forEach(function (r) {
        var b = bucket(r);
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
  function readSopGoal(src) {
    if (!src) return null;
    if (src.goalSop != null && src.goalSop !== '') return Math.max(0, money(src.goalSop));
    if (src.goalSopCount != null && src.goalSopCount !== '') return Math.max(0, money(src.goalSopCount));
    return null;
  }
  function sopGoalOf(d) {
    var g = readSopGoal(d);
    return g == null ? 100 : g;
  }
  function sopCountOf(d) {
    return ((d && d.sop && d.sop.length) || 0) + ((d && d.jangso && d.jangso.length) || 0);
  }
  function sopParenCountOf(d) {
    var n = 0, seenExtra = false;
    function take(rows) {
      (rows || []).forEach(function (r) {
        if (!r) return;
        var person = clean(r.person);
        if (isSelfAccount(person)) { n++; return; }
        if (person === '이두환') { n++; return; }
        if (person === '이미리' && !seenExtra) { seenExtra = true; n++; }
      });
    }
    take(d && d.sop);
    take(d && d.jangso);
    return n;
  }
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
        map[key] = { key: key, name: showName(r), rows: [], amount: 0, pv: 0, next: null, color: '' };
        list.push(map[key]);
      }
      return map[key];
    }
    function pushRow(kind, r) {
      var g = touch(r);
      g.rows.push({ kind: kind, row: r });
      g.amount += Math.max(0, money(r.amount));
      g.pv += Math.max(0, money(r.pv));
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
  function viewHtml(d, h) {
    d = ensure(d);
    var s = summarize(d);
    var report = audit(d);
    var map = nameMap(d);
    var people = peopleBoards(d);
    var goal = s.goal, group = s.groupPv;
    var pct = pctText(group, goal);
    var bar = goal ? Math.max(0, Math.min(100, group / goal * 100)) : 0;
    var sopN = sopCountOf(d), sopG = sopGoalOf(d), sopParen = sopParenCountOf(d);
    var sopPct = pctText(sopN, sopG);
    var sopBar = sopG ? Math.max(0, Math.min(100, sopN / sopG * 100)) : 0;
    var asOf = koDay(d.homepage.asOf);
    var month = ymLabel(d.month);
    var empty = isEmptyData(d);
    var tools = '<div class="pv-actions"><label class="btn small primary">JSON 가져오기<input type="file" accept="application/json,.json" data-pv-file hidden></label><button type="button" class="btn small" data-pv="export">이 카드 JSON 내보내기</button></div>';
    var html = '';
    html += '<div class="pv-sum" aria-label="이번달 점수 요약"><div><span>지금 그룹</span><b>' + fmt(group) + '<small>PV</small></b></div>';
    html += '<div><span>목표' + (pct ? ' ' + h(pct) : '') + '</span><b>' + (goal ? fmt(goal) : '—') + '</b></div>';
    html += '<div><span>예상</span><b>' + fmt(s.expected) + '<small>PV</small></b></div></div>';
    html += '<div class="pv-bars"><div class="pv-bar"><div class="small muted">PV 목표' + (pct ? ' ' + h(pct) : '') + '</div>';
    if (goal) html += '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(bar) + '" aria-label="PV 목표 대비 ' + h(pct) + '"><i style="width:' + bar + '%"></i></div>';
    else html += '<p class="pv-sum-note">목표를 적으면 대비가 나와요.</p>';
    html += '</div><div class="pv-bar"><div class="small muted">SOP 목표</div><b class="pv-sop-count">' + sopN + ' / ' + (sopG ? sopG + '개' : '—') + ' (' + sopParen + ')</b><div class="small muted">장스오 포함</div>';
    if (sopG) html += '<div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="100" aria-valuenow="' + Math.round(sopBar) + '" aria-label="SOP 목표 ' + sopN + ' / ' + (sopG ? sopG + '개' : '—') + ' (' + sopParen + ')' + (sopPct ? ', ' + h(sopPct) : '') + '"><i style="width:' + sopBar + '%"></i></div>';
    html += '</div></div>';
    html += '<p class="pv-sum-note">' + h((month ? month + ' · ' : '') + (asOf ? asOf + ' 기준' : '')) + (goal ? ' · 목표까지 ' + fmt(s.gapNow) + ' PV' : '목표를 적으면 대비가 나와요.') + (clean(d.homepage.abo) ? ' · ' + h(maskPerson(d.homepage.abo)) : '') + '</p>';
    if (!empty) html += groupHtml(groupTotals(d), h);
    html += tools;
    if (empty) {
      html += '<p class="data-note">암호를 한 번 넣으면 이번 달 점수가 열려요. 파일을 직접 고르려면 「JSON 가져오기」를 누르세요.</p>';
      html += '<p class="empty">아직 이번 달 사람이 없어요.</p>';
    } else {
      html += '<div class="pv-grid">' + people.map(function (g) { return personCard(g, h, d.month); }).join('') + '</div>';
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
  function payWhen(month, payDay) {
    var m = /^(\d{4})-(\d{2})$/.exec(month || '');
    var day = Number(payDay) || 0;
    if (!m || day < 1 || day > 31) return '';
    return Number(m[2]) + '월 ' + day + '일';
  }
  function cycleMark(r, month) {
    var bits = [];
    var cycle = Number(r.cycle) || 0;
    if (cycle) bits.push(cycle + '회차');
    if (scored(r)) bits.push('결제완료');
    else {
      var when = payWhen(month, r.payDay);
      if (when) bits.push(when);
    }
    return bits.join(' ');
  }
  function cycleFace(g, h, month) {
    var html = '<ul class="pv-cycles">';
    g.rows.forEach(function (item) {
      var mark = cycleMark(item.row, month);
      html += '<li><span>' + h(orderTitle(item.kind, item.row)) + '</span>';
      if (mark) html += '<b>' + h(mark) + '</b>';
      html += '</li>';
    });
    return html + '</ul>';
  }
  function personCard(g, h, month) {
    var html = '<article class="pv-card"><div class="pv-avatar" style="' + avatarStyle(g.name, g.color) + '">' + h(g.name) + '</div>';
    html += faceFigures(g, h);
    html += cycleFace(g, h, month);
    html += '<p class="pv-card-next">' + h(faceNext(g)) + '</p>';
    return html + '</article>';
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
      updated: d.updated, month: d.month, goalPv: money(d.goalPv), goalSop: readSopGoal(d),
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

  /* 매달 파일이 새 salt로 바뀌어도 다시 묻지 않으려고, 이 기기에 암호 문장과 그 salt의 AES 키를 같이 기억해요.
   * AES 키만 있으면 salt가 바뀔 때마다 암호를 다시 넣어야 해요. 대시보드 백업 JSON에는 넣지 않아요. */
  var KEY_STORE = 'eunjo-dashboard:pv-key';
  var ENC_URL = 'data/pv.enc.json';
  var pull = {
    gen: 0,
    needPass: false,
    error: '',
    busy: false,
    envelope: null,
    appliedCt: '',
    placeholder: false,
    showingSample: false,
    focusPass: false,
    unsupported: false
  };

  function cryptoApi() {
    var g = typeof globalThis !== 'undefined' ? globalThis : (typeof window !== 'undefined' ? window : {});
    return g.PvCrypto || null;
  }
  function cryptoReady() {
    var api = cryptoApi();
    return !!(api && api.supported() && typeof fetch === 'function');
  }
  function secretRecord() {
    try {
      var raw = localStorage.getItem(KEY_STORE);
      if (!raw) return null;
      var j = JSON.parse(raw);
      if (!j || j.v !== 1) return null;
      if (typeof j.pass === 'string' && j.pass) return j;
      if (typeof j.key === 'string' && j.key && typeof j.salt === 'string' && j.salt) return j;
    } catch (e) {}
    return null;
  }
  function saveSecret(rec) {
    try { localStorage.setItem(KEY_STORE, JSON.stringify(rec)); } catch (e) {}
  }
  function clearSecret() {
    try { localStorage.removeItem(KEY_STORE); } catch (e) {}
  }
  function samePv(a, b) {
    return JSON.stringify(exportObj(ensure(a))) === JSON.stringify(exportObj(ensure(b)));
  }
  function passFormHtml(h) {
    var note = pull.placeholder ? '<p class="pv-pass-note">지금은 예시 파일이에요.</p>' : '';
    var err = pull.error ? '<p class="pv-pass-err" role="alert">' + h(pull.error) + '</p>' : '';
    var dis = pull.busy ? ' disabled' : '';
    return '<form class="pv-pass" data-pv-pass autocomplete="off">' +
      '<label>암호를 한 번만 넣어 주세요' +
      '<input type="password" name="pv-pass" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done"' + dis + '>' +
      '</label>' +
      '<button type="submit" class="btn small primary"' + dis + '>' + (pull.busy ? '확인하고 있어요…' : '열기') + '</button>' +
      note + err + '</form>';
  }
  function extraHtml(h, d) {
    if (pull.unsupported && isEmptyData(d)) return '<p class="pv-sum-note">이 브라우저에서는 암호 파일을 열 수 없어요. JSON 가져오기를 써 주세요.</p>';
    if (pull.needPass) return passFormHtml(h);
    if (pull.showingSample) return '<p class="pv-sum-note">예시 숫자예요. 이번 달 파일이 올라오면 바뀌어요.</p>';
    return '';
  }
  function wrongPassMessage() {
    if (pull.envelope && pull.envelope.placeholder) return '예시 파일이에요. 암호가 맞지 않아요. 지금 숫자는 그대로 둘게요.';
    return '암호가 맞지 않아요. 다시 넣어 주세요.';
  }
  function remember(pass, opened) {
    if (!pass || !opened || !opened.keyB64) return;
    saveSecret({ v: 1, pass: pass, salt: opened.salt, key: opened.keyB64 });
  }
  function applyOpened(opened, ctx, silent) {
    var json = opened && opened.data;
    pull.busy = false;
    if (!isPvFile(json)) {
      pull.appliedCt = pull.envelope ? pull.envelope.ct : pull.appliedCt;
      pull.needPass = false;
      pull.error = '';
      ctx.toast('파일을 열었지만 이번달 점수 형식이 아니에요');
      ctx.rerender();
      return;
    }
    var current = ensure(ctx.data);
    var next = normalizeImport(json);
    if (!next.month) next.month = current.month;
    var sampleFile = !!(pull.envelope && pull.envelope.placeholder);
    var wasSample = pull.showingSample;
    var wasPass = pull.needPass;
    pull.appliedCt = pull.envelope ? pull.envelope.ct : '';
    pull.placeholder = sampleFile;
    pull.needPass = false;
    pull.error = '';
    if (sampleFile && !isEmptyData(current) && !samePv(current, next)) {
      pull.showingSample = false;
      if (!silent) ctx.toast('예시 파일이라 지금 숫자는 그대로 둘게요');
      ctx.rerender();
      return;
    }
    pull.showingSample = sampleFile;
    if (!samePv(current, next)) {
      ctx.save(next);
      if (!silent) ctx.toast(sampleFile ? '예시 숫자를 열었어요' : '이번달 점수를 열었어요');
      return;
    }
    if (!silent || wasPass || wasSample !== pull.showingSample) {
      if (!silent) ctx.toast(sampleFile ? '예시 숫자를 열었어요' : '이번달 점수를 열었어요');
      ctx.rerender();
    }
  }
  function failPass(ctx) {
    pull.busy = false;
    pull.needPass = true;
    pull.error = wrongPassMessage();
    pull.focusPass = true;
    clearSecret();
    ctx.rerender();
  }
  function unlock(passphrase, ctx) {
    var api = cryptoApi();
    var env = pull.envelope;
    if (!api || !env || pull.busy) return;
    pull.busy = true;
    pull.error = '';
    ctx.rerender();
    var gen = pull.gen;
    var ct = env.ct;
    api.openWithPassphrase(env, passphrase).then(function (opened) {
      if (pull.gen !== gen || !pull.envelope || pull.envelope.ct !== ct) return;
      remember(passphrase, opened);
      applyOpened(opened, ctx, false);
    }).catch(function () {
      if (pull.gen !== gen || !pull.envelope || pull.envelope.ct !== ct) return;
      failPass(ctx);
    });
  }
  function forgetKey(ctx) {
    clearSecret();
    pull.appliedCt = '';
    pull.showingSample = false;
    pull.busy = false;
    pull.error = '';
    pull.needPass = !!(pull.envelope && cryptoReady());
    ctx.toast('이 기기에 저장된 암호를 지웠어요');
    ctx.rerender();
  }
  function openSilently(env, rec, ctx, gen) {
    var api = cryptoApi();
    var ct = env.ct;
    var salt = String(env.salt || '').replace(/\s+/g, '');
    var job;
    if (rec.key && rec.salt === salt) {
      job = api.openWithRawKey(env, rec.key).catch(function () {
        if (!rec.pass) throw new Error('key');
        return api.openWithPassphrase(env, rec.pass).then(function (opened) {
          remember(rec.pass, opened);
          return opened;
        });
      });
    } else if (rec.pass) {
      job = api.openWithPassphrase(env, rec.pass).then(function (opened) {
        remember(rec.pass, opened);
        return opened;
      });
    } else {
      if (!pull.needPass) {
        pull.needPass = true;
        ctx.rerender();
      }
      return;
    }
    job.then(function (opened) {
      if (pull.gen !== gen || pull.busy) return;
      if (!pull.envelope || pull.envelope.ct !== ct) return;
      applyOpened(opened, ctx, true);
    }).catch(function () {
      if (pull.gen !== gen || pull.busy) return;
      if (!pull.envelope || pull.envelope.ct !== ct) return;
      failPass(ctx);
    });
  }
  function pullEncrypted(ctx) {
    var gen = ++pull.gen;
    var ctrl = typeof AbortController === 'function' ? new AbortController() : null;
    if (ctrl) ctx.onCleanup(function () { try { ctrl.abort(); } catch (e) {} });
    fetch(ENC_URL + '?t=' + Date.now(), { cache: 'no-store', signal: ctrl ? ctrl.signal : undefined }).then(function (res) {
      if (!res.ok) throw new Error('http');
      return res.json();
    }).then(function (env) {
      if (gen !== pull.gen || pull.busy) return;
      if (!env || typeof env !== 'object' || Array.isArray(env) || env.v !== 1 || typeof env.ct !== 'string' || typeof env.salt !== 'string' || typeof env.iv !== 'string') return;
      pull.envelope = env;
      pull.placeholder = env.placeholder === true;
      var rec = secretRecord();
      var salt = String(env.salt).replace(/\s+/g, '');
      var canKey = !!(rec && rec.key && rec.salt === salt);
      var canPass = !!(rec && rec.pass);
      if (rec && pull.appliedCt && pull.appliedCt === env.ct && (canKey || canPass)) {
        pull.needPass = false;
        return;
      }
      if (!canKey && !canPass) {
        if (!pull.needPass) {
          pull.needPass = true;
          ctx.rerender();
        }
        return;
      }
      openSilently(env, rec, ctx, gen);
    }).catch(function (err) {
      if (err && err.name === 'AbortError') return;
    });
  }

  Dashboard.registerModule({
    id: 'pv',
    title: '이번달 점수',
    icon: 'target',
    size: 'full',
    description: '그룹 PV 목표, 스마트 오더·장스오 회차, 다음 혜택. 암호로 잠긴 파일을 열면 이 브라우저에만 저장돼요.',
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
        note: s.goal ? ('목표 ' + fmt(s.goal) + ' 대비 ' + pctText(s.groupPv, s.goal)) : (isEmptyData(d) ? '암호를 넣으면 이번 달 점수가 열려요' : '목표를 적으면 대비가 나와요')
      };
    },
    render: function (el, ctx) {
      var d = ensure(ctx.data);
      pull.unsupported = !cryptoReady();
      el.innerHTML = extraHtml(ctx.h, d) + viewHtml(d, ctx.h);
      if (secretRecord()) {
        var actions = el.querySelector('.pv-actions');
        if (actions) actions.insertAdjacentHTML('beforeend', '<button type="button" class="pv-forget" data-pv="forget">암호 지우기</button>');
      }
      if (pull.focusPass) {
        var field = el.querySelector('[name="pv-pass"]');
        if (field && !field.disabled) field.focus();
        pull.focusPass = false;
      }
      function onClick(e) {
        var t = e.target.closest('[data-pv]');
        if (!t || t.tagName === 'INPUT' || t.tagName === 'LABEL') return;
        var action = t.getAttribute('data-pv');
        if (action === 'export') exportCard(ensure(ctx.data), ctx);
        else if (action === 'forget') forgetKey(ctx);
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
            var cur = ensure(ctx.data);
            var j = JSON.parse(reader.result);
            if (!isPvFile(j)) { ctx.toast('이 파일은 이번달 점수 JSON이 아니에요. 설정·백업 파일은 설정 화면에서 가져오세요'); return; }
            if (!isEmptyData(cur) && !confirm('이 카드의 이번달 점수를 파일 내용으로 바꿀까요? 이 브라우저에만 저장돼요.')) return;
            var next = normalizeImport(j);
            if (!next.month) next.month = cur.month;
            pull.appliedCt = '';
            pull.showingSample = false;
            ctx.save(next);
            ctx.toast('이번달 점수를 가져왔어요');
          } catch (err) { ctx.toast('JSON을 읽지 못했어요'); }
        };
        reader.readAsText(file);
      }
      function onSubmit(e) {
        var form = e.target;
        if (!form || !form.getAttribute || form.getAttribute('data-pv-pass') == null) return;
        e.preventDefault();
        if (pull.busy) return;
        var input = form.querySelector('input');
        var value = input ? input.value : '';
        if (!value) {
          pull.error = '암호를 넣어 주세요.';
          pull.focusPass = true;
          ctx.rerender();
          return;
        }
        unlock(value, ctx);
      }
      el.addEventListener('click', onClick);
      el.addEventListener('change', onChange);
      el.addEventListener('submit', onSubmit);
      ctx.onCleanup(function () {
        el.removeEventListener('click', onClick);
        el.removeEventListener('change', onChange);
        el.removeEventListener('submit', onSubmit);
      });
      if (!pull.unsupported) pullEncrypted(ctx);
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
    normalizeImport: normalizeImport, isPvFile: isPvFile, viewHtml: viewHtml, peopleBoards: peopleBoards, groupTotals: groupTotals, cycleMark: cycleMark, sopCountOf: sopCountOf, sopParenCountOf: sopParenCountOf, sopGoalOf: sopGoalOf, toneKey: toneKey, ensure: ensure, SELF: SELF
  };
  if (typeof module !== 'undefined' && module.exports && typeof window === 'undefined') module.exports = api;
})();
