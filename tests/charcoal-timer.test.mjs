import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

// ブラウザグローバルの最小モック（js/state.js 読み込み前に設定）
const storageMap = new Map();
globalThis.localStorage = {
  getItem: key => (storageMap.has(key) ? storageMap.get(key) : null),
  setItem: (key, val) => storageMap.set(key, String(val)),
  removeItem: key => storageMap.delete(key),
  clear: () => storageMap.clear()
};
globalThis.window = {};
if (!globalThis.navigator) {
  globalThis.navigator = {};
}

const {
  DEFAULT_SEATS,
  DEFAULT_SECONDS,
  SEAT_GROUPS,
  STORAGE_KEY
} = await import('../js/config.js');
const {
  addExtraSeat,
  isTimerEmpty,
  loadState,
  moveOrSwapSeat,
  resetAllTimers,
  saveState,
  setOnChangeListener,
  state
} = await import('../js/state.js');

function resetTestEnv() {
  storageMap.clear();
  setOnChangeListener(null);
  resetAllTimers();
}

test('isTimerEmpty は初期状態のみ true を返す', () => {
  resetTestEnv();
  const s1 = state.timers[0];
  assert.equal(isTimerEmpty(s1), true);

  s1.style = 'kanto';
  assert.equal(isTimerEmpty(s1), false);

  s1.style = null;
  s1.remaining = DEFAULT_SECONDS - 10;
  assert.equal(isTimerEmpty(s1), false);

  s1.remaining = DEFAULT_SECONDS;
  s1.set = 2;
  assert.equal(isTimerEmpty(s1), false);

  s1.set = 1;
  s1.finished = true;
  assert.equal(isTimerEmpty(s1), false);
});

test('空き席への移動: 稼働中・関東風・警告中の時間/状態をリセットせず移動先へ引き継ぎ、名称・位置・グループ色は各席に維持される', () => {
  resetTestEnv();
  const s1Index = 0;
  const k1Index = state.timers.findIndex(t => t.baseId === 'K1');
  const s1 = state.timers[s1Index];
  const k1 = state.timers[k1Index];

  const fixedEndAt = Date.now() + 420 * 1000;
  s1.set = 2;
  s1.style = 'kanto';
  s1.remaining = 420;
  s1.running = true;
  s1.endAt = fixedEndAt;
  s1.warned10 = true;
  s1.finished = false;

  const s1Uid = s1.uid;
  const k1Uid = k1.uid;

  const result = moveOrSwapSeat(s1Uid, k1Uid);
  assert.deepEqual(result, { ok: true, mode: 'move' });

  // 配列位置と席属性は各席側に維持
  assert.equal(state.timers[s1Index].uid, s1Uid);
  assert.equal(state.timers[s1Index].baseId, 'S1');
  assert.equal(state.timers[s1Index].name, 'S1');
  assert.equal(state.timers[s1Index].group, 'S');
  assert.equal(state.timers[s1Index].color, SEAT_GROUPS.S.color);

  assert.equal(state.timers[k1Index].uid, k1Uid);
  assert.equal(state.timers[k1Index].baseId, 'K1');
  assert.equal(state.timers[k1Index].name, '小上がり手前');
  assert.equal(state.timers[k1Index].group, 'KOAGARI');
  assert.equal(state.timers[k1Index].color, SEAT_GROUPS.KOAGARI.color);

  // 移動先へ時間・状態が完全に引き継がれる
  assert.equal(k1.set, 2);
  assert.equal(k1.style, 'kanto');
  assert.equal(k1.remaining, 420);
  assert.equal(k1.running, true);
  assert.equal(k1.endAt, fixedEndAt);
  assert.equal(k1.warned10, true);
  assert.equal(k1.finished, false);

  // 移動元は空の初期状態に戻る
  assert.equal(isTimerEmpty(s1), true);
  assert.equal(s1.endAt, null);
  assert.equal(s1.warned10, false);
});

test('使用中のお席同士の入れ替え: 双方のタイマー状態がリセットされず入れ替わり、席属性は維持される', () => {
  resetTestEnv();
  const s2 = state.timers.find(t => t.baseId === 'S2');
  const l1 = state.timers.find(t => t.baseId === 'L1');

  const endAtS2 = Date.now() + 1500 * 1000;
  s2.set = 2;
  s2.style = 'kanto';
  s2.remaining = 1500;
  s2.running = true;
  s2.endAt = endAtS2;
  s2.warned10 = false;
  s2.finished = false;

  l1.set = 4;
  l1.style = 'kyoto';
  l1.remaining = 300;
  l1.running = false;
  l1.endAt = null;
  l1.warned10 = true;
  l1.finished = false;

  const result = moveOrSwapSeat(s2.uid, l1.uid);
  assert.deepEqual(result, { ok: true, mode: 'swap' });

  // S2 席には L1 のタイマー状態が入る（席属性は S2 のまま）
  assert.equal(s2.baseId, 'S2');
  assert.equal(s2.name, 'S2');
  assert.equal(s2.color, SEAT_GROUPS.S.color);
  assert.equal(s2.set, 4);
  assert.equal(s2.style, 'kyoto');
  assert.equal(s2.remaining, 300);
  assert.equal(s2.running, false);
  assert.equal(s2.endAt, null);
  assert.equal(s2.warned10, true);
  assert.equal(s2.finished, false);

  // L1 席には S2 のタイマー状態が入る（席属性は L1 のまま）
  assert.equal(l1.baseId, 'L1');
  assert.equal(l1.name, 'L1');
  assert.equal(l1.color, SEAT_GROUPS.L.color);
  assert.equal(l1.set, 2);
  assert.equal(l1.style, 'kanto');
  assert.equal(l1.remaining, 1500);
  assert.equal(l1.running, true);
  assert.equal(l1.endAt, endAtS2);
  assert.equal(l1.warned10, false);
  assert.equal(l1.finished, false);
});

test('相席カード（isExtra: true）から空き席へ移動した場合、元の相席カードは削除されず空の初期状態で残る', () => {
  resetTestEnv();
  addExtraSeat('S1');
  assert.equal(state.timers.length, DEFAULT_SEATS.length + 1);

  const extra = state.timers.find(t => t.name === 'S1-B');
  const l2 = state.timers.find(t => t.baseId === 'L2');
  assert.ok(extra);
  assert.equal(extra.isExtra, true);

  const endAt = Date.now() + 900 * 1000;
  extra.set = 3;
  extra.style = 'kanto';
  extra.remaining = 900;
  extra.running = true;
  extra.endAt = endAt;

  const result = moveOrSwapSeat(extra.uid, l2.uid);
  assert.deepEqual(result, { ok: true, mode: 'move' });

  // 相席カードは配列から削除されずに残る
  assert.equal(state.timers.length, DEFAULT_SEATS.length + 1);
  const stillExtra = state.timers.find(t => t.uid === extra.uid);
  assert.ok(stillExtra);
  assert.equal(stillExtra.isExtra, true);
  assert.equal(stillExtra.name, 'S1-B');
  assert.equal(isTimerEmpty(stillExtra), true);

  // 移動先へ状態が引き継がれる
  assert.equal(l2.set, 3);
  assert.equal(l2.style, 'kanto');
  assert.equal(l2.remaining, 900);
  assert.equal(l2.running, true);
  assert.equal(l2.endAt, endAt);
});

test('空のお席を移動元に指定した場合および不正指定はガードされる', () => {
  resetTestEnv();
  const s1 = state.timers[0];
  const s2 = state.timers[1];

  assert.deepEqual(moveOrSwapSeat(s1.uid, s2.uid), { ok: false, reason: 'source_empty' });
  assert.deepEqual(moveOrSwapSeat(s1.uid, s1.uid), { ok: false, reason: 'invalid' });
  assert.deepEqual(moveOrSwapSeat('unknown', s2.uid), { ok: false, reason: 'invalid' });
});

test('localStorage (ensowa_timer_prod_v1) への保存と loadState() の baseId 配色同期互換性が保たれる', () => {
  resetTestEnv();
  const s1 = state.timers.find(t => t.baseId === 'S1');
  const k2 = state.timers.find(t => t.baseId === 'K2');

  const endAt = Date.now() + 1000 * 1000;
  s1.set = 2;
  s1.style = 'kanto';
  s1.remaining = 1000;
  s1.running = true;
  s1.endAt = endAt;

  moveOrSwapSeat(s1.uid, k2.uid);

  const raw = localStorage.getItem(STORAGE_KEY);
  assert.ok(raw);
  const saved = JSON.parse(raw);
  // 旧配色データを模擬して書き換え
  saved.timers.forEach(t => {
    t.color = '#000000';
    t.group = null;
  });
  localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));

  // loadState で復元・同期
  state.timers = [];
  loadState();

  const restoredK2 = state.timers.find(t => t.baseId === 'K2');
  assert.equal(restoredK2.name, '小上がり奥');
  assert.equal(restoredK2.color, SEAT_GROUPS.KOAGARI.color);
  assert.equal(restoredK2.group, 'KOAGARI');
  assert.equal(restoredK2.style, 'kanto');
  assert.equal(restoredK2.set, 2);
  assert.equal(restoredK2.running, true);
  assert.ok(restoredK2.remaining > 990 && restoredK2.remaining <= 1000);
});

test('HTML / CSS / JS の静的構造: 関東風配色・警告優先順位・席移動UI・専門用語不使用を確認', () => {
  const html = fs.readFileSync(path.join(rootDir, 'index.html'), 'utf8');
  const css = fs.readFileSync(path.join(rootDir, 'css', 'styles.css'), 'utf8');
  const renderJs = fs.readFileSync(path.join(rootDir, 'js', 'render.js'), 'utf8');
  const modalJs = fs.readFileSync(path.join(rootDir, 'js', 'modal.js'), 'utf8');

  // HTML: ヘッダー席移動ボタン・案内バー
  assert.match(html, /id="btn-move-seat"/);
  assert.match(html, /id="move-banner"/);

  // CSS: 関東風パターン 1（濃い青 / ディープブルー系）の配色値
  assert.match(css, /\.timer-card\.style-kanto\s*\{[^}]*background:\s*#1e3a8a;[^}]*border-color:\s*#60a5fa;[^}]*color:\s*#f8fafc;/s);
  assert.match(css, /\.style-banner\.kanto\s*\{[^}]*background:\s*#172554;[^}]*color:\s*#dbeafe;[^}]*border:\s*1px solid #60a5fa;/s);

  // CSS 優先順位: .style-kanto が .is-warning / .is-finished より前に定義され、警告・終了の赤枠が !important で優先されること
  const idxKanto = css.indexOf('.timer-card.style-kanto');
  const idxWarning = css.indexOf('.timer-card.is-warning');
  const idxFinished = css.indexOf('.timer-card.is-finished');
  assert.ok(idxKanto > 0 && idxWarning > idxKanto && idxFinished > idxWarning);
  assert.match(css, /\.timer-card\.is-warning\s*\{[^}]*border-color:\s*var\(--danger\)\s*!important;/s);
  assert.match(css, /\.timer-card\.is-finished\s*\{[^}]*border-color:\s*var\(--danger\)\s*!important;/s);

  // render.js: style-kanto クラス付与
  assert.match(renderJs, /timer\.style === 'kanto' \? ' style-kanto' : ''/);

  // スタッフ向け UI 文言に専門用語が含まれないこと
  const forbiddenTerms = ['スロット', 'スワップ', 'ステート', '初期化', 'インスタンス'];
  for (const term of forbiddenTerms) {
    assert.equal(html.includes(term), false, `index.html に専門用語「${term}」が含まれています`);
    assert.equal(renderJs.includes(term), false, `js/render.js に専門用語「${term}」が含まれています`);
    assert.equal(modalJs.includes(term), false, `js/modal.js に専門用語「${term}」が含まれています`);
  }
});
