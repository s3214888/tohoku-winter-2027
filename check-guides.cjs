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
