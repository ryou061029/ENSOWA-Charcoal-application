import {
  DEFAULT_SEATS,
  DEFAULT_SECONDS,
  MAX_SETS,
  MAX_TIMERS,
  SEAT_MAP,
  STORAGE_KEY,
  WARNING_SECONDS
} from './config.js';
import { playAlert, unlockAudio } from './audio.js';
import { syncWakeLock } from './wakeLock.js';

export const state = {
  soundMode: 'loud', // 'loud' | 'soft'
  timers: []
};

let onChangeListener = null;

export function setOnChangeListener(listener) {
  onChangeListener = listener;
}

function commit() {
  saveState();
  syncWakeLock(state.timers);
  if (onChangeListener) {
    onChangeListener();
  }
}

export function createInitialTimer(seat, isExtra = false, baseId = null) {
  return {
    uid: `${seat.id}_${Math.random().toString(36).slice(2, 7)}`,
    baseId: baseId || seat.id,
    group: seat.group || null,
    name: seat.name,
    color: seat.color,
    isExtra,
    set: 1,
    style: null, // null | 'kyoto' | 'kanto'
    remaining: DEFAULT_SECONDS,
    running: false,
    endAt: null,
    warned10: false,
    finished: false
  };
}

export function saveState() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ストレージ制限時は無視
  }
}

export function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && Array.isArray(parsed.timers) && parsed.timers.length > 0) {
        state.soundMode = parsed.soundMode === 'soft' ? 'soft' : 'loud';
        state.timers = parsed.timers;

        const now = Date.now();
        state.timers.forEach(t => {
          // 最新の席グループ配色を既存保存データにも反映
          const seatDef = SEAT_MAP.get(t.baseId);
          if (seatDef) {
            t.color = seatDef.color;
            t.group = seatDef.group;
          }

          if (t.running && t.endAt) {
            const left = Math.max(0, Math.ceil((t.endAt - now) / 1000));
            t.remaining = left;
            if (left < WARNING_SECONDS) t.warned10 = true;
            if (left === 0) {
              t.running = false;
              t.endAt = null;
              t.finished = true;
            }
          }
        });
        saveState();
        return;
      }
    }
  } catch {
    // 破損データ時は初期化へフォールバック
  }

  state.timers = DEFAULT_SEATS.map(seat => createInitialTimer(seat));
}

export function startTimer(timer) {
  unlockAudio();
  if (timer.remaining <= 0) return;
  timer.running = true;
  timer.endAt = Date.now() + timer.remaining * 1000;
  commit();
}

export function startWithStyle(timer, style) {
  timer.style = style;
  startTimer(timer);
}

export function pauseTimer(timer) {
  if (!timer.running) return;
  timer.remaining = Math.max(0, Math.ceil((timer.endAt - Date.now()) / 1000));
  timer.running = false;
  timer.endAt = null;
  commit();
}

export function resetCurrentSet(timer) {
  timer.running = false;
  timer.endAt = null;
  timer.remaining = DEFAULT_SECONDS;
  timer.warned10 = false;
  timer.finished = false;
  commit();
}

export function resetFullTimer(timer) {
  timer.set = 1;
  timer.style = null;
  resetCurrentSet(timer);
}

// 次のセットへ進み、30:00で即座にタイマーを自動開始する
export function advanceToNextSet(timer) {
  if (timer.set >= MAX_SETS) return;
  unlockAudio();
  timer.set += 1;
  timer.remaining = DEFAULT_SECONDS;
  timer.warned10 = false;
  timer.finished = false;
  timer.running = true;
  timer.endAt = Date.now() + timer.remaining * 1000;
  commit();
}

export function addExtraSeat(baseId) {
  if (state.timers.length >= MAX_TIMERS) return;
  const baseSeat = SEAT_MAP.get(baseId);
  if (!baseSeat) return;

  const existingNames = new Set(
    state.timers.filter(t => t.baseId === baseId).map(t => t.name)
  );
  let suffixCode = 66; // 'B'
  while (existingNames.has(`${baseSeat.name}-${String.fromCharCode(suffixCode)}`)) {
    suffixCode += 1;
  }
  const suffix = String.fromCharCode(suffixCode);

  const newTimer = createInitialTimer(
    {
      id: baseSeat.id,
      name: `${baseSeat.name}-${suffix}`,
      group: baseSeat.group,
      color: baseSeat.color
    },
    true,
    baseId
  );

  // 元の席の最後の要素のすぐ後ろに挿入
  let insertIdx = state.timers.length;
  for (let i = state.timers.length - 1; i >= 0; i -= 1) {
    if (state.timers[i].baseId === baseId) {
      insertIdx = i + 1;
      break;
    }
  }
  state.timers.splice(insertIdx, 0, newTimer);
  commit();
}

export function removeSeat(uid) {
  state.timers = state.timers.filter(t => t.uid !== uid);
  commit();
}

export function isTimerEmpty(timer) {
  return (
    timer.style === null &&
    timer.set === 1 &&
    !timer.running &&
    timer.remaining === DEFAULT_SECONDS &&
    !timer.finished
  );
}

function copyTimerProgress(timer) {
  return {
    set: timer.set,
    style: timer.style,
    remaining: timer.remaining,
    running: timer.running,
    endAt: timer.endAt,
    warned10: timer.warned10,
    finished: timer.finished
  };
}

function applyTimerProgress(timer, progress) {
  timer.set = progress.set;
  timer.style = progress.style;
  timer.remaining = progress.remaining;
  timer.running = progress.running;
  timer.endAt = progress.endAt;
  timer.warned10 = progress.warned10;
  timer.finished = progress.finished;
}

export function moveOrSwapSeat(sourceUid, targetUid) {
  if (!sourceUid || !targetUid || sourceUid === targetUid) {
    return { ok: false, reason: 'invalid' };
  }

  const source = state.timers.find(t => t.uid === sourceUid);
  const target = state.timers.find(t => t.uid === targetUid);
  if (!source || !target) {
    return { ok: false, reason: 'invalid' };
  }

  if (isTimerEmpty(source)) {
    return { ok: false, reason: 'source_empty' };
  }

  const sourceProgress = copyTimerProgress(source);

  if (isTimerEmpty(target)) {
    applyTimerProgress(target, sourceProgress);
    applyTimerProgress(source, {
      set: 1,
      style: null,
      remaining: DEFAULT_SECONDS,
      running: false,
      endAt: null,
      warned10: false,
      finished: false
    });
    commit();
    return { ok: true, mode: 'move' };
  }

  const targetProgress = copyTimerProgress(target);
  applyTimerProgress(target, sourceProgress);
  applyTimerProgress(source, targetProgress);
  commit();
  return { ok: true, mode: 'swap' };
}

export function resetAllTimers() {
  state.timers = DEFAULT_SEATS.map(seat => createInitialTimer(seat));
  commit();
}

export function toggleSoundMode() {
  state.soundMode = state.soundMode === 'loud' ? 'soft' : 'loud';
  saveState();
  playAlert('warn10', state.soundMode);
}

export function tickTimers() {
  const now = Date.now();
  let changed = false;

  state.timers.forEach(t => {
    if (!t.running || !t.endAt) return;
    const left = Math.max(0, Math.ceil((t.endAt - now) / 1000));
    if (left !== t.remaining) {
      t.remaining = left;
      changed = true;

      // 10分を切った瞬間（09:59）
      if (left < WARNING_SECONDS && !t.warned10 && left > 0) {
        t.warned10 = true;
        playAlert('warn10', state.soundMode);
      }

      // 00:00 終了時
      if (left === 0) {
        t.running = false;
        t.endAt = null;
        t.finished = true;
        playAlert('finish', state.soundMode);
      }
    }
  });

  if (changed) {
    commit();
  }
}
