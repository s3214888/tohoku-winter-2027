(function () {
  'use strict';
  const TASK_KEY = 'tohoku-wagyu-2027-tasks-v1';
  const BRANCH_KEY = 'tohoku-wagyu-2027-branches-v1';
  const THEME_KEY = 'tohoku-wagyu-2027-theme-v1';
  const SHOP_DONE_KEY = 'tohoku-wagyu-2027-shop-done-v2';
  const THEMES = {
    ginzan: { id: 'ginzan', color: '#142238' },
    date:   { id: 'date',   color: '#112f27' },
    wagyu:  { id: 'wagyu',  color: '#361b17' }
  };

  window.TripState = {
    themes: THEMES,
    resolveDay(hash, days) {
      const id = String(hash || '').replace(/^#/, '');
      return days.some(d => d.id === id) ? id : days[0].id;
    },
    readTheme(storage, search) {
      try {
        const q = new URLSearchParams(search || '').get('theme');
        if (q && THEMES[q]) return q;
      } catch (_) {}
      try {
        const saved = storage && storage.getItem(THEME_KEY);
        if (saved && THEMES[saved]) return saved;
      } catch (_) {}
      return 'ginzan';
    },
    saveTheme(storage, themeId) {
      if (!THEMES[themeId]) return;
      try {
        if (storage) storage.setItem(THEME_KEY, themeId);
      } catch (_) {}
    },
    mapUrl(query) {
      return 'https://www.google.com/maps/search/?api=1&query=' + encodeURIComponent(query);
    },
    directionsUrl(d) {
      const params = new URLSearchParams({
        api: '1',
        origin: d.origin,
        destination: d.destination,
        travelmode: d.mode || 'transit'
      });
      if (d.waypoints) params.set('waypoints', d.waypoints);
      return 'https://www.google.com/maps/dir/?' + params.toString();
    },
    readTasks(storage, validIds) {
      try {
        const raw = storage.getItem(TASK_KEY);
        if (raw === null) return { ids: [], ok: true };
        const ids = JSON.parse(raw);
        if (!Array.isArray(ids)) throw new Error('Invalid');
        return { ids: [...new Set(ids.filter(id => validIds.includes(id)))], ok: true };
      } catch (_) {
        return { ids: [], ok: false };
      }
    },
    saveTasks(storage, ids) {
      try {
        storage.setItem(TASK_KEY, JSON.stringify([...new Set(ids)]));
        return true;
      } catch (_) {
        return false;
      }
    },
    readBranches(storage) {
      try {
        const raw = storage.getItem(BRANCH_KEY);
        if (!raw) return {};
        const obj = JSON.parse(raw);
        return obj && typeof obj === 'object' ? obj : {};
      } catch (_) {
        return {};
      }
    },
    saveBranches(storage, obj) {
      try {
        storage.setItem(BRANCH_KEY, JSON.stringify(obj));
      } catch (_) {}
    },
    readShopDone(storage, validIds) {
      try {
        const raw = storage && storage.getItem(SHOP_DONE_KEY);
        if (!raw) return [];
        const arr = JSON.parse(raw);
        if (!Array.isArray(arr)) return [];
        return [...new Set(arr.filter(id => validIds.includes(id)))];
      } catch (_) {
        return [];
      }
    },
    saveShopDone(storage, ids) {
      try {
        if (storage) storage.setItem(SHOP_DONE_KEY, JSON.stringify([...new Set(ids)]));
        return true;
      } catch (_) {
        return false;
      }
    }
  };
})();
