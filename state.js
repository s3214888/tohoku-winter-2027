(function () {
  'use strict';
  const TASK_KEY = 'tohoku-wagyu-2027-tasks-v1';
  const BRANCH_KEY = 'tohoku-wagyu-2027-branches-v1';

  window.TripState = {
    resolveDay(hash, days) {
      const id = String(hash || '').replace(/^#/, '');
      return days.some(d => d.id === id) ? id : days[0].id;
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
    }
  };
})();
