// 规则。状态是一份 JSON，界面和测试共用。
// side 0 = 你们（红帆），1 = 对手（青锚）。座位：side*2+0/1。
(function (root) {
const D = typeof module !== 'undefined' ? require('./data.js') : root.Data;
const SIZE = 16, EMPTY = 7, HAND = 6, ROUNDS = 5, PRIOR = EMPTY / SIZE;
const other = s => 1 - s;
const pick = (a, r) => a[Math.floor(r() * a.length)];
const shuffle = (a, r) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const level = (tag, w) => D.TAGS[tag][w] || 0;
const WEIGHT = [0.02, 0.5, 1];
// 一句吆喝（一到两张）和一个词有多贴
const fit = (clue, w) => clue.reduce((p, t) => p * WEIGHT[level(t, w)], 1);

function create(opt, r = Math.random) {
  const first = opt && opt.first != null ? opt.first : 0;
  const S = { v: 1, level: (opt && opt.level) || 'normal', first, board: [], empty: [[], []], belief: [{}, {}], turn: 0,
    score: [0, 0], recut: [false, false], seen: [], tags: [], log: [], phase: 'clue', target: null, hand: [], clue: null, picks: [null, null], extra: false };
  // 挑一副“吆喝容易沾到好几箱”的词
  let best = null, bs = -1;
  for (let k = 0; k < 120; k++) {
    const b = shuffle(D.WORDS, r).slice(0, SIZE), s = richness(b);
    if (s > bs) { bs = s; best = b; }
  }
  S.board = best; S.seen = best.slice();
  for (const s of [0, 1]) {
    S.empty[s] = shuffle(best, r).slice(0, EMPTY);
    for (const w of best) S.belief[s][w] = PRIOR;
  }
  deal(S, r);
  return S;
}
function richness(b) {
  let s = 0;
  for (const t in D.TAGS) { const n = b.filter(w => level(t, w) === 2).length; if (n >= 3) s += n > 7 ? 2 : [1, 2.5, 4, 4, 3][n - 3]; }
  return s;
}
const side = S => (S.turn + S.first) % 2;
const round = S => Math.floor(S.turn / 2);
const total = S => (S.extra ? ROUNDS + 1 : ROUNDS) * 2;
// 第一回合由搭档吆喝、你来开箱，之后轮换
const giver = S => side(S) * 2 + (round(S) % 2 ? 0 : 1);

function deal(S, r) {
  const s = side(S);
  S.phase = 'clue'; S.clue = null; S.picks = [null, null]; S.recutNow = false;
  let best = null, bs = -9, bt = null;
  const usable = Object.keys(D.TAGS).filter(t => !S.tags.slice(-12).includes(t) && S.board.some(w => level(t, w) === 2));
  const cand = shuffle(S.board.filter(w => !S.empty[s].includes(w)), r).slice(0, 4);
  for (let k = 0; k < 24; k++) {
    S.target = cand[k % cand.length];
    const yes = usable.filter(t => level(t, S.target) === 2), rest = usable.filter(t => level(t, S.target) < 2);
    const n = Math.min(yes.length, 3), a = shuffle(yes, r).slice(0, n);
    const h = a.concat(shuffle(rest, r).slice(0, HAND - n));
    const o = options(h).map(c => { const m = odds(S, s, c, S.target); return value(c, m.mate, m.foe); }).sort((x, y) => y - x);
    const v = o[0] + (o[2] || 0) * 0.5;
    if (v > bs) { bs = v; best = h; bt = S.target; }
  }
  S.target = bt;
  S.hand = shuffle(best, r);
}
const options = h => { const o = h.map(t => [t]); h.forEach((a, i) => h.slice(i + 1).forEach(b => o.push([a, b]))); return o; };
// 队友和对手各有多大机会想到 w。对手一侧只用公开信息。
function odds(S, s, clue, w) {
  const mw = x => S.empty[s].includes(x) ? 0 : fit(clue, x), fw = x => fit(clue, x) * (1 - S.belief[s][x]);
  const sum = f => S.board.reduce((n, x) => n + f(x), 0) || 1;
  return { mate: mw(w) / sum(mw), foe: fw(w) / sum(fw) };
}

// 只喊一张值 3 分，喊两张更准但只值 2 分；被截走 1 分
const worth = c => c.length === 1 ? 3 : 2;
// 这句吆喝大约能净赚几分
const value = (c, mate, foe) => mate * (worth(c) - foe) - foe;

function giveClue(S, clue) {
  if (S.phase !== 'clue' || !clue.length || clue.length > 2 || new Set(clue).size !== clue.length || clue.some(t => !S.hand.includes(t))) return false;
  S.clue = clue.slice(); S.tags.push(...clue); S.phase = 'guess';
  return true;
}
// 改约定：每队每局一次，吆喝前把最露底的三只空箱换掉
function recut(S, r = Math.random) {
  const s = side(S);
  if (S.phase !== 'clue' || S.recut[s]) return null;
  const out = S.empty[s].slice().sort((a, b) => S.belief[s][b] - S.belief[s][a]).slice(0, 3);
  const inn = shuffle(S.board.filter(w => !S.empty[s].includes(w) && w !== S.target), r).slice(0, 3);
  S.empty[s] = S.empty[s].filter(w => !out.includes(w)).concat(inn);
  S.recut[s] = true; S.recutNow = true;
  for (const w of S.board) S.belief[s][w] = 0.4 * S.belief[s][w] + 0.6 * PRIOR;
  return { out, inn };
}
function guess(S, s, w) {
  if (S.phase !== 'guess' || !S.board.includes(w) || S.picks[s] || (s === side(S) && S.empty[s].includes(w))) return false;
  S.picks[s] = w;
  return true;
}
function resolve(S, r = Math.random) {
  if (S.phase !== 'guess' || !S.picks[0] || !S.picks[1]) return null;
  const s = side(S), o = other(s), t = S.target;
  const own = S.picks[s] === t, foe = S.picks[o] === t;
  const gain = [0, 0];
  if (own) gain[s] = worth(S.clue) - (foe ? 1 : 0);
  if (foe) gain[o] = 1;
  S.score[0] += gain[0]; S.score[1] += gain[1];
  const near = S.board.filter(w => fit(S.clue, w) >= 0.3);
  const rec = { turn: S.turn, side: s, giver: giver(S), clue: S.clue, target: t, own: S.picks[s], foe: S.picks[o], ownHit: own, foeHit: foe,
    gain, near, board: S.board.slice(), empties: S.empty[s].slice(), recut: S.recutNow, score: S.score.slice() };
  // 公开推理：沾边却没货的，多半是空箱；自己人开错的那只，一定不是空箱
  const B = S.belief[s];
  for (const w of S.board) if (w !== t) { const f = fit(S.clue, w), k = 1 + 3 * f, od = B[w] / (1 - B[w]) * k; B[w] = Math.min(0.95, od / (1 + od)); }
  if (!own) B[S.picks[s]] = 0;
  // 搬走这只箱子，补一只新的
  const fresh = shuffle(D.WORDS.filter(w => !S.seen.includes(w)), r).slice(0, 8);
  const rest = S.board.filter(w => w !== t);
  let nw = fresh[0], bs = -1;
  for (const w of fresh) { const v = richness(rest.concat(w)); if (v > bs) { bs = v; nw = w; } }
  S.board[S.board.indexOf(t)] = nw; S.seen.push(nw);
  rec.fresh = nw; rec.newEmpty = [null, null];
  for (const q of [0, 1]) {
    delete S.belief[q][t]; S.belief[q][nw] = PRIOR;
    if (S.empty[q].includes(t)) {
      const add = pick(S.board.filter(w => !S.empty[q].includes(w)), r);
      S.empty[q] = S.empty[q].filter(w => w !== t).concat(add); rec.newEmpty[q] = add;
    }
  }
  // 对方搬走的箱子可能正好是另一队的空箱，另一队会悄悄补一只：谁都不再是“一定不空”。
  // 对所有箱子一视同仁，不看实际补了哪只，免得漏底
  for (const w of S.board) S.belief[o][w] = Math.max(S.belief[o][w], 0.1);
  S.log.push(rec); S.phase = 'reveal';
  return rec;
}
function next(S, r = Math.random) {
  if (S.phase !== 'reveal') return;
  S.turn++;
  const d = S.score[0] - S.score[1];
  if (S.turn >= total(S) && d === 0 && !S.extra) S.extra = true;
  // 剩下的全算上也追不回来就收工
  let up = [0, 0];
  for (let t = S.turn; t < total(S); t++) { const s = (t + S.first) % 2; up[s] += 3; up[1 - s] += 1; }
  if (S.turn >= total(S) || (d > 0 && d > up[1]) || (d < 0 && -d > up[0])) { S.phase = 'over'; return; }
  deal(S, r);
}
// 各角色能看到的东西。AI 只收 view，不收 S。
function view(S, seat) {
  const me = seat >> 1, s = side(S);
  const v = { me, side: s, level: S.level, board: S.board.slice(), empty: S.empty[me].slice(), belief: JSON.parse(JSON.stringify(S.belief)),
    clue: S.clue && S.clue.slice(), score: S.score.slice(), turn: S.turn, recut: S.recut.slice(),
    log: S.log.map(l => { const c = Object.assign({}, l); delete c.empties; delete c.newEmpty; return c; }) };
  if (seat === giver(S)) { v.target = S.target; v.hand = S.hand.slice(); }
  return v;
}
const E = { SIZE, EMPTY, HAND, ROUNDS, PRIOR, create, side, round, total, giver, options, odds, fit, level, giveClue, worth, value, recut, guess, resolve, next, view, shuffle, pick };
if (typeof module !== 'undefined') module.exports = E; else root.Engine = E;
})(this);
