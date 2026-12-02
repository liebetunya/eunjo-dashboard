/* 시계·날짜 — 지금 시각, 오늘 날짜, 하루·한 해가 얼마나 지났는지 */
(function () {
  Dashboard.registerModule({
    id: 'clock',
    title: '시계·날짜',
    icon: 'clock',
    size: 'half',
    description: '지금 시각과 날짜, 오늘 하루와 올해가 얼마나 지났는지 보여 줘요.',
    render: function (el, ctx) {
      var DOW = { Sun: '일', Mon: '월', Tue: '화', Wed: '수', Thu: '목', Fri: '금', Sat: '토' };
      function draw() {
        var g = Dashboard.seoulParts(new Date()), hour = Number(g.hour), minute = Number(g.minute);
        var dayPct = Math.floor((hour * 60 + minute) / 1440 * 100);
        var y = Number(g.year), start = Date.parse(y + '-01-01T00:00:00+09:00'), end = Date.parse((y + 1) + '-01-01T00:00:00+09:00');
        var yearPct = Math.max(0, Math.min(100, Math.floor((Date.now() - start) / (end - start) * 100)));
        var greet = hour < 6 ? '늦은 밤이에요' : hour < 12 ? '좋은 아침이에요' : hour < 18 ? '오후도 힘내요' : '오늘 하루 수고했어요';
        el.innerHTML = '<div class="clock-time">' + g.hour + ':' + g.minute + '<span class="muted" style="font-size:22px">:' + g.second + '</span></div>' +
          '<p style="margin-top:4px;font-weight:700">' + y + '년 ' + Number(g.month) + '월 ' + Number(g.day) + '일 ' + (DOW[g.weekday] || '') + '요일 · 24시간 · 한국 시간 · <span class="muted">' + greet + ', ' + ctx.h(Dashboard._state().profile.name) + '님</span></p>' +
          '<div class="stack" style="margin-top:12px"><div><div class="small" style="display:flex;justify-content:space-between"><span>오늘 지난 시간</span><b>' + dayPct + '%</b></div><div class="progress"><i style="width:' + dayPct + '%"></i></div></div>' +
          '<div><div class="small" style="display:flex;justify-content:space-between"><span>' + y + '년 지난 날</span><b>' + yearPct + '%</b></div><div class="progress"><i style="width:' + yearPct + '%;background:#5EB1FF"></i></div></div></div>';
      }
      draw(); ctx.every(1000, draw);
    }
  });
})();
