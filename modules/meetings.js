/* 회의·미팅 노트 — 처음 목록은 data/meetings.json. 고친 내용은 이 브라우저에만 저장돼요. */
(function () {
  var TYPES = ['정기 회의', '거래처 미팅', '고객 상담', '아이디어 회의', '기타'];
  var OLD = ['주간 콘텐츠 점검', '쇼츠 기획'];
  var cache = null, failed = false, job = null, migrating = false;
  function loadFile() {
    if (cache) return Promise.resolve(cache);
    if (failed) return Promise.reject(new Error('meetings'));
    if (!job) job = fetch('data/meetings.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('meetings'); return r.json(); }).then(function (j) { cache = j; return j; }).catch(function (e) { failed = true; job = null; throw e; });
    return job;
  }
  loadFile().catch(function () {});
  function stripEx(s) { return String(s == null ? '' : s).replace(/\s*\(예시\)\s*/g, '').trim(); }
  function fileItems() { return (cache && cache.items) ? JSON.parse(JSON.stringify(cache.items)) : null; }
  function isLegacy(items) {
    if (!items || !items.length) return false;
    if (JSON.stringify(items).indexOf('(예시)') !== -1) return true;
    if (items.length !== OLD.length) return false;
    for (var i = 0; i < OLD.length; i++) if (stripEx(items[i].title) !== OLD[i]) return false;
    return true;
  }
  function migrate(d) {
    if (!d || d.mode === 'custom') return false;
    if (!cache) return false;
    var next = fileItems();
    if (d.mode === 'file' || isLegacy(d.items)) {
      d.mode = 'file';
      if (JSON.stringify(d.items || []) !== JSON.stringify(next)) { d.items = next; return true; }
      return false;
    }
    d.mode = 'custom';
    return true;
  }
  function ensure(d, ctx) {
    if (migrating || !migrate(d)) return;
    if (!ctx || !ctx.saveQuiet) return;
    migrating = true;
    try { ctx.saveQuiet(d); } finally { migrating = false; }
  }
  function touch(d) { if (d.mode !== 'custom') { d.items = JSON.parse(JSON.stringify(d.items || [])); d.mode = 'custom'; } }
  Dashboard.registerModule({
    id: 'meetings',
    title: '회의·미팅 노트',
    icon: 'note',
    size: 'half',
    description: '회의 유형·참석자·결정 사항·후속 할 일을 정리해요. 거래처 미팅이나 고객 상담 기록에 좋아요.',
    defaults: function () { return { mode: 'file', filter: 'all', items: [] }; },
    metric: function (ctx) {
      var d = ctx.data;
      ensure(d, ctx);
      if (d.mode !== 'custom' && !cache) { loadFile().then(function () { ctx.refreshMetrics(); }).catch(function () {}); return { label: '회의 후속 할 일', value: '…', note: '불러오는 중' }; }
      var left = 0; (d.items || []).forEach(function (m) { (m.actions || []).forEach(function (a) { if (!a.done) left++; }); });
      return { label: '회의 후속 할 일', value: left, unit: '개', note: '노트 ' + ctx.data.items.length + '건' };
    },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data;
      ensure(d, ctx);
      if (d.mode !== 'custom' && !cache) {
        el.innerHTML = '<p class="muted small">' + (failed ? '회의 노트 파일(data/meetings.json)을 찾지 못했어요.' : '회의 노트를 불러오고 있어요…') + '</p>';
        if (!failed) loadFile().then(function () { ctx.rerender(); ctx.refreshMetrics(); }).catch(function () { ctx.rerender(); });
        return;
      }
      d.items = d.items || [];
      var f = d.filter || 'all';
      var rows = d.items.filter(function (m) { return f === 'all' || m.type === f; }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
      el.innerHTML = '<div class="field"><select aria-label="유형 필터" data-filter><option value="all">모든 유형</option>' + TYPES.map(function (t) { return '<option' + (t === f ? ' selected' : '') + '>' + t + '</option>'; }).join('') + '</select></div>' +
        (rows.length ? rows.map(function (m) {
          var open = m.actions.filter(function (a) { return !a.done; }).length;
          return '<details class="fold meeting" data-m="' + m.id + '" style="border-bottom:1px solid #EEF1F5;padding:4px 0"><summary style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;color:var(--ink)"><b style="font-size:14px">' + h(m.title) + '</b><span class="chip">' + h(m.type) + '</span><span class="small muted">' + h(m.date.slice(5).replace('-', '/')) + '</span>' + (open ? '<span class="chip amber">할 일 ' + open + '</span>' : '<span class="chip green">완료</span>') + '</summary>' +
            '<div class="stack small" style="padding:6px 0 10px"><div><b>참석자</b> ' + h(m.who || '-') + '</div><div><b>목적</b> ' + h(m.purpose || '-') + '</div>' +
            '<label><b>결정 사항·메모</b><textarea data-notes="' + m.id + '" style="min-height:70px" maxlength="1500">' + h(m.notes || '') + '</textarea></label>' +
            '<ul class="list">' + m.actions.map(function (a, i) { return '<li><input type="checkbox" data-act="' + m.id + ':' + i + '"' + (a.done ? ' checked' : '') + ' aria-label="' + h(a.t) + '"><span class="grow ' + (a.done ? 'done-text' : '') + '">' + h(a.t) + '</span></li>'; }).join('') + '</ul>' +
            '<form class="field" data-addact="' + m.id + '"><input type="text" name="t" maxlength="80" placeholder="후속 할 일 추가" aria-label="후속 할 일"><button class="btn small">추가</button></form>' +
            '<div><button class="btn small ghost danger" data-del="' + m.id + '">이 노트 지우기</button></div></div></details>';
        }).join('') : '<p class="empty" style="margin-top:8px">회의 노트가 없어요.</p>') +
        '<details class="fold" style="margin-top:8px"><summary>+ 새 회의 노트</summary><form class="stack" data-new><input type="text" name="title" maxlength="60" placeholder="회의 이름" aria-label="회의 이름"><div class="field"><select name="type" aria-label="회의 유형">' + TYPES.map(function (t) { return '<option>' + t + '</option>'; }).join('') + '</select><input type="date" name="date" value="' + ctx.today() + '" aria-label="날짜"></div><input type="text" name="who" maxlength="80" placeholder="참석자 (이름만, 연락처는 적지 마세요)" aria-label="참석자"><input type="text" name="purpose" maxlength="100" placeholder="목적" aria-label="목적"><div><button class="btn primary small">노트 만들기</button></div></form></details>' +
        '<p class="data-note">전화번호·계좌 같은 개인정보는 적지 않는 게 안전해요.</p>';
      function find(id) { return d.items.find(function (m) { return String(m.id) === String(id); }); }
      var open = {}; el.querySelectorAll('details.meeting[open]').forEach(function (x) { open[x.dataset.m] = 1; });
      el.querySelector('[data-filter]').addEventListener('change', function (e) { d.filter = e.target.value; ctx.save(d); });
      el.addEventListener('change', function (e) {
        var b = e.target.closest('[data-act]'); if (!b) return; touch(d); var k = b.dataset.act.split(':'); find(k[0]).actions[+k[1]].done = b.checked; ctx.save(d);
      });
      el.querySelectorAll('[data-notes]').forEach(function (t) { var tm; t.addEventListener('input', function () { clearTimeout(tm); tm = setTimeout(function () { touch(d); find(t.dataset.notes).notes = t.value; ctx.saveQuiet(d); }, 400); }); });
      el.addEventListener('click', function (e) { var b = e.target.closest('[data-del]'); if (b && confirm('이 회의 노트를 지울까요?')) { touch(d); d.items = d.items.filter(function (m) { return String(m.id) !== b.dataset.del; }); ctx.save(d); } });
      el.addEventListener('submit', function (e) {
        var f2 = e.target; e.preventDefault(); e.stopPropagation();
        if (f2.dataset.addact) { var t = f2.elements.namedItem('t').value.trim(); if (!t) return; touch(d); find(f2.dataset.addact).actions.push({ t: t, done: false }); ctx.save(d); }
        else if (f2.hasAttribute('data-new')) { var n = f2.elements.namedItem('title').value.trim(); if (!n) { ctx.toast('회의 이름을 적어 주세요'); return; } touch(d); d.items.push({ id: Date.now(), title: n, type: f2.elements.namedItem('type').value, date: f2.elements.namedItem('date').value || ctx.today(), who: f2.elements.namedItem('who').value.trim(), purpose: f2.elements.namedItem('purpose').value.trim(), notes: '', actions: [] }); ctx.save(d); }
      });
    }
  });
})();
