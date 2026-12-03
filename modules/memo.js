/* 메모 — 적는 대로 자동 저장. 처음 글은 비어 있어요. */
(function () {
  var OLD = '오늘 떠오른 아이디어를 적어 두세요.\n- \n- ';
  var migrating = false;
  function isLegacy(text) {
    if (text == null) return false;
    if (String(text).indexOf('(예시)') !== -1) return true;
    var t = String(text).replace(/\r\n/g, '\n');
    return t === OLD || t.trim() === '오늘 떠오른 아이디어를 적어 두세요.';
  }
  function migrate(d) {
    if (!d || d.mode === 'custom' || d.mode === 'file') return false;
    if (isLegacy(d.text)) { d.text = ''; d.mode = 'file'; return true; }
    d.mode = 'custom';
    return true;
  }
  function ensure(d, ctx) {
    if (migrating || !migrate(d)) return;
    if (!ctx || !ctx.saveQuiet) return;
    migrating = true;
    try { ctx.saveQuiet(d); } finally { migrating = false; }
  }
  Dashboard.registerModule({
    id: 'memo',
    title: '메모',
    icon: 'note',
    size: 'half',
    multiple: true,
    description: '적는 대로 자동 저장되는 메모장. 여러 개 만들 수 있어요.',
    defaults: { text: '', mode: 'file' },
    render: function (el, ctx) {
      var d = ctx.data, t;
      ensure(d, ctx);
      if (d.text == null) d.text = '';
      el.innerHTML = '<textarea aria-label="메모" maxlength="5000">' + ctx.h(d.text) + '</textarea><p class="data-note" data-st>자동 저장돼요 · ' + d.text.length + '자</p>';
      var ta = el.querySelector('textarea'), st = el.querySelector('[data-st]');
      ta.addEventListener('input', function () {
        clearTimeout(t);
        st.textContent = '저장 중…';
        t = setTimeout(function () { d.text = ta.value; d.mode = 'custom'; d.updated = new Date().toISOString(); ctx.saveQuiet(d); st.textContent = '저장했어요 · ' + ta.value.length + '자'; }, 400);
      });
    }
  });
})();
