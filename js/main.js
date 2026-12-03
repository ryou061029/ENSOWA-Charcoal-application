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
  initModal,
  openAddSeatModal,
  openConfirmModal,
  openSettingsModal
} from './modal.js';
import { render } from './render.js';

function initHeaderActions() {
  document.getElementById('btn-settings').onclick = openSettingsModal;
  document.getElementById('btn-add-seat').onclick = openAddSeatModal;
  document.getElementById('btn-reset-all').onclick = () => {
    openConfirmModal(
      '全タイマーをリセット',
      'すべての席を初期12席・1セット目（30:00）にリセットしますか？',
      'すべてリセット',
      true,
      resetAllTimers
    );
  };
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
