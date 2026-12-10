import { TICK_INTERVAL_MS } from './config.js';
import { generateAppleTouchIcon } from './icon.js';
import {
  loadState,
  resetAllTimers,
  setOnChangeListener,
  state,
  tickTimers
} from './state.js';
import { syncWakeLock } from './wakeLock.js';
import {
  closeModal,
  initModal,
  openAddSeatModal,
  openConfirmModal,
  openSettingsModal
} from './modal.js';
import { cancelMoveMode, isMoveMode, render, toggleMoveMode } from './render.js';

function initHeaderActions() {
  document.getElementById('btn-settings').onclick = () => {
    cancelMoveMode();
    openSettingsModal();
  };
  document.getElementById('btn-move-seat').onclick = toggleMoveMode;
  document.getElementById('btn-add-seat').onclick = () => {
    cancelMoveMode();
    openAddSeatModal();
  };
  document.getElementById('btn-reset-all').onclick = () => {
    cancelMoveMode();
    openConfirmModal(
      '全タイマーをリセット',
      'すべての席を初期12席・1セット目（30:00）にリセットしますか？',
      'すべてリセット',
      true,
      resetAllTimers
    );
  };

  document.addEventListener('keydown', e => {
    if (e.key !== 'Escape') return;
    const backdrop = document.getElementById('modal-backdrop');
    if (backdrop && backdrop.classList.contains('open')) {
      closeModal();
      return;
    }
    if (isMoveMode()) {
      cancelMoveMode();
    }
  });
}

function init() {
  generateAppleTouchIcon();
  initModal();
  initHeaderActions();

  setOnChangeListener(render);

  loadState();
  render();
  syncWakeLock(state.timers);

  setInterval(tickTimers, TICK_INTERVAL_MS);

  // バックグラウンド復帰時にスリープ防止を再同期
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible') {
      syncWakeLock(state.timers);
    }
  });
}

init();
