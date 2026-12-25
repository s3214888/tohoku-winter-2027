(function () {
  'use strict';
  const trip = window.TRIP;
  const state = window.TripState;
  const $ = id => document.getElementById(id);

  const escapeHtml = val => String(val || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));

  function emphasize(value) {
    const pattern = /(?:✅\s*已訂妥|已訂妥|已預約|已確認|免預約|僅現金|不收信用卡|Suica\s*區間外|遲到逾?\s*15\s*分|取消費|罰\s*¥[0-9,]+|無取消費|前日預約|投票中|最後入場|末班|電梯施工|[0-9]{1,2}:[0-9]{2}(?:[–—~～-][0-9]{1,2}:[0-9]{2})?(?:前)?)/g;
    const str = String(value || '');
    let out = '', i = 0;
    for (const m of str.matchAll(pattern)) {
      out += escapeHtml(str.slice(i, m.index)) + '<strong class="key-text">' + escapeHtml(m[0]) + '</strong>';
      i = m.index + m[0].length;
    }
    return out + escapeHtml(str.slice(i));
  }

  const symbols = {
    flight: '<path d="m3 12 7 1 7 7 2-1-4-7 5-6-1-2-7 5-7-4-2 1 5 7-5-1Z"/>',
    train: '<rect x="4" y="3" width="16" height="14" rx="3"/><path d="M4 11h16M8 17l-2 4m10-4 2 4M8.5 14h.01M15.5 14h.01"/>',
    taxi: '<path d="M5 17h14M6 17l1.5-6h9L18 17M8 11l1-3h6l1 3M7 17v2m10-2v2M9 14h.01M15 14h.01"/>',
    boat: '<path d="M3 17l2-5h14l2 5M5 12V7h14v5M12 7V4M3 20c2 1 4 1 6 0s4-1 6 0 4 1 6 0"/>',
    food: '<path d="M5 3v6c0 3 5 3 5 0V3M7.5 3v18M18 3c-5 3-5 10 0 10V3Zm0 10v8"/>',
    snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M8 4l4 4 4-4M8 20l4-4 4 4"/>',
    onsen: '<path d="M4 13h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3ZM8 9c0-2 1.5-2 1.5-4M12 9c0-2 1.5-2 1.5-4M16 9c0-2 1.5-2 1.5-4"/>',
    hotel: '<path d="m3 11 9-8 9 8M5 10v11h14V10M10 21v-7h4v7"/>',
    shop: '<path d="M5 8h14l2 13H3ZM8 8V6a4 4 0 0 1 8 0v2"/>',
    walk: '<circle cx="12" cy="5" r="2"/><path d="m9 21 2-7 3 2 2 5M11 10l-3 3m5-3 3 2"/>',
    map: '<path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/>'
  };
  const icon = type => '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + (symbols[type] || symbols.walk) + '</svg>';

  function badge(label) {
    if (!label) return '';
    let cls = '';
    if (/已訂|已確|已預/.test(label)) cls = 'booked';
    else if (/投票/.test(label)) cls = 'voting';
    else if (/紅線|注意|現金|須預約/.test(label)) cls = 'alert';
    else if (/彈性|待|碰運氣|備案/.test(label)) cls = 'pending';
    return '<span class="status ' + cls + '">' + escapeHtml(label) + '</span>';
  }

  let storage = null;
  try { storage = window.localStorage; } catch (_) {}

  const validTaskIds = trip.tasks.map(t => t.id);
  const loadedTasks = storage ? state.readTasks(storage, validTaskIds) : { ids: [], ok: false };
  const checked = new Set(loadedTasks.ids);
  let storageOk = loadedTasks.ok;
  const savedBranches = storage ? state.readBranches(storage) : {};
  let activeTheme = state.readTheme(storage, location.search);

  function applyTheme(themeId, persist) {
    if (!state.themes[themeId]) return;
    activeTheme = themeId;
    document.documentElement.dataset.theme = themeId;
    const meta = $('meta-theme-color');
    if (meta) meta.setAttribute('content', state.themes[themeId].color);
    document.querySelectorAll('[data-theme-pick]').forEach(btn => {
      const on = btn.dataset.themePick === themeId;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    });
    if (persist) state.saveTheme(storage, themeId);
  }
  applyTheme(activeTheme, false);

  let activeDayId = state.resolveDay(location.hash, trip.days);

  // Header badge & Flights
  if ($('last-updated-badge')) $('last-updated-badge').textContent = '資料更新：' + trip.updated;
  $('flights').innerHTML = trip.flights.map(f =>
    '<div class="flight-card">' +
      '<div class="flight-top"><span>' + escapeHtml(f.date) + ' · ' + escapeHtml(f.label) + '</span><span class="flight-no">' + escapeHtml(f.number) + '</span></div>' +
      '<div class="flight-leg">' +
        '<div><div class="flight-code">' + escapeHtml(f.from) + '</div><div class="flight-time">' + escapeHtml(f.fromName) + ' ' + escapeHtml(f.departure) + '</div></div>' +
        '<div class="flight-arrow">✈ 直飛</div>' +
        '<div style="text-align:right"><div class="flight-code">' + escapeHtml(f.to) + '</div><div class="flight-time">' + escapeHtml(f.toName) + ' ' + escapeHtml(f.arrival) + '</div></div>' +
      '</div>' +
      (f.note ? '<p class="fine-print">' + emphasize(f.note) + '</p>' : '') +
    '</div>'
  ).join('');

  function getActiveBranch(day) {
    if (!day.branches || !day.branches.length) return null;
    const chosen = savedBranches[day.id];
    return day.branches.find(b => b.id === chosen) || day.branches[0];
  }

  function renderDates() {
    $('dates').innerHTML = trip.days.map(d =>
      '<button type="button" class="date-btn' + (d.id === activeDayId ? ' is-active' : '') + (d.branches ? ' has-branch' : '') + '" data-day="' + d.id + '" aria-pressed="' + (d.id === activeDayId) + '">' +
        '<span class="d-num">' + escapeHtml(d.shortDay) + '</span>' +
        '<span class="d-md">' + escapeHtml(d.date) + '</span>' +
        '<span class="d-place">' + escapeHtml(d.shortPlace) + '</span>' +
      '</button>'
    ).join('');
  }

  function renderEvent(ev) {
    const cls = 'event-card' + (ev.highlight ? ' is-highlight' : '') + (ev.redline ? ' is-redline' : '');
    const bullets = ev.bullets && ev.bullets.length
      ? '<ul>' + ev.bullets.map(b => '<li>' + emphasize(b) + '</li>').join('') + '</ul>'
      : '';
    const links = [];
    if (ev.map) {
      links.push('<a class="map-link" target="_blank" rel="noopener noreferrer" href="' + state.mapUrl(ev.map) + '">' + icon('map') + 'Google Maps ↗</a>');
    }
    if (ev.directions) {
      links.push('<a class="ext-link" target="_blank" rel="noopener noreferrer" href="' + state.directionsUrl(ev.directions) + '">🧭 路線導航 ↗</a>');
    }
    if (ev.url) {
      const isVote = /script\.google\.com/.test(ev.url);
      links.push('<a class="ext-link' + (isVote ? ' is-vote' : '') + '" target="_blank" rel="noopener noreferrer" href="' + escapeHtml(ev.url) + '">' + escapeHtml(ev.urlLabel || '查看詳情 ↗') + '</a>');
    }

    let foldHtml = '';
    if (ev.fold) {
      const legsHtml = ev.fold.legs && ev.fold.legs.length
        ? '<div class="transfer-legs">' + ev.fold.legs.map(l =>
            '<div class="transfer-leg"><strong>' + emphasize(l.title) + '</strong><span>' + emphasize(l.detail) + '</span></div>'
          ).join('') + '</div>'
        : '';
      const notesHtml = ev.fold.notes && ev.fold.notes.length
        ? '<ul>' + ev.fold.notes.map(n => '<li>' + emphasize(n) + '</li>').join('') + '</ul>'
        : '';
      foldHtml = '<details class="fold-card"><summary class="fold-summary">' + escapeHtml(ev.fold.title) + '</summary><div class="fold-body">' +
        (ev.fold.intro ? '<p>' + emphasize(ev.fold.intro) + '</p>' : '') + legsHtml + notesHtml +
      '</div></details>';
    }

    return '<article class="' + cls + '">' +
      '<div class="event-time-col"><span class="event-time">' + escapeHtml(ev.time) + '</span><span class="event-icon">' + icon(ev.icon) + '</span></div>' +
      '<div>' +
        '<div class="event-head"><h3>' + escapeHtml(ev.title) + '</h3>' + badge(ev.status) + '</div>' +
        '<div class="event-body">' + (ev.desc ? '<p>' + emphasize(ev.desc) + '</p>' : '') + bullets + '</div>' +
        (links.length ? '<div class="event-links">' + links.join('') + '</div>' : '') +
        foldHtml +
      '</div>' +
    '</article>';
  }

  function renderDay(id) {
    activeDayId = id;
    const dayIdx = trip.days.findIndex(d => d.id === id);
    const day = trip.days[dayIdx] || trip.days[0];
    const branch = getActiveBranch(day);
    const events = branch ? branch.events : day.events;
    const redlines = (branch && branch.redlines) ? branch.redlines : day.redlines;

    renderDates();

    let branchHtml = '';
    if (day.branches && day.branches.length) {
      branchHtml = '<div class="branch-box">' +
        '<span class="branch-label">🔀 本日彈性分支切換（點擊即時切換行程）</span>' +
        '<div class="branch-tabs">' +
          day.branches.map(b =>
            '<button type="button" class="branch-btn' + (b.id === branch.id ? ' is-active' : '') + '" data-branch-day="' + day.id + '" data-branch-id="' + b.id + '">' + escapeHtml(b.label) + '</button>'
          ).join('') +
        '</div>' +
        '<p class="branch-desc">' + emphasize(branch.desc) + '</p>' +
      '</div>';
    }

    $('day-content').innerHTML =
      '<div class="day-banner">' +
        '<div class="day-banner-top"><span class="day-kicker">' + escapeHtml(day.shortDay) + ' · ' + escapeHtml(day.fullDate) + '</span>' + badge(day.badge) + '</div>' +
        '<h3 class="day-title">' + escapeHtml(day.title) + '</h3>' +
        '<p class="day-summary">' + emphasize(day.summary) + '</p>' +
        branchHtml +
      '</div>' +
      '<div class="timeline">' + events.map(renderEvent).join('') + '</div>';

    // Aside
    const asideParts = [];
    asideParts.push(
      '<div class="aside-card">' +
        '<h3>🏨 當晚住宿與行李</h3>' +
        '<p><strong>' + escapeHtml(day.stay) + '</strong></p>' +
        '<p style="margin-top:4px">' + emphasize(day.luggage) + '</p>' +
      '</div>'
    );
    if (redlines && redlines.length) {
      asideParts.push(
        '<div class="aside-card is-red">' +
          '<h3>⚠️ 今日必守紅線與防呆</h3>' +
          '<ul>' + redlines.map(r => '<li>' + emphasize(r) + '</li>').join('') + '</ul>' +
        '</div>'
      );
    }
    if (day.ramen) {
      asideParts.push(
        '<div class="aside-card is-ramen">' +
          '<h3>🍜 深夜宵夜拉麵（自由選配）</h3>' +
          '<p>' + emphasize(day.ramen) + '</p>' +
        '</div>'
      );
    }
    if (day.sources && day.sources.length) {
      asideParts.push(
        '<div class="aside-card">' +
          '<h3>🔗 官方與查核來源</h3>' +
          '<div class="event-links">' +
            day.sources.map(s => '<a class="ext-link" target="_blank" rel="noopener noreferrer" href="' + escapeHtml(s.url) + '">' + escapeHtml(s.title) + ' ↗</a>').join('') +
          '</div>' +
        '</div>'
      );
    }
    $('day-aside').innerHTML = asideParts.join('');

    // Pagination
    const prev = trip.days[dayIdx - 1];
    const next = trip.days[dayIdx + 1];
    $('day-pagination').innerHTML =
      '<button type="button" class="page-btn" ' + (prev ? 'data-day="' + prev.id + '"' : 'disabled') + '>' +
        (prev ? '← ' + escapeHtml(prev.shortDay) + ' ' + escapeHtml(prev.shortPlace) : '← 已是第一天') +
      '</button>' +
      '<button type="button" class="page-btn" ' + (next ? 'data-day="' + next.id + '"' : 'disabled') + '>' +
        (next ? escapeHtml(next.shortDay) + ' ' + escapeHtml(next.shortPlace) + ' →' : '已是最後一天 →') +
      '</button>';
  }

  function selectDay(id, shouldScroll) {
    if (!trip.days.some(d => d.id === id)) return;
    renderDay(id);
    if (location.hash !== '#' + id) {
      history.replaceState(null, '', '#' + id);
    }
    if (shouldScroll) {
      const target = $('itinerary');
      if (target) target.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }

  // Event delegation for Theme switcher, Day buttons & Branch switchers
  document.addEventListener('click', e => {
    const themeBtn = e.target.closest('[data-theme-pick]');
    if (themeBtn) {
      applyTheme(themeBtn.dataset.themePick, true);
      return;
    }
    const dayBtn = e.target.closest('[data-day]');
    if (dayBtn && !dayBtn.disabled) {
      selectDay(dayBtn.dataset.day, dayBtn.classList.contains('page-btn'));
      return;
    }
    const dayNav = e.target.closest('[data-day-nav]');
    if (dayNav) {
      const targetId = (dayNav.getAttribute('href') || '').replace(/^#/, '');
      if (trip.days.some(d => d.id === targetId)) {
        e.preventDefault();
        selectDay(targetId, true);
      }
      return;
    }
    const brBtn = e.target.closest('[data-branch-id]');
    if (brBtn) {
      const dId = brBtn.dataset.branchDay;
      const bId = brBtn.dataset.branchId;
      savedBranches[dId] = bId;
      if (storage) state.saveBranches(storage, savedBranches);
      renderDay(dId);
    }
  });

  window.addEventListener('hashchange', () => {
    const resolved = state.resolveDay(location.hash, trip.days);
    if (resolved !== activeDayId) renderDay(resolved);
  });

  // Render Hotels
  $('hotels').innerHTML = trip.hotels.map(h =>
    '<article class="hotel-card">' +
      '<div class="hotel-top"><span class="hotel-dates">' + escapeHtml(h.dates) + ' · ' + escapeHtml(h.nights) + '</span>' + badge(h.status) + '</div>' +
      '<h3>' + escapeHtml(h.name) + '</h3>' +
      '<p class="hotel-meta">' + emphasize(h.meta) + '</p>' +
      '<div class="hotel-note">' + emphasize(h.note) + '</div>' +
      '<div class="event-links">' +
        '<a class="map-link" target="_blank" rel="noopener noreferrer" href="' + state.mapUrl(h.query) + '">' + icon('map') + 'Google Maps ↗</a>' +
        (h.url ? '<a class="ext-link" target="_blank" rel="noopener noreferrer" href="' + escapeHtml(h.url) + '">官方網站 ↗</a>' : '') +
      '</div>' +
    '</article>'
  ).join('');

  // Render Reservations
  $('reservation-list').innerHTML = trip.reservations.map(r =>
    '<article class="reservation-card' + (/投票/.test(r.status) ? ' is-voting' : '') + '">' +
      '<div class="reservation-meta"><time>' + escapeHtml(r.date) + '</time>' + badge(r.status) + '</div>' +
      '<h3>' + escapeHtml(r.name) + '</h3>' +
      '<p class="reservation-time">' + escapeHtml(r.time) + ' · ' + escapeHtml(r.party) + '</p>' +
      '<p class="reservation-detail">' + emphasize(r.note) + '</p>' +
      '<div class="reservation-links">' +
        '<a class="ext-link" data-day-nav href="#' + escapeHtml(r.day) + '">查看當日行程</a>' +
        (r.url ? '<a class="ext-link' + (/投票/.test(r.status) ? ' is-vote' : '') + '" target="_blank" rel="noopener noreferrer" href="' + escapeHtml(r.url) + '">' + escapeHtml(r.urlLabel || '官網／詳情 ↗') + '</a>' : '') +
      '</div>' +
    '</article>'
  ).join('');

  // Render Checklist
  function renderTaskRow(t) {
    const done = checked.has(t.id);
    return '<div class="task' + (done ? ' is-done' : '') + '">' +
      '<input type="checkbox" id="task-' + t.id + '" data-task="' + t.id + '"' + (done ? ' checked' : '') + '>' +
      '<div><label for="task-' + t.id + '"><span class="task-tag">' + escapeHtml(t.tag) + '</span>' + escapeHtml(t.title) + '</label>' +
      '<p>' + emphasize(t.detail) + '</p></div>' +
      (t.day ? '<a class="task-link" data-day-nav href="#' + escapeHtml(t.day) + '" aria-label="查看當日行程">↗</a>' : '<span></span>') +
    '</div>';
  }
  const groups = [
    { title: '出發前準備與機場紅線', items: trip.tasks.filter(t => t.group === 'pre') },
    { title: '訂位確認、接駁與行前最終複核', items: trip.tasks.filter(t => t.group !== 'pre') }
  ];
  $('tasks').innerHTML = groups.map(g =>
    '<h3 class="task-group-heading">' + escapeHtml(g.title) + '</h3>' + g.items.map(renderTaskRow).join('')
  ).join('');

  function renderProgress() {
    $('task-count').textContent = checked.size + ' / ' + trip.tasks.length;
    $('task-progress').setAttribute('aria-valuemax', trip.tasks.length);
    $('task-progress').setAttribute('aria-valuenow', checked.size);
    $('progress-fill').style.width = (trip.tasks.length ? (checked.size / trip.tasks.length * 100) : 0) + '%';
    $('storage-note').textContent = (storageOk
      ? '勾選狀態已自動保存於本機瀏覽器（不跨裝置同步）。'
      : '目前為無痕或受限模式，重整後可能不保留勾選。') + '實際訂位進度仍以各日狀態標籤為準。';
  }

  $('tasks').addEventListener('change', e => {
    const inp = e.target;
    if (!inp.matches('[data-task]')) return;
    if (inp.checked) checked.add(inp.dataset.task); else checked.delete(inp.dataset.task);
    inp.closest('.task').classList.toggle('is-done', inp.checked);
    storageOk = storage ? state.saveTasks(storage, [...checked]) : false;
    renderProgress();
  });

  renderProgress();
  renderDay(activeDayId);
})();
