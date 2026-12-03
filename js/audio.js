let audioCtx = null;

// 音声ロック解除
export function unlockAudio() {
  if (!audioCtx) {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (Ctx) audioCtx = new Ctx();
  }
  if (audioCtx && audioCtx.state === 'suspended') {
    audioCtx.resume();
  }
}

// 最大音圧コンプレッサー付きアラート再生
export function playAlert(type, soundMode = 'loud') {
  unlockAudio();
  if (!audioCtx) return;

  const now = audioCtx.currentTime;
  const comp = audioCtx.createDynamicsCompressor();
  comp.threshold.setValueAtTime(-12, now);
  comp.knee.setValueAtTime(10, now);
  comp.ratio.setValueAtTime(12, now);
  comp.attack.setValueAtTime(0.002, now);
  comp.release.setValueAtTime(0.1, now);

  const isLoud = soundMode === 'loud';
  const master = audioCtx.createGain();
  master.gain.setValueAtTime(isLoud ? 1.0 : 0.3, now);
  comp.connect(master);
  master.connect(audioCtx.destination);

  const waveType = isLoud ? 'square' : 'sine';

  function tone(freq, startOffset, duration) {
    const osc = audioCtx.createOscillator();
    const gain = audioCtx.createGain();
    osc.type = waveType;
    osc.frequency.setValueAtTime(freq, now + startOffset);
    gain.gain.setValueAtTime(0.001, now + startOffset);
    gain.gain.exponentialRampToValueAtTime(isLoud ? 0.9 : 0.6, now + startOffset + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.001, now + startOffset + duration);
    osc.connect(gain);
    gain.connect(comp);
    osc.start(now + startOffset);
    osc.stop(now + startOffset + duration + 0.02);
  }

  if (type === 'warn10') {
    // 残り10分未満：上昇2音階「ピ・ポッ」×2回
    tone(1320, 0.00, 0.11);
    tone(1760, 0.13, 0.16);
    tone(1320, 0.38, 0.11);
    tone(1760, 0.51, 0.16);
  } else {
    // 終了時（00:00）：高音3連発×2セット「ピピピッ！ピピピッ！」
    [0, 0.45].forEach(base => {
      tone(2520, base + 0.00, 0.09);
      tone(2520, base + 0.12, 0.09);
      tone(2880, base + 0.24, 0.14);
    });
  }
}
