/* 지금 읽는 책 — 제목과 한 줄을 이 브라우저에만 저장해요. 처음 제목은 예시예요. */
(function () {
  Dashboard.registerModule({
    id: 'reading',
    title: '지금 읽는 책',
    icon: 'note',
    size: 'half',
    description: '지금 읽는 책 제목과 어디까지 읽었는지 적어 둬요.',
    defaults: {
      title: '부자아빠의 비즈니스 스쿨 (예시)',
      note: ''
    },
    render: function (el, ctx) {
      var h = ctx.h, d = ctx.data, timer;
      var raw = d.title || '';
      var shown = raw.replace(/\(예시\)/g, '').trim() || '제목을 적어 주세요';
      el.innerHTML = '<p class="quote">『' + h(shown) + '』</p>' +
        '<p class="small muted">지금 읽는 책' + (/\(예시\)/.test(raw) ? ' · 처음 제목은 예시예요' : '') + '</p>' +
        '<form class="stack" data-book style="margin-top:10px">' +
        '<label class="small">제목<input type="text" name="title" maxlength="80" value="' + h(raw) + '" aria-label="책 제목"></label>' +
        '<label class="small">어디까지 / 한 줄<input type="text" name="note" maxlength="160" value="' + h(d.note || '') + '" placeholder="예: 3장까지" aria-label="읽은 위치 또는 한 줄"></label>' +
        '<p class="data-note" data-st>적는 대로 이 브라우저에만 저장돼요</p></form>';
      var f = el.querySelector('[data-book]'), st = el.querySelector('[data-st]');
      f.addEventListener('input', function () {
        clearTimeout(timer);
        st.textContent = '저장 중…';
        timer = setTimeout(function () {
          d.title = f.title.value.trim();
          d.note = f.note.value;
          ctx.saveQuiet(d);
          var q = el.querySelector('.quote');
          if (q) q.textContent = '『' + ((d.title || '').replace(/\(예시\)/g, '').trim() || '제목을 적어 주세요') + '』';
          st.textContent = '저장했어요';
        }, 400);
      });
    }
  });
})();
