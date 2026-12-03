/* 프로젝트 진행상황 — 처음 목록은 data/projects.json. 체크와 추가는 이 브라우저에만 저장돼요. */
(function () {
  function dday(due, today) { if (!due) return ''; var n = Math.round((new Date(due) - new Date(today)) / 864e5); return n === 0 ? 'D-day' : n > 0 ? 'D-' + n : 'D+' + (-n); }
  var OLD = [
    { name: '생활의기준 블로그', ms: ['이번 주 글감 정하기', '초안 쓰기', '발행하기'] },
    { name: '나의기도 이쪼쪼', ms: ['오늘 한 줄 남기기', '이번 주 기록 모으기'] },
    { name: '생활의기준 쇼츠', ms: ['주제 하나 정하기', '촬영·편집', '올리기'] }
  ];
  var cache = null, failed = false, job = null, migrating = false;
  function loadFile() {
    if (cache) return Promise.resolve(cache);
    if (failed) return Promise.reject(new Error('projects'));
    if (!job) job = fetch('data/projects.json', { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('projects'); return r.json(); }).then(function (j) { cache = j; return j; }).catch(function (e) { failed = true; job = null; throw e; });
    return job;
  }
  loadFile().catch(function () {});
  function stripEx(s) { return String(s == null ? '' : s).replace(/\s*\(예시\)\s*/g, '').trim(); }
  function fileProjects() { return (cache && cache.projects) ? JSON.parse(JSON.stringify(cache.projects)) : null; }
  function isLegacy(list) {
    if (!list || !list.length) return false;
    if (JSON.stringify(list).indexOf('(예시)') !== -1) return true;
    if (list.length !== OLD.length) return false;
    for (var i = 0; i < OLD.length; i++) {
      if (stripEx(list[i].name) !== OLD[i].name) return false;
      var ms = (list[i].ms || []).map(function (m) { return stripEx(m.title); });
      if (JSON.stringify(ms) !== JSON.stringify(OLD[i].ms)) return false;
    }
    return true;
  }
  function migrate(d) {
    if (!d || d.mode === 'custom') return false;
    if (!cache) return false;
    var next = fileProjects();
    if (d.mode === 'file' || isLegacy(d.projects)) {
      d.mode = 'file';
      if (JSON.stringify(d.projects || []) !== JSON.stringify(next)) { d.projects = next; return true; }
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
  function touch(d) { if (d.mode !== 'custom') { d.projects = JSON.parse(JSON.stringify(d.projects || [])); d.mode = 'custom'; } }
  Dashboard.registerModule({
    id: 'projects',
    title: '프로젝트 진행상황',
    icon: 'flag',
    size: 'full',
    description: '프로젝트별 마일스톤과 마감일을 적고, 진행률을 막대로 봐요.',
    defaults: function () { return { mode: 'file', projects: [] }; },
    metric: function (ctx) {
      var d = ctx.data;
      ensure(d, ctx);
      if (d.mode !== 'custom' && !cache) { loadFile().then(function () { ctx.refreshMetrics(); }).catch(function () {}); return null; }
      var ps = d.projects || []; if (!ps.length) return null;
      var avg = Math.round(ps.reduce(function (a, p) { return a + (p.ms.length ? p.ms.filter(function (m) { return m.done; }).length / p.ms.length : 0); }, 0) / ps.length * 100);
      return { label: '프로젝트 평균 진행률', value: avg, unit: '%', note: '프로젝트 ' + ps.length + '개' };
    },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data;
      ensure(d, ctx);
      if (d.mode !== 'custom' && !cache) {
        el.innerHTML = '<p class="muted small">' + (failed ? '프로젝트 파일(data/projects.json)을 찾지 못했어요.' : '프로젝트를 불러오고 있어요…') + '</p>';
        if (!failed) loadFile().then(function () { ctx.rerender(); ctx.refreshMetrics(); }).catch(function () { ctx.rerender(); });
        return;
      }
      d.projects = d.projects || [];
      var t = ctx.today();
      el.innerHTML = (d.projects.length ? d.projects.map(function (p) {
        var n = p.ms.filter(function (m) { return m.done; }).length, pct = p.ms.length ? Math.round(n / p.ms.length * 100) : 0;
        var dd = dday(p.due, t), late = p.due && p.due < t && pct < 100;
        var nextMs = p.ms.filter(function (m) { return !m.done; }).sort(function (a, b) { return (a.due || '9') < (b.due || '9') ? -1 : 1; })[0];
        return '<div class="proj"><div class="proj-head"><strong>' + h(p.name) + '</strong><span style="display:flex;gap:6px;align-items:center">' + (pct === 100 ? '<span class="chip green">완료</span>' : late ? '<span class="chip red">마감 지남 ' + dd + '</span>' : dd ? '<span class="chip ' + (/^D-([0-6])$|D-day/.test(dd) ? 'amber' : '') + '">' + dd + '</span>' : '') +
          '<span class="small muted">' + n + '/' + p.ms.length + ' · ' + pct + '%</span></span></div><div class="progress"><i style="width:' + pct + '%"></i></div>' +
          '<p class="small muted" style="margin-top:6px">마감 ' + h(p.due || '없음') + (nextMs ? ' · 다음 단계: ' + h(nextMs.title) : '') + '</p>' +
          '<details class="fold" data-proj="' + p.id + '"' + (p.open ? ' open' : '') + '><summary>마일스톤 ' + p.ms.length + '개</summary><ul class="list ms-list">' + p.ms.map(function (m) {
            return '<li><input type="checkbox" data-ms="' + p.id + ':' + m.id + '"' + (m.done ? ' checked' : '') + ' aria-label="' + h(m.title) + ' 완료"><span class="grow ' + (m.done ? 'done-text' : '') + '">' + h(m.title) + '</span><span class="small muted">' + h(m.due ? m.due.slice(5).replace('-', '/') : '') + '</span><button class="icon-btn" data-delms="' + p.id + ':' + m.id + '" aria-label="마일스톤 삭제">' + ctx.icon('trash') + '</button></li>';
          }).join('') + '</ul><form class="field" data-addms="' + p.id + '" style="margin-top:6px"><input type="text" name="title" maxlength="80" placeholder="마일스톤 추가" aria-label="마일스톤 이름"><input type="date" name="due" style="max-width:150px" aria-label="마감일"><button class="btn small">추가</button></form>' +
          '<button class="btn small ghost danger" data-delp="' + p.id + '" style="margin-top:6px">이 프로젝트 지우기</button></details></div>';
      }).join('') : '<p class="empty">프로젝트가 없어요. 아래에서 추가해 보세요.</p>') +
        '<form class="field" data-addp style="margin-top:12px"><input type="text" name="name" maxlength="60" placeholder="새 프로젝트 이름" aria-label="새 프로젝트 이름"><input type="date" name="due" style="max-width:150px" aria-label="프로젝트 마감일"><button class="btn primary small">프로젝트 추가</button></form>';
      function find(id) { return d.projects.find(function (p) { return String(p.id) === String(id); }); }
      el.addEventListener('change', function (e) {
        var b = e.target.closest('[data-ms]'); if (!b) return; touch(d); var k = b.dataset.ms.split(':'), p = find(k[0]);
        p.ms.forEach(function (m) { if (String(m.id) === k[1]) m.done = b.checked; }); ctx.save(d);
      });
      el.addEventListener('click', function (e) {
        var b;
        if ((b = e.target.closest('[data-delms]'))) { touch(d); var k = b.dataset.delms.split(':'), p = find(k[0]); p.ms = p.ms.filter(function (m) { return String(m.id) !== k[1]; }); ctx.save(d); }
        else if ((b = e.target.closest('[data-delp]'))) { if (confirm('이 프로젝트를 지울까요?')) { touch(d); d.projects = d.projects.filter(function (p) { return String(p.id) !== b.dataset.delp; }); ctx.save(d); } }
      });
      el.querySelectorAll('[data-proj]').forEach(function (x) { x.addEventListener('toggle', function () { touch(d); var p = find(x.dataset.proj); if (p) { p.open = x.open; ctx.saveQuiet(d); } }); });
      el.addEventListener('submit', function (e) {
        var f = e.target; e.preventDefault(); e.stopPropagation();
        if (f.dataset.addms) { var p = find(f.dataset.addms), t2 = f.elements.namedItem('title').value.trim(); if (!t2) return; touch(d); p = find(f.dataset.addms); p.ms.push({ id: Date.now(), title: t2, due: f.due.value, done: false }); p.open = true; ctx.save(d); }
        else if (f.hasAttribute('data-addp')) { var nm = f.elements.namedItem('name').value.trim(); if (!nm) return; touch(d); d.projects.push({ id: Date.now(), name: nm, due: f.due.value, open: true, ms: [] }); ctx.save(d); }
      });
    }
  });
})();
