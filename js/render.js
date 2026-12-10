import {
  DEFAULT_SECONDS,
  LONG_PRESS_MS,
  MAX_SETS,
  MAX_TIMERS,
  WARNING_SECONDS
} from './config.js';
import {
  isTimerEmpty,
  moveOrSwapSeat,
  pauseTimer,
  removeSeat,
  resetCurrentSet,
  resetFullTimer,
  startTimer,
  state
} from './state.js';
import {
  openAdvanceSetModal,
  openConfirmModal,
  openStyleSelectModal
} from './modal.js';

const RING_RADIUS = 42;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const moveMode = {
  active: false,
  sourceUid: null,
  notice: ''
};

export function isMoveMode() {
  return moveMode.active;
}

export function cancelMoveMode() {
  if (!moveMode.active) return;
  moveMode.active = false;
  moveMode.sourceUid = null;
  moveMode.notice = '';
  render();
}

export function toggleMoveMode() {
  if (moveMode.active) {
    cancelMoveMode();
    return;
  }
  moveMode.active = true;
  moveMode.sourceUid = null;
  moveMode.notice = '';
  render();
}

export function formatTime(sec) {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

function createStyleBannerHtml(style) {
  if (style === 'kyoto') return '<div class="style-banner kyoto">京風</div>';
  if (style === 'kanto') return '<div class="style-banner kanto">関東風</div>';
  return '<div class="style-banner none">未選択</div>';
}

function createSetBarsHtml(currentSet) {
  let html = '';
  for (let i = 1; i <= MAX_SETS; i += 1) {
    let cls = 'set-bar';
    if (i < currentSet) cls += ' done';
    else if (i === currentSet) cls += ' active';
    html += `<div class="${cls}"></div>`;
  }
  return html;
}

function createTimerCard(timer) {
  const isWarning = timer.remaining < WARNING_SECONDS && timer.remaining > 0;
  const isFinished = timer.finished || timer.remaining === 0;
  const progress = timer.remaining / DEFAULT_SECONDS;
  const dashOffset = RING_CIRCUMFERENCE * (1 - progress);

  const strokeColor = isWarning || isFinished ? '#ef4444' : timer.color;

  let statusText = 'START';
  if (isFinished) {
    statusText = timer.set < MAX_SETS ? '終了 / 次セットへ' : '5セット完了';
  } else if (timer.running) {
    statusText = 'PAUSE';
  } else if (timer.remaining < DEFAULT_SECONDS) {
    statusText = '再開';
  }

  const isEmpty = isTimerEmpty(timer);
  const isMoveSource = moveMode.active && moveMode.sourceUid === timer.uid;
  const isMoveDisabled = moveMode.active && moveMode.sourceUid === null && isEmpty;
  const isMoveTarget = moveMode.active && !isMoveSource && !isMoveDisabled;

  const card = document.createElement('div');
  card.className =
    'timer-card' +
    (timer.style === 'kyoto' ? ' style-kyoto' : '') +
    (timer.style === 'kanto' ? ' style-kanto' : '') +
    (isWarning ? ' is-warning' : '') +
    (isFinished ? ' is-finished' : '') +
    (moveMode.active ? ' is-move-mode' : '') +
    (isMoveSource ? ' is-move-source' : '') +
    (isMoveDisabled ? ' is-move-disabled' : '') +
    (isMoveTarget ? ' is-move-target' : '');

  card.innerHTML = `
    <div class="card-top">
      <button class="icon-btn btn-full-reset" title="完全リセット">↻</button>
      <div class="seat-name">${timer.name}</div>
      ${
        timer.isExtra
          ? '<button class="icon-btn btn-del-seat" title="相席削除">×</button>'
          : '<div class="card-top-spacer"></div>'
      }
    </div>
    ${createStyleBannerHtml(timer.style)}
    <div class="ring-area">
      <div class="ring-box">
        <svg viewBox="0 0 100 100">
          <circle cx="50" cy="50" r="${RING_RADIUS}" fill="none" stroke="rgba(148,163,184,0.18)" stroke-width="7" />
          <circle cx="50" cy="50" r="${RING_RADIUS}" fill="none" stroke="${strokeColor}" stroke-width="7"
            stroke-linecap="round"
            stroke-dasharray="${RING_CIRCUMFERENCE}"
            stroke-dashoffset="${dashOffset}" />
        </svg>
        <div class="ring-center">
          <div class="time-text">${formatTime(timer.remaining)}</div>
          <div class="status-label">${statusText}</div>
        </div>
      </div>
    </div>
    <div class="set-bars" title="タップで次のセットへ">${createSetBarsHtml(timer.set)}</div>
  `;

  if (moveMode.active) {
    card.onclick = () => {
      if (moveMode.sourceUid === null) {
        if (isTimerEmpty(timer)) {
          moveMode.notice = '動いている・一時停止中のお席を選んでください';
          render();
          return;
        }
        moveMode.sourceUid = timer.uid;
        moveMode.notice = '';
        render();
        return;
      }

      if (timer.uid === moveMode.sourceUid) {
        moveMode.sourceUid = null;
        moveMode.notice = '';
        render();
        return;
      }

      const source = state.timers.find(t => t.uid === moveMode.sourceUid);
      if (!source || isTimerEmpty(source)) {
        moveMode.sourceUid = null;
        moveMode.notice = '移動するお席をもう一度選んでください';
        render();
        return;
      }

      if (isTimerEmpty(timer)) {
        moveMode.active = false;
        moveMode.sourceUid = null;
        moveMode.notice = '';
        moveOrSwapSeat(source.uid, timer.uid);
        return;
      }

      const sourceUid = source.uid;
      const targetUid = timer.uid;
      openConfirmModal(
        'お席の入れ替え確認',
        `${source.name} と ${timer.name} のタイマーを入れ替えますか？`,
        '入れ替える',
        false,
        () => {
          moveMode.active = false;
          moveMode.sourceUid = null;
          moveMode.notice = '';
          moveOrSwapSeat(sourceUid, targetUid);
        }
      );
    };

    return card;
  }

  // 左上：完全リセット
  card.querySelector('.btn-full-reset').onclick = e => {
    e.stopPropagation();
    openConfirmModal(
      `${timer.name} を完全リセット`,
      '1セット目（30:00・未選択状態）に戻しますか？',
      '完全リセット',
      true,
      () => resetFullTimer(timer)
    );
  };

  // 右上：相席削除
  const delBtn = card.querySelector('.btn-del-seat');
  if (delBtn) {
    delBtn.onclick = e => {
      e.stopPropagation();
      openConfirmModal(
        `${timer.name} を削除`,
        'この相席タイマーを削除しますか？',
        '削除する',
        true,
        () => removeSeat(timer.uid)
      );
    };
  }

  // 下部5本バー：次のセットへ進む
  card.querySelector('.set-bars').onclick = e => {
    e.stopPropagation();
    openAdvanceSetModal(timer);
  };

  // リング部分：タップで開始/停止、長押し(0.8秒)で現在のセットのみ30:00リセット
  const ringArea = card.querySelector('.ring-area');
  let pressTimer = null;
  let longPressed = false;

  const startPress = () => {
    longPressed = false;
    ringArea.classList.add('pressing');
    pressTimer = setTimeout(() => {
      longPressed = true;
      ringArea.classList.remove('pressing');
      openConfirmModal(
        `${timer.name}（${timer.set}セット目）をやり直す`,
        '現在のセット数と京風/関東風を維持したまま、時間だけを 30:00 に戻しますか？',
        '30:00に戻す',
        true,
        () => resetCurrentSet(timer)
      );
    }, LONG_PRESS_MS);
  };

  const cancelPress = () => {
    ringArea.classList.remove('pressing');
    if (pressTimer) {
      clearTimeout(pressTimer);
      pressTimer = null;
    }
  };

  ringArea.addEventListener('pointerdown', startPress);
  ringArea.addEventListener('pointerleave', cancelPress);
  ringArea.addEventListener('pointercancel', cancelPress);
  ringArea.addEventListener('pointerup', () => {
    cancelPress();
    if (longPressed) return;

    if (isFinished) {
      openAdvanceSetModal(timer);
      return;
    }
    if (timer.set === 1 && !timer.style && !timer.running && timer.remaining === DEFAULT_SECONDS) {
      openStyleSelectModal(timer);
      return;
    }
    if (timer.running) {
      pauseTimer(timer);
    } else {
      startTimer(timer);
    }
  });

  ringArea.addEventListener('contextmenu', e => e.preventDefault());

  return card;
}

export function render() {
  const grid = document.getElementById('timer-grid');
  const count = state.timers.length;
  grid.classList.toggle('rows-5', count > 12);

  if (moveMode.active && moveMode.sourceUid) {
    const stillExists = state.timers.some(t => t.uid === moveMode.sourceUid);
    if (!stillExists) {
      moveMode.sourceUid = null;
    }
  }

  const moveBtn = document.getElementById('btn-move-seat');
  if (moveBtn) {
    moveBtn.textContent = moveMode.active ? '✕ 移動を中止' : '⇄ 席移動';
    moveBtn.classList.toggle('is-active', moveMode.active);
  }

  const moveBanner = document.getElementById('move-banner');
  if (moveBanner) {
    moveBanner.hidden = !moveMode.active;
    moveBanner.classList.toggle('is-notice', Boolean(moveMode.notice));
    if (moveMode.active) {
      if (moveMode.sourceUid) {
        const src = state.timers.find(t => t.uid === moveMode.sourceUid);
        moveBanner.textContent = src
          ? `${src.name} の移動先のお席を選んでください（同じお席で選び直せます）`
          : '移動するお席を選んでください';
      } else if (moveMode.notice) {
        moveBanner.textContent = moveMode.notice;
      } else {
        moveBanner.textContent = '移動するお席を選んでください';
      }
    }
  }

  const addBtn = document.getElementById('btn-add-seat');
  addBtn.textContent = `＋ 相席追加 (${count}/${MAX_TIMERS})`;
  addBtn.disabled = count >= MAX_TIMERS;

  grid.innerHTML = '';
  state.timers.forEach(timer => {
    grid.appendChild(createTimerCard(timer));
  });
}
