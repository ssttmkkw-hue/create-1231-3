const assert = require('assert'), D = require('../js/data.js'), E = require('../js/engine.js'), A = require('../js/ai.js');
let n = 0; const t = (name, f) => { f(); n++; console.log('✓ ' + name); };
const rng = s => () => (s = (s * 16807) % 2147483647) / 2147483647;
function turn(S, r, chk) {
  const s = E.side(S), g = E.giver(S);
  if (A.wantRecut(E.view(S, g), true)) E.recut(S, r);
  assert(E.giveClue(S, A.clue(E.view(S, g), true, r).clue));
  const o = 1 - s;
  assert(E.guess(S, s, A.guess(E.view(S, g ^ 1), true, r).w)); assert(E.guess(S, o, A.guess(E.view(S, o * 2), true, r).w));
  const l = E.resolve(S, r); if (chk) chk(l, S); return l;
}
t('词库：无重复，吆喝里的词都在词库', () => {
  assert.equal(new Set(D.WORDS).size, D.WORDS.length);
  for (const line of D.RAW.trim().split('\n')) {
    const ws = line.slice(line.indexOf(':') + 1).replace('|', ' ').trim().split(/\s+/);
    for (const w of ws) assert(D.WORDS.includes(w), line.split(':')[0] + ' 里的 ' + w);
    assert.equal(new Set(ws).size, ws.length, line.split(':')[0] + ' 有重复');
  }
  assert(Object.keys(D.TAGS).every(k => !k.includes('又')), '“又”是两张牌之间的连接字');
  for (const w of D.WORDS) assert(Object.values(D.TAGS).filter(m => m[w] === 2).length >= 3, w + ' 的吆喝太少');
});
t('整局规则：300 局状态始终合法', () => {
  for (let i = 1; i <= 300; i++) {
    const r = rng(i * 7919), S = E.create({ first: i % 2 }, r); let k = 0;
    while (S.phase !== 'over') {
      assert.equal(new Set(S.board).size, 16);
      for (const s of [0, 1]) { assert.equal(new Set(S.empty[s]).size, 7); assert(S.empty[s].every(w => S.board.includes(w))); assert.deepEqual(Object.keys(S.belief[s]).sort(), S.board.slice().sort()); }
      assert(!S.empty[E.side(S)].includes(S.target)); assert.equal(new Set(S.hand).size, 6); assert(S.hand.some(c => E.level(c, S.target) === 2));
      const before = S.score.slice();
      turn(S, r, l => { const w = E.worth(l.clue); assert.equal(l.gain[l.side], l.ownHit ? w - (l.foeHit ? 1 : 0) : 0); assert.equal(l.gain[1 - l.side], l.foeHit ? 1 : 0); assert.deepEqual(S.score, before.map((x, j) => x + l.gain[j])); });
      E.next(S, r); assert(++k <= 12);
    }
  }
});
t('非法操作被拒绝', () => {
  const S = E.create({}, rng(5)), s = E.side(S), h = S.hand;
  assert(!E.giveClue(S, [])); assert(!E.giveClue(S, h.slice(0, 3))); assert(!E.giveClue(S, [h[0], h[0]])); assert(!E.giveClue(S, ['没有的']));
  assert(!E.guess(S, 0, S.board[0])); assert(E.recut(S)); assert.equal(E.recut(S), null);
  assert(!S.empty[s].includes(S.target)); assert(E.giveClue(S, [h[0]]));
  assert(!E.guess(S, s, S.empty[s][0])); assert(!E.guess(S, s, '没有的'));
});
t('不漏底：换掉隐藏信息，别人看到的完全一样', () => {
  for (let i = 1; i <= 60; i++) {
    const r = rng(i * 104729), S = E.create({}, r);
    for (let k = 0; k < i % 8; k++) { turn(S, r); E.next(S, r); }
    if (S.phase === 'over') continue;
    E.giveClue(S, [S.hand[0]]);
    const s = E.side(S), foe = (1 - s) * 2, mate = E.giver(S) ^ 1, a = JSON.stringify(E.view(S, foe)), m = JSON.stringify(E.view(S, mate));
    const X = JSON.parse(JSON.stringify(S)); X.target = '换了'; X.hand = ['换了']; assert.equal(JSON.stringify(E.view(X, mate)), m, '搭档看到了货');
    X.empty[s] = ['换了']; X.log.forEach(l => { l.empties = ['换了']; l.newEmpty = ['换了', '换了']; }); assert.equal(JSON.stringify(E.view(X, foe)), a, '对手看到了空箱');
  }
});
t('不漏底：结算后的公开推理与真实空箱无关', () => {
  for (let i = 1; i <= 60; i++) {
    const S = E.create({}, rng(i * 31)); E.giveClue(S, [S.hand[0]]);
    const s = E.side(S), o = 1 - s, X = JSON.parse(JSON.stringify(S));
    X.empty[o] = S.board.filter(w => !S.empty[o].includes(w)).slice(0, 7);
    for (const Z of [S, X]) { E.guess(Z, s, Z.target); E.guess(Z, o, Z.board[0]); E.resolve(Z, rng(9)); }
    assert.deepEqual(X.belief, S.belief);
  }
});
t('每一手牌都有像样的喊法', () => {
  let bad = 0, all = 0;
  for (let i = 1; i <= 200; i++) { const r = rng(i * 733), S = E.create({}, r); while (S.phase !== 'over') { const c = A.clue(E.view(S, E.giver(S)), true, r); all++; if (c.mate < 0.6) bad++; turn(S, r); E.next(S, r); } }
  assert(bad / all < 0.02, `没有好喊法的占 ${bad}/${all}`);
});
console.log(n + ' 组通过');
