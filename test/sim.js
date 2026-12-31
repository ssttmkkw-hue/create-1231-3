// 自对弈：node test/sim.js [局数]。红帆固定 normal。
const E = require('../js/engine.js'), A = require('../js/ai.js');
const N = +process.argv[2] || 2000;
for (const level of ['easy', 'normal', 'hard']) {
  const c = { win: 0, tie: 0, turns: 0, first: 0, pts: 0, recut: 0 }, R = Array.from({ length: 6 }, () => [0, 0, 0]), own = [[0, 0], [0, 0]], foe = [[0, 0], [0, 0]]; let two = 0, near = 0, all = 0;
  for (let i = 0; i < N; i++) {
    const S = E.create({ level, first: i % 2 });
    while (S.phase !== 'over') {
      const s = E.side(S), g = E.giver(S), al = s === 0;
      if (A.wantRecut(E.view(S, g), al)) { E.recut(S); c.recut++; }
      E.giveClue(S, A.clue(E.view(S, g), al).clue);
      E.guess(S, s, A.guess(E.view(S, g ^ 1), al).w);
      E.guess(S, 1 - s, A.guess(E.view(S, (1 - s) * 2), !al).w);
      const q = R[E.round(S)], l = E.resolve(S);
      q[0]++; q[1] += l.ownHit; q[2] += l.foeHit; own[s][0]++; own[s][1] += l.ownHit; foe[s][0]++; foe[s][1] += l.foeHit;
      all++; two += l.clue.length === 2; near += l.near.length;
      E.next(S);
    }
    const d = S.score[0] - S.score[1];
    c.win += d > 0; c.tie += d === 0; c.first += (S.first ? -d : d) > 0; c.turns += S.turn; c.pts += S.score[0] + S.score[1];
  }
  const p = (a, b) => (100 * a / b).toFixed(0) + '%';
  console.log(`对手 ${level}: 红帆胜 ${p(c.win, N)} 平 ${p(c.tie, N)} 先手胜 ${p(c.first, N)} 每局 ${(c.turns / N).toFixed(1)} 回合 总分 ${(c.pts / N).toFixed(1)} 改约定 ${(c.recut / N).toFixed(1)}`);
  console.log(`  自己人开对 红 ${p(own[0][1], own[0][0])} 青 ${p(own[1][1], own[1][0])}；被截 红 ${p(foe[0][1], foe[0][0])} 青 ${p(foe[1][1], foe[1][0])}；双张 ${p(two, all)} 平均沾边 ${(near / all).toFixed(1)}`);
  console.log('  逐轮 开对/被截 ' + R.filter(q => q[0]).map(q => p(q[1], q[0]) + '/' + p(q[2], q[0])).join('  '));
}
