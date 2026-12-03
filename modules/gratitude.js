/* 감사일기 — 날짜마다 적힌 줄 수만큼 보여요. data/gratitude.json 이 처음 내용이고, 고친 날은 이 브라우저에만 덮어써요. */
(function () {
  var cache = null, failed = false, job = null, migrating = false;
  function loadFile() {
    if (cache) return Promise.resolve(cache);
    if (failed) return Promise.reject(new Error('gratitude'));
    if (!job) job = fetch('data/gratitude.json', { cache: 'no-cache' }).then(function (r) {
      if (!r.ok) throw new Error('gratitude');
      return r.json();
    }).then(function (j) { cache = j; return j; }).catch(function (e) { failed = true; job = null; throw e; });
    return job;
  }
  loadFile().catch(function () {});
  function fileEntries() { return (cache && cache.entries) || {}; }
  function hasExample(entries) {
    return JSON.stringify(entries || {}).indexOf('(예시)') !== -1;
  }
  function migrate(d) {
    if (!d) return false;
    d.entries = d.entries || {};
    if (hasExample(d.entries)) { d.entries = {}; return true; }
    return false;
  }
  function ensure(d, ctx) {
    if (migrating || !migrate(d)) return;
    if (!ctx || !ctx.saveQuiet) return;
    migrating = true;
    try { ctx.saveQuiet(d); } finally { migrating = false; }
  }
  function linesFor(d, date) {
    if (d.entries && Object.prototype.hasOwnProperty.call(d.entries, date)) {
      var own = d.entries[date];
      return (own && own.length) ? own.slice() : [''];
    }
    var base = fileEntries()[date];
    return (base && base.length) ? base.slice() : [''];
  }
  function filled(lines) { return (lines || []).filter(function (x) { return String(x || '').trim(); }); }

  Dashboard.registerModule({
    id: 'gratitude',
    title: '감사일기',
    icon: 'quote',
    size: 'half',
    description: '날짜마다 감사한 일을 적어요. 줄 수는 그날 적은 만큼이에요. 이 브라우저에만 저장돼요.',
    defaults: function () { return { entries: {} }; },
    metric: function (ctx) {
      var d = ctx.data;
      ensure(d, ctx);
      if (!cache && !failed) loadFile().then(function () { ctx.refreshMetrics(); }).catch(function () {});
      var n = filled(linesFor(d, ctx.today())).length;
      return { label: '오늘 감사일기', value: String(n), unit: '줄', note: n ? '오늘 ' + n + '줄' : '오늘 적어 보세요' };
    },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data;
      ensure(d, ctx);
      if (!cache && !failed) {
        el.innerHTML = '<p class="muted small">감사일기를 불러오고 있어요…</p>';
        loadFile().then(function () { ctx.rerender(); ctx.refreshMetrics(); }).catch(function () { ctx.rerender(); });
        return;
      }
      if (failed && !cache) {
        el.innerHTML = '<p class="empty">감사일기 파일(data/gratitude.json)을 찾지 못했어요.</p>';
        return;
      }
      var today = ctx.today();
      var date = d.view && /^\d{4}-\d{2}-\d{2}$/.test(d.view) ? d.view : today;
      var lines = linesFor(d, date);
      var savedKeys = {};
      Object.keys(fileEntries()).forEach(function (k) { if (filled(fileEntries()[k]).length) savedKeys[k] = 1; });
      Object.keys(d.entries || {}).forEach(function (k) { if (filled(d.entries[k]).length) savedKeys[k] = 1; else if (d.entries[k] && !filled(d.entries[k]).length && fileEntries()[k]) delete savedKeys[k]; });
      var saved = Object.keys(savedKeys).sort().reverse();
      el.innerHTML = '<div class="field"><input type="date" data-day value="' + h(date) + '" aria-label="일기 날짜"><span class="small muted" style="align-self:center">' + (date === today ? '오늘' : '지난 날') + '</span></div>' +
        '<div class="stack" style="margin-top:8px" data-lines>' + lines.map(function (line, i) {
          return '<label class="grat-line"><span>' + (i + 1) + '</span><input type="text" data-line="' + i + '" maxlength="1000" value="' + h(line) + '" aria-label="감사한 일 ' + (i + 1) + '"></label>';
        }).join('') + '</div>' +
        '<button type="button" class="btn small" data-addline style="margin-top:8px">줄 추가</button>' +
        (saved.length ? '<details class="fold"><summary>적어 둔 날 ' + saved.length + '일</summary><ul class="list">' + saved.slice(0, 30).map(function (k) {
          var preview = filled(linesFor(d, k))[0] || '';
          return '<li><button type="button" class="btn small ghost" data-pick="' + h(k) + '">' + h(k.slice(5).replace('-', '/')) + '</button><span class="grow small">' + h(preview) + '</span></li>';
        }).join('') + '</ul></details>' : '') +
        '<p class="data-note" data-st>적는 대로 이 브라우저에만 저장돼요 · 한국 시간 날짜</p>';
      var st = el.querySelector('[data-st]'), timer;
      function collect() {
        return Array.prototype.map.call(el.querySelectorAll('[data-line]'), function (input) { return input.value; });
      }
      function commit(next) {
        var base = fileEntries()[date] || [];
        var same = JSON.stringify(next) === JSON.stringify(base);
        if (same) delete d.entries[date];
        else d.entries[date] = next;
        ctx.saveQuiet(d);
      }
      el.addEventListener('input', function (e) {
        if (!e.target.matches('[data-line]')) return;
        clearTimeout(timer);
        st.textContent = '저장 중…';
        timer = setTimeout(function () { commit(collect()); st.textContent = '저장했어요 · ' + date; }, 400);
      });
      el.querySelector('[data-addline]').addEventListener('click', function () {
        var next = collect();
        next.push('');
        commit(next);
        ctx.rerender();
      });
      el.querySelector('[data-day]').addEventListener('change', function (e) {
        d.view = e.target.value || today;
        ctx.save(d);
      });
      el.addEventListener('click', function (e) {
        var b = e.target.closest('[data-pick]');
        if (!b) return;
        d.view = b.dataset.pick;
        ctx.save(d);
      });
    }
  });
})();
