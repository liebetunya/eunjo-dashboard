/* 감사일기 — 하루에 세 줄. 날짜(한국 시간)별로 이 브라우저 localStorage에만 저장해요. */
(function () {
  Dashboard.registerModule({
    id: 'gratitude',
    title: '감사일기',
    icon: 'quote',
    size: 'half',
    description: '하루에 감사한 일 세 줄을 적어요. 날짜별로 이 브라우저에만 저장돼요.',
    defaults: { entries: {} },
    metric: function (ctx) {
      var lines = (ctx.data.entries || {})[ctx.today()] || [];
      var n = lines.filter(function (x) { return String(x || '').trim(); }).length;
      return { label: '오늘 감사일기', value: n + '/3', note: n ? '오늘 세 줄 중 ' + n + '줄' : '오늘 세 줄을 적어 보세요' };
    },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data;
      d.entries = d.entries || {};
      var today = ctx.today();
      var date = d.view && /^\d{4}-\d{2}-\d{2}$/.test(d.view) ? d.view : today;
      Object.keys(d.entries).forEach(function (k) {
        if ((new Date(today) - new Date(k)) / 864e5 > 400) delete d.entries[k];
      });
      var lines = d.entries[date] || ['', '', ''];
      lines = [lines[0] || '', lines[1] || '', lines[2] || ''];
      var saved = Object.keys(d.entries).filter(function (k) {
        return (d.entries[k] || []).some(function (x) { return String(x || '').trim(); });
      }).sort().reverse();
      el.innerHTML = '<div class="field"><input type="date" data-day value="' + h(date) + '" aria-label="일기 날짜"><span class="small muted" style="align-self:center">' + (date === today ? '오늘' : '지난 날') + '</span></div>' +
        '<div class="stack" style="margin-top:8px">' + [0, 1, 2].map(function (i) {
          return '<label class="grat-line"><span>' + (i + 1) + '</span><input type="text" data-line="' + i + '" maxlength="120" placeholder="감사한 일 ' + (i + 1) + '" value="' + h(lines[i]) + '" aria-label="감사한 일 ' + (i + 1) + '"></label>';
        }).join('') + '</div>' +
        (saved.length ? '<details class="fold"><summary>적어 둔 날 ' + saved.length + '일</summary><ul class="list">' + saved.slice(0, 14).map(function (k) {
          var preview = (d.entries[k] || []).map(function (x) { return String(x || '').trim(); }).filter(Boolean)[0] || '';
          return '<li><button type="button" class="btn small ghost" data-pick="' + h(k) + '">' + h(k.slice(5).replace('-', '/')) + '</button><span class="grow small">' + h(preview) + '</span></li>';
        }).join('') + '</ul></details>' : '') +
        '<p class="data-note" data-st>적는 대로 이 브라우저에만 저장돼요 · 한국 시간 날짜</p>';
      var st = el.querySelector('[data-st]'), timer;
      function collect() {
        return [0, 1, 2].map(function (i) { return el.querySelector('[data-line="' + i + '"]').value; });
      }
      el.addEventListener('input', function (e) {
        if (!e.target.matches('[data-line]')) return;
        clearTimeout(timer);
        st.textContent = '저장 중…';
        timer = setTimeout(function () {
          var next = collect();
          if (next.some(function (x) { return x.trim(); })) d.entries[date] = next;
          else delete d.entries[date];
          ctx.saveQuiet(d);
          st.textContent = '저장했어요 · ' + date;
        }, 400);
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
