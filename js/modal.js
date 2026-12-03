import { DEFAULT_SEATS, MAX_SETS, MAX_TIMERS } from './config.js';
import { playAlert } from './audio.js';
import {
  addExtraSeat,
  advanceToNextSet,
  resetFullTimer,
  startWithStyle,
  state,
  toggleSoundMode
} from './state.js';

let backdrop = null;
let modalContent = null;

export function initModal() {
  backdrop = document.getElementById('modal-backdrop');
  modalContent = document.getElementById('modal-content');
  if (!backdrop) return;

  backdrop.addEventListener('click', e => {
    if (e.target === backdrop) closeModal();
  });
}

export function closeModal() {
  if (backdrop) backdrop.classList.remove('open');
}

export function openStyleSelectModal(timer) {
  modalContent.innerHTML = `
    <h3 class="modal-title">${timer.name}（1セット目）</h3>
    <p class="modal-desc">炭の組み方を選択してタイマーを開始します</p>
    <div class="modal-btns">
      <button class="m-btn kyoto-pick" id="pick-kyoto">京風（白背景・目印あり）</button>
      <button class="m-btn kanto-pick" id="pick-kanto">関東風</button>
      <button class="m-btn cancel" id="pick-cancel">キャンセル</button>
    </div>
  `;
  backdrop.classList.add('open');

  document.getElementById('pick-kyoto').onclick = () => {
    startWithStyle(timer, 'kyoto');
    closeModal();
  };
  document.getElementById('pick-kanto').onclick = () => {
    startWithStyle(timer, 'kanto');
    closeModal();
  };
  document.getElementById('pick-cancel').onclick = closeModal;
}

export function openConfirmModal(title, desc, confirmLabel, danger, onConfirm) {
  modalContent.innerHTML = `
    <h3 class="modal-title">${title}</h3>
    <p class="modal-desc">${desc}</p>
    <div class="modal-btns row">
      <button class="m-btn cancel" id="c-cancel">キャンセル</button>
      <button class="m-btn ${danger ? 'danger' : 'primary'}" id="c-ok">${confirmLabel}</button>
    </div>
  `;
  backdrop.classList.add('open');

  document.getElementById('c-cancel').onclick = closeModal;
  document.getElementById('c-ok').onclick = () => {
    onConfirm();
    closeModal();
  };
}

export function openAdvanceSetModal(timer) {
  if (timer.set >= MAX_SETS) {
    openConfirmModal(
      `${timer.name}：全5セット完了`,
      '5セット目が終了しています。1セット目からリセットしますか？',
      '1セット目へリセット',
      true,
      () => resetFullTimer(timer)
    );
    return;
  }

  const nextSet = timer.set + 1;
  openConfirmModal(
    `${timer.name}：次のセットへ`,
    `現在 ${timer.set}セット目 です。${nextSet}セット目（30:00）へ進み、タイマーを自動開始しますか？`,
    `${nextSet}セット目へ進む`,
    false,
    () => advanceToNextSet(timer)
  );
}

export function openAddSeatModal() {
  if (state.timers.length >= MAX_TIMERS) return;

  const btns = DEFAULT_SEATS.map(
    seat =>
      `<button class="seat-pick-btn" data-id="${seat.id}" style="--seat-accent: ${seat.color}">${seat.name}</button>`
  ).join('');

  modalContent.innerHTML = `
    <h3 class="modal-title">相席タイマーを追加</h3>
    <p class="modal-desc">分割する元の席を選択してください（最大15席）</p>
    <div class="seat-pick-grid">${btns}</div>
    <div class="modal-btns">
      <button class="m-btn cancel" id="add-cancel">閉じる</button>
    </div>
  `;
  backdrop.classList.add('open');

  document.getElementById('add-cancel').onclick = closeModal;
  modalContent.querySelectorAll('.seat-pick-btn').forEach(btn => {
    btn.onclick = () => {
      addExtraSeat(btn.dataset.id);
      closeModal();
    };
  });
}

export function openSettingsModal() {
  const isLoud = state.soundMode === 'loud';
  modalContent.innerHTML = `
    <h3 class="modal-title">⚙️ 音・設定</h3>
    <div class="setting-row">
      <div>
        <div class="setting-title">アラート音色モード</div>
        <div class="setting-sub">現在: ${isLoud ? '業務用（最大音圧）' : 'ソフト（元の音色）'}</div>
      </div>
      <button class="btn-header" id="toggle-sound-mode">${isLoud ? 'ソフトに変更' : '業務用に変更'}</button>
    </div>
    <div class="modal-btns row mb-sm">
      <button class="m-btn kanto-pick" id="test-10">🔊 10分予告音</button>
      <button class="m-btn kanto-pick" id="test-00">🔊 終了音</button>
    </div>
    <div class="modal-btns">
      <button class="m-btn cancel" id="set-close">閉じる</button>
    </div>
  `;
  backdrop.classList.add('open');

  document.getElementById('toggle-sound-mode').onclick = () => {
    toggleSoundMode();
    openSettingsModal();
  };
  document.getElementById('test-10').onclick = () => playAlert('warn10', state.soundMode);
  document.getElementById('test-00').onclick = () => playAlert('finish', state.soundMode);
  document.getElementById('set-close').onclick = closeModal;
}
