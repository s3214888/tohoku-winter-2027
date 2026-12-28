const assert = require('node:assert/strict');
global.window = {};
require('./data.js');
const refs = new Map();
const cards = window.TRIP.days.flatMap(day => (day.branches || [day]).flatMap(b => b.events));
for (const {field:g} of cards) {
  if (!g) continue;
  if (g.key) {
    assert(!refs.has(g.key), g.key);
    refs.set(g.key,g);
  }
  assert(g.tip && g.name && Object.keys(g.links).length && g.groups.length >= 3);
  for (const path of Object.values(g.links)) assert(/^[a-z0-9.-]+\//i.test(path), path);
  for (const group of g.groups) assert(group.title && group.legs.every(l => l.title && l.detail));
  assert(g.groups.some(group => group.legs.map(l => l.title).join() === '完整,精華,快速'));
  assert(g.groups.some(group => group.legs.some(l => l.map)));
}
for (const e of cards) {
  if (e.fieldRef) assert(refs.has(e.fieldRef),e.title);
  if (/仁王丸松島|瑞巖寺 →|東雲專車|纜車兩段|纜車賞樹冰|國際飯店日歸|新左衛門の湯分流|寶珠山立石寺|網地島ライン登陸/.test(e.title)) assert(e.field || e.fieldRef,e.title);
}
console.log('攻略卡', cards.filter(e=>e.field || e.fieldRef).length);

// 行程調序時同步審查各日、各分支卡位。
const expected = {
  "1.0.4": "night",
  "2.0.4": "cat",
  "2.0.6": "boots",
  "2.0.7": "food",
  "2.0.8": "gifts",
  "2.0.9": "west",
  "2.0.11": "late",
  "2.1.4": "cat",
  "2.1.6": "boots",
  "2.1.7": "food",
  "2.1.8": "gifts",
  "2.1.9": "west",
  "2.1.11": "late",
  "2.2.1": "cat",
  "2.2.2": "boots",
  "2.2.4": "boots",
  "2.2.5": "food",
  "2.2.6": "gifts",
  "2.2.7": "west",
  "2.2.9": "late",
  "3.0.2": "仁王丸登船",
  "3.0.4": "松島寺院與老街",
  "4.0.4": "銀山雪夜",
  "5.0.2": "zao",
  "5.0.4": "溫泉街分流",
  "5.1.1": "zao",
  "5.1.2": "溫泉街分流",
  "6.0.2": "山寺雪階",
  "6.0.5": "park",
  "6.0.6": "yama",
  "7.0.2": "canal",
  "7.0.3": "canal",
  "8.0.2": "spa",
  "8.0.5": "arcade",
  "8.1.2": "arcade",
  "9.0.2": "田代島回船",
  "9.0.3": "last",
  "9.1.1": "morning",
  "9.1.2": "pair",
  "9.1.3": "last",
  "10.0.1": "morning",
  "10.0.2": "zui",
  "10.0.3": "castle",
  "10.0.4": "airport",
  "10.1.2": "airport"
};
for (const [slot, key] of Object.entries(expected)) {
  const [day, b, j] = slot.split('.').map(Number);
  const d = window.TRIP.days[day - 1];
  const e = (d.branches || [d])[b].events[j];
  assert.equal(e.fieldRef || e.field?.key || e.field?.name,key,slot);
}

for (const day of window.TRIP.days) {
  for (const route of day.branches || [day]) {
    const actions = route.events.flatMap(e => e.actions || []);
    assert(actions.every(a => /^[a-z]+$/.test(a.key) && a.text.trim()), route.id);
    const keys = actions.map(a => a.key).filter(k => k !== 'time' && k !== 'info');
    assert(keys.length >= 2 && keys.length <= 5 && new Set(keys).size === keys.length, route.id);
  }
}

for (const b of window.TRIP.days[4].branches) {
  const routes = b.events.find(e => e.transit?.some(t => t.busOrigin))?.transit;
  assert(routes?.some(t => t.start === '蔵王温泉' && t.end === '山形' && t.busOrigin === '38.1634125,140.3915364,蔵王温泉'));
  assert(routes.some(t => t.url === 'https://www.yamagatakotsu.jp/busroute1/c2z/'));
}

for (const route of [...window.TRIP.days[4].branches, window.TRIP.days[5]]) {
  const last = route.events.at(-1);
  assert(last.map === 'マックスバリュ山形駅西口店' && last.fold.legs.every(l => l.map));
}
assert(window.TRIP.days[6].events[1].transit.some(t => t.localBus && t.end === '市役所南口/山形県山形市'));
