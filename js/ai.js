// 内置 AI。只吃 Engine.view 给的东西。
(function (root) {
const E = typeof module !== 'undefined' ? require('./engine.js') : root.Engine;
// slip: 看走眼的程度；trust: 用多少历史推理；greed: 多在意别被截
const LV = { easy: { slip: 0.55, trust: 0.25, greed: 0.15 }, normal: { slip: 0.3, trust: 0.75, greed: 0.6 }, hard: { slip: 0.12, trust: 1, greed: 0.9 } };
const lv = (v, ally) => ally ? LV.normal : LV[v.level] || LV.normal;

function weights(v, clue, k) {
  const own = v.me === v.side, B = v.belief[v.side], o = {};
  for (const w of v.board) o[w] = own ? (v.empty.includes(w) ? 0 : E.fit(clue, w)) : E.fit(clue, w) * (1 - (k.trust * B[w] + (1 - k.trust) * E.PRIOR));
  return o;
}
function guess(v, ally, r = Math.random) {
  const k = lv(v, ally), o = weights(v, v.clue, k);
  let best = null, bs = -1;
  // 只在差不多贴切的箱子之间犹豫，不会乱开
  for (const w of v.board) if (o[w] > 0) { const s = Math.log(o[w]) + (r() * 2 - 1) * k.slip * 1.6 + r() * 0.05; if (best === null || s > bs) { bs = s; best = w; } }
  const sum = v.board.reduce((n, w) => n + o[w], 0);
  return { w: best, sure: o[best] / sum, weights: o };
}
function rate(v, clue) {
  const t = v.target, B = v.belief[v.side];
  let m = 0, f = 0;
  for (const w of v.board) { const x = E.fit(clue, w); if (!v.empty.includes(w)) m += x; f += x * (1 - B[w]); }
  return { mate: E.fit(clue, t) / (m || 1), foe: E.fit(clue, t) * (1 - B[t]) / (f || 1), near: E.fit(clue, t) };
}
function clue(v, ally, r = Math.random) {
  const k = lv(v, ally);
  let best = null, bs = -9;
  for (const c of E.options(v.hand)) {
    const q = rate(v, c), s = E.value(c, q.mate, q.foe * k.greed) + (q.near < 0.3 ? -1 : 0) + r() * k.slip * 0.8;
    if (s > bs) { bs = s; best = { clue: c, mate: q.mate, foe: q.foe }; }
  }
  return best;
}
// 空箱露底太多就改约定
const wantRecut = (v, ally) => !v.recut[v.side] && v.turn >= 4 && v.empty.filter(w => v.belief[v.side][w] > 0.62).length >= (lv(v, ally).trust < 0.5 ? 4 : 3);
const A = { guess, clue, rate, wantRecut, weights, LV };
if (typeof module !== 'undefined') module.exports = A; else root.AI = A;
})(this);
