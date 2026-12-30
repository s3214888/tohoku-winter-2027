(function () {
  'use strict';
  const trip = window.TRIP;
  const state = window.TripState;
  const vault = window.TripVault;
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
    taxi: '<path d="M5 17h14M6 17l1.5-6h9L18 17M8 11l1-3h6l1 3M7 17v2m10-2v2M9 14h.01M15.5 14h.01"/>',
    boat: '<path d="M3 17l2-5h14l2 5M5 12V7h14v5M12 7V4M3 20c2 1 4 1 6 0s4-1 6 0 4 1 6 0"/>',
    food: '<path d="M5 3v6c0 3 5 3 5 0V3M7.5 3v18M18 3c-5 3-5 10 0 10V3Zm0 10v8"/>',
    snow: '<path d="M12 2v20M3.3 7l17.4 10M3.3 17 20.7 7M8 4l4 4 4-4M8 20l4-4 4 4"/>',
    onsen: '<path d="M4 13h16v3a5 5 0 0 1-5 5H9a5 5 0 0 1-5-5v-3ZM8 9c0-2 1.5-2 1.5-4M12 9c0-2 1.5-2 1.5-4M16 9c0-2 1.5-2 1.5-4"/>',
    hotel: '<path d="m3 11 9-8 9 8M5 10v11h14V10M10 21v-7h4v7"/>',
    shop: '<path d="M5 8h14l2 13H3ZM8 8V6a4 4 0 0 1 8 0v2"/>',
    walk: '<circle cx="12" cy="5" r="2"/><path d="m9 21 2-7 3 2 2 5M11 10l-3 3m5-3 3 2"/>',
    clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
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
  let pendingStaffId = null;
  let activeShopCat = 'all';
  let shopRenderToken = 0;
  const validShopIds = (trip.shopGuide && trip.shopGuide.items ? trip.shopGuide.items : []).map(x => x.id);
  const shopDone = new Set(storage && state.readShopDone ? state.readShopDone(storage, validShopIds) : []);

  function shopImageSearchUrl(query) {
    return 'https://www.google.com/search?tbm=isch&q=' + encodeURIComponent(query || '');
  }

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

  let toastTimer = null;
  function showToast(msg) {
    const el = $('copy-toast');
    if (!el) return;
    el.textContent = msg;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => { el.hidden = true; }, 2200);
  }

  function copyText(text) {
    if (!text) return;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(() => showToast('✅ 已複製：' + text)).catch(() => fallbackCopy(text));
    } else {
      fallbackCopy(text);
    }
  }
  function fallbackCopy(text) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    try { document.execCommand('copy'); showToast('✅ 已複製：' + text); } catch (_) {}
    document.body.removeChild(ta);
  }

  // Render Vault UI helpers
  function taxiContact(id) {
    if (id !== 'res-shinonome') return '';
    return '<div class="taxi-contact">' +
      '<a href="https://line.me/R/ti/p/@562ppjjf?ts=11270933&amp;oat_content=url" target="_blank" rel="noopener noreferrer">東雲官方 LINE ↗</a>' +
      '<span>LINE ID　@562ppjjf</span>' +
      '<a href="tel:+81237352525">電話 0237-35-2525</a>' +
      '<small>LINE 需網路，急事可用電話（需語音服務）。</small></div>';
  }

  function renderVaultStrip(vaultId, staffLabel) {
    if (!vaultId || !vault) return '';
    if (!vault.isUnlocked()) {
      return '<div style="margin-top:8px"><button type="button" class="vault-locked-chip" data-vault-open data-pending-staff="' + escapeHtml(vaultId) + '">🔒 解鎖查看確認編號與 🇯🇵 櫃檯出示卡</button></div>';
    }
    const item = vault.getItem(vaultId);
    if (!item) return '';
    return '<div class="vault-strip">' +
      '<div class="vault-strip-head">' +
        '<span class="vault-strip-label">' + escapeHtml(item.codeLabel || '確認編號') + '</span>' +
        '<span class="vault-strip-holder">' + escapeHtml(item.holder || '') + '</span>' +
      '</div>' +
      '<div class="vault-strip-code">' + escapeHtml(item.code) + '</div>' +
      '<div class="vault-strip-actions">' +
        '<button type="button" class="staff-open-btn" data-staff-open="' + escapeHtml(vaultId) + '">' + escapeHtml(staffLabel || '🇯🇵 櫃檯大字出示卡') + '</button>' +
        '<button type="button" class="copy-btn" data-copy="' + escapeHtml(item.code) + '">📋 複製編號</button>' +
      '</div>' +
    '</div>';
  }

  function renderVaultStatusChrome() {
    const unlocked = vault && vault.isUnlocked();
    const count = unlocked ? vault.getAllCount() : 15;
    const navBtn = $('vault-nav-btn');
    if (navBtn) {
      navBtn.textContent = unlocked ? ('🔓 憑證已解鎖（' + count + '）') : '🔒 解鎖憑證';
      navBtn.classList.toggle('is-unlocked', unlocked);
    }
    const heroBtn = $('vault-hero-btn');
    if (heroBtn) {
      heroBtn.textContent = unlocked ? '🔓 憑證已解鎖 · 現場可用' : '🔒 解鎖團員憑證';
      heroBtn.classList.toggle('is-unlocked', unlocked);
    }
    const banner = $('vault-banner');
    if (banner) {
      banner.classList.toggle('is-unlocked', unlocked);
      if (unlocked) {
        banner.innerHTML =
          '<div class="vault-banner-text">' +
            '<strong>🔓 團員憑證保險箱已於本機解鎖（共 ' + count + ' 筆）</strong>' +
            '<span>每間飯店、餐廳、專車與當日行程卡皆可直接點開 🇯🇵 全螢幕日文出示卡，離線時一樣可用！</span>' +
          '</div>' +
          '<button type="button" class="vault-banner-btn" id="banner-lock-btn">🔒 上鎖清除</button>';
      } else {
        banner.innerHTML =
          '<div class="vault-banner-text">' +
            '<strong>🔒 訂房編號、餐廳預約碼與 🇯🇵 櫃檯出示卡已加密保護</strong>' +
            '<span>輸入四人通關密碼即可於手機本機解鎖（輸一次記整趟，公開網頁上永遠只有 AES-256 亂碼）。</span>' +
          '</div>' +
          '<button type="button" class="vault-banner-btn" data-vault-open>🔓 立即解鎖全部憑證</button>';
      }
    }
  }

  function renderFlights() {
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
        renderVaultStrip(f.vaultId, '🪪 登機代號大字卡') +
      '</div>'
    ).join('');
  }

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

  const fieldIndex = new Map();
  for (const day of trip.days) {
    for (const branch of day.branches || [day]) {
      for (const ev of branch.events) {
        if (ev.field?.key) fieldIndex.set(ev.field.key, ev.field);
      }
    }
  }

  function renderField(g) {
    if (!g) return '';
    const links = Object.entries(g.links).map(([label, path]) =>
      '<a class="map-link" target="_blank" rel="noopener noreferrer" href="https://' + escapeHtml(path) + '">' + escapeHtml(label) + ' ↗</a>').join('');
    return '<details class="fold-card"><summary class="fold-summary">現場攻略｜' + escapeHtml(g.name) +
      '</summary><div class="fold-body"><p><strong>' + emphasize(g.tip) + '</strong></p><div class="leg-links">' +
      links + '</div>' + g.groups.map(fold => renderFold({ fold })).join('') + '</div></details>';
  }

  function renderMarketGuide() {
    return '<details class="fold-card"><summary class="fold-summary">市場攻略｜代烤日文・攤位・回程</summary><div class="fold-body">' +
      '<a class="map-link" target="_blank" rel="noopener noreferrer" href="https://www.nakaoroshi.or.jp/trader/sketch">官方場內攤位圖 ↗</a>' +
      '<p>給 6 號ごはんセット櫃檯看｜能代烤嗎？費用、等候時間和取餐方式？</p>' +
      '<div class="transfer-leg" lang="ja"><strong>ここで貝を焼いてもらえますか？<br>いくらですか？<br>何分かかりますか？<br>どうやって受け取りますか？</strong></div>' +
      trip.marketGuide.map(fold => renderFold({ fold })).join('') + '</div></details>';
  }

  function renderFold(ev) {
    let foldHtml = '';
    if (ev.fold) {
      const legsHtml = ev.fold.legs && ev.fold.legs.length
        ? '<div class="transfer-legs">' + ev.fold.legs.map(l => {
            const legLinks = [];
            if (l.map) {
              legLinks.push('<a class="map-link" target="_blank" rel="noopener noreferrer" href="' + state.mapUrl(l.map) + '">' + icon('map') + 'Google Maps ↗</a>');
            }
            if (l.maps && l.maps.length) {
              l.maps.forEach(m => {
                legLinks.push('<a class="map-link" target="_blank" rel="noopener noreferrer" href="' + state.mapUrl(m.query) + '">' + icon('map') + escapeHtml(m.label) + ' ↗</a>');
              });
            }
            return '<div class="transfer-leg"><strong>' + emphasize(l.title) + '</strong><span>' + emphasize(l.detail) + '</span>' +
              (legLinks.length ? '<div class="leg-links">' + legLinks.join('') + '</div>' : '') +
            '</div>';
          }).join('') + '</div>'
        : '';
      const notesHtml = ev.fold.notes && ev.fold.notes.length
        ? '<ul>' + ev.fold.notes.map(n => '<li>' + emphasize(n) + '</li>').join('') + '</ul>'
        : '';
      foldHtml = '<details class="fold-card"><summary class="fold-summary">' + escapeHtml(ev.fold.title) + '</summary><div class="fold-body">' +
        (ev.fold.intro ? '<p>' + emphasize(ev.fold.intro) + '</p>' : '') + legsHtml + notesHtml +
      '</div></details>';
    }

    return foldHtml;
  }

  // Yahoo!乗換案内 uses distinct station IDs for JR and the subway.
  const yahooStations = new Map(Object.entries({
    '仙台':21044, '仙台(地下鉄)':29312, '仙台空港(鉄道)':29549, '卸町(宮城県)':29763,
    '宮城野通':29760, '長町南':21065, '東塩釜':21077, '松島海岸':21094,
    '山形':21392, '大石田':21311, '山寺':21394, 'かみのやま温泉':21320, '石巻':20980
  }));

  function yahooRoute(start, end, busOrigin, localBus) {
    const subway = [start, end].some(n => ['卸町（宮城）','長町南','宮城野通'].includes(n));
    const station = name => {
      if (name === '仙台' && subway) return '仙台(地下鉄)';
      if (name === '仙台空港') return '仙台空港(鉄道)';
      return name === '卸町（宮城）' ? '卸町(宮城県)' : name;
    };
    const from = station(start), to = station(end);
    const params = new URLSearchParams({from, to, type:'1', ticket:'ic', s:'0', ws:'3', tws:'2'});
    if (busOrigin) {
      params.set('flatlon', busOrigin);
      params.set('lb', '1');
      params.set('s', '2');
    } else if (yahooStations.has(from)) params.set('flatlon', ',,' + yahooStations.get(from));
    if (localBus) {
      params.set('lb', '1');
      params.set('s', '2');
    }
    if (yahooStations.has(to)) params.set('tlatlon', ',,' + yahooStations.get(to));
    // Keep time unset so reopening a cached day never replays an old train.
    const web = 'https://transit.yahoo.co.jp/search/result?' + params;
    const app = 'https://approach.yahoo.co.jp/r/ODEHNM?preview=auto&src=' + encodeURIComponent(web);
    return {from, to, web, app};
  }

  function renderTransit(routes) {
    if (!routes || !routes.length) return '';
    const links = routes.map(({start, end, url, label, busOrigin, localBus}) => {
      if (url) {
        if (!url.startsWith('https://')) throw new Error('Invalid transit link');
        return '<a class="trip-transit" target="_blank" rel="noopener noreferrer" href="' +
          escapeHtml(url) + '">' + escapeHtml(label) + ' ↗</a>';
      }
      const {from, to, web, app} = yahooRoute(start, end, busOrigin, localBus);
      const route = escapeHtml(from + ' → ' + to);
      return '<div class="yahoo-route"><a class="trip-transit" rel="noreferrer" href="' +
        escapeHtml(app) + '"><span>Yahoo!乗換案内 ↗</span>' + route +
        '</a><a class="yahoo-web" target="_blank" rel="noopener noreferrer" aria-label="' +
        route + ' 網頁版" href="' + escapeHtml(web) + '">網頁版 ↗</a></div>';
    });
    return '<div class="trip-routes">' + links.join('') +
      (routes[0].start ? '<small>查現在出發的班次。若 App 未開啟，請點網頁版。預查行程請調整日本日期與時間。</small>' : '') + '</div>';
  }

  const checkedActions = new Set();
  let persistent = Boolean(storage);
  const taskId = (day, action) => 'tohoku27.' + day + '.' + action.key;
  const isTask = a => !['info', 'time'].includes(a.key);
  function actionRow(day, a) {
    if (!isTask(a)) return '<p class="cue ' + a.key + '">' + (a.key === 'time' ? '⏱ ' : 'ⓘ ') + escapeHtml(a.text) + '</p>';
    const id = taskId(day, a);
    try { if (persistent && storage.getItem(id) === '1') checkedActions.add(id); }
    catch { persistent = false; }
    return '<label class="mission"><input type="checkbox" data-mission="' + escapeHtml(id) + '"' +
      (checkedActions.has(id) ? ' checked' : '') + '><span>' + escapeHtml(a.text) + '</span></label>';
  }
  function missionList(day, events) {
    const tasks = events.flatMap(e => e.actions || []).filter(isTask);
    const rows = tasks.map(a => actionRow(day,a)).join('');
    const done = tasks.filter(a => checkedActions.has(taskId(day,a))).length;
    return '<section class="missions"><strong>今日必做　<span aria-live="polite">' + done + ' / ' + tasks.length +
      '</span></strong><progress aria-label="今日進度" max="' + tasks.length + '" value="' + done + '"></progress>' + rows +
      '<small>' + (persistent ? '與下方行程卡連動，僅儲存在這台裝置' : '無法儲存，僅本次開啟有效') + '</small></section>';
  }
  document.addEventListener('change', event => {
    const id = event.target.dataset.mission;
    if (!id) return;
    const done = event.target.checked;
    if (done) checkedActions.add(id); else checkedActions.delete(id);
    try { if (persistent) storage.setItem(id, done ? '1' : '0'); }
    catch { persistent = false; document.querySelector('.missions small').textContent = '無法儲存，僅本次開啟有效'; }
    document.querySelectorAll('[data-mission]').forEach(el => {
      if (el.dataset.mission === id) el.checked = done;
    });
    const box = document.querySelector('.missions');
    const count = box.querySelectorAll('input:checked').length;
    const bar = box.querySelector('progress');
    bar.value = count;
    box.querySelector('[aria-live]').textContent = count + ' / ' + bar.max;
  });

  function renderEvent(dayId, ev) {
    const cls = 'event-card' + (ev.highlight ? ' is-highlight' : '') + (ev.redline ? ' is-redline' : '');
    const bullets = ev.bullets && ev.bullets.length
      ? '<ul>' + ev.bullets.map(b => '<li>' + emphasize(b) + '</li>').join('') + '</ul>'
      : '';
    const links = [];

    const matchedVaultId = ev.vaultId || (vault ? vault.matchEventVaultId(dayId, ev.title) : null);
    if (matchedVaultId && vault) {
      if (vault.isUnlocked()) {
        const vItem = vault.getItem(matchedVaultId);
        if (vItem) {
          const shortCode = vItem.code.length <= 18 ? (' · ' + vItem.code) : '';
          links.push('<button type="button" class="staff-open-btn" data-staff-open="' + escapeHtml(matchedVaultId) + '">🇯🇵 櫃檯大字出示卡' + escapeHtml(shortCode) + '</button>');
        }
      } else {
        links.push('<button type="button" class="vault-locked-chip" data-vault-open data-pending-staff="' + escapeHtml(matchedVaultId) + '">🔒 解鎖憑證出示卡</button>');
      }
    }

    if (ev.map) {
      links.push('<a class="map-link" target="_blank" rel="noopener noreferrer" href="' + state.mapUrl(ev.map) + '">' + icon('map') + 'Google Maps ↗</a>');
    }
    if (ev.extraMaps && ev.extraMaps.length) {
      ev.extraMaps.forEach(m => {
        links.push('<a class="map-link is-sub" target="_blank" rel="noopener noreferrer" href="' + state.mapUrl(m.query) + '">' + icon('map') + escapeHtml(m.label) + ' ↗</a>');
      });
    }
    if (ev.directions) {
      links.push('<a class="ext-link" target="_blank" rel="noopener noreferrer" href="' + state.directionsUrl(ev.directions) + '">🧭 路線導航 ↗</a>');
    }
    if (ev.url) {
      const isVote = /script\.google\.com/.test(ev.url);
      links.push('<a class="ext-link' + (isVote ? ' is-vote' : '') + '" target="_blank" rel="noopener noreferrer" href="' + escapeHtml(ev.url) + '">' + escapeHtml(ev.urlLabel || '查看詳情 ↗') + '</a>');
    }

    const foldHtml = renderFold(ev) + (Number.isInteger(ev.hotelGuide)
      ? renderFold({ fold: trip.hotels[ev.hotelGuide].guide }) : '');

    return '<article class="' + cls + '">' +
      '<div class="event-time-col"><span class="event-time">' + escapeHtml(ev.time) + '</span><span class="event-icon">' + icon(ev.icon) + '</span></div>' +
      '<div>' +
        '<div class="event-head"><h3>' + escapeHtml(ev.title) + '</h3>' + badge(ev.status) + '</div>' +
        (ev.actions || []).map(a => actionRow(dayId,a)).join('') +
        '<div class="event-body">' + (ev.desc ? '<p>' + emphasize(ev.desc) + '</p>' : '') + bullets + '</div>' +
        (links.length ? '<div class="event-links">' + links.join('') + '</div>' : '') +
        taxiContact(matchedVaultId) +
        renderTransit(ev.transit) +
        renderField(ev.field || fieldIndex.get(ev.fieldRef)) +
        (ev.marketGuide ? renderMarketGuide() : foldHtml) +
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
    const morning = (branch && branch.morning) ? branch.morning : day.morning;

    renderDates();

    let morningHtml = '';
    if (morning) {
      morningHtml = '<div class="morning-strip">' +
        '<div class="m-tile"><span>⏰ 起床盥洗（抓 60 分）</span><strong>' + escapeHtml(morning.wake) + '</strong></div>' +
        '<div class="m-tile is-meet"><span>🚪 集合時間（提早 10 分）</span><strong>' + escapeHtml(morning.meet) + '</strong></div>' +
        '<div class="m-tile"><span>🚦 首段出發</span><strong>' + escapeHtml(morning.depart) + '</strong></div>' +
        '<div class="m-tile is-sleep"><span>💤 睡足 7 小時就寢基準</span><strong>' + escapeHtml(morning.sleepPrev) + '</strong></div>' +
      '</div>';
    }

    let branchHtml = '';
    if (day.branches && day.branches.length) {
      branchHtml = '<div class="branch-box">' +
        '<span class="branch-label">🔀 本日彈性分支切換（點擊即時切換行程與起床集合時間）</span>' +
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
        morningHtml +
      '</div>' +
      missionList(day.id, events) +
      '<div class="timeline">' + events.map(ev => renderEvent(day.id, ev)).join('') + '</div>';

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
      const ramenLinks = day.ramenMaps && day.ramenMaps.length
        ? '<div class="event-links">' + day.ramenMaps.map(m =>
            '<a class="map-link" target="_blank" rel="noopener noreferrer" href="' + state.mapUrl(m.query) + '">' + icon('map') + escapeHtml(m.label) + ' ↗</a>'
          ).join('') + '</div>'
        : '';
      asideParts.push(
        '<div class="aside-card is-ramen">' +
          '<h3>🍜 深夜宵夜拉麵（自由選配）</h3>' +
          '<p>' + emphasize(day.ramen) + '</p>' +
          ramenLinks +
        '</div>'
      );
    }
    if (trip.shopGuide && /^(day-1|day-2|day-4|day-5|day-6|day-7|day-8|day-9|day-10)$/.test(day.id)) {
      const totalShop = trip.shopGuide.items.length;
      asideParts.push(
        '<a class="shop-aside-cta" href="#shopping-guide">' +
          '<strong>🍓 超市＋超商現吃必買圖鑑 V3.0（' + totalShop + ' 款・含 ⭐ TOP 20）↗</strong>' +
          '<span>三大超商草莓季・山形西口あじまん・1/14 晚先買藏王早餐・暖氣房吃冰（本機勾選＋問店員卡）</span>' +
        '</a>'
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

  function renderHotels() {
    $('hotels').innerHTML = trip.hotels.map(h =>
      '<article class="hotel-card">' +
        '<div class="hotel-top"><span class="hotel-dates">' + escapeHtml(h.dates) + ' · ' + escapeHtml(h.nights) + '</span>' + badge(h.status) + '</div>' +
        '<h3>' + escapeHtml(h.name) + '</h3>' +
        '<p class="hotel-meta">' + emphasize(h.meta) + '</p>' +
        '<div class="hotel-note">' + emphasize(h.note) + '</div>' +
        renderFold({ fold: h.guide }) +
        renderVaultStrip(h.vaultId, '🇯🇵 飯店櫃檯大字出示卡') +
        '<div class="event-links">' +
          '<a class="map-link" target="_blank" rel="noopener noreferrer" href="' + state.mapUrl(h.query) + '">' + icon('map') + 'Google Maps ↗</a>' +
          (h.url ? '<a class="ext-link" target="_blank" rel="noopener noreferrer" href="' + escapeHtml(h.url) + '">官方網站 ↗</a>' : '') +
        '</div>' +
      '</article>'
    ).join('');
  }

  function renderReservations() {
    $('reservation-list').innerHTML = trip.reservations.map(r =>
      '<article class="reservation-card' + (/投票/.test(r.status) ? ' is-voting' : '') + '">' +
        '<div class="reservation-meta"><time>' + escapeHtml(r.date) + '</time>' + badge(r.status) + '</div>' +
        '<h3>' + escapeHtml(r.name) + '</h3>' +
        '<p class="reservation-time">' + escapeHtml(r.time) + ' · ' + escapeHtml(r.party) + '</p>' +
        '<p class="reservation-detail">' + emphasize(r.note) + '</p>' +
        taxiContact(r.vaultId) +
        renderVaultStrip(r.vaultId, '🇯🇵 出示給店員／司機看') +
        '<div class="reservation-links">' +
          '<a class="ext-link" data-day-nav href="#' + escapeHtml(r.day) + '">查看當日行程</a>' +
          (r.url ? '<a class="ext-link' + (/投票/.test(r.status) ? ' is-vote' : '') + '" target="_blank" rel="noopener noreferrer" href="' + escapeHtml(r.url) + '">' + escapeHtml(r.urlLabel || '官網／詳情 ↗') + '</a>' : '') +
        '</div>' +
      '</article>'
    ).join('');
  }

  function renderVjwCard() {
    const el = $('vjw-card');
    if (!el) return;
    const unlocked = vault && vault.isUnlocked();
    const vjw = unlocked ? vault.getVjw() : null;
    el.classList.toggle('is-unlocked', Boolean(vjw));

    if (!vjw) {
      el.innerHTML =
        '<div class="vjw-locked">' +
          '<div class="vjw-locked-text">' +
            '<span class="eyebrow">VISIT JAPAN WEB HELPER · ENCRYPTED</span>' +
            '<h3>🛂 Visit Japan Web 團友填寫小抄（加密保護中）</h3>' +
            '<p>內含抵日班機（IT772／772）與首晚飯店英文地址、郵遞區號、純數字電話與填寫提醒，解鎖後每個欄位皆可 <strong>1 鍵複製直接貼上</strong>。</p>' +
          '</div>' +
          '<button type="button" class="vault-banner-btn" data-vault-open>🔓 解鎖查看並一鍵複製</button>' +
        '</div>';
      return;
    }

    const renderRows = rows => (rows || []).map(r =>
      '<div class="vjw-row' + (r.highlight ? ' is-key' : '') + (r.noCopy ? ' is-guide' : '') + '">' +
        '<div class="vjw-row-info">' +
          '<span class="vjw-label">' + escapeHtml(r.label) + '</span>' +
          '<strong class="vjw-val">' + escapeHtml(r.value) + '</strong>' +
          (r.note ? '<small class="vjw-note">' + escapeHtml(r.note) + '</small>' : '') +
        '</div>' +
        (r.noCopy ? '' : (
          '<div class="vjw-copy-group">' +
            '<button type="button" class="copy-btn" data-copy="' + escapeHtml(r.value) + '">📋 複製</button>' +
            (r.altCopy ? '<button type="button" class="copy-btn is-alt" data-copy="' + escapeHtml(r.altCopy) + '">📋 ' + escapeHtml(r.altCopy) + '</button>' : '') +
          '</div>'
        )) +
      '</div>'
    ).join('');

    el.innerHTML =
      '<div class="vjw-head">' +
        '<div>' +
          '<span class="eyebrow">VISIT JAPAN WEB · 實機流程校對</span>' +
          '<h3>🛂 ' + escapeHtml(vjw.title) + '</h3>' +
          '<p class="vjw-sub">' + escapeHtml(vjw.subtitle) + '</p>' +
        '</div>' +
        '<div class="vjw-head-links">' +
          '<a class="staff-open-btn" target="_blank" rel="noopener noreferrer" href="' + escapeHtml(vjw.officialUrl) + '">🌐 開啟 Visit Japan Web 官網 ↗</a>' +
          (vjw.manualUrl ? '<a class="ext-link" target="_blank" rel="noopener noreferrer" href="' + escapeHtml(vjw.manualUrl) + '">官方使用說明 ↗</a>' : '') +
        '</div>' +
      '</div>' +
      '<div class="vjw-stage">' +
        '<div class="vjw-stage-head"><strong>' + escapeHtml(vjw.step1Title) + '</strong><span>' + escapeHtml(vjw.step1Desc) + '</span></div>' +
        '<div class="vjw-grid">' +
          '<div class="vjw-panel">' +
            '<h4>✈️ 入境／返回日本預定</h4>' +
            '<div class="vjw-rows">' + renderRows(vjw.step1Flight) + '</div>' +
          '</div>' +
          '<div class="vjw-panel">' +
            '<h4>🏨 在日本的聯繫地址（Hotel GrandBach）</h4>' +
            '<div class="vjw-rows">' + renderRows(vjw.step1Hotel) + '</div>' +
          '</div>' +
        '</div>' +
      '</div>' +
      '<div class="vjw-stage">' +
        '<div class="vjw-stage-head"><strong>' + escapeHtml(vjw.step2Title) + '</strong><span>' + escapeHtml(vjw.step2Desc) + '</span></div>' +
        '<div class="vjw-panel">' +
          '<div class="vjw-rows is-two-col">' + renderRows(vjw.step2Fields) + '</div>' +
        '</div>' +
      '</div>' +
      '<div class="vjw-reminders">' +
        '<strong>📝 團友提醒（個資保護與 QR 碼留存）</strong>' +
        '<ul>' + (vjw.reminders || []).map(x => '<li>' + escapeHtml(x) + '</li>').join('') + '</ul>' +
      '</div>';
  }

  function renderShopGuide() {
    const root = $('shop-guide-root');
    if (!root || !trip.shopGuide) return;
    const sg = trip.shopGuide;
    const totalCount = sg.items.length;
    const encCount = sg.items.filter(x => x.hasEnc !== false).length;
    const top20Items = sg.items.filter(x => x.top20);
    const doneCount = sg.items.filter(x => shopDone.has(x.id)).length;
    const doneTop20 = top20Items.filter(x => shopDone.has(x.id)).length;
    const unlocked = Boolean(vault && vault.isUnlocked());
    const items = activeShopCat === 'all'
      ? sg.items
      : activeShopCat === 'top20'
        ? top20Items
        : sg.items.filter(x => x.cat === activeShopCat);
    const token = ++shopRenderToken;

    const alertsHtml = '<div class="shop-alerts">' + sg.alerts.map(a =>
      '<div class="shop-alert-box"><strong>' + escapeHtml(a.title) + '</strong><span>' + escapeHtml(a.text) + '</span></div>'
    ).join('') + '</div>';

    const breakfastHtml = sg.breakfastAlert
      ? '<div class="shop-breakfast-box"><strong>' + escapeHtml(sg.breakfastAlert.title) + '</strong><span>' + emphasize(sg.breakfastAlert.text) + '</span></div>'
      : '';

    const refParts = [];
    if (sg.konbini && sg.konbini.length) {
      refParts.push(
        '<details class="shop-ref-fold" open>' +
          '<summary>🏪 三大超商快攻（剛好撞上 2027/1/15 いちごの日 草莓季！）</summary>' +
          '<div class="shop-ref-body"><ul>' + sg.konbini.map(k => '<li>' + emphasize(k) + '</li>').join('') + '</ul></div>' +
        '</details>'
      );
    }
    if (sg.hubs && sg.hubs.length) {
      refParts.push(
        '<details class="shop-ref-fold">' +
          '<summary>🛒 先看今晚去哪裡買（仙台分時段・山形西口24H＆門口あじまん・S-PAL山形・順路才去・結帳前提醒）</summary>' +
          '<div class="shop-ref-body"><div class="shop-hubs-grid">' +
            sg.hubs.map(g =>
              '<div class="shop-hub-group"><h4>' + escapeHtml(g.area) + '</h4>' +
                g.stores.map(st =>
                  '<div class="shop-hub-item"><strong>' + escapeHtml(st.name) + '</strong>' +
                  '<p>' + emphasize(st.detail) + '</p>' +
                  (st.map ? '<a class="map-link" target="_blank" rel="noopener noreferrer" href="' + state.mapUrl(st.map) + '">' + icon('map') + 'Google Maps ↗</a>' : '') + '</div>'
                ).join('') +
              '</div>'
            ).join('') +
          '</div>' +
          (sg.hubTip ? '<div class="shop-hub-tip">' + emphasize(sg.hubTip) + '</div>' : '') +
          '</div></details>'
      );
    }
    if (sg.milkMemo && sg.milkMemo.length) {
      const openMilk = activeShopCat === 'milk' ? ' open' : '';
      refParts.push(
        '<details class="shop-ref-fold"' + openMilk + '>' +
          '<summary>🥛 看懂鮮奶包裝（種類別：牛乳・乳脂／娟姍牛／非均質・特濃辨識）</summary>' +
          '<div class="shop-ref-body"><ul>' + sg.milkMemo.map(m => '<li>' + emphasize(m) + '</li>').join('') + '</ul></div>' +
        '</details>'
      );
    }
    const refsHtml = refParts.length ? '<div class="shop-ref-stack">' + refParts.join('') + '</div>' : '';

    const bannerHtml = unlocked
      ? ''
      : '<div class="shop-lock-banner">' +
          '<div><strong>🔒 ' + encCount + ' 款實拍包裝縮圖已加密保護（與訂位憑證共用密碼）</strong><span>解鎖一次即可在超市離線看已加密包裝圖＆放大問店員；全 ' + totalCount + ' 款皆可點「🖼️ 搜實拍」與「🗣️ 日文問店員卡」。</span></div>' +
          '<button type="button" class="vault-banner-btn" data-vault-open>🔓 解鎖看離線包裝圖</button>' +
        '</div>';

    const progressHtml =
      '<div class="shop-progress-bar">' +
        '<span>🛒 採買進度：已勾選 <strong>' + doneCount + ' / ' + totalCount + '</strong>（⭐ TOP 20：' + doneTop20 + ' / ' + top20Items.length + '）</span>' +
        (doneCount > 0 ? '<button type="button" class="shop-progress-reset" data-shop-reset>↺ 重置勾選</button>' : '<span>勾選狀態自動保存於手機本機</span>') +
      '</div>';

    const filtersHtml = '<div class="shop-filters" role="tablist" aria-label="採買分類">' + sg.categories.map(c =>
      '<button type="button" class="shop-filter-btn' + (c.id === 'top20' ? ' is-top20-tab' : '') + (c.id === activeShopCat ? ' is-active' : '') + '" data-shop-cat="' + escapeHtml(c.id) + '" aria-pressed="' + (c.id === activeShopCat) + '">' + escapeHtml(c.label) + '</button>'
    ).join('') + '</div>';

    const cardsHtml = '<div class="shop-grid">' + items.map(it => {
      const isDone = shopDone.has(it.id);
      const hasImg = it.hasEnc !== false;
      const thumbHtml = !hasImg
        ? '<div class="shop-locked-placeholder is-v3-new">' +
            '<span>🆕 V3.0 新增品項</span>' +
            '<a class="vault-locked-chip" target="_blank" rel="noopener noreferrer" href="' + shopImageSearchUrl(it.jpName) + '">🖼️ 搜最新實拍包裝 ↗</a>' +
          '</div>'
        : unlocked
          ? '<button type="button" class="shop-thumb-btn" data-shop-open="' + escapeHtml(it.id) + '" aria-label="放大查看 ' + escapeHtml(it.name) + ' 包裝圖">' +
              '<span class="shop-thumb-loading" data-shop-loading="' + escapeHtml(it.id) + '">⏳ 解密包裝圖…</span>' +
              '<img class="shop-thumb-img" data-shop-img="' + escapeHtml(it.id) + '" alt="' + escapeHtml(it.name) + ' 實拍包裝圖" hidden>' +
            '</button>'
          : '<div class="shop-locked-placeholder">' +
              '<span>🔒 解鎖顯示離線包裝圖</span>' +
              '<button type="button" class="vault-locked-chip" data-vault-open>🔓 輸入密碼解鎖</button>' +
            '</div>';
      const tagsHtml =
        (it.top20 ? '<span class="shop-top20-pill">⭐ TOP 20</span>' : '') +
        (it.maybeTag ? '<span class="shop-maybe-pill">' + escapeHtml(it.maybeTag) + '</span>' : '');
      return '<article class="shop-card' + (it.top20 ? ' is-top20' : '') + (isDone ? ' is-bought' : '') + '">' +
        '<div class="shop-thumb-wrap">' +
          '<span class="shop-region-tag">' + escapeHtml(it.region) + '</span>' +
          (it.badge ? '<span class="shop-badge-tag">' + escapeHtml(it.badge) + '</span>' : '') +
          thumbHtml +
        '</div>' +
        '<div class="shop-body">' +
          '<div class="shop-check-row">' +
            '<label class="shop-check-label"><input type="checkbox" data-shop-check="' + escapeHtml(it.id) + '"' + (isDone ? ' checked' : '') + '><span>' + (isDone ? '✅ 已買／已吃' : '加入清單勾選') + '</span></label>' +
            '<div>' + tagsHtml + '</div>' +
          '</div>' +
          '<h3 class="shop-title">' + (it.top20 ? '⭐ ' : '') + escapeHtml(it.name) + '</h3>' +
          '<p class="shop-jp" lang="ja">' + escapeHtml(it.jpName) + '</p>' +
          '<div class="shop-where">🛒 ' + escapeHtml(it.where) + '</div>' +
          '<p class="shop-tip">' + emphasize(it.tip) + '</p>' +
          '<div class="shop-actions">' +
            '<button type="button" class="shop-ask-btn" data-shop-open="' + escapeHtml(it.id) + '">' + (unlocked && hasImg ? '🔍 放大＆問店員' : '🗣️ 日文問店員卡') + '</button>' +
            '<a class="map-link" target="_blank" rel="noopener noreferrer" href="' + shopImageSearchUrl(it.jpName) + '">🖼️ 搜實拍 ↗</a>' +
            (it.map ? '<a class="ext-link" target="_blank" rel="noopener noreferrer" href="' + state.mapUrl(it.map) + '">📍 地圖 ↗</a>' : '') +
          '</div>' +
        '</div>' +
      '</article>';
    }).join('') + '</div>';

    root.innerHTML = alertsHtml + breakfastHtml + refsHtml + bannerHtml + progressHtml + filtersHtml + cardsHtml;

    if (unlocked && vault.loadShopImageUrl) {
      items.filter(it => it.hasEnc !== false).forEach(it => {
        vault.loadShopImageUrl(it.id).then(url => {
          if (token !== shopRenderToken) return;
          const img = root.querySelector('[data-shop-img="' + it.id + '"]');
          const ld = root.querySelector('[data-shop-loading="' + it.id + '"]');
          if (img) { img.src = url; img.hidden = false; }
          if (ld) ld.hidden = true;
        }).catch(() => {
          if (token !== shopRenderToken) return;
          const ld = root.querySelector('[data-shop-loading="' + it.id + '"]');
          if (ld) ld.textContent = '⚠️ 暫無法載入離線圖，請點下方「🖼️ 搜實拍」';
        });
      });
    }
  }

  async function openShopModal(itemId) {
    if (!trip.shopGuide) return;
    const it = trip.shopGuide.items.find(x => x.id === itemId);
    if (!it) return;
    const modal = $('shop-modal');
    if (!modal) return;
    $('shop-modal-badge').textContent = it.region + (it.badge ? ' · ' + it.badge : '');
    $('shop-modal-title').textContent = it.name;
    $('shop-modal-jp').textContent = it.askJp || ('すみません、「' + it.jpName + '」はどこにありますか？');
    $('shop-modal-meta').innerHTML =
      '<strong>🛒 哪裡買：</strong>' + escapeHtml(it.where) + '<br>' +
      '<strong>💡 重點：</strong>' + emphasize(it.tip);
    $('shop-modal-search').href = shopImageSearchUrl(it.jpName);
    const mapEl = $('shop-modal-map');
    if (it.map) {
      mapEl.href = state.mapUrl(it.map);
      mapEl.hidden = false;
    } else {
      mapEl.hidden = true;
    }

    const img = $('shop-modal-img');
    const ld = $('shop-modal-loading');
    img.hidden = true;
    img.removeAttribute('src');
    ld.hidden = false;
    modal.hidden = false;
    document.body.style.overflow = 'hidden';

    if (it.hasEnc === false) {
      ld.innerHTML = '🆕 V3.0 新增品項（實拍圖已備妥於本機待密碼加密）— 可先點下方「🔍 Google 搜最新實拍包裝 ↗」或直接出示下方日文卡問店員！';
      return;
    }
    if (!vault || !vault.isUnlocked()) {
      ld.innerHTML = '🔒 目前未解鎖憑證密碼。<button type="button" class="vault-locked-chip" data-vault-open style="margin-left:6px">🔓 立即解鎖看實拍圖</button>';
      return;
    }
    ld.textContent = '⏳ 本機 AES-256 解密包裝圖中…';
    try {
      const url = await vault.loadShopImageUrl(it.id);
      img.src = url;
      img.alt = it.name + ' 實體包裝參考圖';
      img.hidden = false;
      ld.hidden = true;
    } catch (_) {
      ld.textContent = '⚠️ 離線圖檔尚未快取，請點下方「🔍 Google 搜最新實拍包裝」';
    }
  }

  function closeShopModal() {
    const modal = $('shop-modal');
    if (modal) modal.hidden = true;
    if (($('vault-modal') && $('vault-modal').hidden) && ($('staff-modal') && $('staff-modal').hidden)) {
      document.body.style.overflow = '';
    }
  }

  function renderBudget() {
    const root = $('budget-root');
    if (!root || !trip.budget) return;
    const b = trip.budget;

    const kpisHtml = '<div class="budget-kpi-grid">' + b.kpis.map(k =>
      '<div class="budget-kpi' + (k.highlight ? ' is-highlight' : '') + '">' +
        '<span class="budget-kpi-label">' + escapeHtml(k.label) + '</span>' +
        '<div class="budget-kpi-main">' + escapeHtml(k.main) + '</div>' +
        '<div class="budget-kpi-sub">' + emphasize(k.sub) + '</div>' +
      '</div>'
    ).join('') + '</div>';

    const mainTable =
      '<div class="budget-table-wrap"><table class="budget-table">' +
        '<thead><tr><th>項目</th><th>明細與最新基準</th><th class="num">每人（JPY）</th><th class="num">台幣參考（@0.21）</th><th>狀態</th></tr></thead>' +
        '<tbody>' + b.rows.map(r =>
          '<tr' + (r.isTotal ? ' class="is-total"' : '') + '>' +
            '<td><strong>' + escapeHtml(r.item) + '</strong></td>' +
            '<td>' + emphasize(r.detail) + '</td>' +
            '<td class="num">' + escapeHtml(r.jpy) + '</td>' +
            '<td class="num">' + escapeHtml(r.twd) + '</td>' +
            '<td>' + escapeHtml(r.status) + '</td>' +
          '</tr>'
        ).join('') + '</tbody>' +
      '</table></div>';

    const notesHtml =
      '<div class="budget-note-grid">' +
        '<div class="budget-note-card"><strong>💳 信用卡感應 vs Suica（不可照札幌方式！）</strong><ul>' +
          b.transitPayNotes.map(x => '<li>' + emphasize(x) + '</li>').join('') +
        '</ul></div>' +
        '<div class="budget-note-card"><strong>🎫 一日券／周遊券試算：全部不用買！</strong><ul>' +
          b.passVerdict.map(x => '<li>' + emphasize(x) + '</li>').join('') +
        '</ul></div>' +
      '</div>';

    const foldsHtml =
      '<div class="shop-ref-stack">' +
        '<details class="shop-ref-fold">' +
          '<summary>🏨 四館分房現場刷卡速查（每房實付・地方稅・免費取消死線＋櫃檯日文拆帳句）</summary>' +
          '<div class="shop-ref-body">' +
            '<div class="budget-table-wrap"><table class="budget-table">' +
              '<thead><tr><th>飯店（晚數）</th><th class="num">每房房費</th><th>每房地方稅</th><th class="num">每房實付</th><th class="num">每人</th><th>免費取消截止（台灣）</th></tr></thead>' +
              '<tbody>' + b.hotelsSplit.map(h =>
                '<tr><td><strong>' + escapeHtml(h.name) + '</strong></td><td class="num">' + escapeHtml(h.room) + '</td><td>' + escapeHtml(h.tax) + '</td><td class="num"><strong>' + escapeHtml(h.total) + '</strong></td><td class="num">' + escapeHtml(h.perPerson) + '</td><td>' + emphasize(h.cancel) + '</td></tr>'
              ).join('') + '</tbody>' +
            '</table></div>' +
            '<div class="budget-phrase-bar">' +
              '<span>🇯🇵 櫃檯拆帳出示句：<strong lang="ja">' + escapeHtml(b.splitPhrase) + '</strong></span>' +
              '<button type="button" class="shop-progress-reset" data-copy="' + escapeHtml(b.splitPhrase) + '">📋 複製日文</button>' +
            '</div>' +
          '</div>' +
        '</details>' +
        '<details class="shop-ref-fold">' +
          '<summary>🚆 逐段交通 2026/3/14 新運賃明細＆日圓現金準備建議（¥25,000–¥40,000／人）</summary>' +
          '<div class="shop-ref-body">' +
            '<div class="budget-table-wrap"><table class="budget-table">' +
              '<thead><tr><th>日別</th><th>交通工具與區間</th><th class="num">單人費率</th><th>付款與注意事項</th></tr></thead>' +
              '<tbody>' + b.fareLegs.map(f =>
                '<tr><td><strong>' + escapeHtml(f.day) + '</strong></td><td>' + escapeHtml(f.leg) + '</td><td class="num">' + escapeHtml(f.fare) + '</td><td>' + emphasize(f.note) + '</td></tr>'
              ).join('') + '</tbody>' +
            '</table></div>' +
            '<ul>' + b.cashGuide.map(c => '<li>' + emphasize(c) + '</li>').join('') + '</ul>' +
          '</div>' +
        '</details>' +
      '</div>';

    root.innerHTML = kpisHtml + mainTable + notesHtml + foldsHtml;
  }

  function rerenderVaultAwareViews() {
    renderVaultStatusChrome();
    renderFlights();
    renderHotels();
    renderReservations();
    renderShopGuide();
    renderBudget();
    renderVjwCard();
    renderDay(activeDayId);
  }

  // Modals: Vault & Show-to-Staff
  function openVaultModal(targetStaffId) {
    pendingStaffId = targetStaffId || null;
    const modal = $('vault-modal');
    if (!modal) return;
    const unlocked = vault && vault.isUnlocked();
    $('vault-modal-locked').hidden = unlocked;
    $('vault-modal-unlocked').hidden = !unlocked;
    if (unlocked) {
      $('vault-unlocked-count').textContent = String(vault.getAllCount());
    } else {
      $('vault-error').hidden = true;
      $('vault-pass-input').value = '';
    }
    modal.hidden = false;
    document.body.style.overflow = 'hidden';
    if (!unlocked) setTimeout(() => $('vault-pass-input').focus(), 40);
  }

  function openStaffModal(vaultId) {
    if (it.hasEnc === false) {
      ld.innerHTML = '🆕 V3.0 新增品項（實拍圖已備妥於本機待密碼加密）— 可先點下方「🔍 Google 搜最新實拍包裝 ↗」或直接出示下方日文卡問店員！';
      return;
    }
    if (!vault || !vault.isUnlocked()) {
      openVaultModal(vaultId);
      return;
    }
    const item = vault.getItem(vaultId);
    if (!item) return;
    $('staff-header').textContent = item.jpHeader || item.badge || 'ご予約確認';
    $('staff-modal-title').textContent = item.jpTitle || '';
    $('staff-code-label').textContent = item.codeLabel || '予約番号';
    $('staff-code-val').textContent = item.code || '';
    $('staff-copy-btn').dataset.copy = item.code || '';
    $('staff-holder').textContent = item.holder || '';
    $('staff-datetime').textContent = item.jpDateTime || '';
    $('staff-party').textContent = item.jpParty || '';
    $('staff-phrase').textContent = item.jpPhrase || '';

    // Primary Visual Proof Image button (+ optional snow-day contact link only)
    const proofLinks = [];
    if (item.proofImage) {
      proofLinks.push('<button type="button" class="staff-proof-btn" data-proof-open="' + escapeHtml(vaultId) + '">🖼️ 查看預約憑證圖（離線可放大）</button>');
    }
    if (vaultId === 'res-shinonome') proofLinks.push(taxiContact(vaultId));
    if (item.officialUrl && !(vaultId === 'res-shinonome' && /line[.]me|lin[.]ee/.test(item.officialUrl))) {
      proofLinks.push('<a class="staff-proof-link is-official" target="_blank" rel="noopener noreferrer" href="' + escapeHtml(item.officialUrl) + '">' + escapeHtml(item.officialUrlLabel || '💬 聯繫窗口 ↗') + '</a>');
    }
    const emails = Array.isArray(item.emails) ? item.emails : [];
    const proofBar = $('staff-proof-bar');
    if (proofBar) {
      proofBar.innerHTML = proofLinks.join('');
      proofBar.hidden = proofLinks.length === 0;
    }

    // Embedded Verbatim Original Email Text — works 100% offline!
    const emailsWrap = $('staff-emails-wrap');
    if (emailsWrap) {
      if (emails.length) {
        emailsWrap.innerHTML =
          '<details class="staff-email-fold">' +
            '<summary class="staff-email-summary">📧 展開原始確認信文字（' + emails.length + ' 封・可選取複製）</summary>' +
            '<div class="staff-email-list">' +
              emails.map(em =>
                '<div class="staff-email-item">' +
                  '<div class="staff-email-head">' +
                    '<strong>' + escapeHtml(em.label || '原始確認信') + '</strong>' +
                  '</div>' +
                  '<div class="staff-email-meta">' +
                    '<div><span>From:</span> ' + escapeHtml(em.from) + '</div>' +
                    '<div><span>Date:</span> ' + escapeHtml(em.date) + '</div>' +
                    '<div><span>Subject:</span> ' + escapeHtml(em.subject) + '</div>' +
                  '</div>' +
                  '<pre class="staff-email-body">' + escapeHtml(em.body) + '</pre>' +
                '</div>'
              ).join('') +
            '</div>' +
          '</details>';
      } else {
        emailsWrap.innerHTML = '';
      }
    }

    const phoneRow = $('staff-phone-row');
    if (item.phone) {
      phoneRow.hidden = false;
      $('staff-phone-link').textContent = item.phone;
      $('staff-phone-link').href = 'tel:' + item.phone.replace(/[^0-9+]/g, '');
    } else {
      phoneRow.hidden = true;
    }
    $('staff-details').innerHTML = (item.details || []).map(d => '<li>' + escapeHtml(d) + '</li>').join('');
    $('staff-modal').hidden = false;
    document.body.style.overflow = 'hidden';
  }

  async function openProofLightbox(vaultId) {
    const modal = $('proof-modal');
    const img = $('proof-img');
    const loading = $('proof-loading');
    const zoomBtn = $('proof-zoom-btn');
    const dlLink = $('proof-download-link');
    const item = vault && vault.getItem(vaultId);
    if (!modal || !item) return;

    $('proof-modal-title').textContent = (item.jpTitle || '原始確認信') + '｜原信憑證圖';
    img.hidden = true;
    img.classList.remove('is-zoomed');
    zoomBtn.textContent = '🔍 放大';
    loading.textContent = '⏳ 本機 AES-256 解密原信憑證圖中…';
    loading.hidden = false;
    modal.hidden = false;

    try {
      const blobUrl = await vault.loadProofImageUrl(vaultId);
      img.src = blobUrl;
      img.alt = (item.jpTitle || '') + ' 預約憑證圖';
      dlLink.href = blobUrl;
      dlLink.download = vaultId + '-confirmation.webp';
      img.hidden = false;
      loading.hidden = true;
    } catch (ex) {
      loading.textContent = '⚠️ ' + (ex && ex.message ? ex.message : '憑證圖載入失敗，請確認網路或重新解鎖。');
    }
  }

  function closeProofLightbox() {
    const modal = $('proof-modal');
    if (modal) modal.hidden = true;
    if ($('staff-modal') && $('staff-modal').hidden) {
      document.body.style.overflow = '';
    }
  }

  function closeAllModals() {
    if ($('proof-modal')) $('proof-modal').hidden = true;
    if ($('shop-modal')) $('shop-modal').hidden = true;
    if ($('vault-modal')) $('vault-modal').hidden = true;
    if ($('staff-modal')) $('staff-modal').hidden = true;
    document.body.style.overflow = '';
  }

  if ($('proof-zoom-btn')) {
    $('proof-zoom-btn').addEventListener('click', () => {
      const img = $('proof-img');
      if (!img || img.hidden) return;
      const zoomed = img.classList.toggle('is-zoomed');
      $('proof-zoom-btn').textContent = zoomed ? '🔎 還原' : '🔍 放大';
    });
  }
  if ($('proof-img')) {
    $('proof-img').addEventListener('click', () => {
      if ($('proof-zoom-btn')) $('proof-zoom-btn').click();
    });
  }

  if ($('vault-eye-btn')) {
    $('vault-eye-btn').addEventListener('click', () => {
      const inp = $('vault-pass-input');
      inp.type = inp.type === 'password' ? 'text' : 'password';
    });
  }

  if ($('vault-form')) {
    $('vault-form').addEventListener('submit', async e => {
      e.preventDefault();
      const btn = $('vault-submit-btn');
      const err = $('vault-error');
      const pass = $('vault-pass-input').value;
      const remember = $('vault-remember-cb').checked;
      err.hidden = true;
      btn.disabled = true;
      btn.textContent = '⏳ 本機 AES-256 解密中…';
      try {
        await vault.unlock(pass, remember, storage);
        rerenderVaultAwareViews();
        const nextStaff = pendingStaffId;
        pendingStaffId = null;
        closeAllModals();
        showToast('🔓 已於本機解鎖全部 ' + vault.getAllCount() + ' 筆訂位憑證！');
        if (nextStaff) openStaffModal(nextStaff);
      } catch (ex) {
        err.textContent = /OperationError|DOMException/i.test(String(ex && ex.name || ex))
          ? '密碼錯誤，請再確認團員通關密碼（注意大小寫）。'
          : (ex && ex.message ? ex.message : '解鎖失敗，請確認密碼。');
        err.hidden = false;
      } finally {
        btn.disabled = false;
        btn.textContent = '🔓 立即解鎖全部憑證';
      }
    });
  }

  if ($('vault-lock-btn')) {
    $('vault-lock-btn').addEventListener('click', () => {
      vault.lock(storage);
      rerenderVaultAwareViews();
      closeAllModals();
      showToast('🔒 已上鎖並清除本機密碼記憶');
    });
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

  // Unified click delegation
  document.addEventListener('click', e => {
    const themeBtn = e.target.closest('[data-theme-pick]');
    if (themeBtn) {
      applyTheme(themeBtn.dataset.themePick, true);
      return;
    }
    const copyEl = e.target.closest('[data-copy]');
    if (copyEl) {
      copyText(copyEl.dataset.copy);
      return;
    }
    const proofOpen = e.target.closest('[data-proof-open]');
    if (proofOpen) {
      openProofLightbox(proofOpen.dataset.proofOpen);
      return;
    }
    if (e.target.closest('[data-proof-close]') || e.target.id === 'proof-modal') {
      closeProofLightbox();
      return;
    }
    const shopCat = e.target.closest('[data-shop-cat]');
    if (shopCat) {
      activeShopCat = shopCat.dataset.shopCat || 'all';
      renderShopGuide();
      return;
    }
    const shopReset = e.target.closest('[data-shop-reset]');
    if (shopReset) {
      shopDone.clear();
      if (storage && state.saveShopDone) state.saveShopDone(storage, []);
      renderShopGuide();
      showToast('↺ 已重置超市採買勾選清單');
      return;
    }
    const shopOpen = e.target.closest('[data-shop-open]');
    if (shopOpen) {
      openShopModal(shopOpen.dataset.shopOpen);
      return;
    }
    if (e.target.closest('[data-shop-close]') || e.target.id === 'shop-modal') {
      closeShopModal();
      return;
    }
    const staffBtn = e.target.closest('[data-staff-open]');
    if (staffBtn) {
      openStaffModal(staffBtn.dataset.staffOpen);
      return;
    }
    const vaultOpen = e.target.closest('[data-vault-open]');
    if (vaultOpen) {
      openVaultModal(vaultOpen.dataset.pendingStaff || null);
      return;
    }
    if (e.target.id === 'banner-lock-btn') {
      vault.lock(storage);
      rerenderVaultAwareViews();
      showToast('🔒 已上鎖並清除本機密碼記憶');
      return;
    }
    if (e.target.closest('[data-modal-close]') || e.target.classList.contains('modal-backdrop')) {
      closeAllModals();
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

  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') {
      if ($('proof-modal') && !$('proof-modal').hidden) closeProofLightbox();
      else if ($('shop-modal') && !$('shop-modal').hidden) closeShopModal();
      else closeAllModals();
    }
  });

  window.addEventListener('hashchange', () => {
    const resolved = state.resolveDay(location.hash, trip.days);
    if (resolved !== activeDayId) renderDay(resolved);
  });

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

  if ($('shop-guide-root')) {
    $('shop-guide-root').addEventListener('change', e => {
      const inp = e.target;
      if (!inp.matches('[data-shop-check]')) return;
      const id = inp.dataset.shopCheck;
      if (inp.checked) shopDone.add(id); else shopDone.delete(id);
      if (storage && state.saveShopDone) state.saveShopDone(storage, [...shopDone]);
      renderShopGuide();
    });
  }

  renderProgress();
  rerenderVaultAwareViews();

  // Auto-unlock if previously remembered on this device
  if (vault && storage) {
    vault.tryAutoUnlock(storage).then(ok => {
      if (ok) rerenderVaultAwareViews();
    });
  }

  // Register Offline Service Worker
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === '127.0.0.1' || location.hostname === 'localhost')) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }
})();
