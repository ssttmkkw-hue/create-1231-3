(function () {
const E = Engine, A = AI, $ = s => document.querySelector(s), app = $('#app'), sheet = $('#sheet');
const KEY = 'kongxiang.save', PREF = 'kongxiang.pref';
const store = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
// 座位 0 你，1 阿桨，2 老锚，3 海带
const NAME = ['你', '阿桨', '老锚', '海带'], TEAM = ['黄旗', '蓝锚'];
const LOOK = [['#f3c99b', '#f2b63c', 'M4 15Q20 2 36 15Z'], ['#d99a68', '#e9e1cf', 'M9 14Q20 3 31 14L37 17H3Z'], ['#e8b48a', '#2f5f8a', 'M8 15V7H32V15Z'], ['#f0c6a4', '#4f8f6a', 'M6 20Q4 4 20 5T34 20L30 13H10Z']];
const face = i => { const [skin, hat, d] = LOOK[i]; return `<svg class="face" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="20" fill="${i < 2 ? '#7a5a1e' : '#1b4c7a'}"/><circle cx="20" cy="22" r="13" fill="${skin}"/><circle cx="15" cy="21" r="1.9" fill="#2a1a0c"/><circle cx="25" cy="21" r="1.9" fill="#2a1a0c"/><path d="${i === 2 ? 'M14 27Q17 24 20 27Q23 24 26 27Q20 31 14 27' : 'M15 27Q20 31 25 27'}" fill="${i === 2 ? '#5b3a22' : 'none'}" stroke="#5b3a22" stroke-width="1.6" stroke-linecap="round"/><path d="${d}" fill="${hat}"/></svg>`; };
let pref = Object.assign({ level: 'easy', hint: false, seen: false, win: 0, lose: 0, tie: 0 }, store.get(PREF));
let S = null, U = null, tok = 0;
const fresh = () => ({ sel: null, cards: [], sus: [], talk: [], asked: false, note: '', isNew: [] });
const save = () => store.set(KEY, S && S.phase !== 'over' ? { S, U } : null);
const later = (f, ms) => { const t = tok; setTimeout(() => t === tok && f(), window.FAST ? 5 : ms); };
const say = (i, t) => U.talk.push([i, t]);
const one = a => a[Math.floor(Math.random() * a.length)];
const q = w => `「${w}」`, list = a => a.map(q).join('');
const lineHTML = ([i, t]) => `<div class="line">${face(i)}<p>${t}</p></div>`;
const shout = c => `<div class="shout">${c.join('<i>又</i>')}</div>`;

/* ---------- 首页 ---------- */
function home() {
  tok++;
  const sv = store.get(KEY);
  app.innerHTML = `<div class="home"><div><h1>空箱计</h1><p class="sub">一嗓子全码头都听见<br>只有自己人知道哪几箱是空的</p></div>
  <div class="pier">${[['蜜蜂', 1], ['风筝', 1], ['火箭', 0], ['蝙蝠', 1]].map(([w, e]) => `<div class="crate ${e ? 'empty' : 'goods'}"><span>${w}</span><i class="tag g">${e ? '空' : '货'}</i></div>`).join('')}</div>
  <div class="stack"><div class="seg" role="group" aria-label="对手难度">${[['easy', '对手新手'], ['normal', '对手老练'], ['hard', '对手精明']].map(([k, n]) => `<button data-a="lv" data-v="${k}" class="${pref.level === k ? 'on' : ''}">${n}</button>`).join('')}</div>
  ${sv ? '<button class="btn main" data-a="resume">接着上一局</button><button class="btn" data-a="start">重新开一局</button>' : '<button class="btn main" data-a="start">开局</button>'}
  <button class="btn" data-a="learn">一分钟学会</button></div>
  <p style="font-size:13px;opacity:.8">你和阿桨 对 老锚和海带${pref.win + pref.lose + pref.tie ? `　战绩 ${pref.win} 胜 ${pref.lose} 负${pref.tie ? ` ${pref.tie} 平` : ''}` : ''}</p></div>`;
}
function start() {
  S = E.create({ level: pref.level, first: pref.nextFirst || 0 });
  U = fresh(); pref.nextFirst = 1 - (pref.nextFirst || 0); store.set(PREF, pref);
  go();
}

/* ---------- 流程 ---------- */
const isMine = () => E.side(S) === 0, iGive = () => E.giver(S) === 0;
function go() {
  tok++; save(); render();
  if (S.phase === 'over') return over();
  if (S.phase === 'clue' && !iGive()) return later(aiClue, 1500);
  if (S.phase === 'guess' && iGive()) return later(bothGuess, 700);
}
function aiClue() {
  const g = E.giver(S), ally = g < 2;
  if (A.wantRecut(E.view(S, g), ally)) doRecut(g);
  E.giveClue(S, A.clue(E.view(S, g), ally).clue);
  U.sel = null; U.cards = [];
  if (ally) say(1, one(['喊完了，剩下的看你。', '我不能多说，多说对面就懂了。', '想想咱们的空箱。']));
  else say(g ^ 1, one(['我听懂了，你们慢慢猜。', '好嘞，马上去搬。', '嘿，这句妙。']));
  go();
}
function doRecut(g) {
  const o = E.recut(S); if (!o) return;
  if (g < 2) { U.note = `${list(o.out)}不再空，换成${list(o.inn)}`; U.isNew = o.inn; say(g, `空箱换成${list(o.inn)}，别记混。`); }
  else { U.note = '蓝锚改了约定，有三只空箱换了'; say(g, '他们摸到咱们的底了，换三只空箱。'); }
}
// 你吆喝时，阿桨和对手各自开箱
function bothGuess() {
  const m = A.guess(E.view(S, 1), true), f = A.guess(E.view(S, 2), false);
  U.talk = [];
  say(1, m.sure > 0.8 ? one(['懂了，撬棍给我。', '就这一箱，不用想。']) : m.sure > 0.45 ? one(['有两箱都像，我赌一把。', '嗯……我再想想。']) : one(['你喊的真是咱们的货？', '好几箱都对得上，难办。']));
  render();
  later(() => {
    say(2, f.sure > 0.6 ? one(['喊这么直，谢了。', '这箱归我们了。']) : f.sure > 0.35 ? one(['两三箱都像，挑一箱。', '有空箱在里头，我闻得出来。']) : one(['他们在说什么？', '全码头都沾边，瞎蒙吧。']));
    render();
    later(() => { E.guess(S, 0, m.w); E.guess(S, 1, f.w); finish(); }, 1700);
  }, 1300);
}
function confirmPick() {
  if (!U.sel || S.phase !== 'guess' || iGive()) return;
  const foeSeat = isMine() ? 2 : E.giver(S) ^ 1;
  E.guess(S, 0, U.sel); E.guess(S, 1, A.guess(E.view(S, foeSeat), false).w);
  finish();
}
function finish() {
  const was = S.belief[E.side(S)] && Object.assign({}, S.belief[E.side(S)]);
  const l = E.resolve(S);
  U.talk = []; U.sel = null; U.cards = [];
  U.sus = U.sus.filter(w => w !== l.target);
  const rest = l.near.filter(w => w !== l.target);
  if (l.side === 0) {
    const em = rest.filter(w => l.empties.includes(w)), amb = rest.filter(w => !l.empties.includes(w));
    if (l.ownHit) say(1, em.length ? `${list(em)}也沾边，可${em.length > 1 ? '都' : ''}是空箱，当然开${q(l.target)}。` : `${q(l.target)}最贴，没别的可选。`);
    else if (l.giver === 0) say(1, l.near.includes(l.own) ? `${q(l.own)}也说得通啊，它又不是空箱。` : `我以为你说的是${q(l.own)}。`);
    else say(1, E.fit(l.clue, l.own) < 0.3 ? `我喊的是${q(l.target)}，${q(l.own)}离得有点远。` : `${q(l.own)}也算沾边，怪我没喊准。`);
    say(2, l.foeHit ? (rest.length > 1 ? `沾边的有 ${l.near.length} 箱，让我蒙对了。` : '这句太直，想装听不懂都难。') : `我还以为是${q(l.foe)}。`);
    if (amb.length && l.ownHit && l.giver === 0) say(1, `不过${list(amb.slice(0, 2))}也沾一点，下回留神。`);
  } else {
    if (!l.ownHit) { U.sus = U.sus.filter(w => w !== l.own); say(1, `他们自己开了${q(l.own)}，说明它肯定不是空箱。`); }
    else say(1, l.foeHit ? one(['漂亮，从他们嘴里抢下来了！', '截得好，看老锚那脸色。']) : rest.length ? `${list(rest.slice(0, 3))}也沾边却没货，多半是他们的空箱。` : '这回他们喊得够直，下次别放过。');
    say(l.giver, l.foeHit ? one(['谁走漏的风声？', '喊得太大声了……']) : one(['承让承让。', '听见了也没用吧？']));
  }
  U.before = was; go();
}
function nextTurn() {
  if (S.phase !== 'reveal') return;
  const l = S.log[S.log.length - 1], t = U.sus;
  E.next(S);
  U = fresh(); U.sus = t.filter(w => S.board.includes(w)); U.isNew = [l.fresh];
  U.note = `${q(l.target)}搬走，补上${q(l.fresh)}` + (l.newEmpty[0] ? `；空箱补记${q(l.newEmpty[0])}` : '');
  if (l.newEmpty[0]) U.isNew.push(l.newEmpty[0]);
  if (S.phase !== 'over' && S.extra && S.turn === E.ROUNDS * 2) U.note = '打平了，加赛一轮！';
  go();
}
// 阿桨帮你想对手的空箱：只说依据，不报答案
function ask() {
  if (U.asked) return; U.asked = true;
  const v = E.view(S, 1), near = v.board.filter(w => E.fit(v.clue, w) >= 0.3), B = v.belief[1];
  const c = near.filter(w => B[w] > 0.5).sort((a, b) => B[b] - B[a])[0];
  const old = c && v.log.filter(l => l.side === 1 && l.near.includes(c) && l.target !== c).pop();
  say(1, old ? `${q(c)}八成是空箱：他们喊${q(old.clue.join('又'))}那回，它也沾边，却没货。` : near.length > 1 ? `我数了数，沾边的有${list(near.slice(0, 5))}。底还没摸到，凭感觉吧。` : `我只想到${list(near)}。`);
  render();
}

/* ---------- 对局画面 ---------- */
function render() {
  if (!S || S.phase === 'over') return;
  const rv = S.phase === 'reveal', l = rv ? S.log[S.log.length - 1] : null, s = rv ? l.side : E.side(S), g = rv ? l.giver : E.giver(S);
  const mine = s === 0, me = g === 0, board = rv ? l.board : S.board, empty = rv && mine ? l.empties : S.empty[0];
  const lit = pref.hint && me && S.phase === 'clue' && U.cards.length;
  const crate = w => {
    const c = ['crate'], t = []; let who = '';
    if (mine && empty.includes(w)) { c.push('empty'); t.push('<i class="tag">空</i>'); if (!rv && S.belief[0][w] > 0.55) t.push('<i class="tag eye">露</i>'); }
    if (!mine && U.sus.includes(w)) { c.push('sus'); t.push('<i class="tag s">疑空</i>'); }
    if (me && !rv && w === S.target) { c.push('goods'); t.push('<i class="tag g">货</i>'); }
    if (!rv && U.isNew.includes(w)) { c.push('new'); if (t.length < 1) t.push('<i class="tag n">新</i>'); }
    if (lit) { const f = E.fit(U.cards, w); if (f >= 0.9) c.push('near'); else if (f >= 0.2) c.push('half'); }
    if (rv) {
      if (w === l.target) { c.push('goods', 'pop'); t.push('<i class="tag g">货</i>'); } else if (l.near.includes(w)) c.push('near'); else if (w !== l.own && w !== l.foe) c.push('dim');
      const a = mine ? l.own : l.foe, b = mine ? l.foe : l.own;
      if (w === a || w === b) c.push('hit'), who = `<i class="who">${w === a ? '<em>我们</em>' : ''}${w === b ? '<em class="f">对手</em>' : ''}</i>`;
    }
    if (U.sel === w) c.push('sel');
    return `<button class="${c.join(' ')}" data-a="box" data-v="${w}"><span>${w}</span>${t.join('')}${who}</button>`;
  };
  let call, dock;
  if (S.phase === 'clue') {
    call = me ? `<p>货在<b class="x">${q(S.target)}</b>。挑一两张喊<small>喊一张值 3 分，喊两张值 2 分</small></p>` : `<p>${NAME[g]}正在琢磨怎么喊……<small>${mine ? '这回是我们的货，斜纹的是空箱' : '他们的空箱和我们的不一样'}</small></p>`;
    dock = me ? `<div class="cards">${S.hand.map(t => `<button class="card ${U.cards.includes(t) ? 'sel' : ''}" aria-pressed="${U.cards.includes(t)}" data-a="card" data-v="${t}">${t}</button>`).join('')}</div>
      <div class="row">${S.recut[0] ? '' : '<button class="btn" data-a="recut">改约定</button>'}<button class="btn main" data-a="call" ${U.cards.length ? '' : 'disabled'}>${U.cards.length ? `喊出去（值 ${E.worth(U.cards)} 分）` : '先挑一张'}</button></div>`
      : `<div class="talk">${U.talk.map(lineHTML).join('')}</div>`;
  } else if (S.phase === 'guess') {
    call = `<div>${shout(S.clue)}<p><small>${me ? '阿桨和老锚都在想' : mine ? `我们的货，值 ${E.worth(S.clue)} 分。开哪箱？` : '他们的货，截到得 1 分，他们少 1 分'}</small></p></div>`;
    dock = `<div class="talk">${U.talk.map(lineHTML).join('')}</div>` + (me ? '' : `<div class="row">${mine ? '' : `<button class="btn" data-a="ask" ${U.asked ? 'disabled' : ''}>问阿桨</button><button class="btn" data-a="mark" ${U.sel ? '' : 'disabled'}>${U.sel && U.sus.includes(U.sel) ? '不疑了' : '标疑空'}</button>`}<button class="btn main" data-a="open" ${U.sel ? '' : 'disabled'}>${U.sel ? `开${q(U.sel)}` : '先选一箱'}</button></div>`);
  } else {
    const own = l.gain[0], fo = l.gain[1];
    const head = mine ? (l.ownHit ? (l.foeHit ? '开对了，被截走 1 分' : '悄悄运走，对手扑空') : l.foeHit ? '开错了，还被截到' : '两边都扑空') : l.foeHit ? '截到了！' : l.ownHit ? '他们运走了' : '他们自己也开错了';
    const good = mine ? l.ownHit : l.foeHit || !l.ownHit;
    call = `<div>${shout(l.clue)}<p class="res"><b class="${good ? 'good' : 'badt'}">${head}</b><small>黄旗 +${own}　蓝锚 +${fo}　虚线＝沾边</small></p></div>`;
    const m = mine ? [] : l.near.filter(w => w !== l.target && w !== l.own && !U.sus.includes(w) && S.board.includes(w));
    dock = `<div class="talk">${U.talk.map(lineHTML).join('')}</div>${m.length ? `<button class="chip" data-a="markall" data-v="${m.join(',')}">把${m.length > 3 ? `这 ${m.length} 箱` : list(m)}标成疑空</button>` : ''}<div class="row"><button class="btn main" data-a="next">${'继续'}</button></div>`;
  }
  const rd = Math.min(Math.floor((rv ? l.turn : S.turn) / 2) + 1, 6);
  const note = U.note && !rv && S.phase === 'clue' ? `<small class="x">${U.note}</small>` : '';
  app.innerHTML = `<header class="top"><div class="sc ${mine ? 'on' : ''}"><b>${S.score[0]}</b>黄旗</div><div class="rd">${rd > 5 ? '加赛' : `第 ${rd} / 5 轮`}</div><div class="sc f ${mine ? '' : 'on'}">蓝锚<b>${S.score[1]}</b></div><button class="ico" data-a="menu">菜单</button></header>
  <section class="call ${mine ? '' : 'f'}" aria-live="polite">${face(g)}<div style="flex:1;min-width:0">${call}${note}</div><button class="ico" data-a="book">账本</button></section>
  <section class="board">${board.map(crate).join('')}</section><section class="dock">${dock}</section>`;
  const tk = $('.talk'); if (tk && !rv) tk.scrollTop = 1e4;
}
function tapBox(w, el) {
  if (S.phase !== 'guess' || iGive()) return;
  if (isMine() && S.empty[0].includes(w)) { el.classList.remove('no'); void el.offsetWidth; el.classList.add('no'); return; }
  U.sel = U.sel === w ? null : w; render();
}

/* ---------- 账本、结算 ---------- */
const recHTML = (l, full) => {
  const near = l.near.filter(w => w !== l.target), here = w => !full && S.board.includes(w) ? `<b>${w}</b>` : w;
  const [a, b] = l.side ? [l.foe, l.own] : [l.own, l.foe], [ah, bh] = l.side ? [l.foeHit, l.ownHit] : [l.ownHit, l.foeHit];
  return `<div class="rec"><span class="pill ${l.side ? 'f' : ''}">${NAME[l.giver]}喊</span><b>${l.clue.join(' 又 ')}</b> → 货在<b>${l.target}</b>${l.recut ? '（刚改过约定）' : ''}<br>我们开 <span class="${ah ? 'g' : 'r'}">${a}</span>，对手开 <span class="${bh ? 'g' : 'r'}">${b}</span>${near.length ? `<br>也沾边：${near.map(here).join('、')}` : ''}${full ? `<br>当时的空箱：${l.empties.join('、')}` : ''}</div>`;
};
const open = h => { sheet.innerHTML = `<div class="panel" role="dialog" aria-modal="true">${h}</div>`; sheet.hidden = false; };
const close = () => { sheet.hidden = true; sheet.innerHTML = ''; };
function book() {
  const f = S.log.filter(l => l.side === 1).reverse(), m = S.log.filter(l => l.side === 0).reverse();
  open(`<h2>账本</h2><p>沾边却没货的，多半是空箱。粗体的箱子还在场上。</p>${S.log.length ? `<div>${f.map(l => recHTML(l)).join('')}${m.map(l => recHTML(l)).join('')}</div>` : '<p>还没人喊过。</p>'}<button class="btn main" data-a="close">回去</button>`);
}
function over() {
  const d = S.score[0] - S.score[1];
  if (!S.counted) { S.counted = true; pref[d > 0 ? 'win' : d < 0 ? 'lose' : 'tie']++; store.set(PREF, pref); }
  const best = S.log.filter(l => l.ownHit && !l.foeHit).sort((a, b) => b.near.length - a.near.length)[0];
  const n = f => S.log.filter(f).length;
  app.innerHTML = `<div class="over"><h1 class="${d > 0 ? 'good' : d < 0 ? 'badt' : ''}">${d > 0 ? '满载而归' : d < 0 ? '被搬空了' : '平分码头'}</h1><p class="big"><span style="color:var(--us)">${S.score[0]}</span> : <span style="color:var(--foe)">${S.score[1]}</span></p>
  <div class="box">${lineHTML(d >= 0 ? [1, one(['今晚加菜！', '听见没，空箱也能立功。'])] : [2, one(['空箱多，漏洞也多。', '下回喊小点声。'])])}</div>
  ${best ? `<div class="box"><span class="pill ${best.side ? 'f' : ''}">最妙一嗓</span>${NAME[best.giver]}喊${q(best.clue.join('又'))}，${best.near.length > 1 ? `${best.near.length} 箱都沾边，` : ''}只有自己人开对${q(best.target)}</div>` : ''}
  <div class="box">我们运走 ${n(l => l.side === 0 && l.ownHit)} 箱，其中被截 ${n(l => l.side === 0 && l.ownHit && l.foeHit)} 箱；截到对手 ${n(l => l.side === 1 && l.foeHit)} 箱</div>
  <div class="box"><b>逐句复盘</b>${S.log.map(l => recHTML(l, true)).join('')}</div></div><div class="row"><button class="btn" data-a="home">首页</button><button class="btn main" data-a="start">再来一局</button></div>`;
}
const RULES = `<h2>怎么玩</h2><p><b>1.</b> 16 只箱子。每队私下约好 7 只空箱，绝不藏货，只有自己人知道。两队的约定不同。</p><p><b>2.</b> 轮到的一队，一人知道货在哪，挑一两张吆喝喊出来，全场都听见。</p><p><b>3.</b> 搭档和对手同时各开一箱。</p><p><b>4.</b> 自己人开对：喊一张得 3 分，喊两张得 2 分。对手也开对：对手得 1 分，你们少 1 分。</p><p><b>5.</b> 每队喊 5 次，分高的赢。平分加赛一轮。</p><p><b>改约定</b>：每队每局一次，轮到自己喊之前，换掉最露底的 3 只空箱。标着“露”的，是对手多半已经猜到的空箱。</p>`;
function menu() {
  open(`<h2>菜单</h2><button class="btn" data-a="hint">挑吆喝时圈出沾边的箱子：${pref.hint ? '开' : '关'}</button><button class="btn" data-a="rules">规则</button><button class="btn" data-a="home">回首页（进度会留着）</button><button class="btn main" data-a="close">接着玩</button>`);
}

/* ---------- 一分钟学会 ---------- */
let T = 0;
const TB = [['蜜蜂', 1], ['火箭', 0], ['西瓜', 0], ['风筝', 1], ['钢琴', 0], ['蝙蝠', 1], ['拖鞋', 0], ['闹钟', 1]];
function learn(msg) {
  tok++;
  const crates = f => `<div class="pier" style="height:190px">${TB.map(f).join('')}</div>`;
  const page = [
    () => `<p class="sub">阿桨喊了一嗓子</p><div class="call">${face(1)}${shout(['会飞的'])}</div>${crates(([w, e]) => `<button class="crate ${e ? 'empty' : ''}" data-a="tb" data-v="${w}"><span>${w}</span>${e ? '<i class="tag">空</i>' : ''}</button>`)}<p class="sub">${msg || '斜纹的是空箱，只有你俩知道。<br>货在哪箱？点一下'}</p>`,
    () => `<p class="sub good"><b>就是火箭！</b></p>${crates(([w]) => `<div class="crate ${['蜜蜂', '火箭', '风筝', '蝙蝠'].includes(w) ? 'near' : 'dim'}"><span>${w}</span></div>`)}<div class="call f">${face(2)}<p>会飞的有四箱……到底哪一箱？</p></div><p class="sub">对手也听见了，可他们不知道空箱。<br>但喊得越多，空箱越容易被猜出来</p><button class="btn main" data-a="tn">轮到对手喊呢？</button>`,
    () => `<div class="call f">${face(3)}${shout(['圆的'])}</div>${crates(([w]) => `<div class="crate ${w === '西瓜' ? 'goods' : w === '闹钟' ? 'sus' : 'dim'}"><span>${w}</span>${w === '闹钟' ? '<i class="tag s">疑空</i>' : ''}</div>`)}<p class="sub">反过来，你去截他们的货。<br>闹钟也沾边却没货，记成“疑空”，下回排除它</p><p class="sub">喊一张值 3 分，喊两张更准但值 2 分<br>被截到，就分给对方 1 分</p><button class="btn main" data-a="start">开局</button>`];
  app.innerHTML = `<div class="home learn">${page[T]()}<button class="btn" data-a="home">${T < 2 ? '跳过' : '回首页'}</button></div>`;
}

const ACT = {
  lv: v => { pref.level = v; store.set(PREF, pref); home(); },
  start: () => { if (!pref.seen) { pref.seen = true; store.set(PREF, pref); T = 0; return learn(); } start(); },
  resume: () => { const s = store.get(KEY); if (!s) return home(); S = s.S; U = s.U; go(); },
  learn: () => { pref.seen = true; store.set(PREF, pref); T = 0; learn(); }, tn: () => { T++; learn(); },
  tb: v => { if (v === '火箭') { T = 1; learn(); } else learn(TB.find(x => x[0] === v)[1] ? `${q(v)}是空箱，约好了不藏货。再看看` : `${q(v)}不会飞。再看看`); },
  home: () => { close(); home(); }, menu, book, close, rules: () => open(RULES + '<button class="btn main" data-a="close">知道了</button>'),
  hint: () => { pref.hint = !pref.hint; store.set(PREF, pref); render(); menu(); },
  box: tapBox, ask,
  card: v => { if (S.phase !== 'clue') return; const i = U.cards.indexOf(v); if (i >= 0) U.cards.splice(i, 1); else { if (U.cards.length === 2) U.cards.shift(); U.cards.push(v); } render(); },
  call: () => { if (E.giveClue(S, U.cards)) { U.cards = []; U.isNew = []; go(); } },
  recut: () => { doRecut(0); save(); render(); },
  open: confirmPick, next: nextTurn,
  mark: () => { const w = U.sel; if (!w) return; U.sus = U.sus.includes(w) ? U.sus.filter(x => x !== w) : U.sus.concat(w); U.sel = null; save(); render(); },
  markall: v => { U.sus = U.sus.concat(v.split(',')); save(); render(); }
};
document.addEventListener('click', e => {
  if (e.target === sheet) return close();
  const b = e.target.closest('[data-a]'); if (b && !b.disabled) ACT[b.dataset.a](b.dataset.v, b);
});
document.addEventListener('keydown', e => { if (e.key === 'Escape') close(); });
home();
})();
